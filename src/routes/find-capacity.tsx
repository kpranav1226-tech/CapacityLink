import { createFileRoute } from "@tanstack/react-router";
import { CapacityPage } from "@/components/inner-pages";

export const Route = createFileRoute("/find-capacity")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Find Capacity | CapacityLink" },
    { name: "description", content: "Browse illustrative vehicle listings and available transport capacity on South Indian routes." },
    { property: "og:title", content: "Find Capacity | CapacityLink" },
    { property: "og:description", content: "Browse illustrative vehicle listings and available transport capacity on South Indian routes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CapacityPage,
});
