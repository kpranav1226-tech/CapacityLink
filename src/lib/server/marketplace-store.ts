import crypto from "node:crypto";
import {
  initialBookings,
  initialShipments,
  listings as seedListings,
  type BookingRecord,
  type CargoCategory,
  type Listing,
  type ShipmentRequest,
  type ShipmentStatus,
  type VehicleCategory,
  type VehicleType,
} from "@/lib/listings";
import {
  buildRouteSegments,
  type AuditLogEntry,
  type BookingState,
  type MarketplaceAnalytics,
  type NotificationItem,
  type SupportCase,
  type TrackingEvent,
  type TripStatus,
  type UserRole,
} from "@/lib/marketplace-types";
import { matchCapacity } from "@/lib/matching";

type OtpVaultEntry = {
  hash: string;
  expiresAt: number;
  attemptsLeft: number;
  stage: "pickup" | "delivery";
};

type MarketplaceState = {
  vehicles: Listing[];
  shipments: ShipmentRequest[];
  bookings: BookingRecord[];
  supportCases: SupportCase[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  savedMatchIds: string[];
  searchCount: number;
  searchWithMatchCount: number;
};

const ALLOWED_TRANSITIONS: Record<BookingState, BookingState[]> = {
  Draft: ["Requested", "Cancelled"],
  Requested: ["Accepted", "Rejected", "Cancelled"],
  Accepted: ["Confirmed", "Cancelled", "Disputed"],
  Rejected: [],
  Confirmed: ["Pickup scheduled", "Cancelled", "Disputed"],
  "Pickup scheduled": ["Picked up", "Cancelled", "Disputed"],
  "Picked up": ["In transit", "Disputed"],
  "In transit": ["Delivered", "Disputed"],
  Delivered: ["Completed", "Disputed"],
  Completed: [],
  Cancelled: [],
  Disputed: ["Completed", "Cancelled"],
};

function mapBookingStateToShipmentStatus(state: BookingState): ShipmentStatus {
  switch (state) {
    case "Draft":
    case "Requested":
      return "Booking requested";
    case "Accepted":
    case "Confirmed":
      return "Booking confirmed";
    case "Pickup scheduled":
      return "Pickup scheduled";
    case "Picked up":
      return "Picked up";
    case "In transit":
      return "In transit";
    case "Delivered":
    case "Completed":
      return "Delivered";
    case "Cancelled":
    case "Rejected":
      return "Cancelled";
    case "Disputed":
      return "In transit";
  }
}

function hashOtp(bookingId: string, stage: "pickup" | "delivery", code: string): string {
  return crypto.createHash("sha256").update(`${bookingId}:${stage}:${code}`).digest("hex");
}

function cloneSeedVehicles(): Listing[] {
  return seedListings.map((v) => ({
    ...v,
    cargoCompatibility: [...v.cargoCompatibility],
    restrictions: [...v.restrictions],
    routeStops: v.routeStops ? [...v.routeStops] : [v.from, v.to],
    segments: v.segments ? v.segments.map((s) => ({ ...s })) : [],
    ...(v.verificationTier ? { verificationTier: { ...v.verificationTier } } : {}),
  }));
}

function cloneSeedBookings(): BookingRecord[] {
  return initialBookings.map((b) => ({
    ...b,
    pickupOtp: null,
    deliveryOtp: null,
    bookingState: b.status === "In transit" ? "In transit" : b.status === "Delivered" ? "Completed" : "Confirmed",
    timeline: b.timeline.map((t) => ({ ...t })),
    trackingEvents: b.timeline.map((t, idx) => ({
      eventId: `${b.id}-EVT-${idx + 1}`,
      bookingId: b.id,
      eventType: t.status,
      location: idx === 0 ? b.from : b.to,
      timestamp: t.timestamp,
      description: t.note,
      source: "manual_milestone" as const,
      createdBy: "System",
    })),
  }));
}

const globalStore = globalThis as typeof globalThis & {
  __capacityLinkStore?: MarketplaceState | undefined;
  __capacityLinkOtpVault?: Map<string, OtpVaultEntry>;
  __capacityLinkIdempotency?: Map<string, BookingRecord>;
};

function getState(): MarketplaceState {
  if (!globalStore.__capacityLinkStore) {
    globalStore.__capacityLinkStore = {
      vehicles: cloneSeedVehicles(),
      shipments: initialShipments.map((s) => ({ ...s })),
      bookings: cloneSeedBookings(),
      supportCases: [],
      notifications: [
        {
          id: "NTF-1",
          userRole: "all",
          title: "Pilot Corridor Active",
          message: "Chittoor–Bengaluru–Chennai & pan-India demo corridors are active with route-segment matching.",
          timestamp: new Date().toISOString(),
          read: false,
        },
      ],
      auditLogs: [],
      savedMatchIds: [],
      searchCount: 0,
      searchWithMatchCount: 0,
    };
  }
  return globalStore.__capacityLinkStore;
}

function getOtpVault(): Map<string, OtpVaultEntry> {
  if (!globalStore.__capacityLinkOtpVault) {
    globalStore.__capacityLinkOtpVault = new Map();
  }
  return globalStore.__capacityLinkOtpVault;
}

function getIdempotencyMap(): Map<string, BookingRecord> {
  if (!globalStore.__capacityLinkIdempotency) {
    globalStore.__capacityLinkIdempotency = new Map();
  }
  return globalStore.__capacityLinkIdempotency;
}

function appendAudit(
  userRole: UserRole,
  action: string,
  entityType: AuditLogEntry["entityType"],
  entityId: string,
  metadata?: Record<string, string | number | boolean>,
) {
  const state = getState();
  state.auditLogs.unshift({
    logId: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: `USR-${userRole.toUpperCase()}`,
    userRole,
    action,
    entityType,
    entityId,
    timestamp: new Date().toISOString(),
    ...(metadata !== undefined ? { metadata } : {}),
  });
  if (state.auditLogs.length > 250) state.auditLogs.length = 250;
}

function pushNotification(userRole: UserRole | "all", title: string, message: string, bookingId?: string) {
  const state = getState();
  state.notifications.unshift({
    id: `NTF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userRole,
    title,
    message,
    timestamp: new Date().toISOString(),
    read: false,
    ...(bookingId !== undefined ? { bookingId } : {}),
  });
  if (state.notifications.length > 100) state.notifications.length = 100;
}

function reserveVehicleCapacity(listing: Listing, weightKg: number, volumeM3: number, fromCity: string, toCity: string): boolean {
  if (listing.capacityKg < weightKg || listing.volumeM3 < volumeM3) return false;
  const stops = listing.routeStops ?? [listing.from, listing.to];
  const segments = listing.segments ?? [];
  if (segments.length > 0) {
    const fIdx = Math.max(0, stops.findIndex((s) => s.toLowerCase().includes(fromCity.toLowerCase())));
    const tIdxRaw = stops.findIndex((s, i) => i > fIdx && s.toLowerCase().includes(toCity.toLowerCase()));
    const tIdx = tIdxRaw > fIdx ? tIdxRaw : stops.length - 1;
    const targetSegs = segments.slice(fIdx, tIdx);
    for (const seg of targetSegs) {
      if (seg.availableWeightKg < weightKg || seg.availableVolumeM3 < volumeM3) {
        return false;
      }
    }
    for (const seg of targetSegs) {
      seg.availableWeightKg = Math.max(0, seg.availableWeightKg - weightKg);
      seg.availableVolumeM3 = Math.max(0, Number((seg.availableVolumeM3 - volumeM3).toFixed(1)));
      seg.reservedWeightKg += weightKg;
      seg.reservedVolumeM3 = Number((seg.reservedVolumeM3 + volumeM3).toFixed(1));
      seg.reservationStatus = seg.availableWeightKg === 0 ? "full" : "partial";
    }
  }
  listing.capacityKg = Math.max(0, listing.capacityKg - weightKg);
  listing.volumeM3 = Math.max(0, Number((listing.volumeM3 - volumeM3).toFixed(1)));
  listing.availablePct = Math.round((listing.capacityKg / Math.max(1, listing.totalCapacityKg)) * 100);
  return true;
}

function releaseVehicleCapacity(listing: Listing, weightKg: number, volumeM3: number, fromCity: string, toCity: string) {
  listing.capacityKg = Math.min(listing.totalCapacityKg, listing.capacityKg + weightKg);
  listing.volumeM3 = Number((listing.volumeM3 + volumeM3).toFixed(1));
  listing.availablePct = Math.round((listing.capacityKg / Math.max(1, listing.totalCapacityKg)) * 100);
  const stops = listing.routeStops ?? [listing.from, listing.to];
  const segments = listing.segments ?? [];
  if (segments.length > 0) {
    const fIdx = Math.max(0, stops.findIndex((s) => s.toLowerCase().includes(fromCity.toLowerCase())));
    const tIdxRaw = stops.findIndex((s, i) => i > fIdx && s.toLowerCase().includes(toCity.toLowerCase()));
    const tIdx = tIdxRaw > fIdx ? tIdxRaw : stops.length - 1;
    for (const seg of segments.slice(fIdx, tIdx)) {
      seg.availableWeightKg = Math.min(listing.totalCapacityKg, seg.availableWeightKg + weightKg);
      seg.availableVolumeM3 = Number((seg.availableVolumeM3 + volumeM3).toFixed(1));
      seg.reservedWeightKg = Math.max(0, seg.reservedWeightKg - weightKg);
      seg.reservedVolumeM3 = Math.max(0, Number((seg.reservedVolumeM3 - volumeM3).toFixed(1)));
      seg.reservationStatus = seg.reservedWeightKg === 0 ? "available" : "partial";
    }
  }
}

export function getPublicMarketplaceSnapshot(role: UserRole) {
  const state = getState();
  return {
    vehicles: state.vehicles,
    shipments: state.shipments,
    // Strip raw OTPs from public snapshot for security
    bookings: state.bookings.map((b) => ({ ...b, pickupOtp: null, deliveryOtp: null })),
    supportCases: role === "admin" ? state.supportCases : state.supportCases.filter((c) => c.userRole === role),
    notifications: state.notifications.filter((n) => n.userRole === "all" || n.userRole === role),
    savedMatchIds: state.savedMatchIds,
    analytics: computeAnalytics(state),
    ...(role === "admin" ? { auditLogs: state.auditLogs } : {}),
  };
}

export function computeAnalytics(state = getState()): MarketplaceAnalytics {
  const totalAvailableCapacityKg = state.vehicles.reduce((sum, v) => sum + v.capacityKg, 0);
  const totalCapKg = state.vehicles.reduce((sum, v) => sum + v.totalCapacityKg, 0);
  const totalReservedCapacityKg = state.bookings
    .filter((b) => b.bookingState && !["Draft", "Requested", "Rejected", "Cancelled"].includes(b.bookingState))
    .reduce((sum, b) => sum + b.weightKg, 0);
  const bookingRequestsCount = state.bookings.length;
  const acceptedBookingsCount = state.bookings.filter(
    (b) => b.bookingState && !["Draft", "Requested", "Rejected", "Cancelled"].includes(b.bookingState),
  ).length;
  const completedBookingsCount = state.bookings.filter(
    (b) => b.bookingState === "Completed" || b.bookingState === "Delivered" || b.status === "Delivered",
  ).length;
  const cancelledBookingsCount = state.bookings.filter(
    (b) => b.bookingState === "Cancelled" || b.status === "Cancelled",
  ).length;
  const disputedBookingsCount = state.bookings.filter((b) => b.bookingState === "Disputed").length;

  return {
    totalShipments: state.shipments.length,
    activeShipments: state.shipments.length,
    availableTrips: state.vehicles.filter((v) => !v.tripStatus || v.tripStatus === "Active").length,
    totalAvailableCapacityKg,
    totalReservedCapacityKg,
    capacityUtilizationPct: totalCapKg === 0 ? 0 : Math.round(((totalCapKg - totalAvailableCapacityKg) / totalCapKg) * 100),
    bookingRequestsCount,
    acceptedBookingsCount,
    completedBookingsCount,
    cancelledBookingsCount,
    disputedBookingsCount,
    bookingAcceptanceRatePct: bookingRequestsCount === 0 ? 0 : Math.round((acceptedBookingsCount / bookingRequestsCount) * 100),
    cancellationRatePct: bookingRequestsCount === 0 ? 0 : Math.round((cancelledBookingsCount / bookingRequestsCount) * 100),
    disputeRatePct: bookingRequestsCount === 0 ? 0 : Math.round((disputedBookingsCount / bookingRequestsCount) * 100),
    openSupportCasesCount: state.supportCases.filter((c) => c.caseStatus === "open" || c.caseStatus === "under_review").length,
    searchCount: state.searchCount,
    searchWithMatchCount: state.searchWithMatchCount,
    searchToMatchRatePct: state.searchCount === 0 ? 0 : Math.round((state.searchWithMatchCount / state.searchCount) * 100),
  };
}

export function createTripListing(
  input: {
    transporter: string;
    type: VehicleType;
    vehicleNumber: string;
    from: string;
    to: string;
    intermediateStops?: string[];
    date: string;
    when: string;
    estimatedArrival: string;
    totalCapacityKg: number;
    capacityKg: number;
    volumeM3: number;
    ratePerKg: number;
    restrictions: string[];
    contactPhone: string;
    isReturnTrip?: boolean;
    tripStatus?: TripStatus;
  },
  role: UserRole,
): { ok: true; listing: Listing } | { ok: false; error: string } {
  if (!input.from.trim() || !input.to.trim() || input.from.trim().toLowerCase() === input.to.trim().toLowerCase()) {
    return { ok: false, error: "Origin and destination must be distinct non-empty cities." };
  }
  if (input.capacityKg <= 0 || input.totalCapacityKg <= 0 || input.capacityKg > input.totalCapacityKg) {
    return { ok: false, error: "Available capacity must be positive and cannot exceed total capacity." };
  }
  if (input.volumeM3 <= 0 || input.ratePerKg <= 0) {
    return { ok: false, error: "Volume and rate per kg must be positive." };
  }

  const state = getState();
  const id = `CL-TRP-${String(state.vehicles.length + 1).padStart(3, "0")}`;
  const cleanStops = (input.intermediateStops ?? []).map((s) => s.trim()).filter(Boolean);
  const routeStops = [input.from.trim(), ...cleanStops, input.to.trim()];
  const vehicleCategory: VehicleCategory =
    input.type === "Refrigerated Van"
      ? "Refrigerated"
      : input.type === "Pickup Van"
        ? "Pickup"
        : input.type === "Mini Truck"
          ? "Mini Truck"
          : input.type === "Container Truck"
            ? "Heavy Truck"
            : "Light/Medium Truck";

  const listing: Listing = {
    id,
    vehicleName: `${input.type} (${input.from.trim()}–${input.to.trim()})`,
    transporter: input.transporter.trim() || "Independent Transporter",
    vehicleNumber: input.vehicleNumber.trim() || `AP-03-TR-${state.vehicles.length + 10}`,
    type: input.type,
    vehicleCategory,
    from: input.from.trim(),
    fromState: "India",
    to: input.to.trim(),
    toState: "India",
    region: "South",
    date: input.date,
    when: input.when,
    estimatedArrival: input.estimatedArrival,
    estimatedDuration: "Est. corridor transit",
    totalCapacityKg: input.totalCapacityKg,
    capacityKg: input.capacityKg,
    availablePct: Math.round((input.capacityKg / input.totalCapacityKg) * 100),
    volumeM3: input.volumeM3,
    illustrativePriceInr: Math.round(input.capacityKg * input.ratePerKg),
    ratePerKg: input.ratePerKg,
    cargoCompatibility: ["General cargo", "Packaged goods"],
    restrictions: input.restrictions,
    reliabilityScore: 92,
    contactPhone: input.contactPhone.trim() || "+91 98000 00000",
    corridorTag: `${input.from.trim()}–${input.to.trim()}`,
    status: "Demo Available",
    isDemo: true,
    isReturnTrip: Boolean(input.isReturnTrip),
    intermediateStops: cleanStops,
    routeStops,
    segments: buildRouteSegments(id, routeStops, input.capacityKg, input.volumeM3),
    tripStatus: input.tripStatus ?? "Active",
    verificationTier: {
      phoneVerified: true,
      identityVerified: false,
      vehicleVerified: false,
      transporterVerified: false,
      completedJobsCount: 0,
      rating: 4.5,
    },
    lastConfirmedAt: new Date().toISOString(),
    priceBasis: "Per kg estimate",
  };

  state.vehicles.unshift(listing);
  appendAudit(role, "CREATE_TRIP", "trip", id, { from: listing.from, to: listing.to, status: listing.tripStatus ?? "Active" });
  return { ok: true, listing };
}

export function updateTripStatus(listingId: string, nextStatus: TripStatus, role: UserRole): { ok: true; listing: Listing } | { ok: false; error: string } {
  const state = getState();
  const listing = state.vehicles.find((v) => v.id === listingId);
  if (!listing) return { ok: false, error: "Trip listing not found." };

  const hasActiveBookings = state.bookings.some(
    (b) => b.listingId === listingId && b.bookingState && !["Rejected", "Cancelled", "Completed"].includes(b.bookingState),
  );
  if (hasActiveBookings && nextStatus === "Cancelled") {
    return { ok: false, error: "Cannot cancel trip while active bookings exist. Resolve or cancel bookings first." };
  }

  listing.tripStatus = nextStatus;
  listing.lastConfirmedAt = new Date().toISOString();
  appendAudit(role, "UPDATE_TRIP_STATUS", "trip", listingId, { nextStatus });
  return { ok: true, listing };
}

export function createShipmentRecord(
  input: Omit<ShipmentRequest, "id" | "createdAt">,
  role: UserRole,
): { ok: true; shipment: ShipmentRequest } | { ok: false; error: string } {
  if (!input.from.trim() || !input.to.trim() || input.from.trim().toLowerCase() === input.to.trim().toLowerCase()) {
    return { ok: false, error: "Pickup and destination must be distinct cities." };
  }
  if (input.weightKg <= 0 || input.volumeM3 <= 0 || input.budgetInr <= 0) {
    return { ok: false, error: "Weight, volume, and budget must be positive numbers." };
  }

  const state = getState();
  const shipment: ShipmentRequest = {
    ...input,
    id: `CL-SHP-${210 + state.shipments.length}`,
    createdAt: new Date().toISOString(),
  };
  state.shipments.unshift(shipment);
  appendAudit(role, "CREATE_SHIPMENT", "shipment", shipment.id, { from: shipment.from, to: shipment.to, weightKg: shipment.weightKg });
  return { ok: true, shipment };
}

export function requestBookingRecord(
  input: {
    listingId: string;
    shipmentId?: string;
    from?: string;
    to?: string;
    cargoCategory: CargoCategory;
    weightKg: number;
    volumeM3: number;
    idempotencyKey?: string;
  },
  role: UserRole,
): { ok: true; booking: BookingRecord } | { ok: false; error: string } {
  const idempMap = getIdempotencyMap();
  if (input.idempotencyKey && idempMap.has(input.idempotencyKey)) {
    return { ok: true, booking: { ...idempMap.get(input.idempotencyKey)!, pickupOtp: null, deliveryOtp: null } };
  }

  const state = getState();
  const listing = state.vehicles.find((v) => v.id === input.listingId);
  if (!listing) return { ok: false, error: "Vehicle listing not found." };
  if (listing.tripStatus && listing.tripStatus !== "Active") {
    return { ok: false, error: `Listing is currently ${listing.tripStatus} and cannot accept new bookings.` };
  }
  if (input.weightKg <= 0 || input.volumeM3 <= 0) {
    return { ok: false, error: "Requested weight and volume must be positive." };
  }
  if (listing.capacityKg < input.weightKg || listing.volumeM3 < input.volumeM3) {
    return { ok: false, error: `Requested ${input.weightKg} kg exceeds available ${listing.capacityKg} kg capacity.` };
  }

  const from = input.from?.trim() || listing.from;
  const to = input.to?.trim() || listing.to;

  // Duplicate booking guard (same listing, route, weight within 60 seconds)
  const recentDuplicate = state.bookings.find(
    (b) =>
      b.listingId === listing.id &&
      b.from === from &&
      b.to === to &&
      b.weightKg === input.weightKg &&
      b.bookingState === "Requested" &&
      Date.now() - new Date(b.createdAt).getTime() < 60_000,
  );
  if (recentDuplicate) {
    return { ok: false, error: "Duplicate booking request detected for this trip. Please wait for transporter response." };
  }

  const now = new Date().toISOString();
  const id = `CL-BK-${String(state.bookings.length + 101)}`;
  const booking: BookingRecord = {
    id,
    reference: `CL-${new Date().getFullYear()}-${890 + state.bookings.length}`,
    ...(input.shipmentId !== undefined ? { shipmentId: input.shipmentId } : {}),
    listingId: listing.id,
    transporter: listing.transporter,
    vehicleType: listing.type,
    vehicleNumber: listing.vehicleNumber,
    from,
    to,
    date: listing.date,
    when: listing.when,
    cargoCategory: input.cargoCategory,
    weightKg: input.weightKg,
    volumeM3: input.volumeM3,
    estimatedTotalInr: Math.round(input.weightKg * listing.ratePerKg),
    status: "Booking requested",
    bookingState: "Requested",
    pickupOtp: null,
    deliveryOtp: null,
    pickupVerified: false,
    deliveryVerified: false,
    createdAt: now,
    timeline: [
      {
        status: "Booking requested",
        timestamp: now,
        note: `Booking request submitted for ${input.weightKg} kg (${from} → ${to}). Awaiting transporter acceptance.`,
      },
    ],
    trackingEvents: [
      {
        eventId: `${id}-EVT-1`,
        bookingId: id,
        eventType: "Requested",
        location: from,
        timestamp: now,
        description: `Shipper requested ${input.weightKg} kg on ${listing.vehicleName}.`,
        source: "manual_milestone",
        createdBy: role,
      },
    ],
  };

  state.bookings.unshift(booking);
  if (input.idempotencyKey) idempMap.set(input.idempotencyKey, booking);
  pushNotification("transporter", "New Booking Request", `${booking.reference}: ${booking.weightKg} kg from ${from} to ${to}`, id);
  appendAudit(role, "REQUEST_BOOKING", "booking", id, { listingId: listing.id, weightKg: input.weightKg });
  return { ok: true, booking: { ...booking, pickupOtp: null, deliveryOtp: null } };
}

export function transitionBookingState(
  bookingId: string,
  targetState: BookingState,
  role: UserRole,
  note?: string,
  location?: string,
): { ok: true; booking: BookingRecord } | { ok: false; error: string } {
  const state = getState();
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return { ok: false, error: "Booking not found." };

  const currentState: BookingState = booking.bookingState ?? "Requested";
  const allowed = ALLOWED_TRANSITIONS[currentState] ?? [];
  if (!allowed.includes(targetState)) {
    return { ok: false, error: `Invalid booking transition from "${currentState}" to "${targetState}".` };
  }

  const listing = state.vehicles.find((v) => v.id === booking.listingId);

  // Atomic capacity reservation on Acceptance
  if (targetState === "Accepted") {
    if (!listing) return { ok: false, error: "Associated vehicle listing no longer exists." };
    const reserved = reserveVehicleCapacity(listing, booking.weightKg, booking.volumeM3, booking.from, booking.to);
    if (!reserved) {
      return { ok: false, error: "Insufficient remaining capacity on route segments to accept this booking." };
    }
    booking.agreedPriceInr = booking.estimatedTotalInr;
  }

  // Capacity rollback on Cancel if already reserved
  if (targetState === "Cancelled" && listing && !["Draft", "Requested", "Rejected"].includes(currentState)) {
    releaseVehicleCapacity(listing, booking.weightKg, booking.volumeM3, booking.from, booking.to);
  }

  const now = new Date().toISOString();
  booking.bookingState = targetState;
  booking.status = mapBookingStateToShipmentStatus(targetState);
  const desc = note?.trim() || `Status updated to ${targetState}`;
  booking.timeline.push({ status: booking.status, timestamp: now, note: desc });
  booking.trackingEvents = booking.trackingEvents ?? [];
  booking.trackingEvents.push({
    eventId: `${booking.id}-EVT-${booking.trackingEvents.length + 1}`,
    bookingId: booking.id,
    eventType: targetState,
    location: location?.trim() || (targetState === "Delivered" || targetState === "Completed" ? booking.to : booking.from),
    timestamp: now,
    description: desc,
    source: "manual_milestone",
    createdBy: role,
  });

  if (targetState === "Completed" && listing?.verificationTier) {
    listing.verificationTier.completedJobsCount += 1;
  }

  pushNotification("all", `Booking ${targetState}`, `${booking.reference}: ${desc}`, booking.id);
  appendAudit(role, `BOOKING_${targetState.toUpperCase().replace(/\s+/g, "_")}`, "booking", booking.id, { fromState: currentState, toState: targetState });

  return { ok: true, booking: { ...booking, pickupOtp: null, deliveryOtp: null } };
}

export function generateServerOtp(
  bookingId: string,
  stage: "pickup" | "delivery",
  role: UserRole,
): { ok: true; expiresAt: string; demoOtpForTesting: string } | { ok: false; error: string } {
  const state = getState();
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return { ok: false, error: "Booking not found." };

  const code = String(crypto.randomInt(100000, 999999));
  const expiresAtMs = Date.now() + 15 * 60 * 1000;
  const vault = getOtpVault();
  vault.set(`${bookingId}:${stage}`, {
    hash: hashOtp(bookingId, stage, code),
    expiresAt: expiresAtMs,
    attemptsLeft: 3,
    stage,
  });

  appendAudit(role, "GENERATE_OTP", "otp", bookingId, { stage });
  return {
    ok: true,
    expiresAt: new Date(expiresAtMs).toISOString(),
    demoOtpForTesting: code,
  };
}

export function verifyServerOtp(
  bookingId: string,
  stage: "pickup" | "delivery",
  code: string,
  role: UserRole,
): { ok: true; booking: BookingRecord } | { ok: false; error: string } {
  const state = getState();
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return { ok: false, error: "Booking not found." };

  const vault = getOtpVault();
  const key = `${bookingId}:${stage}`;
  const entry = vault.get(key);
  if (!entry) return { ok: false, error: `No active ${stage} OTP generated. Please request a new OTP.` };
  if (Date.now() > entry.expiresAt) {
    vault.delete(key);
    return { ok: false, error: `${stage} OTP has expired. Generate a new code.` };
  }
  if (entry.attemptsLeft <= 0) {
    return { ok: false, error: `Maximum OTP attempts exceeded for ${booking.reference}. Request a new OTP.` };
  }

  const submittedHash = hashOtp(bookingId, stage, code.trim());
  if (submittedHash !== entry.hash) {
    entry.attemptsLeft -= 1;
    appendAudit(role, "OTP_FAILED_ATTEMPT", "otp", bookingId, { stage, attemptsLeft: entry.attemptsLeft });
    return { ok: false, error: `Invalid ${stage} OTP. ${entry.attemptsLeft} attempt(s) remaining.` };
  }

  vault.delete(key);
  const now = new Date().toISOString();
  if (stage === "pickup") {
    booking.pickupVerified = true;
    booking.bookingState = "Picked up";
    booking.status = "Picked up";
  } else {
    booking.deliveryVerified = true;
    booking.bookingState = "Delivered";
    booking.status = "Delivered";
  }
  const desc = stage === "pickup" ? "Pickup handover verified via server OTP." : "Delivery handover verified via server OTP.";
  booking.timeline.push({ status: booking.status, timestamp: now, note: desc });
  booking.trackingEvents = booking.trackingEvents ?? [];
  booking.trackingEvents.push({
    eventId: `${booking.id}-EVT-${booking.trackingEvents.length + 1}`,
    bookingId: booking.id,
    eventType: booking.status,
    location: stage === "pickup" ? booking.from : booking.to,
    timestamp: now,
    description: desc,
    source: "manual_milestone",
    createdBy: role,
  });

  appendAudit(role, "VERIFY_OTP_SUCCESS", "otp", bookingId, { stage });
  return { ok: true, booking: { ...booking, pickupOtp: null, deliveryOtp: null } };
}

export function createSupportCase(
  input: {
    bookingId?: string;
    targetId?: string;
    issueCategory: SupportCase["issueCategory"];
    description: string;
    evidence?: string;
  },
  role: UserRole,
): { ok: true; supportCase: SupportCase } | { ok: false; error: string } {
  if (!input.description.trim()) return { ok: false, error: "Issue description is required." };
  const state = getState();
  const supportCase: SupportCase = {
    caseId: `CASE-${100 + state.supportCases.length + 1}`,
    ...(input.bookingId !== undefined ? { bookingId: input.bookingId } : {}),
    ...(input.targetId !== undefined ? { targetId: input.targetId } : {}),
    userId: `USR-${role.toUpperCase()}`,
    userRole: role,
    issueCategory: input.issueCategory,
    description: input.description.trim(),
    ...(input.evidence !== undefined ? { evidence: input.evidence.trim() } : {}),
    caseStatus: "open",
    createdAt: new Date().toISOString(),
  };
  state.supportCases.unshift(supportCase);
  appendAudit(role, "CREATE_SUPPORT_CASE", "support_case", supportCase.caseId, { category: supportCase.issueCategory });
  return { ok: true, supportCase };
}

export function adminModerateAction(
  action: "verify_transporter" | "verify_vehicle" | "pause_listing" | "activate_listing" | "resolve_case",
  targetId: string,
  role: UserRole,
  resolutionNote?: string,
): { ok: true } | { ok: false; error: string; status: number } {
  if (role !== "admin") {
    return { ok: false, error: "Forbidden: Administrator role required.", status: 403 };
  }
  const state = getState();
  if (action === "resolve_case") {
    const c = state.supportCases.find((sc) => sc.caseId === targetId);
    if (!c) return { ok: false, error: "Support case not found.", status: 404 };
    c.caseStatus = "resolved";
    c.resolution = resolutionNote?.trim() || "Reviewed and resolved by administrator.";
    appendAudit(role, "ADMIN_RESOLVE_CASE", "support_case", targetId);
    return { ok: true };
  }

  const listing = state.vehicles.find((v) => v.id === targetId);
  if (!listing) return { ok: false, error: "Listing not found.", status: 404 };
  if (action === "pause_listing") listing.tripStatus = "Paused";
  if (action === "activate_listing") listing.tripStatus = "Active";
  if (action === "verify_transporter" && listing.verificationTier) {
    listing.verificationTier.identityVerified = true;
    listing.verificationTier.transporterVerified = true;
  }
  if (action === "verify_vehicle" && listing.verificationTier) {
    listing.verificationTier.vehicleVerified = true;
  }
  appendAudit(role, `ADMIN_${action.toUpperCase()}`, "verification", targetId);
  return { ok: true };
}

export function recordSearchMetric(hasMatch: boolean) {
  const state = getState();
  state.searchCount += 1;
  if (hasMatch) state.searchWithMatchCount += 1;
}

export function toggleSavedMatch(listingId: string): string[] {
  const state = getState();
  if (state.savedMatchIds.includes(listingId)) {
    state.savedMatchIds = state.savedMatchIds.filter((id) => id !== listingId);
  } else {
    state.savedMatchIds = [...state.savedMatchIds, listingId];
  }
  return state.savedMatchIds;
}

export function searchMarketplaceCapacity(query: {
  from: string;
  to: string;
  date: string;
  cargoCategory: CargoCategory;
  weightKg: number;
  volumeM3: number;
  specialRequirements?: string;
  vehicleCategory?: VehicleCategory;
}) {
  const state = getState();
  const matches = matchCapacity(query, state.vehicles);
  recordSearchMetric(matches.length > 0);
  return matches;
}

export function resetMarketplaceToSeed(role: UserRole) {
  globalStore.__capacityLinkStore = undefined;
  globalStore.__capacityLinkOtpVault = new Map();
  globalStore.__capacityLinkIdempotency = new Map();
  appendAudit(role, "RESET_DEMO_DATA", "system", "marketplace");
  return getPublicMarketplaceSnapshot(role);
}
