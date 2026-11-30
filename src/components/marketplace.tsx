import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowLeftRight, ArrowRight, Box, CalendarDays, CheckCircle2, ChevronRight, Gauge, Leaf, MapPin, Navigation, Package, Route, Search, ShieldCheck, Sparkles, Truck, Weight, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import heroImage from "@/assets/capacitylink-highway.jpg";
import { useDemoStore } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { matchCapacity } from "@/lib/matching";

export const vehicles = [
  { from: "Chittoor", to: "Bengaluru", when: "Today, 7 PM", weight: "1,000 kg", volume: "4.0 m³", price: "₹12/kg", type: "Truck", icon: Truck },
  { from: "Vijayawada", to: "Bengaluru", when: "Tomorrow, 9 AM", weight: "800 kg", volume: "3.2 m³", price: "₹11/kg", type: "Mini truck", icon: Truck },
  { from: "Tirupati", to: "Chennai", when: "Today, 5 PM", weight: "500 kg", volume: "2.5 m³", price: "₹13/kg", type: "Van", icon: Truck },
];

export function BookingCard({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const { vehicles } = useDemoStore();
  const [mode, setMode] = useState<"shipment" | "load">("shipment");
  const [from, setFrom] = useState("Chittoor");
  const [to, setTo] = useState("Bengaluru");
  const [weight, setWeight] = useState("200");
  const [volume, setVolume] = useState("0.8");
  const [date, setDate] = useState("2026-11-30");
  const [submitted, setSubmitted] = useState(false);
  const swap = () => { setFrom(to); setTo(from); setSubmitted(false); };
  const quickMatches = useMemo(() => {
    if (!submitted) return [];
    return matchCapacity(
      {
        from: mode === "shipment" ? from : to,
        to: mode === "shipment" ? to : from,
        date,
        cargoCategory: "General Parcels",
        weightKg: Math.max(1, Number(weight) || 1),
        volumeM3: Math.max(0.1, Number(volume) || 0.1),
      },
      vehicles,
    );
  }, [submitted, mode, from, to, date, weight, volume, vehicles]);
  return <div className={`rounded-lg border border-border bg-card shadow-panel ${compact ? "p-5 md:p-7" : "p-5 md:p-7 lg:p-8"}`}>
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
      <div className="flex w-full flex-wrap gap-1 rounded-md bg-muted p-1 sm:inline-flex sm:w-auto" role="tablist" aria-label="Booking mode">
        <Button role="tab" aria-selected={mode === "shipment"} type="button" variant={mode === "shipment" ? "default" : "ghost"} className="h-9 flex-1 px-3 text-xs font-bold sm:flex-initial sm:px-5 sm:text-sm" onClick={() => { setMode("shipment"); setSubmitted(false); }}><Package size={15} /> {t.bookingCard.bookShipment}</Button>
        <Button role="tab" aria-selected={mode === "load"} type="button" variant={mode === "load" ? "default" : "ghost"} className="h-9 flex-1 px-3 text-xs font-bold sm:flex-initial sm:px-5 sm:text-sm" onClick={() => { setMode("load"); setSubmitted(false); }}><Truck size={15} /> {t.bookingCard.findReturnLoad} <span className="hidden sm:inline">{t.bookingCard.transporterTag}</span></Button>
      </div>
      <span className="hidden text-xs font-semibold text-muted-foreground lg:inline-flex lg:items-center lg:gap-1.5"><Zap size={14} className="text-primary" /> {t.bookingCard.pilotCorridor}</span>
    </div>
    <form onSubmit={e => { e.preventDefault(); setSubmitted(true); }} className="pt-5">
      <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1.15fr)_32px_minmax(0,1.15fr)_minmax(0,.6fr)_minmax(0,.6fr)_minmax(0,.88fr)]">
        <Field label={t.bookingCard.from} icon={<MapPin size={17} />}><Input value={from} onChange={e => setFrom(e.target.value)} required aria-label={t.bookingCard.from} /></Field>
        <Button type="button" variant="outline" size="icon" aria-label="Swap origin and destination" title="Swap origin and destination" className="mb-1 h-10 w-10 justify-self-center rounded-full" onClick={swap}><ArrowLeftRight size={16} /></Button>
        <Field label={t.bookingCard.to} icon={<MapPin size={17} />}><Input value={to} onChange={e => setTo(e.target.value)} required aria-label={t.bookingCard.to} /></Field>
        <Field label={t.bookingCard.weight} icon={<Weight size={17} />}><div className="relative"><Input value={weight} onChange={e => setWeight(e.target.value)} type="number" min="1" required aria-label="Weight in kilograms" className="pr-9" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">kg</span></div></Field>
        <Field label={t.bookingCard.volume} icon={<Box size={17} />}><div className="relative"><Input value={volume} onChange={e => setVolume(e.target.value)} type="number" min="0.1" step="0.1" required aria-label="Volume in cubic metres" className="pr-9" /><span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">m³</span></div></Field>
        <Field label={t.bookingCard.date} icon={<CalendarDays size={17} />}><Input value={date} onChange={e => setDate(e.target.value)} type="date" required aria-label={t.bookingCard.date} className="min-w-0 px-2 text-xs" /></Field>
      </div>
      <div className="mt-5 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted-foreground"><span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} className="text-success" /> {t.bookingCard.demoProfiles}</span><span className="inline-flex items-center gap-1.5"><Navigation size={15} className="text-success" /> {t.bookingCard.demoTracking}</span><span className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-success" /> {t.bookingCard.deterministicMatching}</span></div>
        <Button size="hero" className="w-full shrink-0 sm:w-auto" type="submit">{mode === "shipment" ? t.bookingCard.findVehicles : t.bookingCard.findReturnLoads}<ArrowRight size={16} /></Button>
      </div>
      {submitted && <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-sky-soft px-4 py-3 text-sm text-foreground"><div className="flex items-start gap-2"><Search size={17} className="mt-0.5 shrink-0 text-primary" /><span>Found <strong>{quickMatches.length}</strong> deterministic match{quickMatches.length === 1 ? "" : "es"} for {mode === "shipment" ? `${from} → ${to}` : `${to} → ${from} (return)`} ({weight} kg).</span></div><Link to="/find-capacity" className="font-bold text-primary underline underline-offset-2">{t.bookingCard.openFullMatcher}</Link></div>}
    </form>
  </div>;
}
function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) { return <label className="block min-w-0"><span className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">{icon}{label}</span>{children}</label>; }

export function Hero() {
  const { t } = useI18n();
  return <><section className="hero-scene min-h-[585px] text-hero-foreground md:min-h-[570px]"><img src={heroImage} width={1920} height={1024} alt="Cargo truck travelling on a South Indian highway at dusk" className="hero-image" /><div className="mx-auto flex min-h-[585px] max-w-[1320px] items-center px-5 pb-24 pt-16 md:min-h-[570px] md:pb-32 lg:px-10"><div className="relative z-10 max-w-[680px]"><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-hero-foreground/25 bg-hero-foreground/10 px-3 py-1.5 text-[11px] font-bold uppercase text-hero-foreground/90 backdrop-blur-sm"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> {t.hero.badge}</div><h1 className="max-w-[680px] font-display text-[39px] font-extrabold leading-[1.16] sm:text-5xl lg:text-[58px]">{t.hero.titleBefore}<span className="text-primary">{t.hero.titleHighlight}</span></h1><p className="mt-6 max-w-[580px] text-[15px] leading-7 text-hero-foreground/85 sm:text-base">{t.hero.subtitle}</p><div className="mt-8 flex flex-wrap gap-3"><Button asChild variant="hero" size="hero"><Link to="/find-capacity">{t.hero.ctaFind} <ArrowRight size={17} /></Link></Button><Button asChild variant="heroOutline" size="hero"><Link to="/list-capacity">{t.hero.ctaList} <ChevronRight size={17} /></Link></Button></div></div></div><div className="float-gentle absolute bottom-[94px] right-[7%] hidden rounded-md border border-hero-foreground/20 bg-navy/85 px-4 py-3 shadow-panel backdrop-blur-md lg:block"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-full border-[5px] border-primary text-xs font-bold">60%</div><div><p className="text-sm font-bold">{t.hero.loadedLabel}</p><p className="text-xs text-hero-foreground/70">{t.hero.availableLabel}</p></div></div></div></section><div className="relative z-20 mx-auto -mt-[80px] max-w-[1320px] px-5 lg:px-10"><BookingCard /></div></>;
}

const benefits = [{ icon: Route, title: "Lower Shipping Costs", copy: "Share space on journeys already in motion (illustrative)." }, { icon: Gauge, title: "Higher Vehicle Utilization", copy: "Put available capacity to better use (illustrative)." }, { icon: Leaf, title: "Reduced Emissions", copy: "Fewer empty return trips can mean fewer wasted kilometres. Impact not yet measured." }, { icon: ShieldCheck, title: "Transporter Profiles (Demo)", copy: "Demo transporter profiles with reliability scores. Real verification is planned." }, { icon: Navigation, title: "Simulated Tracking", copy: "Follow a demo shipment from pickup to delivery. Live GPS tracking is planned." }, { icon: CheckCircle2, title: "Built for Clarity", copy: "Transparent match scores and clear booking steps. Payments and insurance are planned." }];
export function Benefits() {
  const { t } = useI18n();
  const benefitItems = [
    { icon: Route, title: t.sections.benefit1Title, copy: t.sections.benefit1Copy },
    { icon: Gauge, title: t.sections.benefit2Title, copy: t.sections.benefit2Copy },
    { icon: Leaf, title: t.sections.benefit3Title, copy: t.sections.benefit3Copy },
    { icon: ShieldCheck, title: t.sections.benefit4Title, copy: t.sections.benefit4Copy },
    { icon: Navigation, title: t.sections.benefit5Title, copy: t.sections.benefit5Copy },
    { icon: CheckCircle2, title: t.sections.benefit6Title, copy: t.sections.benefit6Copy },
  ];
  return <section className="border-b border-border bg-background py-20"><div className="mx-auto max-w-[1320px] px-5 lg:px-10"><div className="mb-9 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="eyebrow-rule text-xs font-bold uppercase text-primary">{t.sections.whyEyebrow}</p><h2 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-[34px]">{t.sections.whyTitle}</h2></div><p className="max-w-sm text-sm leading-6 text-muted-foreground">{t.sections.whySubtitle}</p></div><div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3 lg:grid-cols-6">{benefitItems.map(({ icon: Icon, title, copy }) => <div key={title} className="group min-h-[185px] bg-background p-5 transition-colors hover:bg-sky-soft"><div className="mb-5 flex h-10 w-10 items-center justify-center rounded-md bg-sky-soft text-primary group-hover:bg-background"><Icon size={20} strokeWidth={1.9} /></div><h3 className="font-display text-sm font-bold text-navy">{title}</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">{copy}</p></div>)}</div></div></section>;
}
export function HowItWorks() {
  const { t } = useI18n();
  const stepItems = [
    { icon: Package, title: t.sections.step1Title, copy: t.sections.step1Copy },
    { icon: Sparkles, title: t.sections.step2Title, copy: t.sections.step2Copy },
    { icon: CheckCircle2, title: t.sections.step3Title, copy: t.sections.step3Copy },
    { icon: Navigation, title: t.sections.step4Title, copy: t.sections.step4Copy },
  ];
  return <section className="bg-panel py-20"><div className="mx-auto max-w-[1320px] px-5 lg:px-10"><div className="text-center"><p className="text-xs font-bold uppercase text-primary">{t.sections.howEyebrow}</p><h2 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-[34px]">{t.sections.howTitle}</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">{t.sections.howSubtitle}</p></div><div className="mt-12 grid gap-7 md:grid-cols-4">{stepItems.map(({ icon: Icon, title, copy }, i) => <div key={title} className="relative text-center md:text-left"><div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-lg border border-border bg-background text-primary shadow-soft md:mx-0"><Icon size={27} strokeWidth={1.7} /></div>{i < 3 && <div className="absolute left-[72px] top-8 hidden h-px w-[calc(100%-60px)] border-t border-dashed border-line md:block" />}<span className="text-xs font-extrabold text-primary">0{i + 1}</span><h3 className="mt-2 font-display text-base font-bold text-navy">{title}</h3><p className="mt-2 max-w-[250px] text-sm leading-6 text-muted-foreground max-md:mx-auto">{copy}</p></div>)}</div></div></section>;
}

export function ReverseMatching() {
  const { t } = useI18n();
  return <section className="overflow-hidden bg-navy py-20 text-hero-foreground"><div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 lg:grid-cols-[.8fr_1.2fr] lg:gap-20 lg:px-10"><div><span className="inline-flex items-center gap-2 rounded-full bg-primary/20 px-3 py-1.5 text-xs font-bold text-hero-foreground"><Sparkles size={14} /> {t.sections.reverseBadge}</span><h2 className="mt-5 font-display text-3xl font-extrabold leading-tight sm:text-[38px]">{t.sections.reverseTitle}</h2><p className="mt-5 max-w-md text-sm leading-7 text-hero-foreground/70">{t.sections.reverseBody}</p><Button asChild variant="hero" size="hero" className="mt-7"><Link to="/how-it-works">{t.sections.reverseCta} <ArrowRight size={16} /></Link></Button></div><div className="grid gap-3 sm:grid-cols-[1fr_36px_1fr_36px_1fr] sm:items-center"><JourneyCard icon={<Truck size={21} />} eyebrow={t.sections.outboundTag} title="Chittoor → Bengaluru" caption={t.sections.mainLoad} tone="blue" /><ArrowRight className="mx-auto hidden text-hero-foreground/40 sm:block" size={23} /><JourneyCard icon={<ArrowDown size={21} />} eyebrow={t.sections.atDestination} title={t.sections.deliveredInBlr} caption={t.sections.emptyReturn} tone="neutral" /><ArrowRight className="mx-auto hidden text-hero-foreground/40 sm:block" size={23} /><JourneyCard icon={<Package size={21} />} eyebrow={t.sections.smarterReturn} title="Bengaluru → Chittoor" caption={t.sections.returnLoadFound} tone="green" /></div></div></section>;
}
function JourneyCard({ icon, eyebrow, title, caption, tone }: { icon: React.ReactNode; eyebrow: string; title: string; caption: string; tone: "blue" | "neutral" | "green" }) { return <div className="min-h-[176px] rounded-lg border border-hero-foreground/15 bg-hero-foreground/10 p-4 backdrop-blur-sm"><div className={`mb-5 flex h-10 w-10 items-center justify-center rounded-md ${tone === "green" ? "bg-success text-hero-foreground" : tone === "blue" ? "bg-primary text-hero-foreground" : "bg-hero-foreground/15 text-hero-foreground"}`}>{icon}</div><span className="text-[10px] font-bold text-hero-foreground/55">{eyebrow}</span><p className="mt-1 font-display text-sm font-bold leading-5">{title}</p><p className={`mt-2 text-xs ${tone === "green" ? "text-success-soft" : "text-hero-foreground/65"}`}>{caption}</p></div>; }

export function VehiclesCard() {
  const { t, formatCurrency } = useI18n();
  const { vehicles } = useDemoStore();
  const [selected, setSelected] = useState<string | null>(null);
  const topVehicles = vehicles.slice(0, 4);
  return <div id="available-vehicles" className="rounded-lg border border-border bg-card p-5 shadow-soft md:p-6"><div className="mb-4 flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-md bg-sky-soft text-primary"><Truck size={18} /></span><h3 className="font-display text-[17px] font-bold text-navy">{t.sections.vehiclesCardTitle}</h3></div><p className="mt-2 text-xs text-muted-foreground">{t.sections.vehiclesCardSub}</p></div><Link to="/find-capacity" aria-label={t.sections.searchAndBook} className="shrink-0 rounded-md p-2 text-primary hover:bg-sky-soft"><ArrowRight size={18} /></Link></div><div className="space-y-2">{topVehicles.map((v) => <div key={v.id} className={`rounded-md border transition-colors ${selected === v.id ? "border-primary bg-sky-soft" : "border-border hover:bg-panel"}`}><Button variant="ghost" onClick={() => setSelected(selected === v.id ? null : v.id)} className="h-auto w-full justify-between gap-3 whitespace-normal px-3 py-3 text-left hover:bg-transparent"><div className="min-w-0"><div className="flex items-center gap-1.5 text-xs font-bold text-navy sm:text-sm"><span className="truncate">{v.from}</span><ArrowRight size={13} className="shrink-0 text-primary" /><span className="truncate">{v.to}</span></div><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium text-muted-foreground"><span>{v.date} · {v.when}</span><span>{v.capacityKg} kg</span><span>{v.volumeM3} m³</span></div></div><div className="shrink-0 text-right"><span className="text-sm font-extrabold text-primary">{formatCurrency(v.illustrativePriceInr)}</span><p className="text-[10px] text-muted-foreground">{v.type}</p></div></Button>{selected === v.id && <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2.5 text-xs text-muted-foreground"><span>{v.transporter} · {v.vehicleNumber}</span><Link to="/find-capacity" className="font-bold text-primary hover:underline">{t.findCapacity.bookCapacity} →</Link></div>}</div>)}</div><Link to="/find-capacity" className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">{t.sections.searchAndBook} <ArrowRight size={14} /></Link></div>;
}

export function TrackingCard() {
  const { t } = useI18n();
  return <div className="overflow-hidden rounded-lg border border-border bg-card shadow-soft"><div className="flex items-start justify-between px-5 py-5 md:px-6"><div><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-md bg-sky-soft text-primary"><Navigation size={18} /></span><h3 className="font-display text-[17px] font-bold text-navy">{t.sections.trackingCardTitle}</h3></div><p className="mt-2 text-xs text-muted-foreground">{t.sections.trackingCardSub}</p></div><span className="rounded-full bg-success-soft px-2.5 py-1 text-[10px] font-bold text-success">{t.sections.inTransitDemo}</span></div><div className="map-grid relative h-[245px] overflow-hidden bg-sky-soft"><svg className="absolute inset-0 h-full w-full" viewBox="0 0 480 245" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path className="map-road" d="M-20 32 C120 30 149 110 260 86 S390 65 510 126"/><path className="map-road" d="M20 220 C100 160 170 176 255 124 S370 118 510 22"/><path className="map-road" d="M68 -15 C102 50 126 102 110 260"/><path className="map-road" d="M330 -15 C290 42 337 133 316 260"/><path className="map-road" d="M432 -15 C395 78 448 124 410 260"/><path d="M153 164 Q185 148 215 133 T302 74" fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" className="route-dash"/><circle cx="153" cy="164" r="7" fill="var(--background)" stroke="var(--primary)" strokeWidth="3"/><circle cx="302" cy="74" r="7" fill="var(--background)" stroke="var(--primary)" strokeWidth="3"/><circle cx="218" cy="128" r="15" fill="var(--primary)"/><path d="M210 128h16m-13-5v10m9-10v10" stroke="var(--primary-foreground)" strokeWidth="1.8"/></svg><span className="absolute left-[14%] top-[70%] rounded bg-background px-2 py-1 text-[11px] font-bold text-navy shadow-soft">Chittoor</span><span className="absolute left-[60%] top-[18%] rounded bg-background px-2 py-1 text-[11px] font-bold text-navy shadow-soft">Bengaluru</span><span className="absolute right-3 bottom-3 rounded bg-background/90 px-2 py-1 text-[10px] text-muted-foreground">South India · schematic view</span></div><div className="flex items-center justify-between gap-2 px-5 py-4 text-xs md:px-6"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-success"/><span className="font-bold text-navy">Chittoor → Bengaluru</span></div><Link to="/dashboard" className="font-bold text-primary hover:underline">{t.sections.openTrackerOtp} →</Link></div></div>;
}

export function DashboardCard() {
  const { t } = useI18n();
  const { vehicles, bookings, shipments } = useDemoStore();
  return <div className="rounded-lg border border-border bg-card p-5 shadow-soft md:p-6"><div className="mb-5 flex items-center justify-between gap-2"><div><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-md bg-sky-soft text-primary"><Gauge size={18} /></span><h3 className="font-display text-[17px] font-bold text-navy">{t.sections.dashCardTitle}</h3></div><p className="mt-2 text-xs text-muted-foreground">{t.sections.dashCardSub}</p></div><span className="rounded-md bg-muted px-2 py-1 text-[10px] font-bold text-muted-foreground">DEMO</span></div><div className="flex items-center gap-3 rounded-md bg-panel p-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-sm font-bold text-hero-foreground">KR</div><div><p className="font-display text-sm font-bold text-navy">K Raghupathi Demo</p><p className="flex items-center gap-1 text-[11px] text-success"><ShieldCheck size={12} /> {t.bookingCard.pilotCorridor}</p></div></div><div className="mt-4 grid grid-cols-3 gap-2">{[{ label: t.sections.tripsLabel, value: `${vehicles.length}`, color: "text-primary", bg: "bg-sky-soft" }, { label: t.sections.bookingsLabel, value: `${bookings.length}`, color: "text-success", bg: "bg-success-soft" }, { label: t.sections.shipmentsLabel, value: `${shipments.length}`, color: "text-amber", bg: "bg-amber-soft" }].map(s => <div key={s.label} className={`min-w-0 rounded-md p-3 ${s.bg}`}><p className="text-[10px] font-semibold text-muted-foreground">{s.label}</p><p className={`mt-1 text-[11px] font-extrabold sm:text-xs ${s.color}`}>{s.value}</p></div>)}</div><div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs"><span className="text-muted-foreground">{t.sections.qrReturnLoads}</span><Link to="/dashboard" className="flex items-center gap-1 font-bold text-primary hover:underline">{t.sections.openDashboard} <ArrowRight size={12} /></Link></div></div>;
}

export function MarketplacePreview() {
  const { t } = useI18n();
  return <section className="bg-background py-20"><div className="mx-auto max-w-[1320px] px-5 lg:px-10"><div className="mb-9 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="eyebrow-rule text-xs font-bold uppercase text-primary">{t.sections.previewEyebrow}</p><h2 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-[34px]">{t.sections.previewTitle}</h2><p className="mt-3 text-sm text-muted-foreground">{t.sections.previewSubtitle}</p></div><Button asChild variant="outline" className="w-fit"><Link to="/find-capacity">{t.sections.exploreCapacity} <ArrowRight size={15}/></Link></Button></div><div className="grid gap-5 lg:grid-cols-3"><VehiclesCard /><TrackingCard /><DashboardCard /></div></div></section>;
}
export function FinalCTA() {
  const { t } = useI18n();
  return <section className="border-t border-border bg-sky-soft py-16"><div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center lg:px-10"><div><h2 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">{t.sections.finalCtaTitle}</h2><p className="mt-2 text-sm text-muted-foreground">{t.sections.finalCtaSub}</p></div><Button asChild size="hero"><Link to="/ship-a-parcel">{t.sections.finalCtaBtn} <ArrowRight size={16} /></Link></Button></div></section>;
}
