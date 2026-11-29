import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { en, type SupportedLanguage, type TranslationDict } from "./locales/en";
import { hi } from "./locales/hi";
import { kn } from "./locales/kn";
import { ml } from "./locales/ml";
import { mr } from "./locales/mr";
import { ta } from "./locales/ta";
import { te } from "./locales/te";

const SETTINGS_STORAGE_KEY = "capacitylink.settings.v1";

const LOCALE_BCP47: Record<SupportedLanguage, string> = {
  en: "en-IN",
  te: "te-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  mr: "mr-IN",
};

const DICTIONARIES = { en, te, hi, ta, kn, ml, mr } as const;

function deepMergeWithEnglish(override: unknown): TranslationDict {
  if (!override || typeof override !== "object") return en;
  const result: Record<string, unknown> = {};
  for (const sectionKey of Object.keys(en) as Array<keyof TranslationDict>) {
    const baseSection = en[sectionKey] as Record<string, string>;
    const overSection = (override as Record<string, unknown>)[sectionKey];
    result[sectionKey] = {
      ...baseSection,
      ...(overSection && typeof overSection === "object" ? overSection : {}),
    };
  }
  return result as TranslationDict;
}

export type I18nSettingsState = {
  interfaceLanguage: SupportedLanguage;
  voiceLanguage: SupportedLanguage;
  syncVoiceWithInterface: boolean;
  autoDetectLanguage: boolean;
  preferFemaleVoice: boolean;
  speechRate: number;
};

const DEFAULT_SETTINGS: I18nSettingsState = {
  interfaceLanguage: "en",
  voiceLanguage: "en",
  syncVoiceWithInterface: true,
  autoDetectLanguage: true,
  preferFemaleVoice: true,
  speechRate: 1.0,
};

type I18nContextValue = I18nSettingsState & {
  t: TranslationDict;
  bcp47: string;
  setInterfaceLanguage: (lang: SupportedLanguage) => void;
  setVoiceLanguage: (lang: SupportedLanguage) => void;
  setSyncVoiceWithInterface: (sync: boolean) => void;
  setAutoDetectLanguage: (auto: boolean) => void;
  setPreferFemaleVoice: (prefer: boolean) => void;
  setSpeechRate: (rate: number) => void;
  resetSettings: () => void;
  formatNumber: (n: number) => string;
  formatCurrency: (amount: number) => string;
  formatDate: (isoDate: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<I18nSettingsState>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<I18nSettingsState>;
        setSettings((prev) => ({
          interfaceLanguage: parsed.interfaceLanguage && parsed.interfaceLanguage in DICTIONARIES ? parsed.interfaceLanguage : prev.interfaceLanguage,
          voiceLanguage: parsed.voiceLanguage && parsed.voiceLanguage in DICTIONARIES ? parsed.voiceLanguage : prev.voiceLanguage,
          syncVoiceWithInterface: typeof parsed.syncVoiceWithInterface === "boolean" ? parsed.syncVoiceWithInterface : prev.syncVoiceWithInterface,
          autoDetectLanguage: typeof parsed.autoDetectLanguage === "boolean" ? parsed.autoDetectLanguage : prev.autoDetectLanguage,
          preferFemaleVoice: typeof parsed.preferFemaleVoice === "boolean" ? parsed.preferFemaleVoice : prev.preferFemaleVoice,
          speechRate: typeof parsed.speechRate === "number" ? parsed.speechRate : prev.speechRate,
        }));
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.lang = settings.interfaceLanguage;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings, hydrated]);

  const value = useMemo<I18nContextValue>(() => {
    const t = settings.interfaceLanguage === "en" ? en : deepMergeWithEnglish(DICTIONARIES[settings.interfaceLanguage]);
    const locale = LOCALE_BCP47[settings.interfaceLanguage];

    return {
      ...settings,
      t,
      bcp47: locale,
      setInterfaceLanguage: (lang) =>
        setSettings((prev) => ({
          ...prev,
          interfaceLanguage: lang,
          voiceLanguage: prev.syncVoiceWithInterface ? lang : prev.voiceLanguage,
        })),
      setVoiceLanguage: (lang) => setSettings((prev) => ({ ...prev, voiceLanguage: lang })),
      setSyncVoiceWithInterface: (sync) =>
        setSettings((prev) => ({
          ...prev,
          syncVoiceWithInterface: sync,
          voiceLanguage: sync ? prev.interfaceLanguage : prev.voiceLanguage,
        })),
      setAutoDetectLanguage: (auto) => setSettings((prev) => ({ ...prev, autoDetectLanguage: auto })),
      setPreferFemaleVoice: (prefer) => setSettings((prev) => ({ ...prev, preferFemaleVoice: prefer })),
      setSpeechRate: (rate) => setSettings((prev) => ({ ...prev, speechRate: rate })),
      resetSettings: () => setSettings(DEFAULT_SETTINGS),
      formatNumber: (n) => new Intl.NumberFormat(locale).format(n),
      formatCurrency: (amount) =>
        new Intl.NumberFormat(locale, { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount),
      formatDate: (isoDate) => {
        const d = new Date(isoDate);
        if (Number.isNaN(d.getTime())) return isoDate;
        return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" }).format(d);
      },
    };
  }, [settings]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
