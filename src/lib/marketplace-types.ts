export type UserRole = "shipper" | "transporter" | "business" | "admin";

export type TripStatus = "Draft" | "Active" | "Paused" | "Completed" | "Cancelled";

export type BookingState =
  | "Draft"
  | "Requested"
  | "Accepted"
  | "Rejected"
  | "Confirmed"
  | "Pickup scheduled"
  | "Picked up"
  | "In transit"
  | "Delivered"
  | "Completed"
  | "Cancelled"
  | "Disputed";

export type VerificationTier = {
  phoneVerified: boolean;
  identityVerified: boolean;
  vehicleVerified: boolean;
  transporterVerified: boolean;
  completedJobsCount: number;
  rating: number;
};

export type CapacitySegment = {
  segmentId: string;
  tripId: string;
  originStop: string;
  destinationStop: string;
  sequence: number;
  availableWeightKg: number;
  availableVolumeM3: number;
  reservedWeightKg: number;
  reservedVolumeM3: number;
  reservationStatus: "available" | "partial" | "full";
};

export type TrackingEvent = {
  eventId: string;
  bookingId: string;
  eventType: string;
  location: string;
  timestamp: string;
  description: string;
  source: "manual_milestone" | "system";
  createdBy: string;
  evidenceRef?: string;
};

export type SupportCase = {
  caseId: string;
  bookingId?: string;
  targetId?: string;
  userId: string;
  userRole: UserRole;
  issueCategory: "fraud" | "suspicious_listing" | "damage" | "delay" | "verification_appeal" | "other";
  description: string;
  evidence?: string;
  caseStatus: "open" | "under_review" | "resolved" | "dismissed";
  resolution?: string;
  createdAt: string;
};

export type AuditLogEntry = {
  logId: string;
  userId: string;
  userRole: UserRole;
  action: string;
  entityType: "trip" | "shipment" | "booking" | "otp" | "verification" | "support_case" | "system";
  entityId: string;
  timestamp: string;
  metadata?: Record<string, string | number | boolean>;
};

export type NotificationItem = {
  id: string;
  userRole: UserRole | "all";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  bookingId?: string;
};

export type ScoringWeights = {
  route: number;
  schedule: number;
  price: number;
  capacity: number;
  reliability: number;
  freshness: number;
};

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  route: 35,
  schedule: 20,
  price: 20,
  capacity: 10,
  reliability: 10,
  freshness: 5,
};

export type MarketplaceAnalytics = {
  totalShipments: number;
  activeShipments: number;
  availableTrips: number;
  totalAvailableCapacityKg: number;
  totalReservedCapacityKg: number;
  capacityUtilizationPct: number;
  bookingRequestsCount: number;
  acceptedBookingsCount: number;
  completedBookingsCount: number;
  cancelledBookingsCount: number;
  disputedBookingsCount: number;
  bookingAcceptanceRatePct: number;
  cancellationRatePct: number;
  disputeRatePct: number;
  openSupportCasesCount: number;
  searchCount: number;
  searchWithMatchCount: number;
  searchToMatchRatePct: number;
};

export function buildRouteSegments(
  tripId: string,
  routeStops: string[],
  availableWeightKg: number,
  availableVolumeM3: number,
): CapacitySegment[] {
  const cleanStops = routeStops.map((s) => s.trim()).filter(Boolean);
  if (cleanStops.length < 2) return [];
  const segments: CapacitySegment[] = [];
  for (let i = 0; i < cleanStops.length - 1; i++) {
    segments.push({
      segmentId: `${tripId}-SEG-${i + 1}`,
      tripId,
      originStop: cleanStops[i]!,
      destinationStop: cleanStops[i + 1]!,
      sequence: i + 1,
      availableWeightKg,
      availableVolumeM3,
      reservedWeightKg: 0,
      reservedVolumeM3: 0,
      reservationStatus: availableWeightKg > 0 ? "available" : "full",
    });
  }
  return segments;
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "Protected until booking";
  return `+91 ••••• •${digits.slice(-4)}`;
}

export function maskVehicleNumber(reg: string): string {
  const trimmed = reg.trim();
  if (trimmed.length <= 4) return trimmed;
  return `${trimmed.slice(0, 5)}••${trimmed.slice(-2)}`;
}
