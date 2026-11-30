import type { CargoCategory, Listing, ShipmentRequest, VehicleCategory } from "./listings";
import { DEFAULT_SCORING_WEIGHTS, type ScoringWeights } from "./marketplace-types";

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

export type MatchSortOption = "score" | "price" | "earliest" | "detour" | "reliability" | "capacity";

export type MatchResult = {
  listing: Listing;
  score: number;
  estimatedCostInr: number;
  routeMatchType: "Exact Route" | "Route Segment" | "Corridor Proximity";
  detourKmEstimate: number;
  matchedSegmentIds: string[];
  scoreBreakdown: ScoringWeights;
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

function cityMatches(candidate: string, queryCity: string): boolean {
  const c = normalizeCity(candidate);
  const q = normalizeCity(queryCity);
  if (!q) return true;
  if (!c) return false;
  return c === q || c.includes(q) || q.includes(c);
}

function isNearby(cityA: string, cityB: string): boolean {
  const a = normalizeCity(cityA);
  const b = normalizeCity(cityB);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  return Boolean(CITY_CORRIDORS[a]?.includes(b));
}

function isRestrictionCompatible(
  listing: Listing,
  cargoCategory: CargoCategory,
  specialRequirements = "",
): { ok: boolean; note?: string } {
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

function evaluateRouteAndSegments(
  listing: Listing,
  qFrom: string,
  qTo: string,
  weightKg: number,
  volumeM3: number,
): {
  ok: boolean;
  routeMatchType: MatchResult["routeMatchType"];
  detourKmEstimate: number;
  matchedSegmentIds: string[];
  availableSegmentKg: number;
  availableSegmentM3: number;
} {
  const stops = listing.routeStops?.length ? listing.routeStops : [listing.from, listing.to];
  const segments = listing.segments ?? [];

  if (qFrom && qTo) {
    const originIdx = stops.findIndex((s) => cityMatches(s, qFrom));
    const destIdx = stops.findIndex((s, idx) => idx > originIdx && cityMatches(s, qTo));
    if (originIdx !== -1 && destIdx > originIdx) {
      const coveredSegments = segments.slice(originIdx, destIdx);
      if (coveredSegments.length > 0) {
        const minKg = Math.min(...coveredSegments.map((seg) => seg.availableWeightKg));
        const minM3 = Math.min(...coveredSegments.map((seg) => seg.availableVolumeM3));
        if (minKg < weightKg || minM3 < volumeM3) {
          return {
            ok: false,
            routeMatchType: "Route Segment",
            detourKmEstimate: 0,
            matchedSegmentIds: [],
            availableSegmentKg: minKg,
            availableSegmentM3: minM3,
          };
        }
        return {
          ok: true,
          routeMatchType: originIdx === 0 && destIdx === stops.length - 1 ? "Exact Route" : "Route Segment",
          detourKmEstimate: 0,
          matchedSegmentIds: coveredSegments.map((seg) => seg.segmentId),
          availableSegmentKg: minKg,
          availableSegmentM3: minM3,
        };
      }
      return {
        ok: true,
        routeMatchType: originIdx === 0 && destIdx === stops.length - 1 ? "Exact Route" : "Route Segment",
        detourKmEstimate: 0,
        matchedSegmentIds: [],
        availableSegmentKg: listing.capacityKg,
        availableSegmentM3: listing.volumeM3,
      };
    }
  }

  const lFrom = normalizeCity(listing.from);
  const lTo = normalizeCity(listing.to);
  const lFromState = listing.fromState.trim().toLowerCase();
  const lToState = listing.toState.trim().toLowerCase();
  const exactFrom = !qFrom || cityMatches(lFrom, qFrom) || lFromState === qFrom || lFromState.includes(qFrom);
  const exactTo = !qTo || cityMatches(lTo, qTo) || lToState === qTo || lToState.includes(qTo);
  const nearFrom = exactFrom || isNearby(qFrom, lFrom);
  const nearTo = exactTo || isNearby(qTo, lTo);

  if (!nearFrom || !nearTo) {
    return {
      ok: false,
      routeMatchType: "Corridor Proximity",
      detourKmEstimate: 999,
      matchedSegmentIds: [],
      availableSegmentKg: 0,
      availableSegmentM3: 0,
    };
  }

  const isExact = exactFrom && exactTo;
  return {
    ok: true,
    routeMatchType: isExact ? "Exact Route" : "Corridor Proximity",
    detourKmEstimate: isExact ? 0 : 25,
    matchedSegmentIds: segments.map((s) => s.segmentId),
    availableSegmentKg: listing.capacityKg,
    availableSegmentM3: listing.volumeM3,
  };
}

/**
 * Constraint-first, explainable freight matching engine.
 * Excludes vehicles that fail trip status, segment capacity, schedule, route, or cargo checks before scoring.
 */
export function matchCapacity(
  query: MatchQuery,
  availableListings: Listing[],
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
): MatchResult[] {
  const qFrom = normalizeCity(query.from);
  const qTo = normalizeCity(query.to);

  const results: MatchResult[] = [];

  for (const listing of availableListings) {
    // 1. Hard trip status & capacity filters
    if (listing.tripStatus && listing.tripStatus !== "Active") continue;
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

    // 3. Ordered route-segment & corridor compatibility
    const routeEval = evaluateRouteAndSegments(listing, qFrom, qTo, query.weightKg, query.volumeM3);
    if (!routeEval.ok) continue;

    // 4. Date compatibility (max 5 days window)
    const dayDiff = daysBetween(query.date, listing.date);
    if (query.date && dayDiff > 5) continue;

    // 5. Configurable experimental scoring (default 35/20/20/10/10/5)
    const routeScore = Math.round(
      weights.route * (routeEval.routeMatchType === "Exact Route" ? 1 : routeEval.routeMatchType === "Route Segment" ? 0.92 : 0.7),
    );
    const scheduleScore = Math.round(
      weights.schedule * (dayDiff === 0 ? 1 : dayDiff === 1 ? 0.8 : Math.max(0.3, 1 - dayDiff * 0.15)),
    );
    const priceFactor = listing.ratePerKg <= 11 ? 1 : listing.ratePerKg <= 14 ? 0.75 : 0.5;
    const priceScore = Math.round(weights.price * priceFactor);

    const utilization = Math.max(
      query.weightKg / Math.max(1, routeEval.availableSegmentKg),
      query.volumeM3 / Math.max(0.1, routeEval.availableSegmentM3),
    );
    const capacityScore = Math.round(weights.capacity * (utilization >= 0.2 && utilization <= 0.85 ? 1 : 0.7));

    const trustScore = Math.round(weights.reliability * (listing.reliabilityScore / 100));
    const freshnessScore = weights.freshness;

    const totalScore = Math.min(
      99,
      routeScore + scheduleScore + priceScore + capacityScore + trustScore + freshnessScore,
    );

    const estimatedCostInr =
      listing.illustrativePriceInr && query.weightKg >= listing.capacityKg * 0.6
        ? listing.illustrativePriceInr
        : Math.round(query.weightKg * listing.ratePerKg);

    const reasons: string[] = [
      routeEval.routeMatchType === "Exact Route"
        ? `Direct route match (${listing.from} → ${listing.to})`
        : routeEval.routeMatchType === "Route Segment"
          ? `Route segment match on ${(listing.routeStops ?? [listing.from, listing.to]).join(" → ")}`
          : `Corridor proximity match (${listing.from} → ${listing.to}, ~${routeEval.detourKmEstimate} km detour)`,
      `Fits ${query.weightKg} kg & ${query.volumeM3} m³ within ${routeEval.availableSegmentKg} kg / ${routeEval.availableSegmentM3} m³ available`,
      dayDiff === 0
        ? `Departs on your preferred date (${listing.date} at ${listing.when})`
        : `Departs ${dayDiff} day${dayDiff === 1 ? "" : "s"} from preferred date (${listing.date})`,
      listing.verificationTier?.transporterVerified
        ? `Transporter verified (${listing.verificationTier.completedJobsCount} demo jobs, ${listing.reliabilityScore}% reliability)`
        : `Phone-verified demo listing (${listing.reliabilityScore}% demo reliability)`,
    ];

    if (restrictionCheck.note) {
      reasons.push(restrictionCheck.note);
    }

    results.push({
      listing,
      score: totalScore,
      estimatedCostInr,
      routeMatchType: routeEval.routeMatchType,
      detourKmEstimate: routeEval.detourKmEstimate,
      matchedSegmentIds: routeEval.matchedSegmentIds,
      scoreBreakdown: {
        route: routeScore,
        schedule: scheduleScore,
        price: priceScore,
        capacity: capacityScore,
        reliability: trustScore,
        freshness: freshnessScore,
      },
      reasons,
    });
  }

  return sortMatches(results, "score");
}

export function sortMatches(results: MatchResult[], sortBy: MatchSortOption): MatchResult[] {
  const copy = [...results];
  if (sortBy === "price") {
    return copy.sort((a, b) => a.estimatedCostInr - b.estimatedCostInr || b.score - a.score);
  }
  if (sortBy === "earliest") {
    return copy.sort((a, b) => a.listing.date.localeCompare(b.listing.date) || b.score - a.score);
  }
  if (sortBy === "detour") {
    return copy.sort((a, b) => a.detourKmEstimate - b.detourKmEstimate || b.score - a.score);
  }
  if (sortBy === "reliability") {
    return copy.sort((a, b) => b.listing.reliabilityScore - a.listing.reliabilityScore || b.score - a.score);
  }
  if (sortBy === "capacity") {
    return copy.sort((a, b) => b.listing.capacityKg - a.listing.capacityKg || b.score - a.score);
  }
  return copy.sort((a, b) => b.score - a.score || a.estimatedCostInr - b.estimatedCostInr);
}

/**
 * Finds return-leg capacity and return-leg shipments for reverse-load matching.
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
    (l) => (!l.tripStatus || l.tripStatus === "Active") && isNearby(l.from, returnFrom) && isNearby(l.to, returnTo),
  );

  const returnShipments = shipments.filter(
    (s) => isNearby(s.from, returnFrom) && isNearby(s.to, returnTo),
  );

  return { returnVehicles, returnShipments };
}
