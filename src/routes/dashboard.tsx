import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/components/inner-pages";

export const Route = createFileRoute("/dashboard")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Operations Dashboard | CapacityLink" },
      { name: "description", content: "View demo shipments, available capacity, reverse-load matches, tracking timelines, and QR/OTP handovers." },
    ],
  }),
  component: DashboardPage,
});
