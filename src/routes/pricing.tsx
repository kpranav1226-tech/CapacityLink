import { createFileRoute } from "@tanstack/react-router";
import { PricingPage } from "@/components/inner-pages";

export const Route = createFileRoute("/pricing")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Pricing Examples | CapacityLink" },
    { name: "description", content: "View indicative example shipping rates for sample CapacityLink routes. No live quotes or bookings." },
    { property: "og:title", content: "Pricing Examples | CapacityLink" },
    { property: "og:description", content: "View indicative example shipping rates for sample CapacityLink routes. No live quotes or bookings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PricingPage,
});
