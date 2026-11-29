export type Listing = { id: string; from: string; to: string; when: string; date: string; capacityKg: number; volumeM3: number; ratePerKg: number; type: string; transporter: string };

// Illustrative example listings only — not live marketplace data.
export const listings: Listing[] = [
  { id: "L1", from: "Chittoor", to: "Bengaluru", when: "7 PM", date: "2026-10-12", capacityKg: 1000, volumeM3: 4.0, ratePerKg: 12, type: "Truck", transporter: "K Raghupathi" },
  { id: "L2", from: "Vijayawada", to: "Bengaluru", when: "9 AM", date: "2026-10-13", capacityKg: 800, volumeM3: 3.2, ratePerKg: 11, type: "Mini truck", transporter: "S Venkatesh" },
  { id: "L3", from: "Tirupati", to: "Chennai", when: "5 PM", date: "2026-10-12", capacityKg: 500, volumeM3: 2.5, ratePerKg: 13, type: "Van", transporter: "M Lakshmi Transport" },
  { id: "L4", from: "Chittoor", to: "Bengaluru", when: "6 AM", date: "2026-10-14", capacityKg: 300, volumeM3: 1.2, ratePerKg: 10, type: "Bus (cargo hold)", transporter: "APSRTC-style route (example)" },
  { id: "L5", from: "Tirupati", to: "Bengaluru", when: "11 AM", date: "2026-10-12", capacityKg: 1500, volumeM3: 6.0, ratePerKg: 9, type: "Truck", transporter: "Sri Balaji Movers" },
  { id: "L6", from: "Chennai", to: "Bengaluru", when: "10 PM", date: "2026-10-11", capacityKg: 250, volumeM3: 0.9, ratePerKg: 14, type: "Van", transporter: "R Prakash" },
  { id: "L7", from: "Nellore", to: "Chennai", when: "8 AM", date: "2026-10-12", capacityKg: 600, volumeM3: 2.8, ratePerKg: 12, type: "Mini truck", transporter: "A Suresh" },
  { id: "L8", from: "Bengaluru", to: "Chittoor", when: "4 PM", date: "2026-10-12", capacityKg: 900, volumeM3: 3.6, ratePerKg: 8, type: "Truck (return trip)", transporter: "K Raghupathi" },
];
