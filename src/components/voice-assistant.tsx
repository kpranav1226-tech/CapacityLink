import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CircleHelp,
  LoaderCircle,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  PackageCheck,
  Send,
  Sparkles,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AssistantAction = "profile" | "tracking" | "capacity" | null;
type Message = { id: string; sender: "assistant" | "you"; text: string };
type Profile = { name: string; company: string; phone: string };
type CapacityDraft = { from: string; to: string; vehicle: string; weight: string; date: string };
type CapacityNote = CapacityDraft & { id: string };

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

const PROFILE_STORAGE_KEY = "capacitylink.voice.profile.v1";
const NOTES_STORAGE_KEY = "capacitylink.voice.capacity-notes.v1";
const EMPTY_PROFILE: Profile = { name: "", company: "", phone: "" };
const EMPTY_CAPACITY: CapacityDraft = { from: "", to: "", vehicle: "Truck", weight: "", date: "" };

const destinations = [
  { path: "/", words: ["home", "homepage"] },
  { path: "/ship-a-parcel", words: ["ship a parcel", "ship parcel", "shipment"] },
  { path: "/find-capacity", words: ["find capacity", "available vehicles", "find vehicles"] },
  { path: "/how-it-works", words: ["how it works", "how does it work"] },
  { path: "/for-businesses", words: ["for businesses", "business page"] },
  { path: "/pricing", words: ["pricing", "prices"] },
  { path: "/about", words: ["about"] },
] as const;

function parseCapacityCommand(text: string): Partial<CapacityDraft> {
  const parsed: Partial<CapacityDraft> = {};
  const routeMatch = text.match(/\bfrom\s+(.+?)\s+to\s+(.+?)(?:\s+(?:with|at|for|on)\b|$)/i);
  if (routeMatch?.[1] && routeMatch[2]) {
    parsed.from = routeMatch[1].replace(/[,.;!?]+$/, "").trim();
    parsed.to = routeMatch[2].replace(/[,.;!?]+$/, "").trim();
  }

  const weightMatch = text.match(/\b(\d+(?:[.,]\d+)?)\s*(kg|kilograms?|tons?|tonnes?)\b/i);
  if (weightMatch?.[1] && weightMatch[2]) {
    const quantity = Number(weightMatch[1].replace(",", "."));
    const isTons = /ton/i.test(weightMatch[2]);
    parsed.weight = String(isTons ? quantity * 1000 : quantity);
  }

  const vehicleMatch = text.match(/\b(truck|van|bus|tempo)\b/i);
  if (vehicleMatch?.[1]) parsed.vehicle = vehicleMatch[1][0]?.toUpperCase() + vehicleMatch[1].slice(1).toLowerCase();
  return parsed;
}

export function VoiceAssistant() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [command, setCommand] = useState("");
  const [action, setAction] = useState<AssistantAction>(null);
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [profileDraft, setProfileDraft] = useState<Profile>(EMPTY_PROFILE);
  const [capacityDraft, setCapacityDraft] = useState<CapacityDraft>(EMPTY_CAPACITY);
  const [capacityNotes, setCapacityNotes] = useState<CapacityNote[]>([]);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hi, I’m your CapacityLink voice assistant. Try “edit my profile,” “track my order,” or “post capacity from Chittoor to Chennai with 2 tons.”",
    },
  ]);
  const recognitionRef = useRef<BrowserRecognition | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const browserWindow = window as SpeechRecognitionWindow;
    setSpeechAvailable(Boolean(browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition));
    try {
      const savedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
      const savedNotes = localStorage.getItem(NOTES_STORAGE_KEY);
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile) as Partial<Profile>;
        const nextProfile = {
          name: typeof parsed.name === "string" ? parsed.name : "",
          company: typeof parsed.company === "string" ? parsed.company : "",
          phone: typeof parsed.phone === "string" ? parsed.phone : "",
        };
        setProfile(nextProfile);
        setProfileDraft(nextProfile);
      }
      if (savedNotes) {
        const parsed = JSON.parse(savedNotes) as unknown;
        if (Array.isArray(parsed)) setCapacityNotes(parsed as CapacityNote[]);
      }
    } catch {
      setError("Saved details couldn’t be read. You can still use the assistant.");
    }

    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [messages, action]);

  const addMessage = (sender: Message["sender"], text: string) => {
    setMessages((current) => [...current.slice(-7), { id: `${Date.now()}-${current.length}`, sender, text }]);
  };

  const speak = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  };

  const reply = (text: string) => {
    addMessage("assistant", text);
    speak(text);
  };

  const runCommand = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    addMessage("you", text);
    setError("");
    const lower = text.toLowerCase();

    const asksToNavigate = /\b(go|open|show|take me|navigate|visit|back to)\b/.test(lower);
    const destination = destinations.find((item) => item.words.some((word) => lower.includes(word)));
    if (destination && (asksToNavigate || destination.path === "/pricing" || destination.path === "/about")) {
      void navigate({ to: destination.path });
      setAction(null);
      reply(`Opening ${destination.words[0]}.`);
      return;
    }

    const nameMatch = text.match(/\b(?:my name is|name is|call me)\s+([^,.]+)/i);
    const companyMatch = text.match(/\bcompany(?: name)?\s+(?:is|to)\s+([^,.]+)/i);
    const phoneMatch = text.match(/\b(?:phone|mobile)(?: number)?\s+(?:is|to)\s*([+\d][\d\s()-]{8,})/i);
    if (/\b(profile|my name is|name is|call me|company|phone|mobile)\b/i.test(text)) {
      setProfileDraft((current) => ({
        ...current,
        ...(nameMatch?.[1] ? { name: nameMatch[1].trim() } : {}),
        ...(companyMatch?.[1] ? { company: companyMatch[1].trim() } : {}),
        ...(phoneMatch?.[1] ? { phone: phoneMatch[1].trim() } : {}),
      }));
      setAction("profile");
      reply(nameMatch || companyMatch || phoneMatch
        ? "I’ve filled in the profile details I heard. Review them and choose Save profile."
        : "Your profile is ready to create or edit. You can say your name, company, or phone number, then save it on this device.");
      return;
    }

    if (/\b(track|tracking|where is|status of|shipment status|order status)\b/i.test(text)) {
      setAction("tracking");
      const orderMatch = text.match(/\b(CL[- ]?\d{3,})\b/i);
      reply(orderMatch?.[1]
        ? `I can’t look up live order ${orderMatch[1]} in this prototype. Here’s the illustrative tracking example instead.`
        : "Live orders aren’t connected yet. Here’s the illustrative tracking example.");
      return;
    }

    if (/\b(capacity|available truck|truck available|post (?:a )?(?:capacity|note)|add capacity|note)\b/i.test(text)) {
      const parsed = parseCapacityCommand(text);
      setCapacityDraft((current) => ({ ...current, ...parsed }));
      setAction("capacity");
      reply(parsed.from && parsed.to
        ? `I’ve drafted a ${parsed.weight ? `${parsed.weight} kilogram ` : ""}${parsed.vehicle?.toLowerCase() ?? "vehicle"} note for ${parsed.from} to ${parsed.to}. Review it and save this example note on your device.`
        : "Let’s draft a capacity note. Say “from Chittoor to Chennai with 2 tons” or fill in the fields below.");
      return;
    }

    reply("I didn’t catch that action. Try “open pricing,” “edit my profile,” “track my order,” or “post capacity from Chittoor to Chennai with 2 tons.”");
  };

  const startListening = () => {
    setOpen(true);
    setError("");
    if (!speechAvailable) {
      setError("Voice recognition isn’t available in this browser. You can type a command below.");
      return;
    }

    const browserWindow = window as SpeechRecognitionWindow;
    const Recognition = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError("Voice recognition isn’t available in this browser. You can type a command below.");
      return;
    }

    recognitionRef.current?.stop();
    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const results = Array.from(event.results);
      const interim = results.map((item) => item[0]?.transcript ?? "").join(" ").trim();
      const finalText = results.filter((item) => item[0]?.isFinal).map((item) => item[0]?.transcript ?? "").join(" ").trim();
      setTranscript(interim);
      if (finalText) {
        setTranscript("");
        runCommand(finalText);
        recognition.stop();
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      setError(event.error === "not-allowed"
        ? "Microphone permission was blocked. Allow microphone access or type a command."
        : "Voice input stopped. You can try again or type a command.");
    };
    recognition.onend = () => {
      setListening(false);
      setTranscript("");
      if (recognitionRef.current === recognition) recognitionRef.current = null;
    };
    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setError("Voice input couldn’t start. You can type a command instead.");
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const submitCommand = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runCommand(command);
    setCommand("");
  };

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfile(profileDraft);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profileDraft));
      reply("Profile saved on this device. No account was created.");
    } catch {
      setError("This browser couldn’t save the profile. Check its storage settings and try again.");
    }
    setAction(null);
  };

  const saveCapacityNote = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const note: CapacityNote = { ...capacityDraft, id: String(Date.now()) };
    const updated = [note, ...capacityNotes].slice(0, 5);
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(updated));
      setCapacityNotes(updated);
      setCapacityDraft(EMPTY_CAPACITY);
      setAction(null);
      reply(`Example capacity note saved on this device for ${note.from} to ${note.to}. It wasn’t posted to a live marketplace.`);
    } catch {
      setError("This browser couldn’t save the note. Check its storage settings and try again.");
    }
  };

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[70] flex flex-col items-end gap-3 sm:right-6">
      {open && (
        <section
          aria-label="CapacityLink voice assistant"
          className="flex max-h-[min(70svh,590px)] w-[min(376px,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border border-border bg-background shadow-panel"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 bg-navy px-4 py-3.5 text-hero-foreground">
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hero-foreground/20 bg-primary/20 text-hero-foreground">
                <Sparkles size={18} />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-navy bg-success" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-display text-sm font-bold">CapacityLink voice</h2>
                <p className="mt-0.5 truncate text-[11px] text-hero-foreground/70">Browser voice · no paid assistant API</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" aria-label="Close voice assistant" className="shrink-0 text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground" onClick={() => { stopListening(); setOpen(false); }}>
              <X size={17} />
            </Button>
          </div>

          <div ref={conversationRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" role="log" aria-live="polite" aria-label="Assistant conversation">
            <div className="mb-3 rounded-md border border-border bg-muted/60 px-3 py-2 text-[11px] leading-5 text-muted-foreground">
              Speech recognition availability and privacy depend on your browser. Profile details and example notes stay in this browser only.
            </div>
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.sender === "you" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[88%] rounded-md px-3 py-2 text-xs leading-5 ${message.sender === "you" ? "bg-primary text-primary-foreground" : "bg-sky-soft text-foreground"}`}>
                  {message.text}
                </p>
              </div>
            ))}
            {listening && (
              <div className="flex items-center gap-2 text-xs font-medium text-primary" role="status">
                <span className="voice-listening-dots inline-flex items-center gap-1" aria-hidden="true"><i /><i /><i /></span>
                {transcript || "Listening…"}
              </div>
            )}
            {error && <p className="rounded-md border border-amber/30 bg-amber-soft px-3 py-2 text-xs leading-5 text-foreground" role="status">{error}</p>}

            {action === "profile" && (
              <form className="space-y-3 rounded-md border border-border bg-card p-3" onSubmit={saveProfile}>
                <div className="flex items-center gap-2 text-sm font-bold text-navy"><UserRound size={16} className="text-primary" /> Your profile</div>
                <AssistantField label="Name" value={profileDraft.name} onChange={(value) => setProfileDraft((current) => ({ ...current, name: value }))} placeholder="Your name" />
                <AssistantField label="Company (optional)" value={profileDraft.company} onChange={(value) => setProfileDraft((current) => ({ ...current, company: value }))} placeholder="Company name" />
                <AssistantField label="Phone (optional)" value={profileDraft.phone} onChange={(value) => setProfileDraft((current) => ({ ...current, phone: value }))} placeholder="Phone number" />
                <p className="text-[11px] leading-4 text-muted-foreground">Saved in this browser only. This doesn’t create a login.</p>
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="ghost" onClick={() => setAction(null)}>Cancel</Button>
                  <Button type="submit" size="sm"><Check size={14} /> Save profile</Button>
                </div>
                {profile.name && <span className="sr-only">Previously saved profile for {profile.name}</span>}
              </form>
            )}

            {action === "tracking" && (
              <div className="space-y-3 rounded-md border border-border bg-card p-3">
                <div className="flex items-center gap-2 text-sm font-bold text-navy"><Navigation size={16} className="text-primary" /> Example shipment</div>
                <div className="rounded-md bg-amber-soft px-3 py-2 text-[11px] leading-4 text-foreground">Illustrative tracking only · no live orders are connected</div>
                <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 text-center">
                  <TrackingPoint city="Chittoor" label="Picked up" complete />
                  <ArrowRight size={13} className="text-line" />
                  <TrackingPoint city="Hosur" label="In transit" current />
                  <ArrowRight size={13} className="text-line" />
                  <TrackingPoint city="Bengaluru" label="Destination" />
                </div>
                <Button type="button" size="sm" variant="outline" className="w-full" onClick={() => setAction(null)}>Done</Button>
              </div>
            )}

            {action === "capacity" && (
              <form className="space-y-3 rounded-md border border-border bg-card p-3" onSubmit={saveCapacityNote}>
                <div className="flex items-center gap-2 text-sm font-bold text-navy"><Truck size={16} className="text-primary" /> Capacity note</div>
                <div className="grid grid-cols-2 gap-2">
                  <AssistantField label="From" value={capacityDraft.from} onChange={(value) => setCapacityDraft((current) => ({ ...current, from: value }))} placeholder="Origin city" required />
                  <AssistantField label="To" value={capacityDraft.to} onChange={(value) => setCapacityDraft((current) => ({ ...current, to: value }))} placeholder="Destination" required />
                  <AssistantField label="Vehicle" value={capacityDraft.vehicle} onChange={(value) => setCapacityDraft((current) => ({ ...current, vehicle: value }))} placeholder="Truck" required />
                  <AssistantField label="Available kg" value={capacityDraft.weight} onChange={(value) => setCapacityDraft((current) => ({ ...current, weight: value }))} placeholder="e.g. 2000" type="number" required />
                </div>
                <AssistantField label="Departure date (optional)" value={capacityDraft.date} onChange={(value) => setCapacityDraft((current) => ({ ...current, date: value }))} type="date" />
                <p className="text-[11px] leading-4 text-muted-foreground">Saved in this browser only; it won’t be published to a live marketplace.</p>
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="ghost" onClick={() => setAction(null)}>Cancel</Button>
                  <Button type="submit" size="sm"><Check size={14} /> Save example note</Button>
                </div>
                {capacityNotes.length > 0 && <p className="text-[11px] text-muted-foreground">{capacityNotes.length} example {capacityNotes.length === 1 ? "note" : "notes"} saved on this device.</p>}
              </form>
            )}
          </div>

          <div className="shrink-0 border-t border-border bg-background px-3 pb-3 pt-2.5">
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
              <QuickCommand icon={<UserRound size={12} />} label="Profile" onClick={() => runCommand("Edit my profile")} />
              <QuickCommand icon={<PackageCheck size={12} />} label="Track" onClick={() => runCommand("Track my order")} />
              <QuickCommand icon={<Truck size={12} />} label="Capacity" onClick={() => runCommand("Post a capacity note")} />
            </div>
            <form onSubmit={submitCommand} className="flex items-center gap-2">
              <Input value={command} onChange={(event) => setCommand(event.target.value)} aria-label="Type a voice assistant command" placeholder="Type a command…" className="h-10 min-w-0 flex-1 text-sm" />
              <Button type="button" variant={listening ? "destructive" : "outline"} size="icon" aria-label={listening ? "Stop listening" : speechAvailable ? "Speak a command" : "Voice recognition unavailable"} title={speechAvailable ? "Speak a command" : "Voice recognition unavailable in this browser"} onClick={listening ? stopListening : startListening}>
                {listening ? <MicOff size={17} /> : speechAvailable ? <Mic size={17} /> : <CircleHelp size={17} />}
              </Button>
              <Button type="submit" size="icon" aria-label="Send command" disabled={!command.trim()}><Send size={16} /></Button>
            </form>
            <p className="mt-2 text-center text-[10px] leading-4 text-muted-foreground">
              {speechAvailable ? "Tap the microphone and allow browser access to speak." : "Voice input isn’t supported here; type a command instead."}
            </p>
          </div>
        </section>
      )}

      <div className="flex items-center gap-2">
        {!open && <span className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-navy shadow-soft">Voice assistant</span>}
        <Button
          type="button"
          size="icon"
          aria-label={open ? "Close voice assistant" : "Open voice assistant"}
          title={open ? "Close voice assistant" : "Open voice assistant"}
          className={`voice-orb h-14 w-14 rounded-full shadow-panel ${listening ? "voice-orb-listening" : ""}`}
          onClick={() => {
            if (open) {
              stopListening();
              setOpen(false);
            } else {
              setOpen(true);
            }
          }}
        >
          {listening ? <LoaderCircle size={21} className="animate-spin" /> : open ? <X size={21} /> : <Mic size={21} />}
        </Button>
      </div>
    </div>
  );
}

function AssistantField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block min-w-0 space-y-1">
      <span className="block text-[10px] font-bold uppercase text-muted-foreground">{label}</span>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} min={type === "number" ? "1" : undefined} className="h-9 text-xs" />
    </label>
  );
}

function QuickCommand({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return <Button type="button" variant="outline" size="sm" className="h-7 shrink-0 gap-1.5 px-2 text-[10px]" onClick={onClick}>{icon}{label}</Button>;
}

function TrackingPoint({ city, label, complete = false, current = false }: { city: string; label: string; complete?: boolean; current?: boolean }) {
  const Icon = complete ? Check : current ? MapPin : CircleHelp;
  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <span className={`flex h-7 w-7 items-center justify-center rounded-full ${complete ? "bg-success-soft text-success" : current ? "bg-sky-soft text-primary" : "bg-muted text-muted-foreground"}`}><Icon size={13} /></span>
      <span className="truncate text-[10px] font-bold text-foreground">{city}</span>
      <span className="text-[9px] text-muted-foreground">{label}</span>
    </div>
  );
}