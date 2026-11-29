import { createFileRoute } from "@tanstack/react-router";
import { ShipPage } from "@/components/inner-pages";

export const Route = createFileRoute("/ship-a-parcel")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Ship a Parcel | CapacityLink" },
    { name: "description", content: "Explore shared transport space for your shipment with CapacityLink’s illustrative shipment search." },
    { property: "og:title", content: "Ship a Parcel | CapacityLink" },
    { property: "og:description", content: "Explore shared transport space for your shipment with CapacityLink’s illustrative shipment search." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ShipPage,
});
