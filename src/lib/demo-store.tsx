import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  initialBookings,
  initialShipments,
  listings as initialListings,
  type BookingRecord,
  type CargoCategory,
  type Listing,
  type ShipmentRequest,
  type ShipmentStatus,
} from "./listings";
import type {
  AuditLogEntry,
  BookingState,
  MarketplaceAnalytics,
  NotificationItem,
  SupportCase,
  TripStatus,
  UserRole,
} from "./marketplace-types";

const STORAGE_KEY = "capacitylink-demo-state-v2";

function deduplicateVehicles(list: Listing[]): Listing[] {
  const seen = new Set<string>();
  return list.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export type NewVehicleInput = Omit<
  Listing,
  | "id"
  | "reliabilityScore"
  | "corridorTag"
  | "vehicleName"
  | "vehicleCategory"
  | "fromState"
  | "toState"
  | "region"
  | "estimatedDuration"
  | "availablePct"
  | "illustrativePriceInr"
  | "cargoCompatibility"
  | "status"
  | "isDemo"
> &
  Partial<
    Pick<
      Listing,
      | "vehicleName"
      | "vehicleCategory"
      | "fromState"
      | "toState"
      | "region"
      | "estimatedDuration"
      | "availablePct"
      | "illustrativePriceInr"
      | "cargoCompatibility"
    >
  >;
type NewShipmentInput = Omit<ShipmentRequest, "id" | "createdAt">;
type CreateBookingInput = {
  listing: Listing;
  cargoCategory: CargoCategory;
  weightKg: number;
  volumeM3: number;
};

export type ProfileVehicle = {
  id: string;
  type: string;
  registration: string;
  capacityKg: number;
};

export type UserProfile = {
  id: string;
  accountType: "customer" | "transporter" | "business";
  name: string;
  businessName: string;
  phone: string;
  email: string;
  address: string;
  location: string;
  businessDescription: string;
  services: string;
  preferredRoutes: string[];
  vehicles: ProfileVehicle[];
  verificationStatus: string;
  photoLabel: string;
};

const EMPTY_PROFILE: UserProfile = {
  id: "USR-DEMO-101",
  accountType: "customer",
  name: "",
  businessName: "",
  phone: "",
  email: "",
  address: "",
  location: "",
  businessDescription: "",
  services: "",
  preferredRoutes: [],
  vehicles: [],
  verificationStatus: "Demo (Not Verified)",
  photoLabel: "",
};

type DemoContextValue = {
  vehicles: Listing[];
  shipments: ShipmentRequest[];
  bookings: BookingRecord[];
  profile: UserProfile;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  supportCases: SupportCase[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  savedMatchIds: string[];
  analytics: MarketplaceAnalytics | null;
  serverSynced: boolean;
  refreshMarketplace: () => Promise<void>;
  requestBookingServer: (input: CreateBookingInput & { shipmentId?: string; from?: string; to?: string; idempotencyKey?: string }) => Promise<{ ok: boolean; booking?: BookingRecord; error?: string }>;
  transitionBookingServer: (bookingId: string, targetState: BookingState, note?: string, location?: string) => Promise<{ ok: boolean; error?: string }>;
  generateServerOtpAction: (bookingId: string, stage: "pickup" | "delivery") => Promise<{ ok: boolean; expiresAt?: string; demoOtpForTesting?: string; error?: string }>;
  verifyServerOtpAction: (bookingId: string, stage: "pickup" | "delivery", code: string) => Promise<{ ok: boolean; error?: string }>;
  updateTripStatusServer: (listingId: string, status: TripStatus) => Promise<{ ok: boolean; error?: string }>;
  createSupportCaseServer: (input: { bookingId?: string; targetId?: string; issueCategory: SupportCase["issueCategory"]; description: string; evidence?: string }) => Promise<{ ok: boolean; error?: string }>;
  adminModerateServer: (modAction: "verify_transporter" | "verify_vehicle" | "pause_listing" | "activate_listing" | "resolve_case", targetId: string, resolutionNote?: string) => Promise<{ ok: boolean; error?: string }>;
  toggleSavedMatchServer: (listingId: string) => Promise<void>;
  addVehicleCapacity: (input: NewVehicleInput) => Listing;
  addShipment: (input: NewShipmentInput) => ShipmentRequest;
  createBooking: (input: CreateBookingInput) => BookingRecord;
  cancelBooking: (bookingId: string) => void;
  generateOtp: (bookingId: string, kind: "pickup" | "delivery") => string;
  verifyOtp: (bookingId: string, kind: "pickup" | "delivery", code: string) => { ok: boolean; message: string };
  advanceStatus: (bookingId: string, status: ShipmentStatus, note?: string) => void;
  updateShipment: (shipmentId: string, patch: Partial<Pick<ShipmentRequest, "date" | "weightKg" | "volumeM3" | "to" | "description">>) => ShipmentRequest | null;
  updateBookingDate: (bookingId: string, newDate: string) => BookingRecord | null;
  updateProfile: (patch: Partial<Omit<UserProfile, "id" | "vehicles">>) => UserProfile;
  addProfileVehicle: (v: Omit<ProfileVehicle, "id">) => ProfileVehicle;
  updateProfileVehicle: (id: string, patch: Partial<Omit<ProfileVehicle, "id">>) => ProfileVehicle | null;
  removeProfileVehicle: (id: string) => boolean;
  addPreferredRoute: (city: string) => string[];
  removePreferredRoute: (city: string) => string[];
  resetDemoData: () => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);

function nowLabel() {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
}

function randomFourDigit() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [vehicles, setVehicles] = useState<Listing[]>(initialListings);
  const [shipments, setShipments] = useState<ShipmentRequest[]>(initialShipments);
  const [bookings, setBookings] = useState<BookingRecord[]>(initialBookings);
  const [profile, setProfile] = useState<UserProfile>(EMPTY_PROFILE);
  const [activeRole, setActiveRole] = useState<UserRole>("shipper");
  const [supportCases, setSupportCases] = useState<SupportCase[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [savedMatchIds, setSavedMatchIds] = useState<string[]>([]);
  const [analytics, setAnalytics] = useState<MarketplaceAnalytics | null>(null);
  const [serverSynced, setServerSynced] = useState(false);
  const [hydrated, setHydrated] = useState(false);

type MarketplaceSnapshotPayload = {
  ok?: boolean;
  error?: string;
  vehicles?: Listing[];
  shipments?: ShipmentRequest[];
  bookings?: BookingRecord[];
  supportCases?: SupportCase[];
  notifications?: NotificationItem[];
  auditLogs?: AuditLogEntry[];
  savedMatchIds?: string[];
  analytics?: MarketplaceAnalytics;
  snapshot?: MarketplaceSnapshotPayload;
  booking?: BookingRecord;
  expiresAt?: string;
  demoOtpForTesting?: string;
};

  const applyServerSnapshot = useCallback((snap: MarketplaceSnapshotPayload) => {
    if (Array.isArray(snap.vehicles)) setVehicles(deduplicateVehicles(snap.vehicles));
    if (Array.isArray(snap.shipments)) setShipments(snap.shipments);
    if (Array.isArray(snap.bookings)) setBookings(snap.bookings);
    if (Array.isArray(snap.supportCases)) setSupportCases(snap.supportCases);
    if (Array.isArray(snap.notifications)) setNotifications(snap.notifications);
    if (Array.isArray(snap.auditLogs)) setAuditLogs(snap.auditLogs);
    if (Array.isArray(snap.savedMatchIds)) setSavedMatchIds(snap.savedMatchIds);
    if (snap.analytics && typeof snap.analytics === "object") setAnalytics(snap.analytics);
    setServerSynced(true);
  }, []);

  const postMarketplaceAction = useCallback(
    async (payload: Record<string, unknown>) => {
      const res = await fetch("/api/marketplace", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-capacitylink-role": activeRole },
        body: JSON.stringify({ ...payload, role: activeRole }),
      });
      const data = (await res.json()) as MarketplaceSnapshotPayload;
      if (data.snapshot && typeof data.snapshot === "object") {
        applyServerSnapshot(data.snapshot);
      }
      return { res, data };
    },
    [activeRole, applyServerSnapshot],
  );

  const refreshMarketplace = useCallback(async () => {
    try {
      const res = await fetch(`/api/marketplace?role=${encodeURIComponent(activeRole)}`, {
        headers: { "x-capacitylink-role": activeRole },
      });
      if (!res.ok) return;
      const data = (await res.json()) as MarketplaceSnapshotPayload;
      if (data.ok) applyServerSnapshot(data);
    } catch {
      // Offline / SSR fallback keeps local state
    }
  }, [activeRole, applyServerSnapshot]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          vehicles?: Listing[];
          shipments?: ShipmentRequest[];
          bookings?: BookingRecord[];
          profile?: UserProfile;
          activeRole?: UserRole;
        };
        if (Array.isArray(parsed.vehicles) && parsed.vehicles.length > 0) {
          setVehicles(deduplicateVehicles(parsed.vehicles));
        }
        if (Array.isArray(parsed.shipments)) setShipments(parsed.shipments);
        if (Array.isArray(parsed.bookings)) setBookings(parsed.bookings);
        if (parsed.profile && typeof parsed.profile === "object") setProfile({ ...EMPTY_PROFILE, ...parsed.profile });
        if (parsed.activeRole) setActiveRole(parsed.activeRole);
      }
    } catch {
      // Ignore malformed local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) {
      void refreshMarketplace();
    }
  }, [hydrated, activeRole, refreshMarketplace]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ vehicles, shipments, bookings, profile, activeRole }));
    } catch {
      // Ignore storage quota errors
    }
  }, [vehicles, shipments, bookings, profile, activeRole, hydrated]);

  const value = useMemo<DemoContextValue>(
    () => ({
      vehicles,
      shipments,
      bookings,
      profile,
      activeRole,
      setActiveRole,
      supportCases,
      notifications,
      auditLogs,
      savedMatchIds,
      analytics,
      serverSynced,
      refreshMarketplace,
      requestBookingServer: async (input) => {
        try {
          const { res, data } = await postMarketplaceAction({
            action: "request_booking",
            booking: {
              listingId: input.listing.id,
              shipmentId: input.shipmentId,
              from: input.from ?? input.listing.from,
              to: input.to ?? input.listing.to,
              cargoCategory: input.cargoCategory,
              weightKg: input.weightKg,
              volumeM3: input.volumeM3,
              idempotencyKey: input.idempotencyKey,
            },
          });
          if (!res.ok || !data.ok) {
            return { ok: false, error: String(data.error ?? "Booking request failed.") };
          }
          return { ok: true, booking: data.booking as BookingRecord };
        } catch {
          return { ok: false, error: "Network error submitting booking request." };
        }
      },
      transitionBookingServer: async (bookingId, targetState, note, location) => {
        try {
          const { res, data } = await postMarketplaceAction({
            action: "transition_booking",
            bookingId,
            targetState,
            note,
            location,
          });
          if (!res.ok || !data.ok) return { ok: false, error: String(data.error ?? "Transition failed.") };
          return { ok: true };
        } catch {
          return { ok: false, error: "Network error updating booking." };
        }
      },
      generateServerOtpAction: async (bookingId, stage) => {
        try {
          const { res, data } = await postMarketplaceAction({ action: "generate_otp", bookingId, stage });
          if (!res.ok || !data.ok) return { ok: false, error: String(data.error ?? "OTP generation failed.") };
          return {
            ok: true,
            expiresAt: String(data.expiresAt ?? ""),
            demoOtpForTesting: String(data.demoOtpForTesting ?? ""),
          };
        } catch {
          return { ok: false, error: "Network error generating OTP." };
        }
      },
      verifyServerOtpAction: async (bookingId, stage, code) => {
        try {
          const { res, data } = await postMarketplaceAction({ action: "verify_otp", bookingId, stage, code });
          if (!res.ok || !data.ok) return { ok: false, error: String(data.error ?? "OTP verification failed.") };
          return { ok: true };
        } catch {
          return { ok: false, error: "Network error verifying OTP." };
        }
      },
      updateTripStatusServer: async (listingId, status) => {
        try {
          const { res, data } = await postMarketplaceAction({ action: "update_trip_status", listingId, status });
          if (!res.ok || !data.ok) return { ok: false, error: String(data.error ?? "Failed to update trip status.") };
          return { ok: true };
        } catch {
          return { ok: false, error: "Network error updating trip status." };
        }
      },
      createSupportCaseServer: async (input) => {
        try {
          const { res, data } = await postMarketplaceAction({ action: "create_support_case", supportCase: input });
          if (!res.ok || !data.ok) return { ok: false, error: String(data.error ?? "Failed to submit case.") };
          return { ok: true };
        } catch {
          return { ok: false, error: "Network error submitting support case." };
        }
      },
      adminModerateServer: async (modAction, targetId, resolutionNote) => {
        try {
          const { res, data } = await postMarketplaceAction({
            action: "admin_moderate",
            modAction,
            targetId,
            resolutionNote,
          });
          if (!res.ok || !data.ok) return { ok: false, error: String(data.error ?? "Moderation failed.") };
          return { ok: true };
        } catch {
          return { ok: false, error: "Network error performing moderation." };
        }
      },
      toggleSavedMatchServer: async (listingId) => {
        try {
          const { data } = await postMarketplaceAction({ action: "toggle_saved_match", listingId });
          if (Array.isArray(data.savedMatchIds)) setSavedMatchIds(data.savedMatchIds as string[]);
        } catch {
          setSavedMatchIds((prev) => (prev.includes(listingId) ? prev.filter((id) => id !== listingId) : [...prev, listingId]));
        }
      },
      addVehicleCapacity: (input) => {
        const created: Listing = {
          ...input,
          id: `CL-V${Math.floor(200 + Math.random() * 799)}`,
          vehicleName: input.vehicleName ?? input.type,
          vehicleCategory:
            input.vehicleCategory ??
            (input.type === "Refrigerated Van"
              ? "Refrigerated"
              : input.type === "Mini Truck"
                ? "Mini Truck"
                : input.type === "Pickup Van"
                  ? "Pickup"
                  : input.totalCapacityKg >= 10000
                    ? "Heavy Truck"
                    : "Light/Medium Truck"),
          fromState: input.fromState ?? "India",
          toState: input.toState ?? "India",
          region: input.region ?? "South",
          estimatedDuration: input.estimatedDuration ?? "6 hrs (est.)",
          availablePct: input.availablePct ?? Math.round((input.capacityKg / Math.max(1, input.totalCapacityKg)) * 100),
          illustrativePriceInr: input.illustrativePriceInr ?? input.capacityKg * input.ratePerKg,
          cargoCompatibility: input.cargoCompatibility ?? ["General cargo", "Packaged goods"],
          reliabilityScore: 93,
          corridorTag: `${input.from}–${input.to} Corridor`,
          status: "Demo Available",
          isDemo: true,
        };
        setVehicles((prev) => deduplicateVehicles([created, ...prev]));
        return created;
      },
      addShipment: (input) => {
        const created: ShipmentRequest = {
          ...input,
          id: `CL-SHP-${Math.floor(300 + Math.random() * 699)}`,
          createdAt: new Date().toISOString(),
        };
        setShipments((prev) => [created, ...prev]);
        return created;
      },
      createBooking: ({ listing, cargoCategory, weightKg, volumeM3 }) => {
        const num = Math.floor(1003 + Math.random() * 8996);
        const created: BookingRecord = {
          id: `BK-${num}`,
          reference: `CL-BK-2026-${num}`,
          listingId: listing.id,
          transporter: listing.transporter,
          vehicleType: listing.type,
          vehicleNumber: listing.vehicleNumber,
          from: listing.from,
          to: listing.to,
          date: listing.date,
          when: listing.when,
          cargoCategory,
          weightKg,
          volumeM3,
          estimatedTotalInr: Math.round(weightKg * listing.ratePerKg),
          status: "Booking confirmed",
          pickupOtp: randomFourDigit(),
          deliveryOtp: null,
          pickupVerified: false,
          deliveryVerified: false,
          createdAt: new Date().toISOString(),
          timeline: [
            { status: "Booking requested", timestamp: nowLabel(), note: `Demo booking requested for ${weightKg} kg (${cargoCategory}).` },
            { status: "Booking confirmed", timestamp: nowLabel(), note: `Reserved space on ${listing.vehicleNumber}.` },
          ],
        };
        setBookings((prev) => [created, ...prev]);
        setVehicles((prev) =>
          prev.map((v) =>
            v.id === listing.id
              ? {
                  ...v,
                  capacityKg: Math.max(0, v.capacityKg - weightKg),
                  volumeM3: Math.max(0, Number((v.volumeM3 - volumeM3).toFixed(2))),
                }
              : v,
          ),
        );
        return created;
      },
      cancelBooking: (bookingId) => {
        const target = bookings.find((b) => b.id === bookingId);
        if (!target || target.status === "Cancelled" || target.status === "Delivered") return;
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: "Cancelled",
                  timeline: [
                    ...b.timeline,
                    { status: "Cancelled", timestamp: nowLabel(), note: "Cancelled in demo mode; capacity restored." },
                  ],
                }
              : b,
          ),
        );
        setVehicles((prev) =>
          prev.map((v) =>
            v.id === target.listingId
              ? {
                  ...v,
                  capacityKg: Math.min(v.totalCapacityKg, v.capacityKg + target.weightKg),
                  volumeM3: Number((v.volumeM3 + target.volumeM3).toFixed(2)),
                }
              : v,
          ),
        );
      },
      generateOtp: (bookingId, kind) => {
        const code = randomFourDigit();
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  pickupOtp: kind === "pickup" ? code : b.pickupOtp,
                  deliveryOtp: kind === "delivery" ? code : b.deliveryOtp,
                }
              : b,
          ),
        );
        return code;
      },
      verifyOtp: (bookingId, kind, code) => {
        const target = bookings.find((b) => b.id === bookingId);
        if (!target) return { ok: false, message: "Booking not found." };
        const expected = kind === "pickup" ? target.pickupOtp : target.deliveryOtp;
        if (!expected) return { ok: false, message: `Generate a ${kind} verification code first.` };
        if (code.trim() !== expected) return { ok: false, message: "Code does not match the generated demo OTP." };

        const nextStatus: ShipmentStatus = kind === "pickup" ? "Picked up" : "Delivered";
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: nextStatus,
                  pickupVerified: kind === "pickup" ? true : b.pickupVerified,
                  deliveryVerified: kind === "delivery" ? true : b.deliveryVerified,
                  timeline: [
                    ...b.timeline,
                    {
                      status: nextStatus,
                      timestamp: nowLabel(),
                      note: `Demo ${kind} OTP (${expected}) verified.`,
                    },
                  ],
                }
              : b,
          ),
        );
        return { ok: true, message: `${kind === "pickup" ? "Pickup" : "Delivery"} confirmed in demo mode.` };
      },
      advanceStatus: (bookingId, status, note) => {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status,
                  timeline: [
                    ...b.timeline,
                    {
                      status,
                      timestamp: nowLabel(),
                      note: note ?? `Status updated to ${status} (demo).`,
                    },
                  ],
                }
              : b,
          ),
        );
      },
      updateShipment: (shipmentId, patch) => {
        const target = shipments.find((s) => s.id === shipmentId);
        if (!target) return null;
        const updated: ShipmentRequest = { ...target, ...patch };
        setShipments((prev) => prev.map((s) => (s.id === shipmentId ? updated : s)));
        return updated;
      },
      updateBookingDate: (bookingId, newDate) => {
        const target = bookings.find((b) => b.id === bookingId);
        if (!target || target.status === "Cancelled" || target.status === "Delivered") return null;
        const updated: BookingRecord = {
          ...target,
          date: newDate,
          timeline: [
            ...target.timeline,
            { status: target.status, timestamp: nowLabel(), note: `Pickup date updated to ${newDate} (demo).` },
          ],
        };
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
        return updated;
      },
      updateProfile: (patch) => {
        const next: UserProfile = { ...profile, ...patch };
        setProfile(next);
        return next;
      },
      addProfileVehicle: (v) => {
        const created: ProfileVehicle = { ...v, id: `VEH-${Math.floor(100 + Math.random() * 899)}` };
        setProfile((prev) => ({ ...prev, vehicles: [...prev.vehicles, created] }));
        return created;
      },
      updateProfileVehicle: (id, patch) => {
        const target = profile.vehicles.find((v) => v.id === id);
        if (!target) return null;
        const updated = { ...target, ...patch };
        setProfile((prev) => ({
          ...prev,
          vehicles: prev.vehicles.map((v) => (v.id === id ? updated : v)),
        }));
        return updated;
      },
      removeProfileVehicle: (id) => {
        const exists = profile.vehicles.some((v) => v.id === id);
        if (!exists) return false;
        setProfile((prev) => ({ ...prev, vehicles: prev.vehicles.filter((v) => v.id !== id) }));
        return true;
      },
      addPreferredRoute: (city) => {
        const clean = city.trim();
        if (!clean) return profile.preferredRoutes;
        const next = profile.preferredRoutes.some((r) => r.toLowerCase() === clean.toLowerCase())
          ? profile.preferredRoutes
          : [...profile.preferredRoutes, clean];
        setProfile((prev) => ({ ...prev, preferredRoutes: next }));
        return next;
      },
      removePreferredRoute: (city) => {
        const clean = city.trim().toLowerCase();
        const next = profile.preferredRoutes.filter((r) => r.toLowerCase() !== clean);
        setProfile((prev) => ({ ...prev, preferredRoutes: next }));
        return next;
      },
      resetDemoData: () => {
        setVehicles(initialListings);
        setShipments(initialShipments);
        setBookings(initialBookings);
        setProfile(EMPTY_PROFILE);
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Ignore
        }
      },
    }),
    [vehicles, shipments, bookings, profile, activeRole, supportCases, notifications, auditLogs, savedMatchIds, analytics, serverSynced, refreshMarketplace, postMarketplaceAction],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemoStore() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemoStore must be used inside DemoProvider");
  return ctx;
}
