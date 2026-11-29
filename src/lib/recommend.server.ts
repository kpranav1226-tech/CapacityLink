import { createOpenAI } from "@ai-sdk/openai";
import { streamText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { listings } from "./listings";
import { matchCapacity } from "./matching";

const schema = z.object({
  summary: z.string(),
  picks: z.array(z.object({ id: z.string(), score: z.number(), reason: z.string() })),
});

type Shipment = { from: string; to: string; weightKg: number; volumeM3: number; date: string };

export async function getRecommendations(s: Shipment) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) {
    const matches = matchCapacity(
      {
        from: s.from,
        to: s.to,
        date: s.date,
        cargoCategory: "General Parcels",
        weightKg: s.weightKg,
        volumeM3: s.volumeM3,
      },
      listings,
    );
    return {
      ok: true as const,
      summary:
        matches.length > 0
          ? `Found ${matches.length} deterministic route match${matches.length === 1 ? "" : "es"} for ${s.from} → ${s.to} (no external AI key required).`
          : `No demo vehicles currently match ${s.from} → ${s.to} for ${s.weightKg} kg / ${s.volumeM3} m³.`,
      picks: matches.slice(0, 3).map((m) => ({
        id: m.listing.id,
        score: m.score,
        reason: `${m.reasons[0]}. Est. ₹${m.estimatedCostInr.toLocaleString("en-IN")} (${m.listing.type}).`,
      })),
    };
  }
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
  });
  try {
    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      system:
        "You are a logistics matching assistant for CapacityLink, a shared-capacity freight marketplace in South India. Recommend up to 3 vehicle listings for the shipment, best first. Only use listing ids provided. A listing is suitable only if remaining capacity and volume fit the parcel; prefer matching origin/destination (nearby cities on the same corridor are acceptable, explain detours), dates close to the preferred date, and lower rates. score is 0-100. Each reason is one short sentence (under 25 words) mentioning fit, timing and cost estimate in ₹ (rate × weight). summary is one sentence. If nothing fits, return an empty picks list and explain in summary.",
      prompt: `Shipment: ${JSON.stringify(s)}\nListings: ${JSON.stringify(listings)}`,
      output: Output.object({ schema }),
      providerOptions: {
        openai: { forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", store: false, include: ["reasoning.encrypted_content"] },
      },
    });
    let out: z.infer<typeof schema>;
    try {
      out = await result.output;
    } catch (e) {
      if (NoObjectGeneratedError.isInstance(e) && e.text) out = schema.parse(JSON.parse(e.text));
      else throw e;
    }
    const ids = new Set(listings.map((l) => l.id));
    const picks = out.picks.filter((p) => ids.has(p.id)).slice(0, 3).map((p) => ({ ...p, score: Math.max(0, Math.min(100, Math.round(p.score))) }));
    return { ok: true as const, summary: out.summary, picks };
  } catch (e: unknown) {
    const status = (e as { statusCode?: number })?.statusCode;
    console.error("recommend error", status, e);
    if (status === 429) return { ok: false as const, error: "Too many requests right now. Please try again in a moment." };
    if (status === 402) return { ok: false as const, error: "AI credits have run out for this workspace. Add credits to continue." };
    if (status === 403) return { ok: false as const, error: "AI access is currently blocked for this workspace." };
    return { ok: false as const, error: "Couldn't get recommendations. Please try again." };
  }
}
