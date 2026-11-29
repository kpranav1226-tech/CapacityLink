import { createFileRoute } from "@tanstack/react-router";
import { Benefits, FinalCTA, Hero, HowItWorks, MarketplacePreview, ReverseMatching } from "@/components/marketplace";
import { SiteFooter, SiteHeader } from "@/components/site-shell";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "CapacityLink | Smarter Shared Transport Capacity" },
    { name: "description", content: "CapacityLink connects shipments with unused space on existing vehicle routes. Explore an illustrative logistics marketplace prototype." },
    { property: "og:title", content: "CapacityLink | Smarter Shared Transport Capacity" },
    { property: "og:description", content: "Ship smarter. Earn more. No empty trips. Explore the CapacityLink logistics marketplace prototype." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});
function Index() { return <><SiteHeader /><main><Hero /><Benefits /><HowItWorks /><ReverseMatching /><MarketplacePreview /><FinalCTA /></main><SiteFooter /></>; }
