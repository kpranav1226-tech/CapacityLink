import { createFileRoute } from "@tanstack/react-router";
import { BusinessPage } from "@/components/inner-pages";

export const Route = createFileRoute("/for-businesses")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "For Businesses | CapacityLink" },
    { name: "description", content: "Explore flexible shared-capacity shipping and vehicle utilization for businesses." },
    { property: "og:title", content: "For Businesses | CapacityLink" },
    { property: "og:description", content: "Explore flexible shared-capacity shipping and vehicle utilization for businesses." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: BusinessPage,
});
