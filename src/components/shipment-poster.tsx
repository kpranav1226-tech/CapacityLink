import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Package, Sparkles, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CARGO_CATEGORIES, INDIAN_CITIES, type BookingRecord, type CargoCategory, type ShipmentRequest } from "@/lib/listings";
import { matchCapacity, type MatchResult } from "@/lib/matching";
import { useDemoStore } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function ShipmentPoster() {
  const { t } = useI18n();
  const { vehicles, addShipment, requestBookingServer } = useDemoStore();

  const [from, setFrom] = useState("Chittoor");
  const [to, setTo] = useState("Bengaluru");
  const [date, setDate] = useState("2026-11-30");
  const [deliveryDeadline, setDeliveryDeadline] = useState("2026-12-01");
  const [cargoCategory, setCargoCategory] = useState<CargoCategory>("FMCG & Retail");
  const [weightKg, setWeightKg] = useState("180");
  const [volumeM3, setVolumeM3] = useState("0.7");
  const [dimensions, setDimensions] = useState("120 x 80 x 70 cm");
  const [fragility, setFragility] = useState<"Standard" | "Fragile" | "High-value">("Standard");
  const [budgetInr, setBudgetInr] = useState("2500");
  const [description, setDescription] = useState("8 cartons of packaged retail goods");
  const [handlingRequirements, setHandlingRequirements] = useState("Keep dry, standard loading");
  const [contactName, setContactName] = useState("Shipper Contact (Demo)");
  const [contactPhone, setContactPhone] = useState("+91 98490 00111");

  const [reviewMode, setReviewMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [postedShipment, setPostedShipment] = useState<ShipmentRequest | null>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [booked, setBooked] = useState<BookingRecord | null>(null);

  const validateAndReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const w = Number(weightKg);
    const v = Number(volumeM3);
    const b = Number(budgetInr);

    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      setError("Pickup and destination must be different cities.");
      return;
    }
    if (w <= 0 || v <= 0 || b <= 0) {
      setError("Weight, volume, and budget must be positive numbers.");
      return;
    }
    setReviewMode(true);
  };

  const confirmAndSubmit = () => {
    setError(null);
    setBooked(null);
    const w = Number(weightKg);
    const v = Number(volumeM3);
    const b = Number(budgetInr);

    const shipment = addShipment({
      from: from.trim(),
      to: to.trim(),
      date,
      deliveryDeadline,
      cargoCategory,
      weightKg: w,
      volumeM3: v,
      dimensions: dimensions.trim(),
      fragility,
      description: description.trim(),
      budgetInr: b,
      handlingRequirements: handlingRequirements.trim(),
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
    });

    const found = matchCapacity(
      {
        from: shipment.from,
        to: shipment.to,
        date: shipment.date,
        cargoCategory: shipment.cargoCategory,
        weightKg: shipment.weightKg,
        volumeM3: shipment.volumeM3,
        specialRequirements: shipment.handlingRequirements,
      },
      vehicles,
    );

    setReviewMode(false);
    setPostedShipment(shipment);
    setMatches(found);
  };

  return (
    <div className="space-y-8">
      <div className="rounded-lg border border-border bg-card p-6 shadow-panel md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-sky-soft text-primary">
              <Package size={19} />
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold text-navy">Post a Shipment & Auto-Match</h2>
              <p className="text-xs text-muted-foreground">
                Create a shipment request and immediately search compatible capacity using deterministic matching.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-sky-soft px-3 py-1 text-xs font-semibold text-primary">
            Demo Shipper Flow
          </span>
        </div>

        <form onSubmit={validateAndReview} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Pickup City</span>
              <Input list="ship-cities" value={from} onChange={(e) => setFrom(e.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Destination City</span>
              <Input list="ship-cities" value={to} onChange={(e) => setTo(e.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Pickup Date</span>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Cargo Category</span>
              <select
                value={cargoCategory}
                onChange={(e) => setCargoCategory(e.target.value as CargoCategory)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {CARGO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <datalist id="ship-cities">
            {INDIAN_CITIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Weight (kg)</span>
              <Input type="number" min={1} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Volume (m³)</span>
              <Input
                type="number"
                min={0.1}
                step={0.1}
                value={volumeM3}
                onChange={(e) => setVolumeM3(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Target Budget (₹)
              </span>
              <Input type="number" min={100} value={budgetInr} onChange={(e) => setBudgetInr(e.target.value)} required />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Delivery Deadline</span>
              <Input type="date" value={deliveryDeadline} onChange={(e) => setDeliveryDeadline(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Dimensions</span>
              <Input value={dimensions} onChange={(e) => setDimensions(e.target.value)} placeholder="e.g. 120x80x70 cm" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Fragility</span>
              <select
                value={fragility}
                onChange={(e) => setFragility(e.target.value as "Standard" | "Fragile" | "High-value")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="Standard">Standard</option>
                <option value="Fragile">Fragile</option>
                <option value="High-value">High-value</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Contact Phone</span>
              <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} required />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Cargo Description
              </span>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Handling Requirements
              </span>
              <Input value={handlingRequirements} onChange={(e) => setHandlingRequirements(e.target.value)} />
            </label>
          </div>

          {error && (
            <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
              {error}
            </p>
          )}

          {reviewMode ? (
            <div className="rounded-md border border-primary/40 bg-sky-soft p-4 space-y-3">
              <p className="font-display text-sm font-bold text-navy">Review Shipment Before Submitting</p>
              <p className="text-xs text-foreground/80">
                Route: <strong>{from} → {to}</strong> · Pickup: <strong>{date}</strong> (Deadline: {deliveryDeadline}) ·
                Cargo: <strong>{cargoCategory}</strong> ({weightKg} kg, {volumeM3} m³, {fragility}) · Budget: <strong>₹{budgetInr}</strong>
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setReviewMode(false)}>
                  Edit Details
                </Button>
                <Button type="button" size="sm" onClick={confirmAndSubmit}>
                  Confirm &amp; Save Shipment <ArrowRight size={15} />
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Saves shipment to the shared marketplace backend and runs constraint-first vehicle matching.
              </p>
              <Button type="submit" size="hero">
                Review &amp; {t.shipParcel.postBtn} <ArrowRight size={16} />
              </Button>
            </div>
          )}
        </form>
      </div>

      {postedShipment && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-sky-soft p-4">
            <div>
              <p className="font-display text-base font-bold text-navy">
                Shipment Posted ({postedShipment.id}): {postedShipment.from} → {postedShipment.to} ·{" "}
                {postedShipment.weightKg} kg
              </p>
              <p className="text-xs text-muted-foreground">
                Found {matches.length} compatible vehicle{matches.length === 1 ? "" : "s"} within your route and capacity
                requirements.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/dashboard">Open Dashboard</Link>
            </Button>
          </div>

          {booked && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success bg-success-soft p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-navy">
                <CheckCircle2 className="text-success" size={18} />
                Booking request {booked.reference} sent to {booked.transporter} (Status: {booked.bookingState ?? booked.status}).
              </div>
              <Button asChild size="sm">
                <Link to="/dashboard">Track &amp; Verify</Link>
              </Button>
            </div>
          )}

          {matches.length === 0 ? (
            <div className="rounded-lg border border-border bg-panel p-6 text-center text-sm text-muted-foreground">
              <Truck className="mx-auto mb-2 text-muted-foreground" size={26} />
              No demo vehicles currently fit {postedShipment.weightKg} kg / {postedShipment.volumeM3} m³ on{" "}
              {postedShipment.from} → {postedShipment.to}. Try adjusting parameters or{" "}
              <Link to="/list-capacity" className="font-semibold text-primary underline">
                listing a vehicle trip
              </Link>
              .
            </div>
          ) : (
            <div className="grid gap-3">
              {matches.map((m) => (
                <div
                  key={m.listing.id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5 shadow-soft sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                        <Sparkles size={12} /> {m.score}% Match
                      </span>
                      <span className="text-xs font-semibold text-navy">
                        {m.listing.from} → {m.listing.to}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {m.listing.transporter} ({m.listing.type})
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{m.reasons.join(" · ")}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-display text-lg font-extrabold text-navy">
                        ₹{m.estimatedCostInr.toLocaleString("en-IN")}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {m.estimatedCostInr <= postedShipment.budgetInr ? "Within budget" : "Above target budget"}
                      </p>
                    </div>
                    <Button
                      onClick={async () => {
                        const res = await requestBookingServer({
                          listing: m.listing,
                          shipmentId: postedShipment.id,
                          from: postedShipment.from,
                          to: postedShipment.to,
                          cargoCategory: postedShipment.cargoCategory,
                          weightKg: postedShipment.weightKg,
                          volumeM3: postedShipment.volumeM3,
                          idempotencyKey: `${postedShipment.id}-${m.listing.id}`,
                        });
                        if (res.ok && res.booking) setBooked(res.booking);
                        else setError(res.error ?? "Booking request failed.");
                      }}
                    >
                      Request Booking
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
