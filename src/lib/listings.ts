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
  transporter: string;
  vehicleNumber: string;
  type: VehicleType;
  from: string;
  to: string;
  date: string;
  when: string;
  estimatedArrival: string;
  totalCapacityKg: number;
  capacityKg: number;
  volumeM3: number;
  ratePerKg: number;
  restrictions: string[];
  reliabilityScore: number; // 0-100 demo rating
  contactPhone: string;
  corridorTag: string;
  isReturnTrip?: boolean;
};

export type ShipmentRequest = {
  id: string;
  from: string;
  to: string;
  date: string;
  cargoCategory: CargoCategory;
  weightKg: number;
  volumeM3: number;
  description: string;
  budgetInr: number;
  handlingRequirements: string;
  createdAt: string;
};

export type BookingRecord = {
  id: string;
  reference: string;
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
  status: ShipmentStatus;
  pickupOtp: string | null;
  deliveryOtp: string | null;
  pickupVerified: boolean;
  deliveryVerified: boolean;
  createdAt: string;
  timeline: { status: ShipmentStatus; timestamp: string; note: string }[];
};

export const INDIAN_CITIES = [
  "Chittoor",
  "Bengaluru",
  "Tirupati",
  "Chennai",
  "Hyderabad",
  "Vijayawada",
  "Mumbai",
  "Pune",
  "Delhi",
  "Ahmedabad",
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

// Illustrative demo data only — not a live commercial freight network.
export const listings: Listing[] = [
  {
    id: "CL-V101",
    transporter: "K Raghupathi Logistics",
    vehicleNumber: "AP-03-TX-4821 (Demo)",
    type: "Truck",
    from: "Chittoor",
    to: "Bengaluru",
    date: "2026-11-30",
    when: "07:00 PM",
    estimatedArrival: "2026-11-30, 11:30 PM",
    totalCapacityKg: 3000,
    capacityKg: 1000,
    volumeM3: 4.0,
    ratePerKg: 12,
    restrictions: ["No Hazardous Materials", "No Perishables"],
    reliabilityScore: 96,
    contactPhone: "+91 98490 00101 (Demo)",
    corridorTag: "Chittoor–Bengaluru Pilot",
  },
  {
    id: "CL-V102",
    transporter: "Sri Balaji Movers",
    vehicleNumber: "AP-03-BC-9104 (Demo)",
    type: "Container Truck",
    from: "Tirupati",
    to: "Bengaluru",
    date: "2026-11-30",
    when: "11:00 AM",
    estimatedArrival: "2026-11-30, 05:15 PM",
    totalCapacityKg: 5000,
    capacityKg: 1500,
    volumeM3: 6.0,
    ratePerKg: 9,
    restrictions: ["No Liquid Bulk"],
    reliabilityScore: 94,
    contactPhone: "+91 98490 00102 (Demo)",
    corridorTag: "Chittoor–Bengaluru Pilot",
  },
  {
    id: "CL-V103",
    transporter: "K Raghupathi Logistics",
    vehicleNumber: "AP-03-TX-4821 (Demo)",
    type: "Truck",
    from: "Bengaluru",
    to: "Chittoor",
    date: "2026-12-01",
    when: "04:00 PM",
    estimatedArrival: "2026-12-01, 08:30 PM",
    totalCapacityKg: 3000,
    capacityKg: 1200,
    volumeM3: 4.5,
    ratePerKg: 8,
    restrictions: ["No Hazardous Materials"],
    reliabilityScore: 96,
    contactPhone: "+91 98490 00101 (Demo)",
    corridorTag: "Chittoor–Bengaluru Pilot",
    isReturnTrip: true,
  },
  {
    id: "CL-V104",
    transporter: "Nandi Express Cargo",
    vehicleNumber: "KA-01-MN-3318 (Demo)",
    type: "Mini Truck",
    from: "Chittoor",
    to: "Bengaluru",
    date: "2026-12-01",
    when: "06:30 AM",
    estimatedArrival: "2026-12-01, 10:45 AM",
    totalCapacityKg: 1500,
    capacityKg: 450,
    volumeM3: 2.1,
    ratePerKg: 10,
    restrictions: ["No Perishables"],
    reliabilityScore: 92,
    contactPhone: "+91 98450 00104 (Demo)",
    corridorTag: "Chittoor–Bengaluru Pilot",
  },
  {
    id: "CL-V105",
    transporter: "S Venkatesh Fleet",
    vehicleNumber: "AP-16-TR-7720 (Demo)",
    type: "Mini Truck",
    from: "Vijayawada",
    to: "Bengaluru",
    date: "2026-12-01",
    when: "09:00 AM",
    estimatedArrival: "2026-12-01, 10:30 PM",
    totalCapacityKg: 2000,
    capacityKg: 800,
    volumeM3: 3.2,
    ratePerKg: 11,
    restrictions: ["No Fragile Glassware"],
    reliabilityScore: 91,
    contactPhone: "+91 98480 00105 (Demo)",
    corridorTag: "Andhra–Karnataka Corridor",
  },
  {
    id: "CL-V106",
    transporter: "M Lakshmi Transport",
    vehicleNumber: "TN-09-VN-2209 (Demo)",
    type: "Pickup Van",
    from: "Tirupati",
    to: "Chennai",
    date: "2026-11-30",
    when: "05:00 PM",
    estimatedArrival: "2026-11-30, 08:45 PM",
    totalCapacityKg: 1200,
    capacityKg: 500,
    volumeM3: 2.5,
    ratePerKg: 13,
    restrictions: ["No Heavy Machinery"],
    reliabilityScore: 95,
    contactPhone: "+91 98400 00106 (Demo)",
    corridorTag: "Tirupati–Chennai Corridor",
  },
  {
    id: "CL-V107",
    transporter: "Deccan Cold Chain",
    vehicleNumber: "TS-07-RF-6190 (Demo)",
    type: "Refrigerated Van",
    from: "Hyderabad",
    to: "Bengaluru",
    date: "2026-12-01",
    when: "08:00 PM",
    estimatedArrival: "2026-12-02, 06:30 AM",
    totalCapacityKg: 2500,
    capacityKg: 950,
    volumeM3: 3.8,
    ratePerKg: 16,
    restrictions: ["Temperature-Controlled & Dry Goods Only"],
    reliabilityScore: 97,
    contactPhone: "+91 98491 00107 (Demo)",
    corridorTag: "Hyderabad–Bengaluru Corridor",
  },
  {
    id: "CL-V108",
    transporter: "Western Sahyadri Carriers",
    vehicleNumber: "MH-12-CT-5542 (Demo)",
    type: "Container Truck",
    from: "Mumbai",
    to: "Pune",
    date: "2026-11-30",
    when: "02:30 PM",
    estimatedArrival: "2026-11-30, 06:45 PM",
    totalCapacityKg: 4500,
    capacityKg: 1800,
    volumeM3: 7.2,
    ratePerKg: 7,
    restrictions: ["No Perishables"],
    reliabilityScore: 93,
    contactPhone: "+91 98200 00108 (Demo)",
    corridorTag: "Mumbai–Pune Expressway",
  },
  {
    id: "CL-V109",
    transporter: "Gujarat Highway Links",
    vehicleNumber: "GJ-01-HT-8831 (Demo)",
    type: "Truck",
    from: "Ahmedabad",
    to: "Mumbai",
    date: "2026-12-02",
    when: "06:00 AM",
    estimatedArrival: "2026-12-02, 05:30 PM",
    totalCapacityKg: 6000,
    capacityKg: 2200,
    volumeM3: 8.5,
    ratePerKg: 10,
    restrictions: ["No Hazardous Materials"],
    reliabilityScore: 90,
    contactPhone: "+91 98250 00109 (Demo)",
    corridorTag: "Western Freight Corridor",
  },
  {
    id: "CL-V110",
    transporter: "Capital Cargo Express",
    vehicleNumber: "DL-01-GC-1402 (Demo)",
    type: "Container Truck",
    from: "Delhi",
    to: "Ahmedabad",
    date: "2026-12-02",
    when: "09:30 PM",
    estimatedArrival: "2026-12-03, 03:00 PM",
    totalCapacityKg: 7000,
    capacityKg: 2600,
    volumeM3: 10.0,
    ratePerKg: 11,
    restrictions: ["No Perishables", "No Liquid Bulk"],
    reliabilityScore: 89,
    contactPhone: "+91 98110 00110 (Demo)",
    corridorTag: "Delhi–Gujarat Corridor",
  },
  {
    id: "CL-V111",
    transporter: "Coromandel Bus Cargo",
    vehicleNumber: "TN-01-BS-3900 (Demo)",
    type: "Bus (Cargo Hold)",
    from: "Chennai",
    to: "Bengaluru",
    date: "2026-11-30",
    when: "10:00 PM",
    estimatedArrival: "2026-12-01, 04:30 AM",
    totalCapacityKg: 800,
    capacityKg: 250,
    volumeM3: 0.9,
    ratePerKg: 14,
    restrictions: ["Max 30 kg per box", "No Perishables", "No Liquid Bulk"],
    reliabilityScore: 94,
    contactPhone: "+91 98401 00111 (Demo)",
    corridorTag: "Chennai–Bengaluru Express",
  },
  {
    id: "CL-V112",
    transporter: "Nandi Express Cargo",
    vehicleNumber: "KA-01-MN-3318 (Demo)",
    type: "Mini Truck",
    from: "Bengaluru",
    to: "Chittoor",
    date: "2026-12-02",
    when: "03:00 PM",
    estimatedArrival: "2026-12-02, 07:30 PM",
    totalCapacityKg: 1500,
    capacityKg: 650,
    volumeM3: 2.6,
    ratePerKg: 9,
    restrictions: ["No Hazardous Materials"],
    reliabilityScore: 92,
    contactPhone: "+91 98450 00104 (Demo)",
    corridorTag: "Chittoor–Bengaluru Pilot",
    isReturnTrip: true,
  },
];

export const initialShipments: ShipmentRequest[] = [
  {
    id: "CL-SHP-201",
    from: "Chittoor",
    to: "Bengaluru",
    date: "2026-11-30",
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
    listingId: "CL-V101",
    transporter: "K Raghupathi Logistics",
    vehicleType: "Truck",
    vehicleNumber: "AP-03-TX-4821 (Demo)",
    from: "Chittoor",
    to: "Bengaluru",
    date: "2026-11-30",
    when: "07:00 PM",
    cargoCategory: "FMCG & Retail",
    weightKg: 220,
    volumeM3: 0.9,
    estimatedTotalInr: 2640,
    status: "In transit",
    pickupOtp: "4829",
    deliveryOtp: "7315",
    pickupVerified: true,
    deliveryVerified: false,
    createdAt: "2026-11-29T12:00:00Z",
    timeline: [
      { status: "Booking requested", timestamp: "2026-11-29 12:00", note: "Demo booking submitted for 220 kg." },
      { status: "Booking confirmed", timestamp: "2026-11-29 12:12", note: "Transporter confirmed space on AP-03-TX-4821." },
      { status: "Pickup scheduled", timestamp: "2026-11-29 14:30", note: "Chittoor hub pickup window assigned." },
      { status: "Picked up", timestamp: "2026-11-29 19:05", note: "Pickup OTP 4829 verified in demo mode." },
      { status: "In transit", timestamp: "2026-11-29 19:20", note: "En route via NH-69 toward Bengaluru." },
    ],
  },
  {
    id: "BK-1002",
    reference: "CL-BK-2026-1002",
    listingId: "CL-V106",
    transporter: "M Lakshmi Transport",
    vehicleType: "Pickup Van",
    vehicleNumber: "TN-09-VN-2209 (Demo)",
    from: "Tirupati",
    to: "Chennai",
    date: "2026-11-30",
    when: "05:00 PM",
    cargoCategory: "Electronics",
    weightKg: 120,
    volumeM3: 0.6,
    estimatedTotalInr: 1560,
    status: "Delivered",
    pickupOtp: "1940",
    deliveryOtp: "8521",
    pickupVerified: true,
    deliveryVerified: true,
    createdAt: "2026-11-28T09:00:00Z",
    timeline: [
      { status: "Booking requested", timestamp: "2026-11-28 09:00", note: "Demo booking submitted for 120 kg." },
      { status: "Booking confirmed", timestamp: "2026-11-28 09:15", note: "Space reserved on TN-09-VN-2209." },
      { status: "Pickup scheduled", timestamp: "2026-11-28 15:00", note: "Tirupati pickup scheduled." },
      { status: "Picked up", timestamp: "2026-11-28 17:00", note: "Pickup OTP 1940 verified." },
      { status: "In transit", timestamp: "2026-11-28 17:15", note: "Travelling via Tirupati–Chennai highway." },
      { status: "Delivered", timestamp: "2026-11-28 20:40", note: "Delivery OTP 8521 confirmed. Handover complete." },
    ],
  },
];
