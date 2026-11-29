import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/inner-pages";

export const Route = createFileRoute("/settings")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Settings — Language & Voice | CapacityLink" },
      { name: "description", content: "Manage interface language and female voice assistant preferences in CapacityLink." },
    ],
  }),
  component: SettingsPage,
});
