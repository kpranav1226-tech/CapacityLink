import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  Mic,
  MicOff,
  Package,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  Truck,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDemoStore } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createInitialContext, processAssistantTurn } from "@/lib/voice/action-router";
import { speakWithProvider, stopTtsPlayback, type TtsPlaybackInfo } from "@/lib/voice/tts-provider";
import {
  LANGUAGE_LABELS,
  type AssistantCard,
  type AssistantMessage,
  type AssistantState,
  type ConversationContext,
  type SupportedLanguage,
} from "@/lib/voice/types";

type RecognitionResult = { transcript: string; isFinal?: boolean };
type RecognitionEvent = { results: ArrayLike<ArrayLike<RecognitionResult>> };
type RecognitionError = { error?: string };
type BrowserRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => BrowserRecognition;
  webkitSpeechRecognition?: new () => BrowserRecognition;
};

const WELCOME_MSG: AssistantMessage = {
  id: "welcome",
  sender: "assistant",
  language: "en",
  text: "Hi! I'm your CapacityLink Voice AI assistant. Ask to find cargo capacity, post a shipment, check reverse loads, track a booking, or say \"Change the website language to Telugu\".",
  timestamp: "Demo",
};

export function VoiceAssistant() {
  const navigate = useNavigate();
  const store = useDemoStore();
  const i18n = useI18n();

  const [open, setOpen] = useState(false);
  const [state, setState] = useState<AssistantState>("IDLE");
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [error, setError] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [input, setInput] = useState("");
  const [ttsInfo, setTtsInfo] = useState<TtsPlaybackInfo | null>(null);
  const [ctx, setCtx] = useState<ConversationContext>(() => ({
    ...createInitialContext(),
    language: i18n.voiceLanguage,
    preferredLanguage: i18n.autoDetectLanguage ? "auto" : i18n.voiceLanguage,
    speechRate: i18n.speechRate,
  }));
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME_MSG]);

  const recognitionRef = useRef<BrowserRecognition | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const i18nRef = useRef(i18n);
  i18nRef.current = i18n;
  const storeRef = useRef(store);
  storeRef.current = store;
  const voiceEnabledRef = useRef(voiceOutputEnabled);
  voiceEnabledRef.current = voiceOutputEnabled;

  // Keep assistant synchronized with Settings → Language & Voice
  useEffect(() => {
    setCtx((prev) => ({
      ...prev,
      language: i18n.voiceLanguage,
      preferredLanguage: i18n.autoDetectLanguage ? "auto" : i18n.voiceLanguage,
      speechRate: i18n.speechRate,
    }));
  }, [i18n.voiceLanguage, i18n.autoDetectLanguage, i18n.speechRate]);

  useEffect(() => {
    const w = window as SpeechRecognitionWindow;
    setSpeechAvailable(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
      stopTtsPlayback();
    };
  }, []);

  useEffect(() => {
    if (!open || !conversationRef.current) return;
    conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
  }, [messages, open, state]);

  const stopSpeaking = () => {
    stopTtsPlayback();
    setState((prev) => (prev === "SPEAKING" ? (ctxRef.current.pendingConfirmation ? "CONFIRMATION_REQUIRED" : "IDLE") : prev));
  };

  const speak = (text: string, lang: SupportedLanguage, rate: number, requiresConfirmation: boolean) => {
    if (!voiceEnabledRef.current) {
      setState(requiresConfirmation ? "CONFIRMATION_REQUIRED" : "IDLE");
      return;
    }
    void speakWithProvider({
      text,
      lang,
      rate,
      preferFemale: i18nRef.current.preferFemaleVoice,
      onStart: (info) => {
        setTtsInfo(info);
        setState("SPEAKING");
      },
      onEnd: () => setState(requiresConfirmation ? "CONFIRMATION_REQUIRED" : "IDLE"),
      onError: () => setState(requiresConfirmation ? "CONFIRMATION_REQUIRED" : "IDLE"),
    });
  };

  const runTurn = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    stopTtsPlayback();
    setError("");
    setState("PROCESSING");

    const activeCtx = ctxRef.current;
    const activeI18n = i18nRef.current;
    const activeStore = storeRef.current;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
      language: activeCtx.language,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const outcome = processAssistantTurn(trimmed, activeCtx, {
      vehicles: activeStore.vehicles,
      shipments: activeStore.shipments,
      bookings: activeStore.bookings,
      profile: activeStore.profile,
      addVehicleCapacity: activeStore.addVehicleCapacity,
      addShipment: activeStore.addShipment,
      createBooking: activeStore.createBooking,
      cancelBooking: activeStore.cancelBooking,
      reportIssue: (input) => void activeStore.createSupportCaseServer(input),
      updateShipment: activeStore.updateShipment,
      updateBookingDate: activeStore.updateBookingDate,
      updateProfile: activeStore.updateProfile,
      addProfileVehicle: activeStore.addProfileVehicle,
      removeProfileVehicle: activeStore.removeProfileVehicle,
      addPreferredRoute: activeStore.addPreferredRoute,
      removePreferredRoute: activeStore.removePreferredRoute,
      navigateTo: (path) => void navigate({ to: path }),
    });

    // Global website language update when user switches language via voice command
    const switchedLang =
      outcome.languageSwitchedTo ??
      (outcome.intent === "CHANGE_LANGUAGE" || outcome.intent === "SET_VOICE_LANGUAGE" ? outcome.nextContext.language : undefined);
    if (switchedLang) {
      activeI18n.setInterfaceLanguage(switchedLang);
      activeI18n.setVoiceLanguage(switchedLang);
    } else if (outcome.intent === "SLOWER_SPEECH") {
      activeI18n.setSpeechRate(outcome.nextContext.speechRate);
    }

    const updatedCtx: ConversationContext = {
      ...outcome.nextContext,
      lastAssistantReply: outcome.speechControl === "stop" ? outcome.nextContext.lastAssistantReply : outcome.replyText,
    };

    const assistantMsg: AssistantMessage = {
      id: `a-${Date.now() + 1}`,
      sender: "assistant",
      text: outcome.replyText,
      language: updatedCtx.language,
      intent: outcome.intent,
      ...(outcome.card ? { card: outcome.card } : {}),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    ctxRef.current = updatedCtx;
    setCtx(updatedCtx);
    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    if (outcome.speechControl === "stop") {
      stopSpeaking();
      return;
    }
    speak(outcome.replyText, updatedCtx.language, updatedCtx.speechRate, outcome.requiresConfirmation);
  };

  const startListening = (overrideBcp47?: string) => {
    const w = window as SpeechRecognitionWindow;
    const SpeechRec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setState("ERROR");
      setError("Voice recognition is not supported in this browser. Please type your command below.");
      return;
    }

    stopSpeaking();
    setError("");
    setLiveTranscript("");
    recognitionRef.current?.stop();

    const recognition = new SpeechRec();
    recognition.lang = overrideBcp47 ?? LANGUAGE_LABELS[i18nRef.current.voiceLanguage].bcp47;
    recognition.continuous = false;
    recognition.interimResults = true;

    let latest = "";
    let hadError = false;
    recognition.onresult = (event) => {
      let text = "";
      for (let i = 0; i < event.results.length; i += 1) {
        text += event.results[i]?.[0]?.transcript ?? "";
      }
      latest = text.trim();
      setLiveTranscript(latest);
    };

    recognition.onerror = (ev) => {
      hadError = true;
      setState("ERROR");
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setError("Microphone permission was denied. Allow mic access or type below.");
      } else if (ev.error === "language-not-supported") {
        setError(
          `Browser speech recognition does not support ${LANGUAGE_LABELS[i18nRef.current.voiceLanguage].name} here. Retry in English or type below.`,
        );
      } else if (ev.error === "no-speech") {
        setError("No speech detected. Tap Retry to speak again or type your request below.");
      } else {
        setError("Could not capture speech clearly. Tap Retry or type below.");
      }
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      if (latest) {
        setLiveTranscript("");
        runTurn(latest);
      } else if (!hadError) {
        setState((prev) => (prev === "LISTENING" ? "IDLE" : prev));
      }
    };

    try {
      recognitionRef.current = recognition;
      setState("LISTENING");
      recognition.start();
    } catch {
      setState("ERROR");
      setError("Unable to start microphone. Please use the text input below.");
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setState("IDLE");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input;
    setInput("");
    runTurn(text);
  };

  const clearConversation = () => {
    stopSpeaking();
    setCtx({
      ...createInitialContext(),
      language: i18n.voiceLanguage,
      preferredLanguage: i18n.autoDetectLanguage ? "auto" : i18n.voiceLanguage,
      speechRate: i18n.speechRate,
    });
    setMessages([WELCOME_MSG]);
    setError("");
    setLiveTranscript("");
    setState("IDLE");
  };

  const stateBadges: Record<AssistantState, { label: string; className: string }> = {
    IDLE: { label: i18n.t.assistant.ready, className: "bg-muted text-muted-foreground" },
    LISTENING: { label: i18n.t.assistant.listening, className: "bg-success-soft text-success" },
    PROCESSING: { label: i18n.t.assistant.processing, className: "bg-sky-soft text-primary" },
    SPEAKING: { label: i18n.t.assistant.speaking, className: "bg-primary/15 text-primary" },
    CONFIRMATION_REQUIRED: { label: i18n.t.assistant.confirmAction, className: "bg-amber-soft text-amber" },
    ERROR: { label: i18n.t.assistant.micError, className: "bg-destructive/15 text-destructive" },
  };

  const renderCard = (card: AssistantCard) => {
    if (card.type === "comparison") {
      return (
        <div className="mt-2 space-y-1.5 rounded-md border border-border bg-background p-2.5 text-[11px]">
          <p className="font-bold uppercase text-primary">{card.title}</p>
          <div className="space-y-1.5">
            {card.rows.map((r) => (
              <div key={r.id} className="border-t border-border pt-1.5">
                <div className="flex justify-between font-bold text-navy">
                  <span>
                    #{r.rank} {r.transporter} ({r.vehicleType})
                  </span>
                  <span className="text-primary">{i18n.formatCurrency(r.estimatedCostInr)}</span>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  {r.capacityKg} kg free · ₹{r.ratePerKg}/kg · ETA: {r.estimatedArrival} · Demo rating: {r.reliabilityDemo}%
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (card.type === "profile") {
      return (
        <div className="mt-2 space-y-1 rounded-md border border-border bg-background p-2.5 text-[11px]">
          <p className="font-bold text-navy">
            Demo Profile ({card.profile.id}) · {card.profile.accountType}
          </p>
          <p className="text-muted-foreground">
            {card.profile.name || "No name"} {card.profile.businessName ? `· ${card.profile.businessName}` : ""}
          </p>
          <p className="text-muted-foreground">
            {card.profile.phone || "No phone"} · {card.profile.email || "No email"} · {card.profile.location || "No location"}
          </p>
          {card.profile.vehicles.length > 0 && (
            <p className="text-navy">Vehicles: {card.profile.vehicles.map((v) => `${v.type} (${v.capacityKg} kg)`).join(", ")}</p>
          )}
          {card.profile.preferredRoutes.length > 0 && (
            <p className="text-navy">Routes: {card.profile.preferredRoutes.join(", ")}</p>
          )}
          {card.missingFields.length > 0 && (
            <p className="font-semibold text-amber">Missing: {card.missingFields.join(", ")}</p>
          )}
        </div>
      );
    }

    if (card.type === "matches") {
      return (
        <div className="mt-2 space-y-2">
          <p className="text-[11px] font-bold uppercase text-primary">{card.title}</p>
          {card.matches.slice(0, 3).map((m, idx) => (
            <div key={m.listing.id} className="rounded-md border border-border bg-background p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 font-bold text-navy">
                <span>
                  #{idx + 1} {m.listing.from} → {m.listing.to}
                </span>
                <span className="text-primary">{m.score}%</span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {m.listing.transporter} ({m.listing.type}) · {m.listing.date} {m.listing.when}
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="font-semibold text-navy">
                  {m.listing.capacityKg} kg free · Est. {i18n.formatCurrency(m.estimatedCostInr)}
                </span>
                <Button
                  type="button"
                  size="sm"
                  className="h-7 px-2.5 text-[11px]"
                  onClick={() => runTurn(`book option ${idx + 1}`)}
                >
                  Book #{idx + 1}
                </Button>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (card.type === "reverse_load") {
      return (
        <div className="mt-2 space-y-2 rounded-md border border-border bg-background p-2.5 text-xs">
          <p className="font-bold text-navy">
            Return Leg: {card.from} → {card.to}
          </p>
          {card.vehicles.map((v) => (
            <div key={v.id} className="border-t border-border pt-1.5 text-[11px]">
              <span className="font-semibold text-navy">{v.transporter}</span> ({v.type}) · {v.capacityKg} kg free ·{" "}
              {v.date} · {i18n.formatCurrency(v.ratePerKg)}/kg
            </div>
          ))}
          {card.shipments.map((s) => (
            <div key={s.id} className="border-t border-border pt-1.5 text-[11px] text-primary">
              Return shipment {s.id}: {s.weightKg} kg ({s.cargoCategory})
            </div>
          ))}
        </div>
      );
    }

    if (card.type === "confirmation") {
      return (
        <div className="mt-2 rounded-md border border-amber/40 bg-amber-soft/60 p-3 text-xs">
          <p className="font-bold text-navy">{i18n.t.assistant.confirmAction}</p>
          <p className="mt-1 text-foreground/85">{card.confirmation.summary}</p>
          <div className="mt-2.5 flex gap-2">
            <Button type="button" size="sm" className="h-7 px-3 text-xs" onClick={() => runTurn("yes")}>
              {i18n.t.assistant.confirmBtn}
            </Button>
            <Button type="button" size="sm" variant="outline" className="h-7 px-3 text-xs" onClick={() => runTurn("no")}>
              {i18n.t.assistant.cancelBtn}
            </Button>
          </div>
        </div>
      );
    }

    if (card.type === "booking") {
      return (
        <div className="mt-2 rounded-md border border-success/40 bg-success-soft p-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-navy">
            <CheckCircle2 size={14} className="text-success" />
            <span>Demo Booking {card.booking.reference}</span>
          </div>
          <p className="mt-1 text-foreground/80">
            {card.booking.from} → {card.booking.to} · {card.booking.weightKg} kg · Pickup OTP:{" "}
            <strong className="font-mono">{card.booking.pickupOtp}</strong>
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 h-7 text-[11px]"
            onClick={() => void navigate({ to: "/dashboard" })}
          >
            {i18n.t.nav.dashboard} <ArrowRight size={12} />
          </Button>
        </div>
      );
    }

    if (card.type === "tracking") {
      return (
        <div className="mt-2 rounded-md border border-border bg-background p-2.5 text-xs">
          <p className="font-bold text-navy">
            {card.booking.reference} · {card.booking.status}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {card.booking.from} → {card.booking.to} ({card.booking.transporter})
          </p>
          <div className="mt-1.5 space-y-1 border-t border-border pt-1.5 text-[11px]">
            {card.booking.timeline.slice(-3).map((ev, i) => (
              <p key={i}>
                <strong>{ev.status}</strong> ({ev.timestamp}) — {ev.note}
              </p>
            ))}
          </div>
        </div>
      );
    }

    if (card.type === "shipment") {
      return (
        <div className="mt-2 rounded-md border border-border bg-background p-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-navy">
            <Package size={13} className="text-primary" /> Shipment {card.shipment.id}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {card.shipment.from} → {card.shipment.to} · {card.shipment.weightKg} kg · {card.shipment.date}
          </p>
        </div>
      );
    }

    if (card.type === "listing") {
      return (
        <div className="mt-2 rounded-md border border-border bg-background p-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-navy">
            <Truck size={13} className="text-primary" /> Listed {card.listing.id}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {card.listing.from} → {card.listing.to} · {card.listing.capacityKg} kg free ·{" "}
            {i18n.formatCurrency(card.listing.ratePerKg)}/kg
          </p>
        </div>
      );
    }

    return null;
  };

  const badge = stateBadges[state];

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open && (
        <section
          aria-label="CapacityLink Voice Assistant"
          className="cl-drawer-slide-up flex max-h-[80vh] w-[min(94vw,410px)] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-panel"
        >
          {/* Header — clean, no language selector */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-navy px-4 py-3 text-hero-foreground">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Sparkles size={15} />
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-none">{i18n.t.assistant.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[10px] text-hero-foreground/75">
                  <span>{LANGUAGE_LABELS[i18n.voiceLanguage].native}</span>
                  {ttsInfo?.note && !ttsInfo.exactLanguageMatch && (
                    <span className="rounded bg-amber/20 px-1 py-0.5 text-[9px] text-amber-soft" title={ttsInfo.note}>
                      Fallback Voice
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.className}`}>
                {(state === "LISTENING" || state === "SPEAKING") && (
                  <span className="cl-voice-bars" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                )}
                {badge.label}
              </span>
              {state === "SPEAKING" && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-hero-foreground hover:bg-hero-foreground/15"
                  aria-label="Stop speaking"
                  title="Stop speaking"
                  onClick={stopSpeaking}
                >
                  <Square size={13} />
                </Button>
              )}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-hero-foreground hover:bg-hero-foreground/15"
                aria-label={voiceOutputEnabled ? "Mute voice output" : "Enable voice output"}
                title={voiceOutputEnabled ? "Mute voice output" : "Enable voice output"}
                onClick={() => {
                  if (voiceOutputEnabled) stopSpeaking();
                  setVoiceOutputEnabled(!voiceOutputEnabled);
                }}
              >
                {voiceOutputEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-hero-foreground hover:bg-hero-foreground/15"
                aria-label="Clear conversation"
                title="Clear conversation"
                onClick={clearConversation}
              >
                <Trash2 size={14} />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-hero-foreground hover:bg-hero-foreground/15"
                aria-label="Close voice assistant"
                onClick={() => setOpen(false)}
              >
                <X size={15} />
              </Button>
            </div>
          </div>

          {/* Conversation */}
          <div ref={conversationRef} className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[90%] rounded-lg px-3 py-2 leading-relaxed ${
                    m.sender === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-panel text-foreground"
                  }`}
                >
                  <p>{m.text}</p>
                  {m.card && renderCard(m.card)}
                </div>
                <span className="mt-0.5 px-1 text-[10px] text-muted-foreground">
                  {m.sender === "user" ? "You" : i18n.t.assistant.title} · {LANGUAGE_LABELS[m.language].name}
                </span>
              </div>
            ))}
            {liveTranscript && (
              <div className="rounded-md border border-dashed border-primary/50 bg-sky-soft px-3 py-2 text-xs text-navy">
                Hearing: <em>{liveTranscript}</em>
              </div>
            )}
            {error && (
              <div role="alert" className="space-y-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <p>{error}</p>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-6 border-destructive/30 px-2 text-[10px] text-destructive hover:bg-destructive/15"
                    onClick={() => startListening()}
                  >
                    <RotateCcw size={11} /> Retry
                  </Button>
                  {i18n.voiceLanguage !== "en" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-6 border-primary/30 px-2 text-[10px] text-primary hover:bg-sky-soft"
                      onClick={() => startListening("en-IN")}
                    >
                      <Mic size={11} /> Speak English
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-border bg-panel px-3 py-2">
            {[
              "Find a truck from Chittoor to Bengaluru tomorrow",
              "Find return cargo",
              "What is the status of my booking?",
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => runTurn(sample)}
                className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-navy hover:border-primary hover:text-primary"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Input + Mic */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-border bg-card p-3">
            <Button
              type="button"
              size="icon"
              variant={state === "LISTENING" ? "destructive" : "outline"}
              aria-label={state === "LISTENING" ? "Stop listening" : state === "SPEAKING" ? "Interrupt and speak" : "Start voice input"}
              title={speechAvailable ? "Start voice input" : "Speech recognition unavailable in this browser"}
              onClick={() => (state === "LISTENING" ? stopListening() : startListening())}
              className="shrink-0"
            >
              {state === "LISTENING" ? <MicOff size={16} /> : state === "PROCESSING" ? <LoaderCircle size={16} className="animate-spin" /> : <Mic size={16} />}
            </Button>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={i18n.t.assistant.inputPlaceholder}
              aria-label="Voice or text command"
              className="h-9 text-xs"
            />
            <Button type="submit" size="icon" aria-label="Send message" className="shrink-0">
              <Send size={15} />
            </Button>
          </form>
        </section>
      )}

      {/* Floating Launcher */}
      <Button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Minimize voice assistant" : "Open CapacityLink Voice AI"}
        className={`voice-orb h-13 gap-2 rounded-full px-5 shadow-panel ${state === "LISTENING" ? "voice-orb-listening" : ""}`}
      >
        <Mic size={18} className={state === "IDLE" ? "cl-voice-idle" : undefined} />
        <span className="font-display text-xs font-bold sm:text-sm">{i18n.t.assistant.openLabel}</span>
      </Button>
    </div>
  );
}
