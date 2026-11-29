import { createFileRoute } from "@tanstack/react-router";
import type { SupportedLanguage } from "@/lib/voice/types";

const AZURE_NEURAL_VOICES: Record<SupportedLanguage, { locale: string; voice: string; isFemale: boolean }> = {
  te: { locale: "te-IN", voice: "te-IN-ShrutiNeural", isFemale: true },
  hi: { locale: "hi-IN", voice: "hi-IN-SwaraNeural", isFemale: true },
  ta: { locale: "ta-IN", voice: "ta-IN-PallaviNeural", isFemale: true },
  kn: { locale: "kn-IN", voice: "kn-IN-SapnaNeural", isFemale: true },
  ml: { locale: "ml-IN", voice: "ml-IN-SobhanaNeural", isFemale: true },
  mr: { locale: "mr-IN", voice: "mr-IN-AarohiNeural", isFemale: true },
  en: { locale: "en-IN", voice: "en-IN-NeerjaNeural", isFemale: true },
};

const GOOGLE_NEURAL_VOICES: Record<SupportedLanguage, { languageCode: string; name: string; isFemale: boolean }> = {
  te: { languageCode: "te-IN", name: "te-IN-Standard-A", isFemale: true },
  hi: { languageCode: "hi-IN", name: "hi-IN-Neural2-A", isFemale: true },
  ta: { languageCode: "ta-IN", name: "ta-IN-Wavenet-A", isFemale: true },
  kn: { languageCode: "kn-IN", name: "kn-IN-Wavenet-A", isFemale: true },
  ml: { languageCode: "ml-IN", name: "ml-IN-Wavenet-A", isFemale: true },
  mr: { languageCode: "mr-IN", name: "mr-IN-Wavenet-A", isFemale: true },
  en: { languageCode: "en-IN", name: "en-IN-Neural2-A", isFemale: true },
};

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getConfiguredProvider(): "azure" | "google" | null {
  if (process.env["AZURE_SPEECH_KEY"] && process.env["AZURE_SPEECH_REGION"]) return "azure";
  if (process.env["GOOGLE_TTS_API_KEY"]) return "google";
  return null;
}

export const Route = createFileRoute("/api/tts")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const provider = getConfiguredProvider();
        return Response.json({
          neuralAvailable: provider !== null,
          provider: provider ?? "browser-fallback",
        });
      },
      POST: async ({ request }) => {
        const provider = getConfiguredProvider();
        if (!provider) {
          return Response.json(
            { available: false, reason: "NO_SERVER_TTS_CONFIGURED" },
            { status: 503, headers: { "Cache-Control": "no-store" } },
          );
        }

        let body: { text?: string; lang?: SupportedLanguage; rate?: number };
        try {
          body = (await request.json()) as { text?: string; lang?: SupportedLanguage; rate?: number };
        } catch {
          return Response.json({ error: "Invalid JSON body" }, { status: 400 });
        }

        const text = (body.text ?? "").trim();
        if (!text) {
          return Response.json({ error: "Missing text" }, { status: 400 });
        }
        const lang: SupportedLanguage = body.lang && body.lang in AZURE_NEURAL_VOICES ? body.lang : "en";
        const rate = Math.min(1.4, Math.max(0.65, Number(body.rate ?? 1.0)));

        try {
          if (provider === "azure") {
            const key = process.env["AZURE_SPEECH_KEY"]!;
            const region = process.env["AZURE_SPEECH_REGION"]!;
            const cfg = AZURE_NEURAL_VOICES[lang];
            const ratePct = `${Math.round((rate - 1) * 100)}%`;
            const ssml = `<speak version="1.0" xml:lang="${cfg.locale}"><voice name="${cfg.voice}"><prosody rate="${ratePct}">${escapeXml(text)}</prosody></voice></speak>`;

            const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
              method: "POST",
              headers: {
                "Ocp-Apim-Subscription-Key": key,
                "Content-Type": "application/ssml+xml",
                "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
              },
              body: ssml,
            });
            if (!res.ok) {
              return Response.json({ available: false, reason: "AZURE_TTS_ERROR" }, { status: 502 });
            }
            const audio = await res.arrayBuffer();
            return new Response(audio, {
              headers: {
                "Content-Type": "audio/mpeg",
                "X-TTS-Provider": "azure-neural",
                "X-TTS-Voice": cfg.voice,
                "Cache-Control": "no-store",
              },
            });
          }

          // Google Cloud TTS
          const apiKey = process.env["GOOGLE_TTS_API_KEY"]!;
          const cfg = GOOGLE_NEURAL_VOICES[lang];
          const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              input: { text },
              voice: { languageCode: cfg.languageCode, name: cfg.name },
              audioConfig: { audioEncoding: "MP3", speakingRate: rate },
            }),
          });
          if (!res.ok) {
            return Response.json({ available: false, reason: "GOOGLE_TTS_ERROR" }, { status: 502 });
          }
          const data = (await res.json()) as { audioContent?: string };
          if (!data.audioContent) {
            return Response.json({ available: false, reason: "EMPTY_AUDIO" }, { status: 502 });
          }
          const bytes = Uint8Array.from(atob(data.audioContent), (c) => c.charCodeAt(0));
          return new Response(bytes, {
            headers: {
              "Content-Type": "audio/mpeg",
              "X-TTS-Provider": "google-neural",
              "X-TTS-Voice": cfg.name,
              "Cache-Control": "no-store",
            },
          });
        } catch {
          return Response.json({ available: false, reason: "TTS_REQUEST_FAILED" }, { status: 502 });
        }
      },
    },
  },
});
