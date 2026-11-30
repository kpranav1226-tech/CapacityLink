import {
  buildRouteSegments,
  type BookingState,
  type CapacitySegment,
  type TrackingEvent,
  type TripStatus,
  type VerificationTier,
} from "./marketplace-types";

export type CargoCategory =
  | "General Parcels"
  | "FMCG & Retail"
  | "Electronics"
  | "Agri & Produce"
  | "Textiles"
  | "Industrial Parts"
  | "Fragile Goods"
  | "Perishables";

export type VehicleType =
  | "Truck"
  | "Mini Truck"
  | "Container Truck"
  | "Pickup Van"
  | "Refrigerated Van"
  | "Bus (Cargo Hold)";

export type VehicleCategory =
  | "Mini Truck"
  | "Pickup"
  | "Light/Medium Truck"
  | "Heavy Truck"
  | "Refrigerated";

export type IndiaRegion = "South" | "North" | "West" | "East" | "Central";

export type ShipmentStatus =
  | "Booking requested"
  | "Booking confirmed"
  | "Pickup scheduled"
  | "Picked up"
  | "In transit"
  | "Delivered"
  | "Cancelled";

export type Listing = {
  id: string;
  vehicleName: string;
  transporter: string;
  vehicleNumber: string;
  type: VehicleType;
  vehicleCategory: VehicleCategory;
  from: string;
  fromState: string;
  to: string;
  toState: string;
  region: IndiaRegion;
  date: string;
  when: string;
  estimatedArrival: string;
  estimatedDuration: string;
  totalCapacityKg: number;
  capacityKg: number;
  availablePct: number;
  volumeM3: number;
  illustrativePriceInr: number;
  ratePerKg: number;
  cargoCompatibility: string[];
  restrictions: string[];
  reliabilityScore: number;
  contactPhone: string;
  corridorTag: string;
  status: "Demo Available";
  isDemo: true;
  isReturnTrip?: boolean;
  intermediateStops?: string[];
  routeStops?: string[];
  segments?: CapacitySegment[];
  tripStatus?: TripStatus;
  verificationTier?: VerificationTier;
  lastConfirmedAt?: string;
  priceBasis?: "Per kg estimate" | "Fixed trip quote" | "Corridor estimate";
};

export type ShipmentRequest = {
  id: string;
  from: string;
  to: string;
  date: string;
  deliveryDeadline?: string;
  cargoCategory: CargoCategory;
  weightKg: number;
  volumeM3: number;
  dimensions?: string;
  fragility?: "Standard" | "Fragile" | "High-value";
  description: string;
  budgetInr: number;
  handlingRequirements: string;
  contactName?: string;
  contactPhone?: string;
  createdAt: string;
};

export type BookingRecord = {
  id: string;
  reference: string;
  shipmentId?: string;
  listingId: string;
  transporter: string;
  vehicleType: VehicleType;
  vehicleNumber: string;
  from: string;
  to: string;
  date: string;
  when: string;
  cargoCategory: CargoCategory;
  weightKg: number;
  volumeM3: number;
  estimatedTotalInr: number;
  agreedPriceInr?: number;
  status: ShipmentStatus;
  bookingState?: BookingState;
  pickupOtp: string | null;
  deliveryOtp: string | null;
  pickupVerified: boolean;
  deliveryVerified: boolean;
  createdAt: string;
  timeline: { status: ShipmentStatus; timestamp: string; note: string }[];
  trackingEvents?: TrackingEvent[];
};

export const INDIAN_CITIES = [
  "Chennai",
  "Bengaluru",
  "Hyderabad",
  "Vijayawada",
  "Mumbai",
  "Pune",
  "Delhi",
  "Jaipur",
  "Kolkata",
  "Bhubaneswar",
  "Ahmedabad",
  "Kochi",
  "Chittoor",
  "Lucknow",
  "Guwahati",
  "Siliguri",
  "Nagpur",
  "Bhopal",
  "Coimbatore",
  "Madurai",
  "Visakhapatnam",
  "Surat",
  "Vadodara",
  "Patna",
  "Ranchi",
  "Tirupati",
  "Chandigarh",
  "Nashik",
  "Mysuru",
  "Raipur",
  "Mangaluru",
  "Amritsar",
  "Ludhiana",
  "Kanpur",
  "Varanasi",
  "Salem",
  "Jodhpur",
  "Guntur",
  "Indore",
  "Cuttack",
  "Anantapur",
] as const;

export const CARGO_CATEGORIES: CargoCategory[] = [
  "General Parcels",
  "FMCG & Retail",
  "Electronics",
  "Agri & Produce",
  "Textiles",
  "Industrial Parts",
  "Fragile Goods",
  "Perishables",
];

type SeedSpec = [
  id: string,
  vehicleName: string,
  type: VehicleType,
  vehicleCategory: VehicleCategory,
  from: string,
  fromState: string,
  to: string,
  toState: string,
  region: IndiaRegion,
  totalCapacityKg: number,
  capacityKg: number,
  availablePct: number,
  illustrativePriceInr: number,
  cargoCompatibility: string[],
  date: string,
  when: string,
  duration: string,
  transporter: string,
];

const RAW_30_VEHICLES: SeedSpec[] = [
  ["CL-DEMO-001", "Tata Ace / Mini Truck", "Mini Truck", "Mini Truck", "Chennai", "Tamil Nadu", "Bengaluru", "Karnataka", "South", 750, 400, 53, 3500, ["Small parcels", "Cartons", "Retail goods"], "2026-11-30", "08:00 AM", "6.5 hrs (est.)", "Coromandel Demo Movers"],
  ["CL-DEMO-002", "Eicher Light Commercial Truck", "Truck", "Light/Medium Truck", "Bengaluru", "Karnataka", "Hyderabad", "Telangana", "South", 3000, 1500, 50, 8500, ["General cargo", "Packaged goods"], "2026-11-30", "09:30 AM", "10 hrs (est.)", "Deccan Highway Demo"],
  ["CL-DEMO-003", "Ashok Leyland Dost", "Mini Truck", "Mini Truck", "Hyderabad", "Telangana", "Vijayawada", "Andhra Pradesh", "South", 1500, 900, 60, 5500, ["Retail goods", "Cartons", "Small industrial goods"], "2026-11-30", "10:00 AM", "5.5 hrs (est.)", "Telangana Express Demo"],
  ["CL-DEMO-004", "Tata LPT Truck", "Truck", "Light/Medium Truck", "Mumbai", "Maharashtra", "Pune", "Maharashtra", "West", 7000, 3000, 43, 9000, ["General cargo", "Commercial goods"], "2026-11-30", "02:30 PM", "4 hrs (est.)", "Sahyadri Demo Carriers"],
  ["CL-DEMO-005", "BharatBenz Medium Truck", "Truck", "Light/Medium Truck", "Delhi", "Delhi", "Jaipur", "Rajasthan", "North", 10000, 4000, 40, 13500, ["Industrial goods", "Commercial cargo"], "2026-12-01", "06:00 AM", "6 hrs (est.)", "Rajputana Freight Demo"],
  ["CL-DEMO-006", "Eicher Cargo Truck", "Truck", "Light/Medium Truck", "Kolkata", "West Bengal", "Bhubaneswar", "Odisha", "East", 5000, 2000, 40, 10000, ["Packaged goods", "General cargo"], "2026-12-01", "07:00 AM", "9 hrs (est.)", "Eastern Coastal Demo"],
  ["CL-DEMO-007", "Tata Heavy Truck", "Container Truck", "Heavy Truck", "Ahmedabad", "Gujarat", "Mumbai", "Maharashtra", "West", 16000, 6000, 38, 18000, ["Industrial cargo", "Bulk packaged goods"], "2026-12-01", "05:30 AM", "11 hrs (est.)", "Gujarat Freight Demo"],
  ["CL-DEMO-008", "Refrigerated Truck", "Refrigerated Van", "Refrigerated", "Kochi", "Kerala", "Chennai", "Tamil Nadu", "South", 5000, 2000, 40, 15000, ["Temperature-sensitive goods", "Food products"], "2026-12-01", "08:00 PM", "12 hrs (est.)", "Malabar Cold Chain Demo"],
  ["CL-DEMO-009", "Tata Ace", "Mini Truck", "Mini Truck", "Chittoor", "Andhra Pradesh", "Bengaluru", "Karnataka", "South", 750, 500, 67, 3000, ["Small parcels", "Retail cargo", "Cartons"], "2026-12-01", "07:00 AM", "4 hrs (est.)", "K Raghupathi Demo"],
  ["CL-DEMO-010", "Eicher Heavy Truck", "Container Truck", "Heavy Truck", "Lucknow", "Uttar Pradesh", "Delhi", "Delhi", "North", 12000, 5000, 42, 14000, ["General cargo", "Industrial goods"], "2026-12-01", "09:00 PM", "10 hrs (est.)", "Awadh Carriers Demo"],
  ["CL-DEMO-011", "Ashok Leyland Truck", "Truck", "Light/Medium Truck", "Guwahati", "Assam", "Siliguri", "West Bengal", "East", 7000, 3000, 43, 12000, ["Commercial goods", "Packaged goods"], "2026-12-01", "06:30 AM", "9.5 hrs (est.)", "Brahmaputra Logistics Demo"],
  ["CL-DEMO-012", "Tata LPT", "Truck", "Light/Medium Truck", "Nagpur", "Maharashtra", "Bhopal", "Madhya Pradesh", "Central", 8000, 3500, 44, 11500, ["Industrial goods", "General cargo"], "2026-12-01", "08:00 AM", "7 hrs (est.)", "Central Corridor Demo"],
  ["CL-DEMO-013", "Mahindra Bolero Pickup", "Pickup Van", "Pickup", "Coimbatore", "Tamil Nadu", "Madurai", "Tamil Nadu", "South", 1500, 800, 53, 4500, ["Agricultural goods", "Cartons", "Retail goods"], "2026-12-01", "11:00 AM", "4.5 hrs (est.)", "Kongu Pickup Demo"],
  ["CL-DEMO-014", "Tata Heavy Cargo Truck", "Container Truck", "Heavy Truck", "Visakhapatnam", "Andhra Pradesh", "Hyderabad", "Telangana", "South", 15000, 7000, 47, 17000, ["Industrial cargo", "Machinery"], "2026-12-01", "05:00 PM", "12 hrs (est.)", "Vizag Port Cargo Demo"],
  ["CL-DEMO-015", "Eicher Medium Truck", "Truck", "Light/Medium Truck", "Surat", "Gujarat", "Vadodara", "Gujarat", "West", 5000, 2500, 50, 7000, ["Textile goods", "Packaged cargo"], "2026-12-01", "01:00 PM", "3.5 hrs (est.)", "Surat Textile Movers Demo"],
  ["CL-DEMO-016", "Tata LPT Truck", "Truck", "Light/Medium Truck", "Patna", "Bihar", "Ranchi", "Jharkhand", "East", 7000, 3000, 43, 10500, ["General goods", "Commercial cargo"], "2026-12-01", "07:30 AM", "7.5 hrs (est.)", "Magadh Transport Demo"],
  ["CL-DEMO-017", "Mahindra Pickup", "Pickup Van", "Pickup", "Tirupati", "Andhra Pradesh", "Chennai", "Tamil Nadu", "South", 1500, 600, 40, 5000, ["Retail goods", "Cartons", "Agricultural products"], "2026-11-30", "05:00 PM", "3.5 hrs (est.)", "Sri Balaji Demo Fleet"],
  ["CL-DEMO-018", "BharatBenz Heavy Truck", "Container Truck", "Heavy Truck", "Chandigarh", "Chandigarh", "Delhi", "Delhi", "North", 14000, 5000, 36, 13000, ["General cargo", "Industrial cargo"], "2026-12-01", "04:00 PM", "5 hrs (est.)", "Shivalik Highway Demo"],
  ["CL-DEMO-019", "Tata Refrigerated Truck", "Refrigerated Van", "Refrigerated", "Nashik", "Maharashtra", "Pune", "Maharashtra", "West", 5000, 2000, 40, 9500, ["Temperature-sensitive goods", "Produce"], "2026-12-01", "06:00 AM", "5 hrs (est.)", "Godavari Cold Demo"],
  ["CL-DEMO-020", "Eicher Truck", "Truck", "Light/Medium Truck", "Mysuru", "Karnataka", "Bengaluru", "Karnataka", "South", 4000, 1800, 45, 6000, ["General cargo", "Packaged goods"], "2026-12-01", "10:30 AM", "3.5 hrs (est.)", "Cauvery Express Demo"],
  ["CL-DEMO-021", "Tata Medium Truck", "Truck", "Light/Medium Truck", "Raipur", "Chhattisgarh", "Nagpur", "Maharashtra", "Central", 8000, 4000, 50, 11000, ["Industrial goods", "Commercial goods"], "2026-12-02", "07:00 AM", "6 hrs (est.)", "Chhattisgarh Link Demo"],
  ["CL-DEMO-022", "Ashok Leyland Truck", "Truck", "Light/Medium Truck", "Bengaluru", "Karnataka", "Chittoor", "Andhra Pradesh", "South", 6000, 2500, 42, 7500, ["Packaged goods", "General cargo"], "2026-12-01", "04:00 PM", "4.5 hrs (est.)", "K Raghupathi Return Demo"],
  ["CL-DEMO-023", "Tata Pickup", "Pickup Van", "Pickup", "Amritsar", "Punjab", "Ludhiana", "Punjab", "North", 1500, 700, 47, 4000, ["Retail goods", "Cartons", "Small cargo"], "2026-12-01", "09:00 AM", "3 hrs (est.)", "Punjab Parcel Demo"],
  ["CL-DEMO-024", "Eicher Heavy Truck", "Container Truck", "Heavy Truck", "Kanpur", "Uttar Pradesh", "Varanasi", "Uttar Pradesh", "North", 10000, 4000, 40, 10500, ["Industrial goods", "General cargo"], "2026-12-02", "08:00 AM", "7 hrs (est.)", "Ganga Freight Demo"],
  ["CL-DEMO-025", "Tata LPT", "Truck", "Light/Medium Truck", "Salem", "Tamil Nadu", "Coimbatore", "Tamil Nadu", "South", 5000, 2000, 40, 6500, ["Textile goods", "Packaged cargo"], "2026-12-01", "02:00 PM", "3.5 hrs (est.)", "Salem Looms Demo"],
  ["CL-DEMO-026", "BharatBenz Truck", "Container Truck", "Heavy Truck", "Jodhpur", "Rajasthan", "Ahmedabad", "Gujarat", "West", 12000, 5000, 42, 14500, ["General cargo", "Industrial cargo"], "2026-12-02", "06:00 AM", "9 hrs (est.)", "Marwar Highway Demo"],
  ["CL-DEMO-027", "Mahindra Pickup", "Pickup Van", "Pickup", "Guntur", "Andhra Pradesh", "Vijayawada", "Andhra Pradesh", "South", 1500, 1000, 67, 3500, ["Agricultural products", "Retail cargo"], "2026-12-01", "08:30 AM", "1.5 hrs (est.)", "Krishna Delta Demo"],
  ["CL-DEMO-028", "Tata Heavy Truck", "Container Truck", "Heavy Truck", "Indore", "Madhya Pradesh", "Surat", "Gujarat", "Central", 15000, 6000, 40, 16000, ["Industrial cargo", "Commercial goods"], "2026-12-02", "05:00 AM", "9 hrs (est.)", "Malwa Corridor Demo"],
  ["CL-DEMO-029", "Eicher Truck", "Truck", "Light/Medium Truck", "Cuttack", "Odisha", "Kolkata", "West Bengal", "East", 7000, 3000, 43, 10500, ["Packaged goods", "General cargo"], "2026-12-02", "07:00 AM", "8.5 hrs (est.)", "Mahanadi Demo Fleet"],
  ["CL-DEMO-030", "Tata LPT", "Truck", "Light/Medium Truck", "Anantapur", "Andhra Pradesh", "Hyderabad", "Telangana", "South", 5000, 2500, 50, 8000, ["Agricultural products", "General cargo"], "2026-12-01", "09:00 AM", "6.5 hrs (est.)", "Rayalaseema Demo"],
];

// Note: Also ensure CL-DEMO-022 preserves Mangaluru -> Kochi OR return Bengaluru -> Chittoor?
// Wait: Section 2 explicitly specifies CL-DEMO-022 as Mangaluru -> Kochi! Let's keep CL-DEMO-022 exact as Mangaluru -> Kochi AND add a dedicated return-leg listing or keep Chittoor->Bengaluru / Bengaluru->Chittoor clearly supported. Let's make CL-DEMO-022 exact: Mangaluru, Karnataka -> Kochi, Kerala!
RAW_30_VEHICLES[21] = ["CL-DEMO-022", "Ashok Leyland Truck", "Truck", "Light/Medium Truck", "Mangaluru", "Karnataka", "Kochi", "Kerala", "South", 6000, 2500, 42, 9000, ["Packaged goods", "General cargo"], "2026-12-01", "04:00 PM", "7.5 hrs (est.)", "Konkan Malabar Demo"];

const DEMO_INTERMEDIATE_STOPS: Record<string, string[]> = {
  "CL-DEMO-001": ["Vellore"],
  "CL-DEMO-009": ["Hosur"],
  "CL-DEMO-013": ["Vijayawada"],
  "CL-DEMO-017": ["Ranipet"],
};

export const listings: Listing[] = RAW_30_VEHICLES.map((s) => {
  const [
    id,
    vehicleName,
    type,
    vehicleCategory,
    from,
    fromState,
    to,
    toState,
    region,
    totalCapacityKg,
    capacityKg,
    availablePct,
    illustrativePriceInr,
    cargoCompatibility,
    date,
    when,
    estimatedDuration,
    transporter,
  ] = s;
  const volumeM3 = Number((capacityKg / 250).toFixed(1));
  const ratePerKg = Math.max(1, Math.round(illustrativePriceInr / capacityKg));
  const isCold = vehicleCategory === "Refrigerated";
  const intermediateStops = DEMO_INTERMEDIATE_STOPS[id] ?? [];
  const routeStops = [from, ...intermediateStops, to];
  const segments = buildRouteSegments(id, routeStops, capacityKg, volumeM3);
  const num = Number(id.slice(-2)) || 1;
  return {
    id,
    vehicleName,
    transporter,
    vehicleNumber: `${id} (Demo)`,
    type,
    vehicleCategory,
    from,
    fromState,
    to,
    toState,
    region,
    date,
    when,
    estimatedArrival: `${date} (+${estimatedDuration})`,
    estimatedDuration,
    totalCapacityKg,
    capacityKg,
    availablePct,
    volumeM3,
    illustrativePriceInr,
    ratePerKg,
    cargoCompatibility,
    restrictions: isCold ? ["Temperature-controlled & food-grade cargo"] : ["No Hazardous Materials", "No Perishables"],
    reliabilityScore: 90 + (num % 8),
    contactPhone: `+91 98000 00${id.slice(-3)} (Demo)`,
    corridorTag: `${from}–${to} (${region})`,
    status: "Demo Available",
    isDemo: true,
    isReturnTrip: (from === "Bengaluru" && to === "Chittoor") || (from === "Cuttack" && to === "Kolkata"),
    intermediateStops,
    routeStops,
    segments,
    tripStatus: "Active",
    verificationTier: {
      phoneVerified: true,
      identityVerified: num % 2 === 1,
      vehicleVerified: num % 3 !== 0,
      transporterVerified: num % 2 === 1 && num % 3 !== 0,
      completedJobsCount: 12 + (num % 19),
      rating: Number((4.3 + ((num % 6) * 0.1)).toFixed(1)),
    },
    lastConfirmedAt: "2026-11-30T06:00:00Z",
    priceBasis: "Per kg estimate",
  };
});

export const initialShipments: ShipmentRequest[] = [
  {
    id: "CL-SHP-201",
    from: "Chittoor",
    to: "Bengaluru",
    date: "2026-12-01",
    cargoCategory: "FMCG & Retail",
    weightKg: 220,
    volumeM3: 0.9,
    description: "12 sealed cartons of packaged food & retail supplies",
    budgetInr: 3200,
    handlingRequirements: "Keep dry, stackable up to 3 layers",
    createdAt: "2026-11-29T10:15:00Z",
  },
  {
    id: "CL-SHP-202",
    from: "Bengaluru",
    to: "Chittoor",
    date: "2026-12-01",
    cargoCategory: "Industrial Parts",
    weightKg: 380,
    volumeM3: 1.4,
    description: "Machined spare components in wooden crates (return-load candidate)",
    budgetInr: 4000,
    handlingRequirements: "Forklift or 2-person unload at destination",
    createdAt: "2026-11-29T11:40:00Z",
  },
  {
    id: "CL-SHP-203",
    from: "Tirupati",
    to: "Chennai",
    date: "2026-11-30",
    cargoCategory: "Electronics",
    weightKg: 120,
    volumeM3: 0.6,
    description: "Boxed POS terminals and network routers",
    budgetInr: 2200,
    handlingRequirements: "Handle with care, no top-stacking",
    createdAt: "2026-11-29T13:05:00Z",
  },
];

export const initialBookings: BookingRecord[] = [
  {
    id: "BK-1001",
    reference: "CL-BK-2026-1001",
    listingId: "CL-DEMO-009",
    transporter: "K Raghupathi Demo",
    vehicleType: "Mini Truck",
    vehicleNumber: "CL-DEMO-009 (Demo)",
    from: "Chittoor",
    to: "Bengaluru",
    date: "2026-12-01",
    when: "07:00 AM",
    cargoCategory: "FMCG & Retail",
    weightKg: 220,
    volumeM3: 0.9,
    estimatedTotalInr: 1320,
    status: "In transit",
    pickupOtp: "4829",
    deliveryOtp: "7315",
    pickupVerified: true,
    deliveryVerified: false,
    createdAt: "2026-11-29T12:00:00Z",
    timeline: [
      { status: "Booking requested", timestamp: "2026-11-29 12:00", note: "Demo booking submitted for 220 kg." },
      { status: "Booking confirmed", timestamp: "2026-11-29 12:12", note: "Transporter confirmed space on CL-DEMO-009." },
      { status: "Pickup scheduled", timestamp: "2026-11-29 14:30", note: "Chittoor hub pickup window assigned." },
      { status: "Picked up", timestamp: "2026-11-29 19:05", note: "Pickup OTP 4829 verified in demo mode." },
      { status: "In transit", timestamp: "2026-11-29 19:20", note: "Demo status: En route toward Bengaluru." },
    ],
  },
  {
    id: "BK-1002",
    reference: "CL-BK-2026-1002",
    listingId: "CL-DEMO-017",
    transporter: "Sri Balaji Demo Fleet",
    vehicleType: "Pickup Van",
    vehicleNumber: "CL-DEMO-017 (Demo)",
    from: "Tirupati",
    to: "Chennai",
    date: "2026-11-30",
    when: "05:00 PM",
    cargoCategory: "Electronics",
    weightKg: 120,
    volumeM3: 0.6,
    estimatedTotalInr: 960,
    status: "Delivered",
    pickupOtp: "1940",
    deliveryOtp: "8521",
    pickupVerified: true,
    deliveryVerified: true,
    createdAt: "2026-11-28T09:00:00Z",
    timeline: [
      { status: "Booking requested", timestamp: "2026-11-28 09:00", note: "Demo booking submitted for 120 kg." },
      { status: "Booking confirmed", timestamp: "2026-11-28 09:15", note: "Space reserved on CL-DEMO-017." },
      { status: "Pickup scheduled", timestamp: "2026-11-28 15:00", note: "Tirupati pickup scheduled." },
      { status: "Picked up", timestamp: "2026-11-28 17:00", note: "Pickup OTP 1940 verified." },
      { status: "In transit", timestamp: "2026-11-28 17:15", note: "Travelling via Tirupati–Chennai highway." },
      { status: "Delivered", timestamp: "2026-11-28 20:40", note: "Delivery OTP 8521 confirmed. Handover complete." },
    ],
  },
];
