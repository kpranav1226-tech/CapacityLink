import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock3,
  KeyRound,
  Package,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Truck,
  XCircle,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INDIAN_CITIES, type BookingRecord, type ShipmentStatus } from "@/lib/listings";
import { findReverseLoadOpportunities } from "@/lib/matching";
import { useDemoStore } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n/I18nProvider";

const STATUS_STEPS: ShipmentStatus[] = [
  "Booking requested",
  "Booking confirmed",
  "Pickup scheduled",
  "Picked up",
  "In transit",
  "Delivered",
];

function DemoQrMatrix({ seed }: { seed: string }) {
  // Deterministic 9x9 visual QR-style matrix for demo handover illustration
  const cells = useMemo(() => {
    const out: boolean[] = [];
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (let idx = 0; idx < 81; idx++) {
      const r = Math.floor(idx / 9);
      const c = idx % 9;
      const isCorner = (r < 3 && c < 3) || (r < 3 && c >= 6) || (r >= 6 && c < 3);
      if (isCorner) {
        const inner = (r === 1 && c === 1) || (r === 1 && c === 7) || (r === 7 && c === 1);
        out.push(r === 0 || r === 2 || r === 6 || r === 8 || c === 0 || c === 2 || c === 6 || c === 8 || inner);
      } else {
        out.push(((hash >> (idx % 24)) & 1) === 1 || (idx * 7 + hash) % 3 === 0);
      }
    }
    return out;
  }, [seed]);

  return (
    <svg viewBox="0 0 90 90" className="h-24 w-24 rounded border border-border bg-background p-1.5" aria-label={`Demo QR code for ${seed}`}>
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={(idx % 9) * 10}
            y={Math.floor(idx / 9) * 10}
            width={9}
            height={9}
            rx={1.5}
            fill="currentColor"
            className="text-navy"
          />
        ) : null,
      )}
    </svg>
  );
}

export function DashboardView() {
  const { t, formatNumber, formatCurrency } = useI18n();
  const {
    vehicles,
    shipments,
    bookings,
    activeRole,
    setActiveRole,
    supportCases,
    notifications,
    auditLogs,
    analytics,
    serverSynced,
    createBooking,
    cancelBooking,
    advanceStatus,
    transitionBookingServer,
    generateServerOtpAction,
    verifyServerOtpAction,
    createSupportCaseServer,
    adminModerateServer,
    resetDemoData,
  } = useDemoStore();

  const [selectedBookingId, setSelectedBookingId] = useState<string>(bookings[0]?.id ?? "");
  const [pickupCodeInput, setPickupCodeInput] = useState("");
  const [deliveryCodeInput, setDeliveryCodeInput] = useState("");
  const [otpFeedback, setOtpFeedback] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const [outboundFrom, setOutboundFrom] = useState("Chittoor");
  const [outboundTo, setOutboundTo] = useState("Bengaluru");

  const activeBooking: BookingRecord | undefined =
    bookings.find((b) => b.id === selectedBookingId) ?? bookings[0];

  // Derived statistics from actual demo state
  const stats = useMemo(() => {
    const totalAvailableKg = vehicles.reduce((sum, v) => sum + v.capacityKg, 0);
    const activeBookings = bookings.filter((b) => b.status !== "Cancelled" && b.status !== "Delivered").length;
    const completedDeliveries = bookings.filter((b) => b.status === "Delivered").length;
    return {
      activeShipments: shipments.length,
      availableTrips: vehicles.length,
      totalAvailableKg,
      activeBookings,
      totalBookings: bookings.length,
      completedDeliveries,
    };
  }, [vehicles, shipments, bookings]);

  // Derived route activity chart data
  const routeChartData = useMemo(() => {
    const map = new Map<string, { route: string; availableKg: number; bookings: number }>();
    for (const v of vehicles) {
      const key = `${v.from} → ${v.to}`;
      const existing = map.get(key) ?? { route: key, availableKg: 0, bookings: 0 };
      existing.availableKg += v.capacityKg;
      map.set(key, existing);
    }
    for (const b of bookings) {
      if (b.status === "Cancelled") continue;
      const key = `${b.from} → ${b.to}`;
      const existing = map.get(key) ?? { route: key, availableKg: 0, bookings: 0 };
      existing.bookings += 1;
      map.set(key, existing);
    }
    return Array.from(map.values()).slice(0, 6);
  }, [vehicles, bookings]);

  const reverseOpportunities = useMemo(
    () => findReverseLoadOpportunities(outboundFrom, outboundTo, vehicles, shipments),
    [outboundFrom, outboundTo, vehicles, shipments],
  );

  return (
    <div className="space-y-10">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-sky-soft px-5 py-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-navy">
          <ShieldCheck size={16} className="text-primary" />
          <span>
            Interactive Demo Dashboard — all metrics, bookings, tracking, and OTP handovers reflect your current demo
            session.
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/find-capacity">{t.nav.findCapacity}</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/list-capacity">{t.nav.listCapacity}</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/settings">{t.nav.settings}</Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={resetDemoData}>
            <RefreshCw size={14} /> {t.dashboard.resetDemo}
          </Button>
        </div>
      </div>

      {/* Role Switcher & Live Sync Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase text-muted-foreground">Active Role View:</span>
          {(["shipper", "transporter", "business", "admin"] as const).map((r) => (
            <Button
              key={r}
              type="button"
              size="sm"
              variant={activeRole === r ? "default" : "outline"}
              onClick={() => setActiveRole(r)}
              className="h-8 capitalize"
            >
              {r}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span>{serverSynced ? "Synced with /api/marketplace" : "Local fallback active"}</span>
          {analytics && (
            <span>
              Utilization: <strong className="text-navy">{analytics.capacityUtilizationPct}%</strong> · Acceptance:{" "}
              <strong className="text-navy">{analytics.bookingAcceptanceRatePct}%</strong> · Notifications:{" "}
              <strong className="text-navy">{notifications.length}</strong>
            </span>
          )}
        </div>
      </div>

      {actionFeedback && (
        <div role="status" className="rounded-md border border-primary/30 bg-sky-soft px-4 py-2.5 text-xs font-semibold text-navy">
          {actionFeedback}
        </div>
      )}

      {/* Derived KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: t.dashboard.activeShipments,
            value: formatNumber(stats.activeShipments),
            sub: "Posted shipment requests",
            icon: Package,
          },
          {
            label: t.dashboard.availableCapacity,
            value: `${formatNumber(stats.totalAvailableKg)} kg`,
            sub: `Across ${formatNumber(stats.availableTrips)} listed vehicle trips`,
            icon: Truck,
          },
          {
            label: t.dashboard.activeBookings,
            value: formatNumber(stats.activeBookings),
            sub: `${formatNumber(stats.totalBookings)} total demo bookings`,
            icon: Clock3,
          },
          {
            label: t.dashboard.completedDeliveries,
            value: formatNumber(stats.completedDeliveries),
            sub: "Confirmed via demo handover",
            icon: CheckCircle2,
          },
        ].map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className="rounded-lg border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-muted-foreground">{label}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-sky-soft text-primary">
                <Icon size={16} />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-extrabold text-navy">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
          </div>
        ))}
      </div>

      {/* Route Activity Chart + Reverse-Load Matching */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy">{t.dashboard.corridorChart}</h2>
              <p className="text-xs text-muted-foreground">Available cargo weight (kg) derived from active demo trips</p>
            </div>
            <span className="rounded-md bg-muted px-2 py-1 text-[10px] font-bold uppercase text-muted-foreground">
              Demo Metrics
            </span>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={routeChartData} margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="route" tick={{ fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={48} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="availableKg" name="Available Capacity (kg)" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy">{t.dashboard.reverseTitle}</h2>
              <p className="text-xs text-muted-foreground">
                {t.dashboard.reverseSub}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-bold text-success">
              <ArrowLeftRight size={12} /> Return Corridor
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">{t.dashboard.outboundFrom}</span>
              <Input
                list="dash-cities"
                value={outboundFrom}
                onChange={(e) => setOutboundFrom(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">{t.dashboard.outboundTo}</span>
              <Input
                list="dash-cities"
                value={outboundTo}
                onChange={(e) => setOutboundTo(e.target.value)}
              />
            </label>
          </div>
          <datalist id="dash-cities">
            {INDIAN_CITIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>

          <div className="mt-4 rounded-md border border-border bg-panel p-3 text-xs">
            <span className="font-bold text-navy">
              Return Leg: {outboundTo} → {outboundFrom}
            </span>
            <span className="ml-2 text-muted-foreground">
              ({reverseOpportunities.returnVehicles.length} return vehicles ·{" "}
              {reverseOpportunities.returnShipments.length} return shipments)
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {reverseOpportunities.returnVehicles.map((rv) => (
              <div
                key={rv.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-navy">
                    {rv.from} → {rv.to} · {rv.transporter}
                  </p>
                  <p className="text-muted-foreground">
                    {rv.type} · {rv.capacityKg} kg free · {rv.date} at {rv.when} · ₹{rv.ratePerKg}/kg
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const created = createBooking({
                      listing: rv,
                      cargoCategory: "Industrial Parts",
                      weightKg: Math.min(250, rv.capacityKg),
                      volumeM3: Math.min(1.0, rv.volumeM3),
                    });
                    setSelectedBookingId(created.id);
                  }}
                >
                  {t.dashboard.bookReturnLoad}
                </Button>
              </div>
            ))}
            {reverseOpportunities.returnShipments.map((rs) => (
              <div
                key={rs.id}
                className="rounded-md border border-dashed border-primary/40 bg-sky-soft/50 p-3 text-xs"
              >
                <p className="font-bold text-navy">
                  Return Shipment Request ({rs.id}): {rs.from} → {rs.to} · {rs.weightKg} kg
                </p>
                <p className="text-muted-foreground">
                  {rs.cargoCategory} — {rs.description} (Target: ₹{rs.budgetInr})
                </p>
              </div>
            ))}
            {reverseOpportunities.returnVehicles.length === 0 &&
              reverseOpportunities.returnShipments.length === 0 && (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No return-leg listings found for {outboundTo} → {outboundFrom}. Try Chittoor → Bengaluru!
                </p>
              )}
          </div>
        </div>
      </div>

      {/* Bookings, Shipment Tracking & QR/OTP Handover */}
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
          <h2 className="font-display text-lg font-extrabold text-navy">{t.dashboard.demoBookings} ({bookings.length})</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Select a booking to inspect its tracking timeline, cancel in demo mode, or run QR/OTP handover.
          </p>

          <div className="mt-4 space-y-3">
            {bookings.map((b) => {
              const selected = activeBooking?.id === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => {
                    setSelectedBookingId(b.id);
                    setOtpFeedback(null);
                  }}
                  className={`cursor-pointer rounded-md border p-4 transition-colors ${
                    selected ? "border-primary bg-sky-soft/60" : "border-border hover:bg-panel"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-navy">{b.reference}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        b.status === "Delivered"
                          ? "bg-success-soft text-success"
                          : b.status === "Cancelled"
                            ? "bg-destructive/15 text-destructive"
                            : "bg-primary/10 text-primary"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 font-display text-sm font-bold text-navy">
                    <span>{b.from}</span>
                    <ArrowRight size={13} className="text-primary" />
                    <span>{b.to}</span>
                    <span className="font-sans text-xs font-normal text-muted-foreground">
                      · {b.weightKg} kg ({b.cargoCategory})
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {b.transporter} · ₹{b.estimatedTotalInr.toLocaleString("en-IN")} (demo)
                    </span>
                    {!["Picked up", "In transit", "Delivered", "Completed", "Cancelled", "Rejected"].includes(
                      b.bookingState ?? b.status,
                    ) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          cancelBooking(b.id);
                        }}
                      >
                        <XCircle size={13} /> {t.dashboard.cancelDemo}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tracking Timeline + QR/OTP Handover */}
        <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
          {!activeBooking ? (
            <p className="text-sm text-muted-foreground">Select a booking to view tracking and handover details.</p>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <p className="text-xs font-bold uppercase text-primary">{t.dashboard.trackingTitle}</p>
                  <h3 className="mt-1 font-display text-lg font-extrabold text-navy">
                    {activeBooking.reference} · {activeBooking.from} → {activeBooking.to}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {activeBooking.transporter} · {activeBooking.vehicleNumber}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeBooking.status === "Booking confirmed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => advanceStatus(activeBooking.id, "Pickup scheduled")}
                    >
                      Schedule Pickup
                    </Button>
                  )}
                  {activeBooking.status === "Picked up" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => advanceStatus(activeBooking.id, "In transit")}
                    >
                      Mark In Transit
                    </Button>
                  )}
                </div>
              </div>

              {/* Status progress bar */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {STATUS_STEPS.map((step) => {
                  const idx = STATUS_STEPS.indexOf(step);
                  const currentIdx = STATUS_STEPS.indexOf(activeBooking.status);
                  const reached = activeBooking.status !== "Cancelled" && currentIdx >= idx;
                  return (
                    <div
                      key={step}
                      className={`rounded-md border p-2 text-center text-[10px] font-bold ${
                        reached
                          ? "border-success/40 bg-success-soft text-success"
                          : "border-border bg-panel text-muted-foreground"
                      }`}
                    >
                      {step}
                    </div>
                  );
                })}
              </div>

              {/* Controlled Booking State Machine Controls */}
              <div className="rounded-md border border-border bg-panel p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy">
                    Booking State: {activeBooking.bookingState ?? activeBooking.status}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(activeBooking.bookingState === "Requested" || activeBooking.status === "Booking requested") && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={async () => {
                            const res = await transitionBookingServer(
                              activeBooking.id,
                              "Accepted",
                              "Transporter accepted booking; route-segment capacity atomically reserved.",
                            );
                            setActionFeedback(res.ok ? `Accepted ${activeBooking.reference} and reserved capacity.` : res.error ?? "Failed");
                          }}
                        >
                          Accept &amp; Reserve Capacity
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={async () => {
                            const res = await transitionBookingServer(activeBooking.id, "Rejected", "Declined by transporter.");
                            setActionFeedback(res.ok ? `Rejected ${activeBooking.reference}.` : res.error ?? "Failed");
                          }}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {activeBooking.bookingState === "Accepted" && (
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={async () => {
                          const res = await transitionBookingServer(activeBooking.id, "Confirmed", "Booking terms confirmed.");
                          setActionFeedback(res.ok ? `Confirmed ${activeBooking.reference}.` : res.error ?? "Failed");
                        }}
                      >
                        Confirm Booking
                      </Button>
                    )}
                    {activeBooking.bookingState === "Confirmed" && (
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={async () => {
                          const res = await transitionBookingServer(activeBooking.id, "Pickup scheduled", "Pickup slot scheduled.");
                          setActionFeedback(res.ok ? `Pickup scheduled for ${activeBooking.reference}.` : res.error ?? "Failed");
                        }}
                      >
                        Schedule Pickup
                      </Button>
                    )}
                    {activeBooking.bookingState === "Picked up" && (
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={async () => {
                          const res = await transitionBookingServer(activeBooking.id, "In transit", "Vehicle departed for destination.");
                          setActionFeedback(res.ok ? `${activeBooking.reference} marked In Transit.` : res.error ?? "Failed");
                        }}
                      >
                        Mark In Transit
                      </Button>
                    )}
                    {activeBooking.bookingState === "Delivered" && (
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={async () => {
                          const res = await transitionBookingServer(activeBooking.id, "Completed", "Delivery settled and job closed.");
                          setActionFeedback(res.ok ? `${activeBooking.reference} completed.` : res.error ?? "Failed");
                        }}
                      >
                        Complete Job
                      </Button>
                    )}
                    {!["Picked up", "In transit", "Delivered", "Completed", "Cancelled", "Rejected"].includes(
                      activeBooking.bookingState ?? activeBooking.status,
                    ) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-destructive"
                        onClick={async () => {
                          const res = await transitionBookingServer(activeBooking.id, "Cancelled", "Cancelled; reserved capacity released.");
                          setActionFeedback(res.ok ? `${activeBooking.reference} cancelled and capacity rolled back.` : res.error ?? "Failed");
                        }}
                      >
                        <XCircle size={12} className="mr-1" /> Cancel
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      onClick={async () => {
                        const res = await createSupportCaseServer({
                          bookingId: activeBooking.id,
                          issueCategory: "delay",
                          description: `Support / dispute raised from dashboard for ${activeBooking.reference}`,
                        });
                        setActionFeedback(res.ok ? `Support case opened for ${activeBooking.reference}.` : res.error ?? "Failed");
                      }}
                    >
                      Report Issue
                    </Button>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase text-muted-foreground">Tracking Timeline</h4>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Tracking Timeline (Demo) · Live GPS is planned
                  </span>
                </div>
                <div className="space-y-2">
                  {activeBooking.timeline.map((event, idx) => (
                    <div key={`${event.status}-${idx}`} className="flex items-start gap-2.5 text-xs">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                      <div>
                        <span className="font-bold text-navy">{event.status}</span>
                        <span className="ml-2 text-muted-foreground">{event.timestamp}</span>
                        <p className="text-muted-foreground">{event.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* QR / OTP Handover Demo */}
              <div className="rounded-lg border border-border bg-panel p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-primary">
                      <QrCode size={14} /> {t.dashboard.qrOtpTitle}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t.dashboard.qrOtpDesc}
                    </p>
                  </div>
                  <DemoQrMatrix seed={`${activeBooking.reference}-${activeBooking.status}`} />
                </div>

                {activeBooking.status !== "Cancelled" && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {/* Pickup OTP */}
                    <div className="rounded-md border border-border bg-background p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-navy">{t.dashboard.pickupHandover}</span>
                        {activeBooking.pickupVerified ? (
                          <span className="text-[11px] font-bold text-success">{t.dashboard.verified}</span>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            onClick={async () => {
                              const res = await generateServerOtpAction(activeBooking.id, "pickup");
                              setOtpFeedback(
                                res.ok
                                  ? `Server Pickup OTP generated (expires in 15m, max 3 attempts). Evaluator code: ${res.demoOtpForTesting}`
                                  : res.error ?? "Failed to generate OTP",
                              );
                            }}
                          >
                            <KeyRound size={12} /> {t.dashboard.generateCode}
                          </Button>
                        )}
                      </div>
                      {!activeBooking.pickupVerified && (
                        <div className="mt-2 flex gap-1.5">
                          <Input
                            value={pickupCodeInput}
                            onChange={(e) => setPickupCodeInput(e.target.value)}
                            placeholder="Enter 6-digit pickup OTP"
                            className="h-8 text-xs"
                          />
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={async () => {
                              const res = await verifyServerOtpAction(activeBooking.id, "pickup", pickupCodeInput);
                              setOtpFeedback(res.ok ? "Pickup OTP verified on server!" : res.error ?? "Verification failed");
                              if (res.ok) setPickupCodeInput("");
                            }}
                          >
                            {t.dashboard.confirm}
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Delivery OTP */}
                    <div className="rounded-md border border-border bg-background p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-navy">{t.dashboard.deliveryHandover}</span>
                        {activeBooking.deliveryVerified ? (
                          <span className="text-[11px] font-bold text-success">{t.dashboard.verified}</span>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            onClick={async () => {
                              const res = await generateServerOtpAction(activeBooking.id, "delivery");
                              setOtpFeedback(
                                res.ok
                                  ? `Server Delivery OTP generated (expires in 15m, max 3 attempts). Evaluator code: ${res.demoOtpForTesting}`
                                  : res.error ?? "Failed to generate OTP",
                              );
                            }}
                          >
                            <KeyRound size={12} /> {t.dashboard.generateCode}
                          </Button>
                        )}
                      </div>
                      {!activeBooking.deliveryVerified && (
                        <div className="mt-2 flex gap-1.5">
                          <Input
                            value={deliveryCodeInput}
                            onChange={(e) => setDeliveryCodeInput(e.target.value)}
                            placeholder="Enter 6-digit delivery OTP"
                            className="h-8 text-xs"
                          />
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={async () => {
                              const res = await verifyServerOtpAction(activeBooking.id, "delivery", deliveryCodeInput);
                              setOtpFeedback(res.ok ? "Delivery OTP verified on server!" : res.error ?? "Verification failed");
                              if (res.ok) setDeliveryCodeInput("");
                            }}
                          >
                            {t.dashboard.confirm}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {otpFeedback && (
                  <p role="status" className="mt-3 text-xs font-semibold text-primary">
                    {otpFeedback}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {activeRole === "admin" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-primary" />
              <h3 className="font-display text-lg font-extrabold text-navy">Admin Moderation &amp; Demo Review Queue</h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Demo administrator actions: toggle demo transporter/vehicle checks (real verification planned), pause listings, or resolve support cases.
            </p>
            <div className="mt-4 space-y-2">
              {vehicles.slice(0, 4).map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-panel p-2.5 text-xs">
                  <span>
                    <strong>{v.id}</strong> · {v.transporter} ({v.tripStatus ?? "Active"})
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => void adminModerateServer("verify_transporter", v.id)}
                    >
                      Mark Demo Check
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => void adminModerateServer(v.tripStatus === "Paused" ? "activate_listing" : "pause_listing", v.id)}
                    >
                      {v.tripStatus === "Paused" ? "Activate" : "Pause"}
                    </Button>
                  </div>
                </div>
              ))}
              {supportCases.map((sc) => (
                <div key={sc.caseId} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-panel p-2.5 text-xs">
                  <span>
                    <strong>{sc.caseId}</strong> ({sc.issueCategory}): {sc.description} · [{sc.caseStatus}]
                  </span>
                  {sc.caseStatus !== "resolved" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => void adminModerateServer("resolve_case", sc.caseId, "Resolved by admin")}
                    >
                      Resolve
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
            <h3 className="font-display text-lg font-extrabold text-navy">Security &amp; Audit Log (Admin Only)</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Recent server-recorded actions across bookings, OTPs, trips, and moderation.
            </p>
            <div className="mt-4 max-h-64 space-y-1.5 overflow-y-auto text-xs">
              {auditLogs.length === 0 ? (
                <p className="text-muted-foreground">No audit events recorded yet in this session.</p>
              ) : (
                auditLogs.slice(0, 20).map((log) => (
                  <div key={log.logId} className="rounded border border-border/70 bg-panel px-2.5 py-1.5">
                    <span className="font-mono font-semibold text-navy">{log.action}</span> · {log.entityType} ({log.entityId}) · role={log.userRole}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
