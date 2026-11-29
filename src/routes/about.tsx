import { createFileRoute } from "@tanstack/react-router";
import { AboutPage } from "@/components/inner-pages";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "About CapacityLink | Smarter Logistics" },
    { name: "description", content: "Learn about CapacityLink’s vision for fuller journeys and fewer empty trips." },
    { property: "og:title", content: "About CapacityLink | Smarter Logistics" },
    { property: "og:description", content: "Learn about CapacityLink’s vision for fuller journeys and fewer empty trips." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AboutPage,
});
