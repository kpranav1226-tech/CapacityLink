import { useEffect, useMemo, useState } from "react";
import { Globe, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { selectBestFemaleVoice } from "@/lib/voice/speech-voices";
import { fetchServerTtsStatus, speakWithProvider, stopTtsPlayback } from "@/lib/voice/tts-provider";
import { LANGUAGE_LABELS, type SupportedLanguage } from "@/lib/voice/types";

const PREVIEW_SAMPLES: Record<SupportedLanguage, string> = {
  en: "Hello, I am your CapacityLink voice assistant. I can help you find cargo capacity and track shipments.",
  te: "నమస్కారం, నేను Capacity Link వాయిస్ అసిస్టెంట్. మీ సరుకు రవాణా మరియు వాహన సామర్థ్యం కోసం సహాయం చేయగలను.",
  hi: "नमस्ते, मैं Capacity Link की वॉयस असिस्टेंट हूँ। मैं आपके माल और ट्रक की क्षमता खोजने में मदद कर सकती हूँ।",
  ta: "வணக்கம், நான் Capacity Link குரல் உதவியாளர். உங்கள் சரக்கு போக்குவரத்திற்கு உதவ முடியும்.",
  kn: "ನಮಸ್ಕಾರ, ನಾನು Capacity Link ಧ್ವನಿ ಸಹಾಯಕಿ. ನಿಮ್ಮ ಸರಕು ಸಾಗಣೆಗೆ ನಾನು ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.",
  ml: "നമസ്കാരം, ഞാൻ Capacity Link വോയ്‌സ് അസിസ്റ്റന്റ് ആണ്. നിങ്ങളുടെ ചരക്ക് നീക്കത്തിന് സഹായിക്കാം.",
  mr: "नमस्कार, मी Capacity Link व्हॉइस असिस्टंट आहे. मी तुम्हाला मालवाहतुकीसाठी मदत करू शकते.",
};

export function SettingsView() {
  const {
    t,
    interfaceLanguage,
    voiceLanguage,
    syncVoiceWithInterface,
    autoDetectLanguage,
    preferFemaleVoice,
    speechRate,
    setInterfaceLanguage,
    setVoiceLanguage,
    setSyncVoiceWithInterface,
    setAutoDetectLanguage,
    setPreferFemaleVoice,
    setSpeechRate,
    resetSettings,
  } = useI18n();

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const [serverTts, setServerTts] = useState<{ neuralAvailable: boolean; provider: string } | null>(null);

  useEffect(() => {
    void fetchServerTtsStatus().then(setServerTts);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", load);
      stopTtsPlayback();
    };
  }, []);

  const voiceInfo = useMemo(() => selectBestFemaleVoice(voices, voiceLanguage), [voices, voiceLanguage]);

  const handlePreview = () => {
    void speakWithProvider({
      text: PREVIEW_SAMPLES[voiceLanguage],
      lang: voiceLanguage,
      rate: speechRate,
      preferFemale: preferFemaleVoice,
      onStart: () => setPreviewing(true),
      onEnd: () => setPreviewing(false),
      onError: () => setPreviewing(false),
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-lg border border-border bg-card p-6 shadow-panel md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sky-soft text-primary">
              <Globe size={20} />
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold text-navy">{t.settings.sectionTitle}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t.settings.sectionSub}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={resetSettings}>
            <RotateCcw size={14} /> {t.settings.resetPrefs}
          </Button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Interface Language */}
          <div className="grid gap-2 sm:grid-cols-[1fr_260px] sm:items-center">
            <div>
              <label htmlFor="interface-language-select" className="block font-display text-sm font-bold text-navy">
                {t.settings.interfaceLangLabel}
              </label>
              <p className="text-xs text-muted-foreground">
                Updates navigation, homepage, forms, dashboard, and all marketplace labels.
              </p>
            </div>
            <select
              id="interface-language-select"
              value={interfaceLanguage}
              onChange={(e) => setInterfaceLanguage(e.target.value as SupportedLanguage)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-semibold text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {(Object.keys(LANGUAGE_LABELS) as SupportedLanguage[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code].name} ({LANGUAGE_LABELS[code].native})
                </option>
              ))}
            </select>
          </div>

          {/* Voice Assistant Language */}
          <div className="space-y-3 border-t border-border pt-5">
            <div className="grid gap-2 sm:grid-cols-[1fr_260px] sm:items-center">
              <div>
                <label htmlFor="voice-language-select" className="block font-display text-sm font-bold text-navy">
                  {t.settings.voiceLangLabel}
                </label>
                <p className="text-xs text-muted-foreground">
                  Language used for spoken responses and speech recognition.
                </p>
              </div>
              <select
                id="voice-language-select"
                value={voiceLanguage}
                disabled={syncVoiceWithInterface}
                onChange={(e) => setVoiceLanguage(e.target.value as SupportedLanguage)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-semibold text-navy disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {(Object.keys(LANGUAGE_LABELS) as SupportedLanguage[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code].name} ({LANGUAGE_LABELS[code].native})
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-navy">
              <input
                type="checkbox"
                checked={syncVoiceWithInterface}
                onChange={(e) => setSyncVoiceWithInterface(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              {t.settings.syncWithInterface}
            </label>
          </div>

          {/* Auto-detect spoken language */}
          <div className="flex items-start justify-between gap-4 border-t border-border pt-5">
            <div>
              <p className="font-display text-sm font-bold text-navy">{t.settings.autoDetectLabel}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{t.settings.autoDetectDesc}</p>
            </div>
            <input
              type="checkbox"
              aria-label={t.settings.autoDetectLabel}
              checked={autoDetectLanguage}
              onChange={(e) => setAutoDetectLanguage(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-border accent-primary"
            />
          </div>

          {/* Female Voice Preference */}
          <div className="space-y-3 border-t border-border pt-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-display text-sm font-bold text-navy">{t.settings.femaleVoiceLabel}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{t.settings.femaleVoiceDesc}</p>
              </div>
              <input
                type="checkbox"
                aria-label={t.settings.femaleVoiceLabel}
                checked={preferFemaleVoice}
                onChange={(e) => setPreferFemaleVoice(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-border accent-primary"
              />
            </div>

            <div className="rounded-md border border-border bg-panel p-3.5 text-xs">
              <p className="font-semibold text-navy">Active Voice: {voiceInfo.voiceName}</p>
              <p className="mt-1 text-muted-foreground">
                {serverTts?.neuralAvailable
                  ? `Server Neural TTS (${serverTts.provider}) is active for natural ${LANGUAGE_LABELS[voiceLanguage].name} speech.`
                  : voiceInfo.isFemale
                    ? "Browser female voice active for this language (configure AZURE_SPEECH_KEY or GOOGLE_TTS_API_KEY for cloud neural voices)."
                    : voiceInfo.note ?? "Using browser fallback voice."}
              </p>
            </div>
          </div>

          {/* Speech Speed & Preview */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
            <div>
              <p className="font-display text-sm font-bold text-navy">{t.settings.speechSpeedLabel}</p>
              <div className="mt-2 flex items-center gap-2">
                {[
                  { label: t.settings.slow, rate: 0.82 },
                  { label: t.settings.normal, rate: 1.0 },
                  { label: t.settings.fast, rate: 1.15 },
                ].map((opt) => (
                  <button
                    key={opt.rate}
                    type="button"
                    onClick={() => setSpeechRate(opt.rate)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      Math.abs(speechRate - opt.rate) < 0.05
                        ? "border-primary bg-sky-soft text-primary"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.label} ({opt.rate}x)
                  </button>
                ))}
              </div>
            </div>

            <Button type="button" onClick={handlePreview}>
              <Volume2 size={15} /> {previewing ? "Speaking…" : t.settings.previewVoice}
            </Button>
          </div>
        </div>

        <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">{t.settings.savedNotice}</p>
      </div>
    </div>
  );
}
