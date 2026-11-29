import type { SupportedLanguage } from "./types";

const ROUTE_CONNECTOR: Record<SupportedLanguage, string> = {
  en: " to ",
  te: " నుంచి ",
  hi: " से ",
  ta: " இலிருந்து ",
  kn: " ನಿಂದ ",
  ml: " മുതൽ ",
  mr: " ते ",
};

const CITY_PRONUNCIATION_TE: Record<string, string> = {
  Chittoor: "చిత్తూరు",
  Bengaluru: "బెంగళూరు",
  Bangalore: "బెంగళూరు",
  Tirupati: "తిరుపతి",
  Chennai: "చెన్నై",
  Hyderabad: "హైదరాబాద్",
  Vijayawada: "విజయవాడ",
  Visakhapatnam: "విశాఖపట్నం",
  Guntur: "గుంటూరు",
  Anantapur: "అనంతపురం",
  Mumbai: "ముంబై",
  Pune: "పుణె",
  Delhi: "ఢిల్లీ",
};

/**
 * Converts assistant display text into natural, concise spoken text for TTS.
 * Strips markdown, decorative symbols, and internal IDs (unless requested),
 * formats currency/units/routes naturally, and adds clean sentence pauses.
 */
export function prepareSpeechText(
  rawText: string,
  lang: SupportedLanguage,
  options: { includeIds?: boolean; maxLength?: number } = {},
): string {
  let text = rawText.trim();
  if (!text) return "";

  // 1. Strip markdown & decorative UI symbols
  text = text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[•\-–—]\s+/gm, "")
    .replace(/[·|]/g, ", ");

  // 2. Remove internal technical IDs unless the user explicitly asked for IDs
  if (!options.includeIds) {
    text = text
      .replace(/\bCL-(?:DEMO|BK|SHP)-\d+(?:-\d+)?\b/gi, "")
      .replace(/\b(?:USR|SHP)-DEMO-\d+\b/gi, "")
      .replace(/\(\s*\)/g, "");
  }

  // 3. Natural route arrow pronunciation ("A → B")
  if (lang === "te") {
    text = text.replace(/([A-Za-z\u0C00-\u0C7F]+)\s*→\s*([A-Za-z\u0C00-\u0C7F]+)/g, "$1 నుంచి $2 కు");
    for (const [enCity, teCity] of Object.entries(CITY_PRONUNCIATION_TE)) {
      text = text.replace(new RegExp(`\\b${enCity}\\b`, "g"), teCity);
    }
  } else if (lang === "hi") {
    text = text.replace(/([^\s→]+)\s*→\s*([^\s→.,]+)/g, "$1 से $2 तक");
  } else {
    text = text.replace(/\s*→\s*/g, ROUTE_CONNECTOR[lang]);
  }

  // 4. Natural currency & unit pronunciation
  text = text.replace(/₹\s?([\d,]+)\s*\/\s*kg/gi, (_, amt: string) => {
    const clean = amt.replace(/,/g, "");
    if (lang === "te") return `కిలోకు ${clean} రూపాయలు`;
    if (lang === "hi") return `${clean} रुपये प्रति किलो`;
    return `${clean} rupees per kg`;
  });

  text = text.replace(/₹\s?([\d,]+)/g, (_, amt: string) => {
    const clean = amt.replace(/,/g, "");
    if (lang === "te") return `${clean} రూపాయలు`;
    if (lang === "hi") return `${clean} रुपये`;
    return `${clean} rupees`;
  });

  text = text.replace(/(\d+(?:\.\d+)?)\s*kg\b/gi, (_, n: string) => {
    if (lang === "te") return `${n} కిలోలు`;
    if (lang === "hi") return `${n} किलो`;
    if (lang === "ta") return `${n} கிலோ`;
    if (lang === "kn") return `${n} ಕೆಜಿ`;
    if (lang === "ml") return `${n} കിലോ`;
    if (lang === "mr") return `${n} किलो`;
    return `${n} kg`;
  });

  text = text.replace(/(\d+(?:\.\d+)?)\s*m[³3]\b/gi, (_, n: string) => {
    if (lang === "te") return `${n} క్యూబిక్ మీటర్లు`;
    if (lang === "hi") return `${n} क्यूबिक मीटर`;
    return `${n} cubic meters`;
  });

  text = text.replace(/(\d+)\s*%/g, (_, n: string) => {
    if (lang === "te") return `${n} శాతం`;
    if (lang === "hi") return `${n} प्रतिशत`;
    return `${n} percent`;
  });

  // 5. Common English logistics terms into natural spoken Telugu when speaking Telugu
  if (lang === "te") {
    text = text
      .replace(/\bCapacity\s*Link\b/gi, "కెపాసిటీ లింక్")
      .replace(/\bDemo\b/gi, "డెమో");
  }

  // 6. Collapse whitespace and keep speech concise with clean pauses
  text = text
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/\s{2,}/g, " ")
    .replace(/,\s*,+/g, ",")
    .replace(/\.\s*\.+/g, ".")
    .trim();

  const maxLen = options.maxLength ?? 340;
  if (text.length > maxLen) {
    const cut = text.slice(0, maxLen);
    const lastStop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("।"), cut.lastIndexOf("?"));
    text = lastStop > 80 ? cut.slice(0, lastStop + 1) : `${cut.trim()}...`;
  }

  return text;
}
