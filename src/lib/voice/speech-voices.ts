import { LANGUAGE_LABELS, type SupportedLanguage } from "./types";

export type VoiceSelectionInfo = {
  voice: SpeechSynthesisVoice | null;
  isFemale: boolean;
  voiceName: string;
  exactLanguageMatch: boolean;
  note?: string;
};

const FEMALE_MARKERS =
  /\b(female|woman|heera|kalpana|priya|shruti|vani|swara|pallavi|sapna|sobhana|kanya|neerja|ananya|kavya|aditi|raveena|kajal|aria|jenny|samantha|victoria|zira|hazel|susan|linda|catherine|lekha|veena)\b/i;

const MALE_MARKERS =
  /\b(male|man|ravi|hemant|prabhat|madhur|mohan|surya|david|mark|george|daniel|alex|fred|rishi)\b/i;

function scoreVoice(v: SpeechSynthesisVoice, targetLang: SupportedLanguage): number {
  const bcp47 = LANGUAGE_LABELS[targetLang].bcp47.toLowerCase();
  const shortCode = targetLang.toLowerCase();
  const vLang = v.lang.toLowerCase();
  const vName = v.name.toLowerCase();

  let score = 0;

  // Language match
  if (vLang === bcp47) score += 100;
  else if (vLang.startsWith(shortCode)) score += 80;
  else if (vLang.startsWith("en-in")) score += 35;
  else if (vLang.startsWith("en")) score += 20;
  else return -1;

  // Prefer natural / neural / Google / Microsoft Online voices over robotic defaults
  if (/natural|neural|online/i.test(vName)) score += 40;
  else if (/google/i.test(vName)) score += 30;

  // Strongly prefer female voices
  if (FEMALE_MARKERS.test(vName)) score += 45;
  else if (MALE_MARKERS.test(vName)) score -= 40;

  return score;
}

/**
 * Selects the most natural-sounding female voice for the target language
 * from the browser's SpeechSynthesis voices without falsely claiming female
 * status when the provider does not expose or supply one.
 */
export function selectBestFemaleVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: SupportedLanguage,
): VoiceSelectionInfo {
  if (!voices || voices.length === 0) {
    return {
      voice: null,
      isFemale: false,
      voiceName: "System default (no voice list exposed)",
      exactLanguageMatch: false,
      note: "Browser did not expose SpeechSynthesis voices; using system default.",
    };
  }

  const shortCode = targetLang.toLowerCase();
  const scored = voices
    .map((voice) => ({ voice, score: scoreVoice(voice, targetLang) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score);

  const best = scored[0]?.voice ?? voices[0] ?? null;
  if (!best) {
    return {
      voice: null,
      isFemale: false,
      voiceName: "Unavailable",
      exactLanguageMatch: false,
      note: "No compatible voice available in this browser.",
    };
  }

  const exactLanguageMatch = best.lang.toLowerCase().startsWith(shortCode);
  const isFemale = FEMALE_MARKERS.test(best.name);
  const isKnownMale = MALE_MARKERS.test(best.name);

  let note: string | undefined;
  if (!exactLanguageMatch) {
    note = `No dedicated ${LANGUAGE_LABELS[targetLang].name} voice installed in this browser; using closest voice (${best.name}).`;
  } else if (isKnownMale) {
    note = `Only a male voice (${best.name}) is installed for ${LANGUAGE_LABELS[targetLang].name} in this browser.`;
  } else if (!isFemale) {
    note = `Selected ${best.name} (${best.lang}); browser does not report gender metadata for this voice.`;
  }

  return {
    voice: best,
    isFemale,
    voiceName: `${best.name} (${best.lang})`,
    exactLanguageMatch,
    ...(note ? { note } : {}),
  };
}
