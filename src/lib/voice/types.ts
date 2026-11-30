import type { BookingRecord, CargoCategory, Listing, ShipmentRequest, VehicleCategory, VehicleType } from "@/lib/listings";
import type { UserProfile } from "@/lib/demo-store";
import type { MatchResult } from "@/lib/matching";

export type SupportedLanguage = "en" | "te" | "hi" | "ta" | "kn" | "ml" | "mr";

export type AssistantState =
  | "IDLE"
  | "LISTENING"
  | "PROCESSING"
  | "SPEAKING"
  | "ERROR"
  | "CONFIRMATION_REQUIRED";

export type AssistantIntent =
  | "FIND_CAPACITY"
  | "POST_SHIPMENT"
  | "LIST_CAPACITY"
  | "MATCH_SHIPMENT"
  | "REVERSE_LOAD"
  | "BOOK_CAPACITY"
  | "TRACK_SHIPMENT"
  | "CANCEL_BOOKING"
  | "UPDATE_SHIPMENT"
  | "PRICING_INFORMATION"
  | "REPORT_ISSUE"
  | "NAVIGATION"
  | "HELP"
  | "CREATE_PROFILE"
  | "VIEW_PROFILE"
  | "EDIT_PROFILE"
  | "UPDATE_PROFILE"
  | "ADD_VEHICLE"
  | "REMOVE_VEHICLE"
  | "UPDATE_VEHICLE"
  | "UPDATE_BUSINESS_INFORMATION"
  | "UPDATE_ROUTE_PREFERENCES"
  | "UPDATE_CONTACT_INFORMATION"
  | "COMPARE_VEHICLES"
  | "COMPARE_TRANSPORTERS"
  | "COMPARE_PRICES"
  | "COMPARE_DELIVERY_ESTIMATES"
  | "COMPARE_CAPACITY"
  | "CHANGE_LANGUAGE"
  | "SET_VOICE_LANGUAGE"
  | "CHANGE_SPEECH_VOICE"
  | "REPEAT_RESPONSE"
  | "SLOWER_SPEECH"
  | "STOP_SPEAKING"
  | "RESUME_SPEAKING"
  | "CONFIRM_YES"
  | "CONFIRM_NO"
  | "UNKNOWN";

export type ExtractedEntities = {
  from?: string;
  to?: string;
  date?: string;
  when?: string;
  weightKg?: number;
  volumeM3?: number;
  cargoCategory?: CargoCategory;
  description?: string;
  budgetInr?: number;
  handlingRequirements?: string;
  vehicleType?: VehicleType;
  transporterName?: string;
  vehicleNumber?: string;
  ratePerKg?: number;
  restrictions?: string[];
  bookingReference?: string;
  selectionIndex?: number;
  targetPage?: string;
  targetLanguage?: SupportedLanguage;
  helpTopic?: "overview" | "reverse_load" | "post_shipment" | "list_capacity" | "matching" | "limitations";
  userName?: string;
  businessName?: string;
  phone?: string;
  email?: string;
  profileType?: "customer" | "transporter" | "business";
  address?: string;
  location?: string;
  services?: string;
  routeAction?: "add" | "remove";
  routeCity?: string;
  comparisonCriteria?: "price" | "capacity" | "delivery" | "reliability" | "general";
  sortBy?: "price" | "capacity" | "delivery";
  vehicleCategory?: VehicleCategory;
  minAvailablePct?: number;
  maxTotalCapacityKg?: number;
  compareCities?: string[];
};

export type PendingConfirmation = {
  intent:
    | "POST_SHIPMENT"
    | "LIST_CAPACITY"
    | "BOOK_CAPACITY"
    | "CANCEL_BOOKING"
    | "UPDATE_SHIPMENT"
    | "REPORT_ISSUE"
    | "CREATE_PROFILE"
    | "UPDATE_PROFILE"
    | "REMOVE_VEHICLE";
  summary: string;
  payload: Record<string, unknown>;
};

export type ConversationContext = {
  language: SupportedLanguage;
  preferredLanguage: SupportedLanguage | "auto";
  speechRate: number;
  lastAssistantReply: string;
  lastIntent: AssistantIntent | null;
  entities: ExtractedEntities;
  lastMatches: MatchResult[];
  lastReverseVehicles: Listing[];
  lastReverseShipments: ShipmentRequest[];
  lastBookingId: string | null;
  lastShipmentId: string | null;
  pendingConfirmation: PendingConfirmation | null;
};

export type ComparisonRow = {
  rank: number;
  id: string;
  transporter: string;
  vehicleType: string;
  route: string;
  departure: string;
  estimatedArrival: string;
  capacityKg: number;
  volumeM3: number;
  ratePerKg: number;
  estimatedCostInr: number;
  reliabilityDemo: number;
  score: number;
};

export type AssistantCard =
  | { type: "matches"; title: string; matches: MatchResult[] }
  | { type: "comparison"; title: string; rows: ComparisonRow[] }
  | { type: "profile"; profile: UserProfile; missingFields: string[] }
  | { type: "reverse_load"; from: string; to: string; vehicles: Listing[]; shipments: ShipmentRequest[] }
  | { type: "confirmation"; confirmation: PendingConfirmation }
  | { type: "booking"; booking: BookingRecord }
  | { type: "tracking"; booking: BookingRecord }
  | { type: "shipment"; shipment: ShipmentRequest }
  | { type: "listing"; listing: Listing };

export type AssistantMessage = {
  id: string;
  sender: "assistant" | "user";
  text: string;
  language: SupportedLanguage;
  intent?: AssistantIntent;
  card?: AssistantCard;
  timestamp: string;
};

export const LANGUAGE_LABELS: Record<SupportedLanguage, { name: string; native: string; bcp47: string }> = {
  en: { name: "English", native: "English", bcp47: "en-IN" },
  te: { name: "Telugu", native: "తెలుగు", bcp47: "te-IN" },
  hi: { name: "Hindi", native: "हिन्दी", bcp47: "hi-IN" },
  ta: { name: "Tamil", native: "தமிழ்", bcp47: "ta-IN" },
  kn: { name: "Kannada", native: "ಕನ್ನಡ", bcp47: "kn-IN" },
  ml: { name: "Malayalam", native: "മലയാളം", bcp47: "ml-IN" },
  mr: { name: "Marathi", native: "मराठी", bcp47: "mr-IN" },
};
