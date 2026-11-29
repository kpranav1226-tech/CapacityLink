import { initialBookings, initialShipments, listings } from "@/lib/listings";
import type { ProfileVehicle, UserProfile } from "@/lib/demo-store";
import { createInitialContext, processAssistantTurn, type AppActions } from "@/lib/voice/action-router";
import { prepareSpeechText } from "@/lib/voice/speech-processor";
import type { AssistantIntent, ConversationContext, SupportedLanguage } from "@/lib/voice/types";

type TestRow = {
  id: string;
  question: string;
  language: SupportedLanguage;
  expectedIntent: AssistantIntent | AssistantIntent[];
  detectedIntent: AssistantIntent;
  entities: string;
  expectedAction: string;
  actualAction: string;
  pass: boolean;
};

function makeHarness() {
  let vehicles = [...listings];
  let shipments = [...initialShipments];
  let bookings = [...initialBookings];
  let profile: UserProfile = {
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
  let navigatedTo: string | null = null;

  const app: AppActions = {
    get vehicles() { return vehicles; },
    get shipments() { return shipments; },
    get bookings() { return bookings; },
    get profile() { return profile; },
    addVehicleCapacity: (input) => {
      const created = { ...input, id: `CL-V${vehicles.length + 200}`, reliabilityScore: 93, corridorTag: `${input.from}–${input.to}` };
      vehicles = [created, ...vehicles];
      return created;
    },
    addShipment: (input) => {
      const created = { ...input, id: `CL-SHP-${shipments.length + 300}`, createdAt: new Date().toISOString() };
      shipments = [created, ...shipments];
      return created;
    },
    createBooking: ({ listing, cargoCategory, weightKg, volumeM3 }) => {
      const created = {
        id: `BK-${bookings.length + 1001}`,
        reference: `CL-BK-2026-${bookings.length + 1001}`,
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
        estimatedTotalInr: weightKg * listing.ratePerKg,
        status: "Booking confirmed" as const,
        pickupOtp: "4321",
        deliveryOtp: null,
        pickupVerified: false,
        deliveryVerified: false,
        createdAt: new Date().toISOString(),
        timeline: [{ status: "Booking confirmed" as const, timestamp: "now", note: "demo" }],
      };
      bookings = [created, ...bookings];
      return created;
    },
    cancelBooking: (id) => {
      bookings = bookings.map((b) => (b.id === id ? { ...b, status: "Cancelled" as const } : b));
    },
    updateShipment: (id, patch) => {
      const found = shipments.find((s) => s.id === id);
      if (!found) return null;
      const upd = { ...found, ...patch };
      shipments = shipments.map((s) => (s.id === id ? upd : s));
      return upd;
    },
    updateBookingDate: (id, newDate) => {
      const found = bookings.find((b) => b.id === id);
      if (!found) return null;
      const upd = { ...found, date: newDate };
      bookings = bookings.map((b) => (b.id === id ? upd : b));
      return upd;
    },
    updateProfile: (patch) => {
      profile = { ...profile, ...patch };
      return profile;
    },
    addProfileVehicle: (v) => {
      const created: ProfileVehicle = { ...v, id: `VEH-${profile.vehicles.length + 100}` };
      profile = { ...profile, vehicles: [...profile.vehicles, created] };
      return created;
    },
    removeProfileVehicle: (id) => {
      const before = profile.vehicles.length;
      profile = { ...profile, vehicles: profile.vehicles.filter((v) => v.id !== id) };
      return profile.vehicles.length < before;
    },
    addPreferredRoute: (city) => {
      profile = { ...profile, preferredRoutes: [...profile.preferredRoutes, city] };
      return profile.preferredRoutes;
    },
    removePreferredRoute: (city) => {
      profile = { ...profile, preferredRoutes: profile.preferredRoutes.filter((c) => c.toLowerCase() !== city.toLowerCase()) };
      return profile.preferredRoutes;
    },
    navigateTo: (p) => { navigatedTo = p; },
  };

  return { app, getState: () => ({ vehicles, shipments, bookings, profile, navigatedTo }) };
}

const results: TestRow[] = [];

function record(
  id: string,
  question: string,
  expectedIntent: AssistantIntent | AssistantIntent[],
  expectedAction: string,
  ctx: ConversationContext,
  app: AppActions,
  check: (out: ReturnType<typeof processAssistantTurn>) => { ok: boolean; actualAction: string },
) {
  const out = processAssistantTurn(question, ctx, app);
  const intentOk = Array.isArray(expectedIntent) ? expectedIntent.includes(out.intent) : out.intent === expectedIntent;
  const { ok, actualAction } = check(out);
  results.push({
    id,
    question,
    language: out.nextContext.language,
    expectedIntent,
    detectedIntent: out.intent,
    entities: JSON.stringify(out.nextContext.entities),
    expectedAction,
    actualAction,
    pass: intentOk && ok,
  });
  return out;
}

const h = makeHarness();

// 1-4: Profile creation, viewing, phone update (preserving other fields), vehicle & route updates
let out = record("REG-01", "Create my profile.", "CREATE_PROFILE", "Ask missing profile fields", createInitialContext(), h.app, (o) => ({
  ok: /name|type|phone|email/i.test(o.replyText),
  actualAction: "Asked missing profile fields",
}));

out = record("REG-02", "My name is Ravi.", ["CREATE_PROFILE", "UPDATE_PROFILE"], "Extract name and prompt save", createInitialContext(), h.app, (o) => ({
  ok: o.requiresConfirmation && o.replyText.includes("Ravi"),
  actualAction: "Extracted Ravi & prompted confirmation",
}));

out = record("REG-03", "Change my business name to Ravi Logistics.", ["UPDATE_BUSINESS_INFORMATION", "UPDATE_PROFILE"], "Confirm business name update", createInitialContext(), h.app, (o) => ({
  ok: o.requiresConfirmation && o.replyText.includes("Ravi Logistics"),
  actualAction: o.requiresConfirmation ? "Requested confirmation" : "No confirmation",
}));
processAssistantTurn("yes", out.nextContext, h.app);

out = record("REG-04", "Update my phone number to 9876543210.", "UPDATE_CONTACT_INFORMATION", "Confirm phone update preserving businessName", createInitialContext(), h.app, (o) => ({
  ok: o.requiresConfirmation && o.replyText.includes("9876543210"),
  actualAction: "Requested phone confirmation",
}));
processAssistantTurn("yes", out.nextContext, h.app);

record("REG-05", "Show my profile.", "VIEW_PROFILE", "Preserve businessName & show phone", createInitialContext(), h.app, () => {
  const p = h.getState().profile;
  return { ok: p.businessName === "Ravi Logistics" && p.phone === "9876543210", actualAction: `${p.businessName} / ${p.phone}` };
});

record("REG-06", "Add another truck to my profile with 5000 kg.", "ADD_VEHICLE", "Add 5000 kg truck to profile", createInitialContext(), h.app, () => ({
  ok: h.getState().profile.vehicles.length === 1 && h.getState().profile.vehicles[0]?.capacityKg === 5000,
  actualAction: `Vehicles: ${h.getState().profile.vehicles.length}`,
}));

out = record("REG-07", "Remove my old truck.", "REMOVE_VEHICLE", "Confirm vehicle removal", createInitialContext(), h.app, (o) => ({
  ok: o.requiresConfirmation,
  actualAction: "Requested removal confirmation",
}));
processAssistantTurn("yes", out.nextContext, h.app);

record("REG-08", "Add Bengaluru to my preferred routes.", "UPDATE_ROUTE_PREFERENCES", "Add Bengaluru to routes", createInitialContext(), h.app, () => ({
  ok: h.getState().profile.preferredRoutes.includes("Bengaluru"),
  actualAction: h.getState().profile.preferredRoutes.join(","),
}));

// 9-14: Capacity search, context retention, comparison (price, capacity, delivery, reliability, demo label)
out = record("REG-09", "Find a truck from Chittoor to Bengaluru tomorrow.", "FIND_CAPACITY", "Return matching vehicles", createInitialContext(), h.app, (o) => ({
  ok: o.nextContext.lastMatches.length >= 1,
  actualAction: `${o.nextContext.lastMatches.length} matches`,
}));
const searchCtx = out.nextContext;

out = record("REG-10", "Actually 300 kg.", "FIND_CAPACITY", "Retain route & re-search 300 kg", searchCtx, h.app, (o) => ({
  ok: o.nextContext.entities.weightKg === 300 && o.nextContext.entities.from === "Chittoor",
  actualAction: `Weight=${o.nextContext.entities.weightKg}`,
}));

record("REG-11", "Compare the prices of these vehicles.", "COMPARE_PRICES", "Compare genuine demo prices with disclaimer", out.nextContext, h.app, (o) => ({
  ok: o.card?.type === "comparison" && /DEMO DATA/i.test(o.replyText),
  actualAction: o.card?.type ?? "none",
}));

record("REG-12", "Compare delivery estimates.", "COMPARE_DELIVERY_ESTIMATES", "Compare demo ETA without guaranteeing", out.nextContext, h.app, (o) => ({
  ok: o.card?.type === "comparison" && /not guaranteed/i.test(o.replyText),
  actualAction: o.card?.type ?? "none",
}));

record("REG-13", "Which transporter is the most reliable based on available verified information?", "COMPARE_TRANSPORTERS", "Compare demo reliability & note verification status", out.nextContext, h.app, (o) => ({
  ok: o.card?.type === "comparison" && /demo/i.test(o.replyText),
  actualAction: o.card?.type ?? "none",
}));

// 14-17: Reverse-load, Booking + confirmation, Tracking (no live GPS claim), Cancellation
record("REG-14", "Find cargo for my return trip.", "REVERSE_LOAD", "Search Bengaluru -> Chittoor", searchCtx, h.app, (o) => ({
  ok: o.card?.type === "reverse_load" && o.nextContext.entities.from === "Bengaluru",
  actualAction: o.card?.type ?? "none",
}));

out = record("REG-15", "Book the second option.", "BOOK_CAPACITY", "Require confirmation before booking", searchCtx, h.app, (o) => ({
  ok: o.requiresConfirmation,
  actualAction: "Confirmation required",
}));
const bookedOut = processAssistantTurn("yes", out.nextContext, h.app);
results[results.length - 1]!.pass = results[results.length - 1]!.pass && bookedOut.card?.type === "booking";

record("REG-16", "Track my shipment.", "TRACK_SHIPMENT", "Return status-based demo tracking (no GPS)", bookedOut.nextContext, h.app, (o) => ({
  ok: o.card?.type === "tracking" && /not live GPS/i.test(o.replyText),
  actualAction: o.card?.type ?? "none",
}));

out = record("REG-17", "Cancel my booking.", "CANCEL_BOOKING", "Require confirmation before cancel", bookedOut.nextContext, h.app, (o) => ({
  ok: o.requiresConfirmation,
  actualAction: "Confirmation required",
}));
processAssistantTurn("yes", out.nextContext, h.app);

// 18-22: Multilingual (Telugu, Hindi, Tamil, Mixed) & Ambiguity / Hallucination prevention
record("REG-18", "చిత్తూరు నుంచి బెంగళూరుకు రేపు సరుకు పంపాలి", "POST_SHIPMENT", "Detect Telugu & ask missing weight", createInitialContext(), h.app, (o) => ({
  ok: o.nextContext.language === "te",
  actualAction: `lang=${o.nextContext.language}`,
}));

record("REG-19", "हिंदी में बात करो।", "CHANGE_LANGUAGE", "Switch to Hindi", createInitialContext(), h.app, (o) => ({
  ok: o.nextContext.language === "hi",
  actualAction: `lang=${o.nextContext.language}`,
}));

record("REG-20", "தமிழில் பேசுங்கள்.", "CHANGE_LANGUAGE", "Switch to Tamil", createInitialContext(), h.app, (o) => ({
  ok: o.nextContext.language === "ta",
  actualAction: `lang=${o.nextContext.language}`,
}));

record("REG-21", "In teen vehicles ko compare karo.", "COMPARE_VEHICLES", "Mixed Hindi-English comparison", searchCtx, h.app, (o) => ({
  ok: o.card?.type === "comparison",
  actualAction: o.card?.type ?? "none",
}));

record("REG-22", "Book it.", "BOOK_CAPACITY", "Clarify when no search matches exist", createInitialContext(), h.app, (o) => ({
  ok: !o.requiresConfirmation && /search/i.test(o.replyText),
  actualAction: "Asked to search first",
}));

// 23-30: 30 India-wide seeded vehicles, state filters, refrigerated/pickup filters, percentage & multi-turn comparisons
record("REG-23", "Show me all demo vehicles.", "FIND_CAPACITY", "Return all 30 unique seeded vehicles", createInitialContext(), h.app, (o) => ({
  ok: h.getState().vehicles.length === 30 && o.nextContext.lastMatches.length === 30,
  actualAction: `total=${h.getState().vehicles.length}, matched=${o.nextContext.lastMatches.length}`,
}));

record("REG-24", "Find trucks travelling from Andhra Pradesh to Karnataka.", "FIND_CAPACITY", "Match state-to-state (CL-DEMO-009)", createInitialContext(), h.app, (o) => ({
  ok: o.nextContext.lastMatches.some((m) => m.listing.id === "CL-DEMO-009"),
  actualAction: o.nextContext.lastMatches.map((m) => m.listing.id).join(","),
}));

const coldOut = record("REG-25", "Show refrigerated trucks.", "FIND_CAPACITY", "Return CL-DEMO-008 & CL-DEMO-019 only", createInitialContext(), h.app, (o) => ({
  ok: o.nextContext.lastMatches.length === 2 && o.nextContext.lastMatches.every((m) => m.listing.vehicleCategory === "Refrigerated"),
  actualAction: o.nextContext.lastMatches.map((m) => m.listing.id).join(","),
}));

record("REG-26", "Find pickup vehicles.", "FIND_CAPACITY", "Return Pickup vehicles only", createInitialContext(), h.app, (o) => ({
  ok: o.nextContext.lastMatches.length === 4 && o.nextContext.lastMatches.every((m) => m.listing.vehicleCategory === "Pickup"),
  actualAction: o.nextContext.lastMatches.map((m) => m.listing.id).join(","),
}));

record("REG-27", "Find vehicles with available capacity above 50%.", "FIND_CAPACITY", "Filter by >=50% available capacity", createInitialContext(), h.app, (o) => ({
  ok: o.nextContext.lastMatches.length > 0 && o.nextContext.lastMatches.every((m) => m.listing.availablePct >= 50),
  actualAction: `${o.nextContext.lastMatches.length} vehicles >=50%`,
}));

record("REG-28", "Compare the Chittoor truck and the Tirupati truck.", "COMPARE_VEHICLES", "Compare CL-DEMO-009 & CL-DEMO-017", createInitialContext(), h.app, (o) => ({
  ok: o.card?.type === "comparison" && o.card.rows.some((r) => r.id === "CL-DEMO-009") && o.card.rows.some((r) => r.id === "CL-DEMO-017"),
  actualAction: o.card?.type === "comparison" ? o.card.rows.map((r) => r.id).join(",") : "none",
}));

record("REG-29", "Show me the cheapest vehicle from the available demo listings.", "COMPARE_PRICES", "Sort by lowest illustrative price (₹3,000)", createInitialContext(), h.app, (o) => ({
  ok: o.card?.type === "comparison" && o.card.rows[0]?.id === "CL-DEMO-009",
  actualAction: o.card?.type === "comparison" ? `${o.card.rows[0]?.id} (₹${o.card.rows[0]?.estimatedCostInr})` : "none",
}));

// Multi-turn Scenario C: refrigerated -> compare prices -> switch to Malayalam while retaining context
const coldCmp = record("REG-30", "Compare their prices.", "COMPARE_PRICES", "Retain refrigerated filter & compare prices", coldOut.nextContext, h.app, (o) => ({
  ok: o.card?.type === "comparison" && o.card.rows.length === 2,
  actualAction: o.card?.type === "comparison" ? o.card.rows.map((r) => r.id).join(",") : "none",
}));
const mlSwitch = processAssistantTurn("Switch the website to Malayalam.", coldCmp.nextContext, h.app);
if (mlSwitch.nextContext.language !== "ml" || mlSwitch.nextContext.lastMatches.length !== 2) {
  throw new Error("Scenario C Malayalam switch failed to preserve refrigerated context");
}

// 31-39: Natural Multilingual Voice AI & Bidirectional Language-Switching Priority Engine
const teCtx = record("REG-31", "Switch to Telugu.", "CHANGE_LANGUAGE", "Switch en -> te", createInitialContext(), h.app, (o) => ({
  ok: o.languageSwitchedTo === "te" && o.nextContext.language === "te",
  actualAction: `switchedTo=${o.languageSwitchedTo}`,
})).nextContext;

record("REG-32", "Change the website to English.", "CHANGE_LANGUAGE", "Switch te -> en (English command while in Telugu)", teCtx, h.app, (o) => ({
  ok: o.languageSwitchedTo === "en" && o.nextContext.language === "en",
  actualAction: `switchedTo=${o.languageSwitchedTo}`,
}));

record("REG-33", "మళ్లీ ఇంగ్లీష్లో మాట్లాడండి.", "CHANGE_LANGUAGE", "Switch te -> en (Telugu command)", teCtx, h.app, (o) => ({
  ok: o.languageSwitchedTo === "en" && o.nextContext.language === "en",
  actualAction: `switchedTo=${o.languageSwitchedTo}`,
}));

record("REG-34", "Website language English కి change చేయండి.", "CHANGE_LANGUAGE", "Switch te -> en (Mixed Te+En)", teCtx, h.app, (o) => ({
  ok: o.languageSwitchedTo === "en" && o.nextContext.language === "en",
  actualAction: `switchedTo=${o.languageSwitchedTo}`,
}));

record("REG-35", "చేంజ్ ది వెబ్సైట్ టు ఇంగ్లీష్", "CHANGE_LANGUAGE", "Switch te -> en (Phonetic Telugu ASR)", teCtx, h.app, (o) => ({
  ok: o.languageSwitchedTo === "en" && o.nextContext.language === "en",
  actualAction: `switchedTo=${o.languageSwitchedTo}`,
}));

// REG-36: Telugu speech processor strips IDs/markdown & converts currency/routes
const processedTe = prepareSpeechText("**CL-DEMO-009**: Chittoor → Bengaluru · 500 kg · ₹12/kg", "te");
const reg36Ok =
  !processedTe.includes("CL-DEMO-009") &&
  !processedTe.includes("**") &&
  processedTe.includes("నుంచి") &&
  processedTe.includes("కిలోలు") &&
  processedTe.includes("రూపాయలు");
results.push({
  id: "REG-36",
  question: "SpeechProcessor(te)",
  language: "te",
  expectedIntent: "FIND_CAPACITY",
  detectedIntent: "FIND_CAPACITY",
  entities: "{}",
  expectedAction: "Natural Telugu TTS text without IDs/markdown",
  actualAction: processedTe,
  pass: reg36Ok,
});

// REG-37: Context preservation across language switch (search -> switch to Telugu -> book second option)
const sCtx37 = processAssistantTurn("Find available capacity from Chittoor to Bengaluru for 500 kg.", createInitialContext(), h.app).nextContext;
const teCtx37 = processAssistantTurn("Change to Telugu.", sCtx37, h.app).nextContext;
record("REG-37", "Book the second option.", "BOOK_CAPACITY", "Preserve matches across en->te switch", teCtx37, h.app, (o) => ({
  ok: o.nextContext.lastMatches.length > 0 && (o.requiresConfirmation || /2|second|రెండో/i.test(o.replyText)),
  actualAction: `matches=${o.nextContext.lastMatches.length}, confirm=${o.requiresConfirmation}`,
}));

// REG-38: Rapid language switching en -> te -> en -> hi -> te -> en
let rapidCtx = createInitialContext();
const rapidSeq: Array<[string, SupportedLanguage]> = [
  ["Switch to Telugu.", "te"],
  ["Go back to English.", "en"],
  ["वेबसाइट को हिन्दी में बदलो।", "hi"],
  ["వెబ్సైట్ భాషను తెలుగులోకి మార్చండి.", "te"],
  ["వెబ్సైట్ను ఇంగ్లీష్లోకి మార్చు.", "en"],
];
let rapidOk = true;
for (const [cmd, exp] of rapidSeq) {
  const outR = processAssistantTurn(cmd, rapidCtx, h.app);
  if (outR.languageSwitchedTo !== exp || outR.nextContext.language !== exp) rapidOk = false;
  rapidCtx = outR.nextContext;
}
results.push({
  id: "REG-38",
  question: "Rapid switch en->te->en->hi->te->en",
  language: rapidCtx.language,
  expectedIntent: "CHANGE_LANGUAGE",
  detectedIntent: "CHANGE_LANGUAGE",
  entities: "{}",
  expectedAction: "All 5 rapid switches succeed without stale state",
  actualAction: `finalLang=${rapidCtx.language}`,
  pass: rapidOk && rapidCtx.language === "en",
});

// REG-39: Combined logistics + language switch preserves logistics workflow
record(
  "REG-39",
  "Find a truck from Chittoor to Bengaluru and change to Telugu.",
  "FIND_CAPACITY",
  "Switch to Telugu AND execute Chittoor->Bengaluru search",
  createInitialContext(),
  h.app,
  (o) => ({
    ok: o.languageSwitchedTo === "te" && o.nextContext.language === "te" && o.nextContext.lastMatches.length > 0,
    actualAction: `lang=${o.nextContext.language}, matches=${o.nextContext.lastMatches.length}`,
  }),
);

// Print structured regression report
const passed = results.filter((r) => r.pass).length;
console.log(`\n=== CAPACITYLINK VOICE AI REGRESSION SUITE: ${passed}/${results.length} PASSED ===\n`);
for (const r of results) {
  console.log(`[${r.pass ? "PASS" : "FAIL"}] ${r.id} (${r.language}) | "${r.question}" -> intent=${r.detectedIntent} | action=${r.actualAction}`);
}
if (passed !== results.length) {
  process.exitCode = 1;
}
