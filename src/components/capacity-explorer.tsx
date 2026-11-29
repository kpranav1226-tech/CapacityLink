import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  ArrowRight,
  Box,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Info,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  Weight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { CARGO_CATEGORIES, INDIAN_CITIES, type BookingRecord, type CargoCategory, type Listing, type VehicleCategory } from "@/lib/listings";
import { matchCapacity, type MatchResult } from "@/lib/matching";
import { useDemoStore } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function CapacityExplorer({
  defaultFrom = "Chittoor",
  defaultTo = "Bengaluru",
  defaultDate = "2026-11-30",
}: {
  defaultFrom?: string;
  defaultTo?: string;
  defaultDate?: string;
}) {
  const { t, formatCurrency, formatNumber } = useI18n();
  const { vehicles, createBooking } = useDemoStore();

  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [date, setDate] = useState(defaultDate);
  const [cargoCategory, setCargoCategory] = useState<CargoCategory>("FMCG & Retail");
  const [weightKg, setWeightKg] = useState("250");
  const [volumeM3, setVolumeM3] = useState("1.0");
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<VehicleCategory | "All">("All");
  const [compatFilter, setCompatFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"score" | "price" | "capacity">("score");
  const [showAllRoutes, setShowAllRoutes] = useState(true);

  const [detailTarget, setDetailTarget] = useState<Listing | null>(null);
  const [bookingTarget, setBookingTarget] = useState<MatchResult | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const parsedWeight = Math.max(1, Number(weightKg) || 1);
  const parsedVolume = Math.max(0.1, Number(volumeM3) || 0.1);

  const matches = useMemo(() => {
    let base: MatchResult[];
    if (showAllRoutes) {
      base = vehicles
        .filter((v) => v.capacityKg >= parsedWeight && v.volumeM3 >= parsedVolume)
        .filter((v) => categoryFilter === "All" || v.vehicleCategory === categoryFilter)
        .filter((v) => compatFilter === "All" || v.cargoCompatibility.some((c) => c.toLowerCase().includes(compatFilter.toLowerCase())))
        .map<MatchResult>((listing) => ({
          listing,
          score: listing.reliabilityScore,
          estimatedCostInr: listing.illustrativePriceInr,
          routeMatchType: "Exact Route",
          reasons: [
            `Demo route: ${listing.from}, ${listing.fromState} → ${listing.to}, ${listing.toState}`,
            `Available: ${listing.capacityKg} kg (${listing.availablePct}% of ${listing.totalCapacityKg} kg)`,
            `Compatible: ${listing.cargoCompatibility.join(", ")}`,
          ],
        }));
    } else {
      base = matchCapacity(
        {
          from,
          to,
          date,
          cargoCategory,
          weightKg: parsedWeight,
          volumeM3: parsedVolume,
          specialRequirements,
          ...(categoryFilter !== "All" ? { vehicleCategory: categoryFilter } : {}),
        },
        vehicles,
      ).filter((m) => compatFilter === "All" || m.listing.cargoCompatibility.some((c) => c.toLowerCase().includes(compatFilter.toLowerCase())));
    }

    if (sortBy === "price") {
      return [...base].sort((a, b) => a.listing.illustrativePriceInr - b.listing.illustrativePriceInr);
    }
    if (sortBy === "capacity") {
      return [...base].sort((a, b) => b.listing.capacityKg - a.listing.capacityKg);
    }
    return base;
  }, [vehicles, from, to, date, cargoCategory, parsedWeight, parsedVolume, specialRequirements, categoryFilter, compatFilter, sortBy, showAllRoutes]);

  const swap = () => {
    setFrom(to);
    setTo(from);
    setShowAllRoutes(false);
  };

  const handleConfirmBooking = (listing: Listing) => {
    const created = createBooking({
      listing,
      cargoCategory,
      weightKg: parsedWeight,
      volumeM3: parsedVolume,
    });
    setBookingTarget(null);
    setConfirmedBooking(created);
  };

  return (
    <div className="space-y-8">
      <div className="rounded-lg border border-border bg-card p-5 shadow-panel md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">{t.findCapacity.cardEyebrow}</p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-navy">
              {t.findCapacity.cardTitle}
            </h2>
          </div>
          <span className="rounded-full bg-sky-soft px-3 py-1 text-xs font-semibold text-primary">
            {t.findCapacity.badge}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setShowAllRoutes(false);
          }}
          className="mt-5 space-y-4"
        >
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_40px_1fr_1fr]">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
                <MapPin size={14} /> {t.findCapacity.pickup}
              </span>
              <Input
                list="capacitylink-cities"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setShowAllRoutes(false);
                }}
                placeholder="e.g. Chittoor"
                required
              />
            </label>

            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Swap pickup and destination"
              onClick={swap}
              className="h-10 w-10 justify-self-center rounded-full"
            >
              <ArrowLeftRight size={15} />
            </Button>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
                <MapPin size={14} /> {t.findCapacity.destination}
              </span>
              <Input
                list="capacitylink-cities"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setShowAllRoutes(false);
                }}
                placeholder="e.g. Bengaluru"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
                <CalendarDays size={14} /> {t.findCapacity.pickupDate}
              </span>
              <Input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setShowAllRoutes(false);
                }}
                required
              />
            </label>
          </div>

          <datalist id="capacitylink-cities">
            {INDIAN_CITIES.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
                <Package size={14} /> {t.findCapacity.cargoType}
              </span>
              <select
                value={cargoCategory}
                onChange={(e) => setCargoCategory(e.target.value as CargoCategory)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {CARGO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
                <Weight size={14} /> {t.findCapacity.weightKg}
              </span>
              <Input
                type="number"
                min={1}
                max={10000}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
                <Box size={14} /> {t.findCapacity.volumeM3}
              </span>
              <Input
                type="number"
                min={0.1}
                max={50}
                step={0.1}
                value={volumeM3}
                onChange={(e) => setVolumeM3(e.target.value)}
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
                <Info size={14} /> {t.findCapacity.specialReq}
              </span>
              <Input
                value={specialRequirements}
                onChange={(e) => setSpecialRequirements(e.target.value)}
                placeholder="e.g. Dry, refrigerated, fragile"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase text-muted-foreground">{t.findCapacity.vehicleCategory}</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as VehicleCategory | "All")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="All">{t.findCapacity.allCategories}</option>
                <option value="Mini Truck">Mini Truck</option>
                <option value="Pickup">Pickup</option>
                <option value="Light/Medium Truck">Light/Medium Truck</option>
                <option value="Heavy Truck">Heavy Truck</option>
                <option value="Refrigerated">Refrigerated</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase text-muted-foreground">{t.findCapacity.cargoCompatibility}</span>
              <select
                value={compatFilter}
                onChange={(e) => setCompatFilter(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="All">{t.findCapacity.allCargo}</option>
                <option value="Agricultural">Agricultural / Produce</option>
                <option value="Textile">Textile Goods</option>
                <option value="Temperature">Refrigerated / Food</option>
                <option value="Industrial">Industrial / Machinery</option>
                <option value="Retail">Retail / Cartons</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase text-muted-foreground">{t.findCapacity.sortResults}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "score" | "price" | "capacity")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="score">{t.findCapacity.bestMatch}</option>
                <option value="price">{t.findCapacity.lowestPrice}</option>
                <option value="capacity">{t.findCapacity.highestCapacity}</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>{t.findCapacity.quickCorridors}</span>
              {(
                [
                  ["Chittoor", "Bengaluru"],
                  ["Bengaluru", "Chittoor"],
                  ["Tirupati", "Chennai"],
                  ["Mumbai", "Pune"],
                ] as const
              ).map(([cFrom, cTo]) => (
                <button
                  key={`${cFrom}-${cTo}`}
                  type="button"
                  onClick={() => {
                    setFrom(cFrom);
                    setTo(cTo);
                    setShowAllRoutes(false);
                  }}
                  className="rounded-full border border-border bg-panel px-2.5 py-1 font-semibold text-navy hover:border-primary hover:text-primary"
                >
                  {cFrom} → {cTo}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAllRoutes((prev) => !prev)}
              >
                {showAllRoutes ? t.findCapacity.filterByRoute : t.findCapacity.browseAll}
              </Button>
              <Button type="submit">
                <Search size={15} /> {t.findCapacity.searchMatches}
              </Button>
            </div>
          </div>
        </form>
      </div>

      {confirmedBooking && (
        <div
          role="status"
          className="flex flex-col justify-between gap-4 rounded-lg border border-success bg-success-soft p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-success" size={22} />
            <div>
              <p className="font-display text-base font-bold text-navy">
                Demo Booking Confirmed · Reference {confirmedBooking.reference}
              </p>
              <p className="mt-1 text-sm text-foreground/80">
                Reserved {confirmedBooking.weightKg} kg on {confirmedBooking.transporter} ({confirmedBooking.from} →{" "}
                {confirmedBooking.to}). Demo Pickup OTP:{" "}
                <strong className="font-mono">{confirmedBooking.pickupOtp}</strong>
              </p>
            </div>
          </div>
          <Button asChild className="shrink-0">
            <Link to="/dashboard">
              View in Dashboard & Track <ArrowRight size={15} />
            </Link>
          </Button>
        </div>
      )}

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-navy">
            {formatNumber(matches.length)} {t.findCapacity.matchesFound}
          </h3>
          <p className="text-xs text-muted-foreground">
            Sorted by deterministic match score (route, capacity fit, schedule, reliability).
          </p>
        </div>

        {matches.length === 0 ? (
          <div className="rounded-lg border border-border bg-panel p-8 text-center">
            <Truck className="mx-auto text-muted-foreground" size={32} />
            <p className="mt-3 font-display text-base font-bold text-navy">
              No vehicles match {from} → {to} for {parsedWeight} kg / {parsedVolume} m³
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Vehicles that cannot carry your weight, volume, or cargo category are excluded. Try adjusting the date,
              lowering weight, or browsing all available corridors.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Button variant="outline" onClick={() => setShowAllRoutes(true)}>
                Show All Compatible Vehicles
              </Button>
              <Button asChild>
                <Link to="/list-capacity">List a Vehicle Trip</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4">
            {matches.map((match) => {
              const { listing } = match;
              return (
                <div
                  key={listing.id}
                  className="rounded-lg border border-border bg-card p-5 shadow-soft transition-colors hover:border-primary/50"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-amber-soft px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber">
                          DEMO DATA
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                          <Sparkles size={12} /> {match.score}% Match
                        </span>
                        <span className="rounded-full bg-sky-soft px-2.5 py-0.5 text-xs font-semibold text-navy">
                          {listing.vehicleCategory}
                        </span>
                        <span className="text-xs font-semibold text-muted-foreground">{listing.id}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 font-display text-lg font-extrabold text-navy">
                        <span>{listing.from}, {listing.fromState}</span>
                        <ArrowRight size={16} className="text-primary" />
                        <span>{listing.to}, {listing.toState}</span>
                        <span className="text-sm font-semibold text-muted-foreground">
                          · {listing.vehicleName} ({listing.transporter})
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Weight size={13} /> {listing.capacityKg} kg free ({listing.availablePct}% of {listing.totalCapacityKg} kg)
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 size={13} /> {listing.estimatedDuration}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Package size={13} /> {listing.cargoCompatibility.join(", ")}
                        </span>
                      </div>

                      <ul className="mt-2 grid gap-1 text-xs text-foreground/80 sm:grid-cols-2">
                        {match.reasons.map((r) => (
                          <li key={r} className="flex items-start gap-1.5">
                            <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-success" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>

                      {listing.restrictions.length > 0 && (
                        <p className="text-[11px] text-muted-foreground">
                          Cargo restrictions: {listing.restrictions.join(" · ")}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-border pt-4 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      <div className="text-left lg:text-right">
                        <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                          {t.findCapacity.estTitle}
                        </p>
                        <p className="font-display text-2xl font-extrabold text-navy">
                          {formatCurrency(listing.illustrativePriceInr)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {listing.status} · Demo
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setDetailTarget(listing)}>
                          {t.findCapacity.detailsBtn}
                        </Button>
                        <Button size="sm" onClick={() => setBookingTarget(match)}>
                          {t.findCapacity.bookCapacity} <ArrowRight size={15} />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={detailTarget !== null} onOpenChange={(open) => { if (!open) setDetailTarget(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              {detailTarget?.id} · {detailTarget?.vehicleName}
            </DialogTitle>
            <DialogDescription>
              DEMO DATA listing — illustrative capacity, pricing, and schedule only.
            </DialogDescription>
          </DialogHeader>
          {detailTarget && (
            <div className="space-y-3 text-xs">
              <div className="rounded-md border border-border bg-panel p-4 space-y-1.5">
                <p><strong>Route:</strong> {detailTarget.from}, {detailTarget.fromState} → {detailTarget.to}, {detailTarget.toState} ({detailTarget.region} India)</p>
                <p><strong>Demo Owner:</strong> {detailTarget.transporter} (Not a verified carrier)</p>
                <p><strong>Category:</strong> {detailTarget.vehicleCategory} ({detailTarget.type})</p>
                <p><strong>Capacity:</strong> {detailTarget.capacityKg} kg available ({detailTarget.availablePct}% of {detailTarget.totalCapacityKg} kg total)</p>
                <p><strong>Departure:</strong> {detailTarget.date} at {detailTarget.when} · Est. Duration: {detailTarget.estimatedDuration}</p>
                <p><strong>Cargo Compatibility:</strong> {detailTarget.cargoCompatibility.join(", ")}</p>
                <p><strong>Illustrative Price:</strong> {formatCurrency(detailTarget.illustrativePriceInr)} (Demo estimate)</p>
                <p><strong>Status:</strong> {detailTarget.status}</p>
              </div>
              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setDetailTarget(null)}>Close</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={bookingTarget !== null} onOpenChange={(open) => { if (!open) setBookingTarget(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Confirm Demo Booking</DialogTitle>
            <DialogDescription>
              Review the shipment and transporter details below. This creates a demo booking in your local session—no
              real payment or dispatch occurs.
            </DialogDescription>
          </DialogHeader>
          {bookingTarget && (
            <div className="space-y-4">
              <div className="rounded-md border border-border bg-panel p-4 text-sm">
                <div className="flex justify-between font-bold text-navy">
                  <span>
                    {bookingTarget.listing.from} → {bookingTarget.listing.to}
                  </span>
                  <span className="text-primary">{bookingTarget.score}% Match</span>
                </div>
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <p>
                    Transporter: <strong className="text-foreground">{bookingTarget.listing.transporter}</strong> (
                    {bookingTarget.listing.type} · {bookingTarget.listing.vehicleNumber})
                  </p>
                  <p>
                    Departure: <strong className="text-foreground">{bookingTarget.listing.date} at {bookingTarget.listing.when}</strong>
                  </p>
                  <p>
                    Shipment: <strong className="text-foreground">{parsedWeight} kg · {parsedVolume} m³ · {cargoCategory}</strong>
                  </p>
                  <p>
                    Demo Contact: <strong className="text-foreground">{bookingTarget.listing.contactPhone}</strong>
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">Illustrative Demo Total</span>
                  <span className="font-display text-lg font-extrabold text-navy">
                    ₹{bookingTarget.estimatedCostInr.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setBookingTarget(null)}>
                  Cancel
                </Button>
                <Button onClick={() => handleConfirmBooking(bookingTarget.listing)}>
                  Confirm Demo Booking
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
