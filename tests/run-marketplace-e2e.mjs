import assert from "node:assert/strict";
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const srcDir = path.resolve("src");
const loaderCode = `
import path from "node:path";
import { pathToFileURL } from "node:url";
const srcDir = ${JSON.stringify(srcDir)};
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const target = pathToFileURL(path.join(srcDir, specifier.slice(2) + ".ts")).href;
    return nextResolve(target, context);
  }
  if (specifier.startsWith(".") && !path.extname(specifier) && context.parentURL) {
    const parentDir = path.dirname(new URL(context.parentURL).pathname.replace(/^\\/([A-Za-z]:)/, "$1"));
    const target = pathToFileURL(path.join(parentDir, specifier + ".ts")).href;
    return nextResolve(target, context);
  }
  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(loaderCode)}`);

const { listings } = await import(pathToFileURL(path.resolve("src/lib/listings.ts")).href);
const { matchCapacity, sortMatches } = await import(pathToFileURL(path.resolve("src/lib/matching.ts")).href);
const store = await import(pathToFileURL(path.resolve("src/lib/server/marketplace-store.ts")).href);

// 1. Route-segment matching: CL-DEMO-001 has routeStops ["Chennai", "Vellore", "Bengaluru"]
const segMatches = matchCapacity(
  {
    from: "Vellore",
    to: "Bengaluru",
    date: "2026-11-30",
    cargoCategory: "FMCG & Retail",
    weightKg: 300,
    volumeM3: 1.0,
  },
  listings,
);
assert.ok(segMatches.some((m) => m.listing.id === "CL-DEMO-001" && m.routeMatchType === "Route Segment"), "Expected CL-DEMO-001 to match Vellore -> Bengaluru as Route Segment");

// 2. Hard constraint exclusion: weight over capacity
const overWeight = matchCapacity(
  { from: "Chittoor", to: "Chennai", date: "2026-11-30", cargoCategory: "General Parcels", weightKg: 99999, volumeM3: 1 },
  listings,
);
assert.equal(overWeight.length, 0, "Weight over capacity must return 0 matches");

// 3. Sorting options
const sortedPrice = sortMatches(segMatches, "price");
assert.ok(sortedPrice.length >= 1);

// 4. Booking state machine + atomic segment reservation + idempotency + rollback
store.resetMarketplaceToSeed("admin");
const snapBefore = store.getPublicMarketplaceSnapshot("shipper");
const demo1Before = snapBefore.vehicles.find((v) => v.id === "CL-DEMO-001");
assert.ok(demo1Before);
const initialCap = demo1Before.capacityKg;

const req1 = store.requestBookingRecord(
  {
    listingId: "CL-DEMO-001",
    from: "Chittoor",
    to: "Chennai",
    cargoCategory: "FMCG & Retail",
    weightKg: 200,
    volumeM3: 0.8,
    idempotencyKey: "IDEMP-TEST-1",
  },
  "shipper",
);
assert.equal(req1.ok, true);
assert.equal(req1.booking.bookingState, "Requested");
assert.equal(req1.booking.pickupOtp, null, "Raw OTP must never be exposed in booking snapshot");

// Idempotent retry returns same booking ID
const req1Retry = store.requestBookingRecord(
  {
    listingId: "CL-DEMO-001",
    from: "Chittoor",
    to: "Chennai",
    cargoCategory: "FMCG & Retail",
    weightKg: 200,
    volumeM3: 0.8,
    idempotencyKey: "IDEMP-TEST-1",
  },
  "shipper",
);
assert.equal(req1Retry.ok, true);
assert.equal(req1Retry.booking.id, req1.booking.id);

// Accept atomically decrements capacity
const acceptRes = store.transitionBookingState(req1.booking.id, "Accepted", "transporter");
assert.equal(acceptRes.ok, true);
const snapAccepted = store.getPublicMarketplaceSnapshot("shipper");
const demo1Accepted = snapAccepted.vehicles.find((v) => v.id === "CL-DEMO-001");
assert.equal(demo1Accepted.capacityKg, initialCap - 200);

// 5. Server OTP generation, attempt limit, and verification
const otpGen = store.generateServerOtp(req1.booking.id, "pickup", "shipper");
assert.equal(otpGen.ok, true);
const wrongOtp = store.verifyServerOtp(req1.booking.id, "pickup", "000000", "transporter");
assert.equal(wrongOtp.ok, false);
const rightOtp = store.verifyServerOtp(req1.booking.id, "pickup", otpGen.demoOtpForTesting, "transporter");
assert.equal(rightOtp.ok, true);
assert.equal(rightOtp.booking.pickupVerified, true);
assert.equal(rightOtp.booking.bookingState, "Picked up");

// 6. Complete the picked-up booking (Picked up -> In transit -> Delivered -> Completed)
assert.equal(store.transitionBookingState(req1.booking.id, "In transit", "transporter").ok, true);
assert.equal(store.transitionBookingState(req1.booking.id, "Delivered", "transporter").ok, true);
assert.equal(store.transitionBookingState(req1.booking.id, "Completed", "shipper").ok, true);

// 6b. Separate booking accepted then cancelled rolls back capacity
const req2 = store.requestBookingRecord(
  {
    listingId: "CL-DEMO-001",
    from: "Chennai",
    to: "Bengaluru",
    cargoCategory: "FMCG & Retail",
    weightKg: 100,
    volumeM3: 0.4,
  },
  "shipper",
);
assert.equal(req2.ok, true);
assert.equal(store.transitionBookingState(req2.booking.id, "Accepted", "transporter").ok, true);
assert.equal(store.getPublicMarketplaceSnapshot("shipper").vehicles.find((v) => v.id === "CL-DEMO-001").capacityKg, initialCap - 300);
const cancelRes = store.transitionBookingState(req2.booking.id, "Cancelled", "shipper");
assert.equal(cancelRes.ok, true);
const snapAfterCancel = store.getPublicMarketplaceSnapshot("shipper");
assert.equal(snapAfterCancel.vehicles.find((v) => v.id === "CL-DEMO-001").capacityKg, initialCap - 200);

// 7. Role-based authorization: shipper cannot run adminModerateAction
const forbidden = store.adminModerateAction("pause_listing", "CL-DEMO-001", "shipper");
assert.equal(forbidden.ok, false);
assert.equal(forbidden.status, 403);

const allowed = store.adminModerateAction("verify_transporter", "CL-DEMO-001", "admin");
assert.equal(allowed.ok, true);
const adminSnap = store.getPublicMarketplaceSnapshot("admin");
assert.ok(Array.isArray(adminSnap.auditLogs) && adminSnap.auditLogs.length > 0);

console.log("=== CAPACITYLINK MARKETPLACE E2E & SECURITY SUITE: ALL CHECKS PASSED ===");
