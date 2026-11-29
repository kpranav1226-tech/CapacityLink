import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/inner-pages";

export const Route = createFileRoute("/profile")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Profile & Fleet | CapacityLink" },
      { name: "description", content: "Manage your CapacityLink demo account, business profile, vehicles, and preferred routes." },
    ],
  }),
  component: ProfilePage,
});
