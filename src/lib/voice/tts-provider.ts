import { prepareSpeechText } from "./speech-processor";
import { selectBestFemaleVoice } from "./speech-voices";
import { LANGUAGE_LABELS, type SupportedLanguage } from "./types";

export type TtsProviderKind = "server-neural" | "browser-speech-synthesis" | "unavailable";

export type TtsPlaybackInfo = {
  provider: TtsProviderKind;
  voiceName: string;
  isFemale: boolean;
  exactLanguageMatch: boolean;
  note?: string;
};

export type SpeakRequest = {
  text: string;
  lang: SupportedLanguage;
  rate: number;
  preferFemale: boolean;
  includeIds?: boolean;
  onStart?: (info: TtsPlaybackInfo) => void;
  onEnd?: () => void;
  onError?: () => void;
};

let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let serverTtsAvailableCache: boolean | null = null;

export async function fetchServerTtsStatus(): Promise<{ neuralAvailable: boolean; provider: string }> {
  try {
    const res = await fetch("/api/tts", { method: "GET" });
    if (!res.ok) return { neuralAvailable: false, provider: "browser-fallback" };
    const data = (await res.json()) as { neuralAvailable?: boolean; provider?: string };
    serverTtsAvailableCache = Boolean(data.neuralAvailable);
    return {
      neuralAvailable: Boolean(data.neuralAvailable),
      provider: data.provider ?? "browser-fallback",
    };
  } catch {
    return { neuralAvailable: false, provider: "browser-fallback" };
  }
}

export function stopTtsPlayback(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowserSynthesis(
  spokenText: string,
  req: SpeakRequest,
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    req.onError?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(spokenText);
  const voices = window.speechSynthesis.getVoices();
  const chosen = selectBestFemaleVoice(voices, req.lang);

  if (req.preferFemale && chosen.voice) {
    utterance.voice = chosen.voice;
  } else if (chosen.voice && chosen.exactLanguageMatch) {
    utterance.voice = chosen.voice;
  }

  utterance.lang = LANGUAGE_LABELS[req.lang].bcp47;
  utterance.rate = req.rate;
  utterance.pitch = req.preferFemale && chosen.isFemale ? 1.04 : 1.0;

  const info: TtsPlaybackInfo = {
    provider: "browser-speech-synthesis",
    voiceName: chosen.voiceName,
    isFemale: chosen.isFemale,
    exactLanguageMatch: chosen.exactLanguageMatch,
    ...(chosen.note ? { note: chosen.note } : {}),
  };

  utterance.onstart = () => req.onStart?.(info);
  utterance.onend = () => req.onEnd?.();
  utterance.onerror = () => req.onError?.();

  window.speechSynthesis.speak(utterance);
}

/**
 * Modular TTS orchestrator:
 * 1. Processes raw assistant text into natural spoken text for the target language.
 * 2. Attempts Server Neural TTS (/api/tts) when configured via server env vars.
 * 3. Falls back cleanly to Browser SpeechSynthesis with best female/native voice selection.
 */
export async function speakWithProvider(req: SpeakRequest): Promise<void> {
  stopTtsPlayback();
  const spokenText = prepareSpeechText(req.text, req.lang, { includeIds: Boolean(req.includeIds) });
  if (!spokenText) {
    req.onEnd?.();
    return;
  }

  // Try server neural TTS unless we already know no server credentials are configured
  if (serverTtsAvailableCache !== false) {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: spokenText, lang: req.lang, rate: req.rate }),
      });

      if (res.ok) {
        serverTtsAvailableCache = true;
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        activeObjectUrl = url;
        const audio = new Audio(url);
        audio.playbackRate = 1.0;
        activeAudio = audio;

        const providerHeader = res.headers.get("X-TTS-Provider") ?? "neural-tts";
        const voiceHeader = res.headers.get("X-TTS-Voice") ?? `${LANGUAGE_LABELS[req.lang].bcp47} Neural`;

        audio.onplay = () => {
          req.onStart?.({
            provider: "server-neural",
            voiceName: `${voiceHeader} (${providerHeader})`,
            isFemale: true,
            exactLanguageMatch: true,
          });
        };
        audio.onended = () => {
          stopTtsPlayback();
          req.onEnd?.();
        };
        audio.onerror = () => {
          stopTtsPlayback();
          speakWithBrowserSynthesis(spokenText, req);
        };
        await audio.play();
        return;
      }

      if (res.status === 503) {
        serverTtsAvailableCache = false;
      }
    } catch {
      // Fall through to browser SpeechSynthesis
    }
  }

  speakWithBrowserSynthesis(spokenText, req);
}
