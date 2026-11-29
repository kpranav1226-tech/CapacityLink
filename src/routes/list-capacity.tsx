import { createFileRoute } from "@tanstack/react-router";
import { ListCapacityPage } from "@/components/inner-pages";

export const Route = createFileRoute("/list-capacity")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "List Vehicle Capacity | CapacityLink" },
      { name: "description", content: "Publish unused cargo space on an existing vehicle route in the CapacityLink demo marketplace." },
    ],
  }),
  component: ListCapacityPage,
});
