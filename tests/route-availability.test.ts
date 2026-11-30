import assert from "node:assert/strict";
import { listings as DEMO_LISTINGS } from "@/lib/listings";
import { createInitialContext, processAssistantTurn as routeAssistantCommand, type AppActions } from "@/lib/voice/action-router";
import { extractEntities } from "@/lib/voice/nlu";
import { buildMultilingualRouteCorpus } from "./route-availability-corpus";

function makeAppActions(): AppActions {
  return {
    vehicles: DEMO_LISTINGS,
    shipments: [],
    bookings: [],
    profile: {
      id: "u1",
      name: "Test User",
      phone: "9876543210",
      email: "test@example.com",
      role: "customer",
      businessName: "Test Co",
      location: "Chittoor",
      address: "Main Road",
      businessDescription: "Demo",
      services: [],
      preferredRoutes: [],
      vehicles: [],
      verificationStatus: "Demo",
    },
    addVehicleCapacity: () => {
      throw new Error("not used");
    },
    addShipment: () => {
      throw new Error("not used");
    },
    createBooking: () => {
      throw new Error("not used");
    },
    cancelBooking: () => {},
    updateShipment: () => null,
    updateBookingDate: () => null,
    updateProfile: (p) => ({ ...makeAppActions().profile, ...p }),
    addProfileVehicle: () => {
      throw new Error("not used");
    },
    removeProfileVehicle: () => false,
    addPreferredRoute: () => [],
    removePreferredRoute: () => [],
    navigateTo: () => {},
  };
}

const app = makeAppActions();
const corpus = buildMultilingualRouteCorpus();

// 1. Verify >= 100 unique questions per language across all 7 languages (728 total)
const countsByLang: Record<string, number> = {};
for (const tc of corpus) {
  countsByLang[tc.language] = (countsByLang[tc.language] ?? 0) + 1;
}
for (const lang of ["en", "te", "hi", "ta", "kn", "ml", "mr"]) {
  assert.ok((countsByLang[lang] ?? 0) >= 100, `Expected >=100 questions for ${lang}, got ${countsByLang[lang]}`);
}

// 2. Run all 728 multilingual route-availability questions through real NLU + routeAssistantCommand
let passed = 0;
for (const tc of corpus) {
  const ent = extractEntities(tc.question);
  assert.equal(ent.from, tc.expectedOrigin, `[${tc.id}] Origin mismatch for "${tc.question}": got ${ent.from}`);
  assert.equal(ent.to, tc.expectedDestination, `[${tc.id}] Destination mismatch for "${tc.question}": got ${ent.to}`);
  if (tc.expectedWeightKg !== undefined) {
    assert.equal(ent.weightKg, tc.expectedWeightKg, `[${tc.id}] Weight mismatch for "${tc.question}"`);
  }

  const ctx = { ...createInitialContext(), language: tc.language, preferredLanguage: tc.language };
  const out = routeAssistantCommand(tc.question, ctx, app);
  assert.equal(out.intent, "FIND_CAPACITY", `[${tc.id}] Intent mismatch for "${tc.question}": got ${out.intent}`);

  if (tc.expectedAvailable) {
    assert.ok(out.nextContext.lastMatches.length > 0, `[${tc.id}] Expected matches for ${tc.expectedOrigin} -> ${tc.expectedDestination}`);
    if (tc.expectedVehicleId) {
      const hasExpected = out.nextContext.lastMatches.some((m) => m.listing.id === tc.expectedVehicleId);
      assert.ok(hasExpected, `[${tc.id}] Expected ${tc.expectedVehicleId} in matches`);
    }
    assert.ok(out.replyText.includes("CL-DEMO-"), `[${tc.id}] Expected real DEMO vehicle ID in reply`);
  } else {
    assert.equal(out.nextContext.lastMatches.length, 0, `[${tc.id}] Expected 0 matches for unavailable ${tc.expectedOrigin} -> ${tc.expectedDestination}`);
  }
  passed++;
}

// 3. Weight-based availability tests on CL-DEMO-009 (Chittoor -> Bengaluru, 500 kg available)
{
  const ctx = createInitialContext();
  const fit = routeAssistantCommand("Can I send 400 kg from Chittoor to Bengaluru?", ctx, app);
  assert.equal(fit.intent, "FIND_CAPACITY");
  assert.ok(fit.nextContext.lastMatches.some((m) => m.listing.id === "CL-DEMO-009"));
  assert.ok(fit.replyText.includes("CL-DEMO-009"));

  const over = routeAssistantCommand("Can I send 800 kg from Chittoor to Bengaluru?", ctx, app);
  assert.equal(over.intent, "FIND_CAPACITY");
  assert.equal(over.nextContext.lastMatches.length, 0);
  assert.ok(over.replyText.toLowerCase().includes("insufficient"), `Expected insufficient capacity explanation, got: ${over.replyText}`);
}

// 4. Reverse route check (Bengaluru -> Chittoor must NOT match Chittoor -> Bengaluru CL-DEMO-009)
{
  const rev = routeAssistantCommand("Is there a truck from Bengaluru to Chittoor?", createInitialContext(), app);
  assert.equal(rev.nextContext.lastMatches.length, 0);
}

// 5. Multi-turn follow-up context tests
{
  let ctx = createInitialContext();
  const s1 = routeAssistantCommand("Is there a vehicle from Chittoor to Bengaluru?", ctx, app);
  assert.ok(s1.nextContext.lastMatches.length > 0);
  ctx = s1.nextContext;

  const s2 = routeAssistantCommand("How much capacity is left?", ctx, app);
  assert.ok(s2.replyText.includes("500 kg"));
  ctx = s2.nextContext;

  const s3 = routeAssistantCommand("What about 500 kg?", ctx, app);
  assert.ok(s3.nextContext.lastMatches.some((m) => m.listing.id === "CL-DEMO-009"));
  ctx = s3.nextContext;

  const s4 = routeAssistantCommand("Change the destination to Hyderabad.", ctx, app);
  assert.equal(s4.intent, "FIND_CAPACITY");
  assert.equal(s4.nextContext.entities.to, "Hyderabad");
  ctx = s4.nextContext;

  const s5 = routeAssistantCommand("Is it available in Telugu?", ctx, app);
  assert.equal(s5.languageSwitchedTo, "te");
  assert.ok(/[\u0C00-\u0C7F]/.test(s5.replyText));
}

console.log(`\n=== MULTILINGUAL ROUTE AVAILABILITY SUITE: ${passed}/${corpus.length} CORPUS + WEIGHT + REVERSE + FOLLOW-UP PASSED ===`);
