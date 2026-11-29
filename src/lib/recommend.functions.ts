import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const input = z.object({
  from: z.string().min(1).max(100),
  to: z.string().min(1).max(100),
  weightKg: z.number().positive().max(100000),
  volumeM3: z.number().positive().max(1000),
  date: z.string().max(20),
});

export type Recommendation = { id: string; score: number; reason: string };

export const recommendVehicles = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data }): Promise<{ ok: true; summary: string; picks: Recommendation[] } | { ok: false; error: string }> => {
    const { getRecommendations } = await import("./recommend.server");
    return getRecommendations(data);
  });
