import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  LoaderCircle,
  Mic,
  MicOff,
  Package,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Truck,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDemoStore } from "@/lib/demo-store";
import { createInitialContext, processAssistantTurn } from "@/lib/voice/action-router";
import { selectBestFemaleVoice } from "@/lib/voice/speech-voices";
import {
  LANGUAGE_LABELS,
  type AssistantCard,
  type AssistantMessage,
  type AssistantState,
  type ConversationContext,
  type SupportedLanguage,
} from "@/lib/voice/types";

const PREFS_STORAGE_KEY = "capacitylink.voice.prefs.v1";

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
  text: "Hi! I'm the CapacityLink Multilingual Voice AI. Ask in English, Telugu, Hindi, Tamil, Kannada, Malayalam, or mixed language — e.g. \"Find a truck from Chittoor to Bengaluru tomorrow\" or \"చిత్తూరు నుంచి బెంగళూరుకు రేపు సరుకు పంపాలి\".",
  timestamp: "Demo",
};

const STATE_BADGE: Record<AssistantState, { label: string; className: string }> = {
  IDLE: { label: "Ready", className: "bg-muted text-muted-foreground" },
  LISTENING: { label: "Listening…", className: "bg-success-soft text-success" },
  PROCESSING: { label: "Processing…", className: "bg-sky-soft text-primary" },
  SPEAKING: { label: "Speaking…", className: "bg-primary/15 text-primary" },
  CONFIRMATION_REQUIRED: { label: "Confirm Action", className: "bg-amber-soft text-amber" },
  ERROR: { label: "Mic Error", className: "bg-destructive/15 text-destructive" },
};

export function VoiceAssistant() {
  const navigate = useNavigate();
  const store = useDemoStore();

  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [state, setState] = useState<AssistantState>("IDLE");
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [error, setError] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [input, setInput] = useState("");
  const [ctx, setCtx] = useState<ConversationContext>(createInitialContext);
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME_MSG]);

  const recognitionRef = useRef<BrowserRecognition | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  const voiceInfo = useMemo(() => selectBestFemaleVoice(voices, ctx.language), [voices, ctx.language]);

  useEffect(() => {
    const w = window as SpeechRecognitionWindow;
    setSpeechAvailable(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));

    try {
      const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { preferredLanguage?: SupportedLanguage | "auto"; speechRate?: number };
        setCtx((prev) => ({
          ...prev,
          preferredLanguage: parsed.preferredLanguage ?? "auto",
          language: parsed.preferredLanguage && parsed.preferredLanguage !== "auto" ? parsed.preferredLanguage : prev.language,
          speechRate: typeof parsed.speechRate === "number" ? parsed.speechRate : 1.0,
        }));
      }
    } catch {
      // Ignore malformed prefs
    }

    if ("speechSynthesis" in window) {
      const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
      loadVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
        recognitionRef.current?.stop();
        window.speechSynthesis.cancel();
      };
    }

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ preferredLanguage: ctx.preferredLanguage, speechRate: ctx.speechRate }),
      );
    } catch {
      // Ignore storage errors
    }
  }, [ctx.preferredLanguage, ctx.speechRate]);

  useEffect(() => {
    if (!open || !conversationRef.current) return;
    conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
  }, [messages, open, state]);

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setState((prev) => (prev === "SPEAKING" ? (ctx.pendingConfirmation ? "CONFIRMATION_REQUIRED" : "IDLE") : prev));
  };

  const speak = (text: string, lang: SupportedLanguage, rate: number, requiresConfirmation: boolean) => {
    if (!voiceOutputEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
      setState(requiresConfirmation ? "CONFIRMATION_REQUIRED" : "IDLE");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const chosen = selectBestFemaleVoice(window.speechSynthesis.getVoices(), lang);
    if (chosen.voice) utterance.voice = chosen.voice;
    utterance.lang = LANGUAGE_LABELS[lang].bcp47;
    utterance.rate = rate;
    utterance.pitch = 1.05;
    utterance.onstart = () => setState("SPEAKING");
    utterance.onend = () => setState(requiresConfirmation ? "CONFIRMATION_REQUIRED" : "IDLE");
    utterance.onerror = () => setState(requiresConfirmation ? "CONFIRMATION_REQUIRED" : "IDLE");
    window.speechSynthesis.speak(utterance);
  };

  const runTurn = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    setError("");
    setState("PROCESSING");

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
      language: ctx.language,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const outcome = processAssistantTurn(trimmed, ctx, {
      vehicles: store.vehicles,
      shipments: store.shipments,
      bookings: store.bookings,
      addVehicleCapacity: store.addVehicleCapacity,
      addShipment: store.addShipment,
      createBooking: store.createBooking,
      cancelBooking: store.cancelBooking,
      updateShipment: store.updateShipment,
      updateBookingDate: store.updateBookingDate,
      navigateTo: (path) => void navigate({ to: path }),
    });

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

    setCtx(updatedCtx);
    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    if (outcome.speechControl === "stop") {
      stopSpeaking();
      return;
    }
    speak(outcome.replyText, updatedCtx.language, updatedCtx.speechRate, outcome.requiresConfirmation);
  };

  const startListening = () => {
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
    recognition.lang = LANGUAGE_LABELS[ctx.preferredLanguage === "auto" ? ctx.language : ctx.preferredLanguage].bcp47;
    recognition.continuous = false;
    recognition.interimResults = true;

    let latest = "";
    recognition.onresult = (event) => {
      let text = "";
      for (let i = 0; i < event.results.length; i += 1) {
        text += event.results[i]?.[0]?.transcript ?? "";
      }
      latest = text.trim();
      setLiveTranscript(latest);
    };

    recognition.onerror = (ev) => {
      setState("ERROR");
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setError("Microphone permission was denied. Allow mic access or type below.");
      } else if (ev.error === "no-speech") {
        setError("No speech detected. Please speak clearly or type your request.");
      } else {
        setError("Could not capture speech clearly. Please try again or type below.");
      }
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      if (latest) {
        setLiveTranscript("");
        runTurn(latest);
      } else {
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
    setCtx(createInitialContext());
    setMessages([WELCOME_MSG]);
    setError("");
    setLiveTranscript("");
    setState("IDLE");
  };

  const renderCard = (card: AssistantCard) => {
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
                  {m.listing.capacityKg} kg free · Est. ₹{m.estimatedCostInr.toLocaleString("en-IN")}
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
              {v.date} · ₹{v.ratePerKg}/kg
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
          <p className="font-bold text-navy">Confirmation Required</p>
          <p className="mt-1 text-foreground/85">{card.confirmation.summary}</p>
          <div className="mt-2.5 flex gap-2">
            <Button type="button" size="sm" className="h-7 px-3 text-xs" onClick={() => runTurn("yes")}>
              Confirm
            </Button>
            <Button type="button" size="sm" variant="outline" className="h-7 px-3 text-xs" onClick={() => runTurn("no")}>
              Cancel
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
            Open Dashboard <ArrowRight size={12} />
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
            {card.listing.from} → {card.listing.to} · {card.listing.capacityKg} kg free · ₹{card.listing.ratePerKg}/kg
          </p>
        </div>
      );
    }

    return null;
  };

  const badge = STATE_BADGE[state];

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open && (
        <section
          aria-label="CapacityLink Multilingual Voice Assistant"
          className="flex max-h-[82vh] w-[min(94vw,410px)] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-panel"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-navy px-4 py-3 text-hero-foreground">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Sparkles size={15} />
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-none">CapacityLink Voice AI</p>
                <p className="mt-1 text-[10px] text-hero-foreground/70">
                  Multilingual · Demo Mode · {LANGUAGE_LABELS[ctx.language].native}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.className}`}>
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
                aria-label="Voice and language settings"
                title="Voice and language settings"
                onClick={() => setSettingsOpen((prev) => !prev)}
              >
                <SlidersHorizontal size={14} />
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

          {/* Language bar */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-panel px-3 py-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground">
              <Globe size={12} /> Language:
            </span>
            <select
              aria-label="Assistant language"
              value={ctx.preferredLanguage}
              onChange={(e) => {
                const val = e.target.value as SupportedLanguage | "auto";
                setCtx((prev) => ({
                  ...prev,
                  preferredLanguage: val,
                  language: val === "auto" ? prev.language : val,
                }));
              }}
              className="rounded border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-navy"
            >
              <option value="auto">Auto-detect (EN/TE/HI/TA/KN/ML/MR)</option>
              {(Object.keys(LANGUAGE_LABELS) as SupportedLanguage[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code].name} ({LANGUAGE_LABELS[code].native})
                </option>
              ))}
            </select>
          </div>

          {/* Voice & Language Settings Panel */}
          {settingsOpen && (
            <div className="space-y-2.5 border-b border-border bg-sky-soft/60 px-3.5 py-3 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-navy">Voice & Language Settings</span>
                <button
                  type="button"
                  onClick={() => {
                    setCtx((prev) => ({ ...prev, preferredLanguage: "auto", language: "en", speechRate: 1.0 }));
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <RotateCcw size={11} /> Reset
                </button>
              </div>
              <div className="rounded border border-border bg-background p-2">
                <p className="font-semibold text-navy">
                  Voice: {voiceInfo.voiceName}
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {voiceInfo.isFemale
                    ? "Female voice active for this language."
                    : voiceInfo.note ?? "Browser default voice active."}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[
                      { label: "Slow", rate: 0.82 },
                      { label: "Normal", rate: 1.0 },
                      { label: "Fast", rate: 1.15 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setCtx((prev) => ({ ...prev, speechRate: opt.rate }))}
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                          Math.abs(ctx.speechRate - opt.rate) < 0.05
                            ? "border-primary bg-sky-soft text-primary"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => {
                      const sample =
                        ctx.language === "te"
                          ? "నమస్కారం, నేను Capacity Link వాయిస్ అసిస్టెంట్."
                          : ctx.language === "hi"
                            ? "नमस्ते, मैं Capacity Link की वॉयस असिस्टेंट हूँ।"
                            : "Hello, I am your CapacityLink voice assistant.";
                      speak(sample, ctx.language, ctx.speechRate, Boolean(ctx.pendingConfirmation));
                    }}
                  >
                    Preview Voice
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(LANGUAGE_LABELS) as SupportedLanguage[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCtx((prev) => ({ ...prev, preferredLanguage: code, language: code }))}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      ctx.language === code
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-navy"
                    }`}
                  >
                    {LANGUAGE_LABELS[code].native}
                  </button>
                ))}
              </div>
            </div>
          )}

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
                  {m.sender === "user" ? "You" : "CapacityLink AI"} · {LANGUAGE_LABELS[m.language].name}
                </span>
              </div>
            ))}
            {liveTranscript && (
              <div className="rounded-md border border-dashed border-primary/50 bg-sky-soft px-3 py-2 text-xs text-navy">
                Hearing: <em>{liveTranscript}</em>
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-border bg-panel px-3 py-2">
            {[
              "Find a truck from Chittoor to Bengaluru tomorrow",
              "Find return cargo",
              "What is the status of my booking?",
              "చిత్తూరు నుంచి బెంగళూరుకు రేపు సరుకు పంపాలి",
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
              aria-label={state === "LISTENING" ? "Stop listening" : "Start voice input"}
              title={speechAvailable ? "Speak in English, Telugu, Hindi, Tamil, Kannada, Malayalam, or Marathi" : "Speech recognition unavailable in this browser"}
              onClick={state === "LISTENING" ? stopListening : startListening}
              className="shrink-0"
            >
              {state === "LISTENING" ? <MicOff size={16} /> : state === "PROCESSING" ? <LoaderCircle size={16} className="animate-spin" /> : <Mic size={16} />}
            </Button>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Speak or type in any supported language..."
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
        <Mic size={18} />
        <span className="font-display text-xs font-bold sm:text-sm">Voice AI</span>
      </Button>
    </div>
  );
}
