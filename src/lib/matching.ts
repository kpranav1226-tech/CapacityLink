import type { CargoCategory, Listing, ShipmentRequest, VehicleCategory } from "./listings";

export type MatchQuery = {
  from: string;
  to: string;
  date: string;
  cargoCategory: CargoCategory;
  weightKg: number;
  volumeM3: number;
  specialRequirements?: string;
  vehicleCategory?: VehicleCategory;
  minAvailablePct?: number;
  maxTotalCapacityKg?: number;
};

export type MatchResult = {
  listing: Listing;
  score: number;
  estimatedCostInr: number;
  routeMatchType: "Exact Route" | "Corridor Proximity";
  reasons: string[];
};

const CITY_CORRIDORS: Record<string, string[]> = {
  chittoor: ["tirupati"],
  tirupati: ["chittoor"],
  mumbai: ["pune"],
  pune: ["mumbai"],
  delhi: ["ahmedabad"],
  ahmedabad: ["mumbai"],
};

function normalizeCity(city: string): string {
  return (city.split(",")[0] ?? "").trim().toLowerCase();
}

function isNearby(cityA: string, cityB: string): boolean {
  const a = normalizeCity(cityA);
  const b = normalizeCity(cityB);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  return Boolean(CITY_CORRIDORS[a]?.includes(b));
}

function isRestrictionCompatible(listing: Listing, cargoCategory: CargoCategory, specialRequirements = ""): { ok: boolean; note?: string } {
  const joined = listing.restrictions.join(" ").toLowerCase();
  const req = specialRequirements.toLowerCase();

  if (cargoCategory === "Perishables" && joined.includes("no perishables")) {
    return { ok: false };
  }
  if (cargoCategory === "Fragile Goods" && joined.includes("no fragile")) {
    return { ok: false };
  }
  if (req.includes("cold") || req.includes("refrigerat") || cargoCategory === "Perishables") {
    if (listing.type === "Refrigerated Van") {
      return { ok: true, note: "Temperature-controlled vehicle fits perishable/cold-chain needs" };
    }
    if (req.includes("refrigerat")) {
      return { ok: false };
    }
  }
  if (cargoCategory === "Industrial Parts" && joined.includes("no heavy machinery")) {
    return { ok: false };
  }
  return { ok: true };
}

function daysBetween(dateA: string, dateB: string): number {
  if (!dateA || !dateB) return 0;
  const a = new Date(dateA).getTime();
  const b = new Date(dateB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round(Math.abs(a - b) / (1000 * 60 * 60 * 24));
}

/**
 * Deterministic freight matching engine.
 * Excludes vehicles that cannot carry the weight, volume, route, or cargo category.
 */
export function matchCapacity(query: MatchQuery, availableListings: Listing[]): MatchResult[] {
  const qFrom = normalizeCity(query.from);
  const qTo = normalizeCity(query.to);

  const results: MatchResult[] = [];

  for (const listing of availableListings) {
    // 1. Hard capacity & category filters: never return vehicles that cannot carry the shipment
    if (listing.capacityKg < query.weightKg) continue;
    if (listing.volumeM3 < query.volumeM3) continue;
    if (query.vehicleCategory && listing.vehicleCategory !== query.vehicleCategory) continue;
    if (query.minAvailablePct !== undefined && listing.availablePct < query.minAvailablePct) continue;
    if (query.maxTotalCapacityKg !== undefined && listing.totalCapacityKg >= query.maxTotalCapacityKg) continue;

    // 2. Hard cargo restriction check
    const restrictionCheck = isRestrictionCompatible(
      listing,
      query.cargoCategory,
      query.specialRequirements,
    );
    if (!restrictionCheck.ok) continue;

    // 3. Route, state & corridor compatibility
    const lFrom = normalizeCity(listing.from);
    const lTo = normalizeCity(listing.to);
    const lFromState = listing.fromState.trim().toLowerCase();
    const lToState = listing.toState.trim().toLowerCase();
    const exactFrom = !qFrom || lFrom === qFrom || lFrom.includes(qFrom) || qFrom.includes(lFrom) || lFromState === qFrom || lFromState.includes(qFrom);
    const exactTo = !qTo || lTo === qTo || lTo.includes(qTo) || qTo.includes(lTo) || lToState === qTo || lToState.includes(qTo);
    const nearFrom = exactFrom || isNearby(qFrom, lFrom);
    const nearTo = exactTo || isNearby(qTo, lTo);

    if (!nearFrom || !nearTo) continue;

    const isExactRoute = exactFrom && exactTo;
    const routeScore = isExactRoute ? 40 : 28;

    // 4. Date compatibility (max 5 days window)
    const dayDiff = daysBetween(query.date, listing.date);
    if (query.date && dayDiff > 5) continue;
    const dateScore = dayDiff === 0 ? 20 : dayDiff === 1 ? 16 : Math.max(6, 20 - dayDiff * 3);

    // 5. Capacity utilization fit (prefer vehicles where shipment uses space efficiently without crowding)
    const weightRatio = query.weightKg / listing.capacityKg;
    const volumeRatio = query.volumeM3 / listing.volumeM3;
    const utilization = Math.max(weightRatio, volumeRatio);
    const capacityScore = utilization >= 0.2 && utilization <= 0.85 ? 20 : 14;

    // 6. Reliability & rate bonus
    const reliabilityScore = Math.round((listing.reliabilityScore / 100) * 15);
    const rateBonus = listing.ratePerKg <= 11 ? 5 : listing.ratePerKg <= 14 ? 3 : 1;

    const totalScore = Math.min(99, routeScore + dateScore + capacityScore + reliabilityScore + rateBonus);
    const estimatedCostInr =
      listing.illustrativePriceInr && query.weightKg >= listing.capacityKg * 0.6
        ? listing.illustrativePriceInr
        : Math.round(query.weightKg * listing.ratePerKg);

    const reasons: string[] = [
      isExactRoute
        ? `Direct route match (${listing.from} → ${listing.to})`
        : `Corridor proximity match (${listing.from} → ${listing.to})`,
      `Fits ${query.weightKg} kg & ${query.volumeM3} m³ within ${listing.capacityKg} kg / ${listing.volumeM3} m³ available`,
      dayDiff === 0
        ? `Departs on your preferred date (${listing.date} at ${listing.when})`
        : `Departs ${dayDiff} day${dayDiff === 1 ? "" : "s"} from preferred date (${listing.date})`,
      `Transporter reliability rating: ${listing.reliabilityScore}% (demo)`,
    ];

    if (restrictionCheck.note) {
      reasons.push(restrictionCheck.note);
    }

    results.push({
      listing,
      score: totalScore,
      estimatedCostInr,
      routeMatchType: isExactRoute ? "Exact Route" : "Corridor Proximity",
      reasons,
    });
  }

  return results.sort((a, b) => b.score - a.score || a.estimatedCostInr - b.estimatedCostInr);
}

/**
 * Finds return-leg capacity and return-leg shipments for reverse-load matching.
 * Example: Outbound Chittoor -> Bengaluru => Return Bengaluru -> Chittoor.
 */
export function findReverseLoadOpportunities(
  outboundFrom: string,
  outboundTo: string,
  availableListings: Listing[],
  shipments: ShipmentRequest[],
) {
  const returnFrom = normalizeCity(outboundTo);
  const returnTo = normalizeCity(outboundFrom);

  const returnVehicles = availableListings.filter(
    (l) => isNearby(l.from, returnFrom) && isNearby(l.to, returnTo),
  );

  const returnShipments = shipments.filter(
    (s) => isNearby(s.from, returnFrom) && isNearby(s.to, returnTo),
  );

  return { returnVehicles, returnShipments };
}
