import { createFileRoute } from "@tanstack/react-router";
import { VoiceEvalDashboard } from "@/components/voice-eval-dashboard";

export const Route = createFileRoute("/voice-eval")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Voice Assistant Evaluation | CapacityLink" },
      {
        name: "description",
        content: "Internal 1,000-question multilingual route-availability evaluation dashboard for CapacityLink.",
      },
    ],
  }),
  component: VoiceEvalDashboard,
});
