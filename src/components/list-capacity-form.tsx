import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INDIAN_CITIES, type Listing, type VehicleType } from "@/lib/listings";
import type { TripStatus } from "@/lib/marketplace-types";
import { useDemoStore } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n/I18nProvider";

const VEHICLE_TYPES: VehicleType[] = [
  "Truck",
  "Mini Truck",
  "Container Truck",
  "Pickup Van",
  "Refrigerated Van",
  "Bus (Cargo Hold)",
];

const RESTRICTION_OPTIONS = [
  "No Hazardous Materials",
  "No Perishables",
  "No Liquid Bulk",
  "No Fragile Glassware",
  "No Heavy Machinery",
];

export function ListCapacityForm() {
  const { t } = useI18n();
  const { vehicles, addVehicleCapacity, updateTripStatusServer } = useDemoStore();

  const [transporter, setTransporter] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("Truck");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [from, setFrom] = useState("Chittoor");
  const [to, setTo] = useState("Bengaluru");
  const [intermediateStopsInput, setIntermediateStopsInput] = useState("Tirupati");
  const [date, setDate] = useState("2026-12-01");
  const [when, setWhen] = useState("08:00 AM");
  const [estimatedArrival, setEstimatedArrival] = useState("2026-12-01, 12:30 PM");
  const [totalCapacityKg, setTotalCapacityKg] = useState("3000");
  const [capacityKg, setCapacityKg] = useState("900");
  const [volumeM3, setVolumeM3] = useState("3.5");
  const [ratePerKg, setRatePerKg] = useState("11");
  const [contactPhone, setContactPhone] = useState("+91 98490 00299 (Demo)");
  const [restrictions, setRestrictions] = useState<string[]>(["No Hazardous Materials"]);
  const [isReturnTrip, setIsReturnTrip] = useState(false);
  const [tripStatus, setTripStatus] = useState<TripStatus>("Active");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [createdListing, setCreatedListing] = useState<Listing | null>(null);

  const toggleRestriction = (item: string) => {
    setRestrictions((prev) => (prev.includes(item) ? prev.filter((r) => r !== item) : [...prev, item]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const total = Number(totalCapacityKg);
    const available = Number(capacityKg);
    const vol = Number(volumeM3);
    const rate = Number(ratePerKg);

    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      setError("Origin and destination must be different cities.");
      return;
    }
    if (available <= 0 || total <= 0 || available > total) {
      setError("Available weight must be greater than 0 and cannot exceed total vehicle capacity.");
      return;
    }
    if (vol <= 0 || rate <= 0) {
      setError("Available volume and rate per kg must be positive numbers.");
      return;
    }

    const intermediateStops = intermediateStopsInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && s.toLowerCase() !== from.trim().toLowerCase() && s.toLowerCase() !== to.trim().toLowerCase());

    const created = addVehicleCapacity({
      transporter: transporter.trim(),
      type: vehicleType,
      vehicleNumber: vehicleNumber.trim() || "AP-03-DEMO-01",
      from: from.trim(),
      to: to.trim(),
      date,
      when: when.trim(),
      estimatedArrival: estimatedArrival.trim(),
      totalCapacityKg: total,
      capacityKg: available,
      volumeM3: vol,
      ratePerKg: rate,
      restrictions,
      contactPhone: contactPhone.trim(),
      isReturnTrip,
      intermediateStops,
      tripStatus,
    });

    setCreatedListing(created);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-card p-6 shadow-panel md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-sky-soft text-primary">
              <Truck size={19} />
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold text-navy">{t.listCapacity.cardTitle}</h2>
              <p className="text-xs text-muted-foreground">
                {t.listCapacity.cardSub}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-sky-soft px-3 py-1 text-xs font-semibold text-primary">
            Demo Transporter Form
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Transporter Name</span>
              <Input
                value={transporter}
                onChange={(e) => setTransporter(e.target.value)}
                placeholder="e.g. Venkateswara Fleet"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Vehicle Type</span>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Vehicle Number / Demo ID
              </span>
              <Input
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g. AP-03-TR-5102 (Demo)"
                required
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Origin</span>
              <Input
                list="list-cap-cities"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Destination</span>
              <Input
                list="list-cap-cities"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Departure Date</span>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Departure Time</span>
              <Input value={when} onChange={(e) => setWhen(e.target.value)} placeholder="e.g. 08:00 AM" required />
            </label>
          </div>

          <datalist id="list-cap-cities">
            {INDIAN_CITIES.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Estimated Arrival
              </span>
              <Input
                value={estimatedArrival}
                onChange={(e) => setEstimatedArrival(e.target.value)}
                placeholder="e.g. 2026-12-01, 12:30 PM"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Total Capacity (kg)
              </span>
              <Input
                type="number"
                min={50}
                value={totalCapacityKg}
                onChange={(e) => setTotalCapacityKg(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Available Weight (kg)
              </span>
              <Input
                type="number"
                min={10}
                value={capacityKg}
                onChange={(e) => setCapacityKg(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Available Volume (m³)
              </span>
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
                Indicative Rate (₹/kg)
              </span>
              <Input
                type="number"
                min={1}
                value={ratePerKg}
                onChange={(e) => setRatePerKg(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Contact Info (Demo Only)
              </span>
              <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} required />
            </label>
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy">
                <input
                  type="checkbox"
                  checked={isReturnTrip}
                  onChange={(e) => setIsReturnTrip(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                Mark as return-leg / reverse-load trip
              </label>
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-bold uppercase text-muted-foreground">Cargo Restrictions</span>
            <div className="flex flex-wrap gap-2">
              {RESTRICTION_OPTIONS.map((opt) => {
                const active = restrictions.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleRestriction(opt)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-primary bg-sky-soft text-primary"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Intermediate Stops (comma-separated, optional)
              </span>
              <Input
                value={intermediateStopsInput}
                onChange={(e) => setIntermediateStopsInput(e.target.value)}
                placeholder="e.g. Tirupati, Vellore"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">
                Listing Status
              </span>
              <select
                value={tripStatus}
                onChange={(e) => setTripStatus(e.target.value as TripStatus)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="Active">Active (Visible in matching)</option>
                <option value="Draft">Draft (Saved only)</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              Published trips are stored in your local demo session and immediately searchable.
            </p>
            <Button type="submit" size="hero">
              {t.listCapacity.publishBtn} <ArrowRight size={16} />
            </Button>
          </div>
        </form>
      </div>

      {createdListing && (
        <div
          role="status"
          className="flex flex-col justify-between gap-4 rounded-lg border border-success bg-success-soft p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-success" size={22} />
            <div>
              <p className="font-display text-base font-bold text-navy">
                Trip {createdListing.tripStatus === "Draft" ? "Saved as Draft" : "Published"} · {createdListing.from} → {createdListing.to} ({createdListing.id})
              </p>
              <p className="mt-1 text-sm text-foreground/80">
                {createdListing.transporter} ({createdListing.type}) · {createdListing.capacityKg} kg /{" "}
                {createdListing.volumeM3} m³ available at ₹{createdListing.ratePerKg}/kg.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button asChild variant="outline">
              <Link to="/find-capacity">Search Capacity</Link>
            </Button>
            <Button asChild>
              <Link to="/dashboard">
                View Dashboard <ArrowRight size={15} />
              </Link>
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-border bg-card p-6 shadow-panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h3 className="font-display text-lg font-extrabold text-navy">Manage Listed Trips</h3>
            <p className="text-xs text-muted-foreground">
              Pause, activate, or cancel trips safely. Active bookings prevent unsafe cancellation.
            </p>
          </div>
          {statusMessage && <span className="text-xs font-semibold text-primary">{statusMessage}</span>}
        </div>
        <div className="mt-4 space-y-2.5">
          {vehicles.slice(0, 6).map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-panel p-3 text-xs">
              <div>
                <p className="font-bold text-navy">
                  {v.id} · {(v.routeStops ?? [v.from, v.to]).join(" → ")}
                </p>
                <p className="text-muted-foreground">
                  {v.transporter} · {v.capacityKg}/{v.totalCapacityKg} kg free · Status:{" "}
                  <strong className="text-navy">{v.tripStatus ?? "Active"}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {v.tripStatus !== "Active" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const res = await updateTripStatusServer(v.id, "Active");
                      setStatusMessage(res.ok ? `${v.id} activated.` : res.error ?? "Failed");
                    }}
                  >
                    Activate
                  </Button>
                )}
                {v.tripStatus !== "Paused" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const res = await updateTripStatusServer(v.id, "Paused");
                      setStatusMessage(res.ok ? `${v.id} paused.` : res.error ?? "Failed");
                    }}
                  >
                    Pause
                  </Button>
                )}
                {v.tripStatus !== "Cancelled" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const res = await updateTripStatusServer(v.id, "Cancelled");
                      setStatusMessage(res.ok ? `${v.id} cancelled.` : res.error ?? "Failed");
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
