import { createFileRoute } from "@tanstack/react-router";
import { ProcessPage } from "@/components/inner-pages";

export const Route = createFileRoute("/how-it-works")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "How It Works | CapacityLink" },
    { name: "description", content: "See how CapacityLink matches shipments with available space and return loads on existing journeys." },
    { property: "og:title", content: "How It Works | CapacityLink" },
    { property: "og:description", content: "See how CapacityLink matches shipments with available space and return loads on existing journeys." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ProcessPage,
});
