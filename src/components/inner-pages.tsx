import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Check, CircleHelp, Factory, Leaf, Package, Route, ShieldCheck, Store, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardCard, HowItWorks, ReverseMatching, TrackingCard } from "@/components/marketplace";
import { SiteFooter, SiteHeader } from "@/components/site-shell";
import { CapacityExplorer } from "@/components/capacity-explorer";
import { ListCapacityForm } from "@/components/list-capacity-form";
import { ShipmentPoster } from "@/components/shipment-poster";
import { DashboardView } from "@/components/dashboard-view";
import { ProfileView } from "@/components/profile-view";
import { SettingsView } from "@/components/settings-view";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function InnerLayout({ label, title, intro, children }: { label: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="border-b border-border bg-navy py-14 text-hero-foreground md:py-16">
          <div className="mx-auto max-w-[1320px] px-5 lg:px-10">
            <p className="eyebrow-rule text-xs font-bold uppercase text-primary">{label}</p>
            <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold leading-tight md:text-5xl">{title}</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-hero-foreground/75">{intro}</p>
          </div>
        </section>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

export function ShipPage() {
  const { t } = useI18n();
  return (
    <InnerLayout
      label={t.shipParcel.eyebrow}
      title={t.shipParcel.pageTitle}
      intro={t.shipParcel.pageIntro}
    >
      <section className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10">
        <ShipmentPoster />
      </section>
      <section className="bg-panel py-16">
        <div className="mx-auto grid max-w-[1320px] gap-5 px-5 md:grid-cols-3 lg:px-10">
          {[
            { icon: Route, title: "Share an existing route", text: "Match with vehicles already scheduled on corridors like Chittoor → Bengaluru." },
            { icon: ShieldCheck, title: "QR/OTP handover demo", text: "Preview pickup and delivery verification codes from the Operations Dashboard." },
            { icon: Package, title: "Transparent demo tracking", text: "Follow milestone progress from Booking confirmed to Delivered." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-lg border border-border bg-background p-6">
              <Icon className="text-primary" size={24} />
              <h2 className="mt-5 font-display text-lg font-bold">{title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </InnerLayout>
  );
}

export function CapacityPage() {
  const { t } = useI18n();
  return (
    <InnerLayout
      label={t.findCapacity.eyebrow}
      title={t.findCapacity.pageTitle}
      intro={t.findCapacity.pageIntro}
    >
      <section className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10">
        <CapacityExplorer />
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <TrackingCard />
          <DashboardCard />
        </div>
      </section>
    </InnerLayout>
  );
}

export function ListCapacityPage() {
  const { t } = useI18n();
  return (
    <InnerLayout
      label={t.listCapacity.eyebrow}
      title={t.listCapacity.pageTitle}
      intro={t.listCapacity.pageIntro}
    >
      <section className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10">
        <ListCapacityForm />
      </section>
    </InnerLayout>
  );
}

export function DashboardPage() {
  const { t } = useI18n();
  return (
    <InnerLayout
      label={t.dashboard.eyebrow}
      title={t.dashboard.pageTitle}
      intro={t.dashboard.pageIntro}
    >
      <section className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10">
        <DashboardView />
      </section>
    </InnerLayout>
  );
}

export function SettingsPage() {
  const { t } = useI18n();
  return (
    <InnerLayout
      label={t.settings.eyebrow}
      title={t.settings.pageTitle}
      intro={t.settings.pageIntro}
    >
      <section className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10">
        <SettingsView />
      </section>
    </InnerLayout>
  );
}

export function ProfilePage() {
  return (
    <InnerLayout
      label="Profile"
      title="Account, Business & Fleet Profile"
      intro="Create or update your customer, transporter, or business profile and manage registered demo vehicles."
    >
      <section className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10">
        <ProfileView />
      </section>
    </InnerLayout>
  );
}

export function ProcessPage() {
  return (
    <InnerLayout
      label="How it Works"
      title="One route. More possibilities."
      intro="From deterministic capacity matching to reverse-load discovery and QR/OTP handover, CapacityLink makes better use of every trip."
    >
      <HowItWorks />
      <ReverseMatching />
      <section className="mx-auto max-w-[1320px] px-5 py-16 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-5 border-b border-border pb-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold">Ready to explore a route?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Search available capacity or publish a transporter trip in demo mode.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link to="/list-capacity">List Vehicle Capacity</Link>
            </Button>
            <Button asChild>
              <Link to="/find-capacity">
                Find capacity <ArrowRight size={16} />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </InnerLayout>
  );
}

export function BusinessPage() {
  const segments = [
    { icon: Store, title: "SMEs & Retailers", copy: "Move 50–500 kg stock replenishments between tier-2 towns and metro hubs without paying for a full truck." },
    { icon: Package, title: "Wholesalers & Distributors", copy: "Consolidate recurring corridor dispatches on Chittoor–Bengaluru, Tirupati–Chennai, and Mumbai–Pune." },
    { icon: Factory, title: "Manufacturers", copy: "Ship spare parts and raw materials on scheduled return-leg vehicles with clear capacity and restriction matching." },
    { icon: Building2, title: "D2C Brands", copy: "Access flexible regional line-haul capacity for inventory transfers between warehouses and fulfillment centers." },
  ];

  return (
    <InnerLayout
      label="For Businesses"
      title="Flexible part-load logistics for growing Indian businesses."
      intro="Built for SMEs, wholesalers, manufacturers, and D2C brands that need reliable intercity capacity without full-truckload minimums."
    >
      <section className="mx-auto max-w-[1320px] px-5 py-14 lg:px-10">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {segments.map(({ icon: Icon, title, copy }) => (
            <div key={title} className="rounded-lg border border-border bg-card p-6 shadow-soft">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-sky-soft text-primary">
                <Icon size={20} />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold text-navy">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid items-center gap-10 md:grid-cols-[1fr_1fr]">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-navy">Why teams use shared capacity.</h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-muted-foreground">
              Whether you're dispatching regional orders or planning repeat corridor routes, CapacityLink connects your
              shipments with existing vehicle capacity and return-leg trips.
            </p>
            <div className="mt-6 space-y-3">
              {[
                "Deterministic matching on route, weight, volume, and cargo rules",
                "Reverse-load discovery to reduce empty return trips",
                "Demo QR/OTP handover and milestone tracking dashboard",
              ].map((item) => (
                <p key={item} className="flex items-center gap-3 text-sm font-semibold">
                  <Check size={17} className="text-success" />
                  {item}
                </p>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/ship-a-parcel">
                  Post a Shipment <ArrowRight size={16} />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/dashboard">Open Dashboard</Link>
              </Button>
            </div>
          </div>
          <DashboardCard />
        </div>
      </section>
    </InnerLayout>
  );
}

export function PricingPage() {
  return (
    <InnerLayout
      label="Pricing"
      title="Clear routes. Clear expectations."
      intro="This prototype uses indicative example rates to show how shared capacity could be compared. No real purchases or payments are active."
    >
      <section className="mx-auto max-w-[1320px] px-5 py-16 lg:px-10">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { route: "Chittoor → Bengaluru", rate: "₹10–12", kind: "Truck / Mini Truck · Pilot Corridor" },
            { route: "Bengaluru → Chittoor", rate: "₹8–9", kind: "Return-Load Corridor · Demo" },
            { route: "Tirupati → Chennai", rate: "₹13", kind: "Pickup Van · Demo Listing" },
          ].map((item) => (
            <div key={item.route} className="rounded-lg border border-border bg-background p-6 shadow-soft">
              <Truck size={25} className="text-primary" />
              <p className="mt-5 font-display text-base font-bold text-navy">{item.route}</p>
              <p className="mt-2 text-sm text-muted-foreground">{item.kind}</p>
              <div className="mt-6 border-t border-border pt-5">
                <span className="font-display text-3xl font-extrabold text-navy">{item.rate}</span>
                <span className="text-sm text-muted-foreground"> / kg indicative</span>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Rates are illustrative demo values only and are not commercial quotes or binding offers.
        </p>
      </section>
    </InnerLayout>
  );
}

export function AboutPage() {
  return (
    <InnerLayout
      label="About CapacityLink"
      title="Less empty space. More opportunity."
      intro="CapacityLink is a logistics marketplace prototype built around a simple belief: a vehicle already on the road should make the most of its journey."
    >
      <section className="mx-auto grid max-w-[1320px] gap-12 px-5 py-16 md:grid-cols-[1fr_1fr] lg:px-10">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-navy">Smarter Logistics for a Greener India.</h2>
          <p className="mt-5 text-sm leading-7 text-muted-foreground">
            Across regional corridors like Chittoor–Bengaluru, trucks, mini-trucks, and cargo vans frequently travel
            with unused space—or return empty after completing a delivery.
          </p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            CapacityLink demonstrates how deterministic part-load matching, reverse-load discovery, and QR/OTP handover
            verification can connect shippers and transporters in a transparent digital workflow.
          </p>
          <Button asChild className="mt-7">
            <Link to="/how-it-works">
              See how it works <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3 self-start">
          {[
            { icon: Truck, title: "Fuller journeys" },
            { icon: Package, title: "Smarter shipping" },
            { icon: Leaf, title: "Lighter footprint" },
            { icon: CircleHelp, title: "Deterministic matching" },
          ].map(({ icon: Icon, title }) => (
            <div key={title} className="rounded-lg border border-border bg-panel p-5">
              <Icon className="text-primary" size={24} />
              <p className="mt-8 font-display text-sm font-bold">{title}</p>
            </div>
          ))}
        </div>
      </section>
    </InnerLayout>
  );
}
