import type { BookingRecord, CargoCategory, Listing, ShipmentRequest, VehicleType } from "@/lib/listings";
import type { NewVehicleInput, ProfileVehicle, UserProfile } from "@/lib/demo-store";
import { findReverseLoadOpportunities, matchCapacity, type MatchResult } from "@/lib/matching";
import {
  detectIntent,
  detectLanguage,
  detectLanguageSwitchCommand,
  extractEntities,
  stripLanguageSwitchClause,
} from "./nlu";
import {
  msgAskMissing,
  msgCancelled,
  msgConfirmPrompt,
  msgHelp,
  msgLanguageSwitched,
  msgMatchesFound,
  msgReportIssuePrompt,
  msgReportIssueSubmitted,
  msgReverseLoadResult,
  msgTrackShipmentLocalized,
  msgUnknown,
} from "./responses";
import type {
  AssistantCard,
  AssistantIntent,
  ComparisonRow,
  ConversationContext,
  ExtractedEntities,
  PendingConfirmation,
  SupportedLanguage,
} from "./types";

export type AppActions = {
  vehicles: Listing[];
  shipments: ShipmentRequest[];
  bookings: BookingRecord[];
  profile: UserProfile;
  addVehicleCapacity: (input: NewVehicleInput) => Listing;
  addShipment: (input: Omit<ShipmentRequest, "id" | "createdAt">) => ShipmentRequest;
  createBooking: (input: {
    listing: Listing;
    cargoCategory: CargoCategory;
    weightKg: number;
    volumeM3: number;
  }) => BookingRecord;
  cancelBooking: (bookingId: string) => void;
  reportIssue?: (input: {
    bookingId?: string;
    issueCategory: "fraud" | "suspicious_listing" | "damage" | "delay" | "verification_appeal" | "other";
    description: string;
  }) => void;
  updateShipment: (
    shipmentId: string,
    patch: Partial<Pick<ShipmentRequest, "date" | "weightKg" | "volumeM3" | "to" | "description">>,
  ) => ShipmentRequest | null;
  updateBookingDate: (bookingId: string, newDate: string) => BookingRecord | null;
  updateProfile: (patch: Partial<Omit<UserProfile, "id" | "vehicles">>) => UserProfile;
  addProfileVehicle: (v: Omit<ProfileVehicle, "id">) => ProfileVehicle;
  removeProfileVehicle: (id: string) => boolean;
  addPreferredRoute: (city: string) => string[];
  removePreferredRoute: (city: string) => string[];
  navigateTo: (path: string) => void;
};

export type RouterOutcome = {
  replyText: string;
  intent: AssistantIntent;
  nextContext: ConversationContext;
  card?: AssistantCard;
  requiresConfirmation: boolean;
  speechControl?: "stop" | "resume" | "repeat" | "slower";
  languageSwitchedTo?: SupportedLanguage;
};

function mergeEntities(prev: ExtractedEntities, next: ExtractedEntities): ExtractedEntities {
  return {
    ...prev,
    ...Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined)),
  };
}

export function createInitialContext(): ConversationContext {
  return {
    language: "en",
    preferredLanguage: "auto",
    speechRate: 1.0,
    lastAssistantReply: "",
    lastIntent: null,
    entities: {},
    lastMatches: [],
    lastReverseVehicles: [],
    lastReverseShipments: [],
    lastBookingId: null,
    lastShipmentId: null,
    pendingConfirmation: null,
  };
}

function executePendingConfirmation(
  pending: PendingConfirmation,
  ctx: ConversationContext,
  app: AppActions,
): RouterOutcome {
  const lang = ctx.language;

  if (pending.intent === "POST_SHIPMENT") {
    const p = pending.payload as {
      from: string;
      to: string;
      date: string;
      cargoCategory: CargoCategory;
      weightKg: number;
      volumeM3: number;
      description: string;
      budgetInr: number;
      handlingRequirements: string;
    };
    const created = app.addShipment(p);
    const matches = matchCapacity(
      {
        from: created.from,
        to: created.to,
        date: created.date,
        cargoCategory: created.cargoCategory,
        weightKg: created.weightKg,
        volumeM3: created.volumeM3,
      },
      app.vehicles,
    );
    const text =
      lang === "te"
        ? `షిప్‌మెంట్ ${created.id} (${created.from} → ${created.to}, ${created.weightKg} kg) పోస్ట్ చేయబడింది. ${matches.length} సరిపోయే వాహనాలు దొరికాయి.`
        : lang === "hi"
          ? `शिपमेंट ${created.id} (${created.from} → ${created.to}, ${created.weightKg} kg) पोस्ट हो गया है। ${matches.length} उपयुक्त वाहन मिले।`
          : `Shipment ${created.id} (${created.from} → ${created.to}, ${created.weightKg} kg) is posted in demo mode. Found ${matches.length} compatible vehicle${matches.length === 1 ? "" : "s"}.`;
    return {
      replyText: text,
      intent: "POST_SHIPMENT",
      requiresConfirmation: false,
      card: matches.length > 0 ? { type: "matches", title: `Matches for ${created.id}`, matches } : { type: "shipment", shipment: created },
      nextContext: {
        ...ctx,
        lastShipmentId: created.id,
        lastMatches: matches,
        pendingConfirmation: null,
      },
    };
  }

  if (pending.intent === "LIST_CAPACITY") {
    const p = pending.payload as Omit<Listing, "id" | "reliabilityScore" | "corridorTag">;
    const created = app.addVehicleCapacity(p);
    const text =
      lang === "te"
        ? `మీ వాహనం ${created.id} (${created.from} → ${created.to}, ${created.capacityKg} kg) డెమోలో లిస్ట్ చేయబడింది.`
        : lang === "hi"
          ? `आपका वाहन ${created.id} (${created.from} → ${created.to}, ${created.capacityKg} kg) डेमो में लिस्ट हो गया है।`
          : `Published demo vehicle listing ${created.id}: ${created.from} → ${created.to} (${created.capacityKg} kg available).`;
    return {
      replyText: text,
      intent: "LIST_CAPACITY",
      requiresConfirmation: false,
      card: { type: "listing", listing: created },
      nextContext: { ...ctx, pendingConfirmation: null },
    };
  }

  if (pending.intent === "BOOK_CAPACITY") {
    const p = pending.payload as {
      listingId: string;
      cargoCategory: CargoCategory;
      weightKg: number;
      volumeM3: number;
    };
    const listing = app.vehicles.find((v) => v.id === p.listingId);
    if (!listing || listing.capacityKg < p.weightKg || listing.volumeM3 < p.volumeM3) {
      return {
        replyText: "Sorry, that vehicle no longer has enough available capacity. Please search again.",
        intent: "BOOK_CAPACITY",
        requiresConfirmation: false,
        nextContext: { ...ctx, pendingConfirmation: null },
      };
    }
    const booking = app.createBooking({
      listing,
      cargoCategory: p.cargoCategory,
      weightKg: p.weightKg,
      volumeM3: p.volumeM3,
    });
    const text =
      lang === "te"
        ? `డెమో బుకింగ్ నిర్ధారించబడింది! రిఫరెన్స్ ${booking.reference}. పికప్ OTP: ${booking.pickupOtp}.`
        : lang === "hi"
          ? `डेमो बुकिंग कन्फर्म हो गई! रेफरेंस ${booking.reference}। पिकअप OTP: ${booking.pickupOtp}।`
          : `Demo booking confirmed! Reference ${booking.reference} with ${booking.transporter}. Demo Pickup OTP: ${booking.pickupOtp}.`;
    return {
      replyText: text,
      intent: "BOOK_CAPACITY",
      requiresConfirmation: false,
      card: { type: "booking", booking },
      nextContext: {
        ...ctx,
        lastBookingId: booking.id,
        pendingConfirmation: null,
      },
    };
  }

  if (pending.intent === "CANCEL_BOOKING") {
    const p = pending.payload as { bookingId: string; reference: string };
    app.cancelBooking(p.bookingId);
    const text =
      lang === "te"
        ? `బుకింగ్ ${p.reference} డెమో మోడ్‌లో రద్దు చేయబడింది.`
        : lang === "hi"
          ? `बुकिंग ${p.reference} डेमो मोड में रद्द कर दी गई है।`
          : `Demo booking ${p.reference} has been cancelled and vehicle capacity restored.`;
    return {
      replyText: text,
      intent: "CANCEL_BOOKING",
      requiresConfirmation: false,
      nextContext: { ...ctx, pendingConfirmation: null },
    };
  }

  if (pending.intent === "REPORT_ISSUE") {
    const p = pending.payload as {
      bookingId?: string;
      issueCategory: "fraud" | "suspicious_listing" | "damage" | "delay" | "verification_appeal" | "other";
      description: string;
    };
    app.reportIssue?.(p);
    return {
      replyText: msgReportIssueSubmitted(lang),
      intent: "REPORT_ISSUE",
      requiresConfirmation: false,
      nextContext: { ...ctx, pendingConfirmation: null },
    };
  }

  if (pending.intent === "UPDATE_SHIPMENT") {
    const p = pending.payload as { kind: "booking" | "shipment"; id: string; date?: string; weightKg?: number; to?: string };
    if (p.kind === "booking" && p.date) {
      const updated = app.updateBookingDate(p.id, p.date);
      if (!updated) {
        return {
          replyText: "That booking cannot be updated (it may be delivered or cancelled).",
          intent: "UPDATE_SHIPMENT",
          requiresConfirmation: false,
          nextContext: { ...ctx, pendingConfirmation: null },
        };
      }
      return {
        replyText: `Updated demo booking ${updated.reference} pickup date to ${updated.date}.`,
        intent: "UPDATE_SHIPMENT",
        requiresConfirmation: false,
        card: { type: "tracking", booking: updated },
        nextContext: { ...ctx, pendingConfirmation: null },
      };
    }
    if (p.kind === "shipment") {
      const updated = app.updateShipment(p.id, {
        ...(p.date !== undefined ? { date: p.date } : {}),
        ...(p.weightKg !== undefined ? { weightKg: p.weightKg } : {}),
        ...(p.to !== undefined ? { to: p.to } : {}),
      });
      if (!updated) {
        return {
          replyText: "Could not find that shipment to update.",
          intent: "UPDATE_SHIPMENT",
          requiresConfirmation: false,
          nextContext: { ...ctx, pendingConfirmation: null },
        };
      }
      return {
        replyText: `Updated demo shipment ${updated.id} (${updated.from} → ${updated.to}, ${updated.weightKg} kg on ${updated.date}).`,
        intent: "UPDATE_SHIPMENT",
        requiresConfirmation: false,
        card: { type: "shipment", shipment: updated },
        nextContext: { ...ctx, pendingConfirmation: null },
      };
    }
  }

  if (pending.intent === "CREATE_PROFILE" || pending.intent === "UPDATE_PROFILE") {
    const patch = pending.payload as Partial<Omit<UserProfile, "id" | "vehicles">>;
    const updated = app.updateProfile(patch);
    const missing = getMissingFields(updated);
    return {
      replyText: `Profile saved for ${updated.name || updated.businessName || updated.id} (demo mode).${missing.length ? ` Missing: ${missing.join(", ")}.` : ""}`,
      intent: pending.intent,
      requiresConfirmation: false,
      card: { type: "profile", profile: updated, missingFields: missing },
      nextContext: { ...ctx, pendingConfirmation: null },
    };
  }

  if (pending.intent === "REMOVE_VEHICLE") {
    const p = pending.payload as { vehicleId: string; label: string };
    const removed = app.removeProfileVehicle(p.vehicleId);
    return {
      replyText: removed ? `Removed ${p.label} from your demo profile.` : "Could not find that vehicle in your profile.",
      intent: "REMOVE_VEHICLE",
      requiresConfirmation: false,
      nextContext: { ...ctx, pendingConfirmation: null },
    };
  }

  return {
    replyText: msgCancelled(lang),
    intent: "CONFIRM_NO",
    requiresConfirmation: false,
    nextContext: { ...ctx, pendingConfirmation: null },
  };
}

function getMissingFields(p: UserProfile): string[] {
  const missing: string[] = [];
  if (!p.name) missing.push("Name");
  if (!p.phone) missing.push("Phone");
  if (!p.email) missing.push("Email");
  if (!p.location) missing.push("Location");
  return missing;
}

function buildComparisonRows(matches: MatchResult[], _weightKg: number): ComparisonRow[] {
  return matches.slice(0, 4).map((m, i) => ({
    rank: i + 1,
    id: m.listing.id,
    transporter: m.listing.transporter,
    vehicleType: m.listing.vehicleName || m.listing.type,
    route: `${m.listing.from} → ${m.listing.to}`,
    departure: `${m.listing.date} ${m.listing.when}`,
    estimatedArrival: m.listing.estimatedArrival,
    capacityKg: m.listing.capacityKg,
    volumeM3: m.listing.volumeM3,
    ratePerKg: m.listing.ratePerKg,
    estimatedCostInr: m.listing.illustrativePriceInr,
    reliabilityDemo: m.listing.reliabilityScore,
    score: m.score,
  }));
}

export function processAssistantTurn(
  rawText: string,
  ctx: ConversationContext,
  app: AppActions,
): RouterOutcome {
  // Priority 1: Independent global language-switch detection (works regardless of current UI/ASR language)
  const priorityTargetLang = detectLanguageSwitchCommand(rawText);
  if (priorityTargetLang) {
    const switchMsg = msgLanguageSwitched(priorityTargetLang);
    const switchedCtx: ConversationContext = {
      ...ctx,
      language: priorityTargetLang,
      preferredLanguage: priorityTargetLang,
      lastAssistantReply: switchMsg,
    };
    const isVoiceOnly = /\bvoice\b/i.test(rawText);
    const switchIntent: AssistantIntent = isVoiceOnly ? "SET_VOICE_LANGUAGE" : "CHANGE_LANGUAGE";

    const remainder = stripLanguageSwitchClause(rawText);
    if (remainder.length >= 4) {
      const remEntities = extractEntities(remainder);
      const remIntent = detectIntent(remainder, remEntities, switchedCtx);
      if (remIntent !== "UNKNOWN" && remIntent !== "CHANGE_LANGUAGE" && remIntent !== "SET_VOICE_LANGUAGE") {
        const followUp = processAssistantTurn(remainder, switchedCtx, app);
        const combinedReply = `${switchMsg} ${followUp.replyText}`;
        return {
          ...followUp,
          replyText: combinedReply,
          languageSwitchedTo: priorityTargetLang,
          nextContext: {
            ...followUp.nextContext,
            language: priorityTargetLang,
            preferredLanguage: priorityTargetLang,
            lastAssistantReply: combinedReply,
          },
        };
      }
    }

    return {
      replyText: switchMsg,
      intent: switchIntent,
      requiresConfirmation: Boolean(ctx.pendingConfirmation),
      languageSwitchedTo: priorityTargetLang,
      nextContext: switchedCtx,
    };
  }

  const detectedLang = ctx.preferredLanguage === "auto" ? detectLanguage(rawText, ctx.language) : ctx.preferredLanguage;
  const freshEntities = extractEntities(rawText);
  const intent = detectIntent(rawText, freshEntities, ctx);

  // Fallback language switch if detectIntent caught it via another path
  if ((intent === "CHANGE_LANGUAGE" || intent === "SET_VOICE_LANGUAGE") && freshEntities.targetLanguage) {
    const newLang = freshEntities.targetLanguage;
    let replyText = msgLanguageSwitched(newLang);
    if (ctx.lastMatches.length > 0 && /\b(it|available|route|vehicle|truck)\b/i.test(rawText)) {
      const top = ctx.lastMatches[0]!;
      replyText = `${replyText} ${msgMatchesFound(newLang, ctx.lastMatches.length, top.listing.from, top.listing.to, ctx.entities.weightKg, {
        id: top.listing.id,
        type: top.listing.type,
        from: top.listing.from,
        to: top.listing.to,
        capacityKg: top.listing.capacityKg,
        totalCapacityKg: top.listing.totalCapacityKg,
        illustrativePriceInr: top.estimatedCostInr,
        routeMatchType: top.routeMatchType,
      })}`;
    }
    return {
      replyText,
      intent,
      requiresConfirmation: Boolean(ctx.pendingConfirmation),
      languageSwitchedTo: newLang,
      ...(ctx.lastMatches.length > 0 ? { card: { type: "matches" as const, title: `${ctx.lastMatches[0]!.listing.from} → ${ctx.lastMatches[0]!.listing.to}`, matches: ctx.lastMatches } } : {}),
      nextContext: { ...ctx, language: newLang, preferredLanguage: newLang, lastAssistantReply: replyText },
    };
  }

  // Speech-control intents — preserve full workflow state
  if (intent === "STOP_SPEAKING") {
    return {
      replyText: "Voice output stopped.",
      intent,
      requiresConfirmation: Boolean(ctx.pendingConfirmation),
      speechControl: "stop",
      nextContext: ctx,
    };
  }
  if (intent === "RESUME_SPEAKING") {
    const textToSpeak = ctx.lastAssistantReply || "How can I help you with CapacityLink?";
    return {
      replyText: textToSpeak,
      intent,
      requiresConfirmation: Boolean(ctx.pendingConfirmation),
      speechControl: "resume",
      nextContext: ctx,
    };
  }
  if (intent === "REPEAT_RESPONSE") {
    const textToRepeat = ctx.lastAssistantReply || "I haven't said anything yet. Ask me to find capacity, post a shipment, or track a booking.";
    return {
      replyText: textToRepeat,
      intent,
      requiresConfirmation: Boolean(ctx.pendingConfirmation),
      speechControl: "repeat",
      nextContext: ctx,
    };
  }
  if (intent === "SLOWER_SPEECH") {
    const replyText =
      ctx.language === "te"
        ? "సరే, ఇక నుంచి నేను నెమ్మదిగా మాట్లాడతాను."
        : ctx.language === "hi"
          ? "ठीक है, अब से मैं धीरे बोलूँगी।"
          : "Okay, I've slowed down my speaking speed.";
    return {
      replyText,
      intent,
      requiresConfirmation: Boolean(ctx.pendingConfirmation),
      speechControl: "slower",
      nextContext: { ...ctx, speechRate: 0.82, lastAssistantReply: replyText },
    };
  }
  if (intent === "CHANGE_SPEECH_VOICE") {
    const replyText = "CapacityLink uses the clearest available female voice for your active language. You can also preview or adjust voice settings from the Voice Settings panel.";
    return {
      replyText,
      intent,
      requiresConfirmation: Boolean(ctx.pendingConfirmation),
      nextContext: { ...ctx, lastAssistantReply: replyText },
    };
  }

  const nextLang = detectedLang;
  const workingCtx: ConversationContext = { ...ctx, language: nextLang };

  // Handle pending confirmation YES/NO
  if (intent === "CONFIRM_YES" && workingCtx.pendingConfirmation) {
    return executePendingConfirmation(workingCtx.pendingConfirmation, workingCtx, app);
  }
  if (intent === "CONFIRM_NO" && workingCtx.pendingConfirmation) {
    return {
      replyText: msgCancelled(nextLang),
      intent,
      requiresConfirmation: false,
      nextContext: { ...workingCtx, pendingConfirmation: null },
    };
  }

  // Merge context entities
  const merged = mergeEntities(workingCtx.entities, freshEntities);

  // 1. NAVIGATION
  if (intent === "NAVIGATION" && freshEntities.targetPage) {
    app.navigateTo(freshEntities.targetPage);
    return {
      replyText: `Opening ${freshEntities.targetPage} for you.`,
      intent,
      requiresConfirmation: false,
      nextContext: { ...workingCtx, lastIntent: intent, pendingConfirmation: null },
    };
  }

  // 2. HELP
  if (intent === "HELP") {
    return {
      replyText: msgHelp(nextLang, freshEntities.helpTopic ?? "overview"),
      intent,
      requiresConfirmation: false,
      nextContext: { ...workingCtx, lastIntent: intent },
    };
  }

  // 2b. PROFILE MANAGEMENT
  if (intent === "VIEW_PROFILE") {
    const missing = getMissingFields(app.profile);
    return {
      replyText:
        missing.length > 0
          ? `Demo profile ${app.profile.id} (${app.profile.accountType}): ${app.profile.name || "Unnamed"}. Missing fields: ${missing.join(", ")}.`
          : `Demo profile ${app.profile.id}: ${app.profile.name} (${app.profile.businessName || app.profile.accountType}), ${app.profile.phone}, ${app.profile.email}, ${app.profile.location}.`,
      intent,
      requiresConfirmation: false,
      card: { type: "profile", profile: app.profile, missingFields: missing },
      nextContext: { ...workingCtx, lastIntent: intent },
    };
  }

  if (
    intent === "CREATE_PROFILE" ||
    intent === "EDIT_PROFILE" ||
    intent === "UPDATE_PROFILE" ||
    intent === "UPDATE_CONTACT_INFORMATION" ||
    intent === "UPDATE_BUSINESS_INFORMATION"
  ) {
    const patch: Partial<Omit<UserProfile, "id" | "vehicles">> = {};
    if (freshEntities.userName) patch.name = freshEntities.userName;
    if (freshEntities.businessName) patch.businessName = freshEntities.businessName;
    if (freshEntities.phone) patch.phone = freshEntities.phone;
    if (freshEntities.email) patch.email = freshEntities.email;
    if (freshEntities.address) patch.address = freshEntities.address;
    if (freshEntities.location) patch.location = freshEntities.location;
    if (freshEntities.profileType) patch.accountType = freshEntities.profileType;

    if (Object.keys(patch).length === 0) {
      return {
        replyText:
          intent === "UPDATE_CONTACT_INFORMATION"
            ? "Please share your new 10-digit phone number or email address to update your profile."
            : intent === "CREATE_PROFILE"
              ? "To create your demo profile, please share your name, account type (customer/transporter/business), phone number, or email."
              : "Which profile detail would you like to edit? (e.g., phone number, email, business name, address, or location).",
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent },
      };
    }

    const summary = `Update demo profile with: ${Object.entries(patch)
      .map(([k, v]) => `${k} = ${v}`)
      .join(", ")} (other fields remain unchanged).`;
    const confirmation: PendingConfirmation = {
      intent: intent === "CREATE_PROFILE" ? "CREATE_PROFILE" : "UPDATE_PROFILE",
      summary,
      payload: patch,
    };
    return {
      replyText: `${summary} Should I save this?`,
      intent,
      requiresConfirmation: true,
      card: { type: "confirmation", confirmation },
      nextContext: { ...workingCtx, lastIntent: intent, pendingConfirmation: confirmation },
    };
  }

  if (intent === "ADD_VEHICLE") {
    const vType = freshEntities.vehicleType ?? "Truck";
    const cap = freshEntities.weightKg ?? 5000;
    const created = app.addProfileVehicle({
      type: vType,
      registration: freshEntities.vehicleNumber ?? "DEMO-TRUCK",
      capacityKg: cap,
    });
    return {
      replyText: `Added ${created.type} (${created.capacityKg} kg) to your demo profile (${app.profile.vehicles.length} total vehicles).`,
      intent,
      requiresConfirmation: false,
      card: { type: "profile", profile: app.profile, missingFields: getMissingFields(app.profile) },
      nextContext: { ...workingCtx, lastIntent: intent },
    };
  }

  if (intent === "REMOVE_VEHICLE") {
    const target = app.profile.vehicles[app.profile.vehicles.length - 1];
    if (!target) {
      return {
        replyText: "You don't have any vehicles registered in your demo profile yet.",
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent },
      };
    }
    const label = `${target.type} (${target.capacityKg} kg, ${target.registration})`;
    const confirmation: PendingConfirmation = {
      intent: "REMOVE_VEHICLE",
      summary: `Remove ${label} from your demo profile.`,
      payload: { vehicleId: target.id, label },
    };
    return {
      replyText: `Remove ${label} from your profile? Please confirm.`,
      intent,
      requiresConfirmation: true,
      card: { type: "confirmation", confirmation },
      nextContext: { ...workingCtx, lastIntent: intent, pendingConfirmation: confirmation },
    };
  }

  if (intent === "UPDATE_ROUTE_PREFERENCES") {
    if (!freshEntities.routeCity || !freshEntities.routeAction) {
      return {
        replyText: "Please specify which city you want to add or remove from your preferred routes (e.g., \"Add Bengaluru to my preferred routes\").",
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent },
      };
    }
    const routes =
      freshEntities.routeAction === "add"
        ? app.addPreferredRoute(freshEntities.routeCity)
        : app.removePreferredRoute(freshEntities.routeCity);
    return {
      replyText: `${freshEntities.routeAction === "add" ? "Added" : "Removed"} ${freshEntities.routeCity}. Preferred routes: ${routes.join(", ") || "None"}.`,
      intent,
      requiresConfirmation: false,
      card: { type: "profile", profile: app.profile, missingFields: getMissingFields(app.profile) },
      nextContext: { ...workingCtx, lastIntent: intent },
    };
  }

  // 2c. COMPARISON INTENTS (strictly genuine demo data, no fabricated safety/ETA/ratings)
  if (
    intent === "COMPARE_VEHICLES" ||
    intent === "COMPARE_TRANSPORTERS" ||
    intent === "COMPARE_PRICES" ||
    intent === "COMPARE_DELIVERY_ESTIMATES" ||
    intent === "COMPARE_CAPACITY"
  ) {
    let pool: MatchResult[] = workingCtx.lastMatches;
    if (freshEntities.compareCities && freshEntities.compareCities.length >= 2) {
      const citySet = new Set(freshEntities.compareCities.map((c) => c.toLowerCase()));
      const cityVehicles = app.vehicles.filter((v) => citySet.has(v.from.toLowerCase()));
      pool = cityVehicles.map((listing) => ({
        listing,
        score: listing.reliabilityScore,
        estimatedCostInr: listing.illustrativePriceInr,
        routeMatchType: "Exact Route",
        detourKmEstimate: 0,
        matchedSegmentIds: [],
        scoreBreakdown: { route: 35, schedule: 20, price: 20, capacity: 10, reliability: 10, freshness: 5 },
        reasons: [`Demo listing ${listing.id}: ${listing.from} → ${listing.to}`],
      }));
    } else if (pool.length === 0 || freshEntities.vehicleCategory) {
      const from = merged.from ?? "";
      const to = merged.to ?? "";
      pool = matchCapacity(
        {
          from,
          to,
          date: merged.date ?? "",
          cargoCategory: merged.cargoCategory ?? "General Parcels",
          weightKg: merged.weightKg ?? 100,
          volumeM3: merged.volumeM3 ?? 0.4,
          ...(freshEntities.vehicleCategory ? { vehicleCategory: freshEntities.vehicleCategory } : {}),
        },
        app.vehicles,
      );
    }
    if (pool.length === 0) {
      return {
        replyText: "No matching demo vehicles are available to compare for that route and capacity.",
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent },
      };
    }

    const weight = merged.weightKg ?? 250;
    const sorted = [...pool];
    if (intent === "COMPARE_PRICES" || freshEntities.sortBy === "price") {
      sorted.sort((a, b) => a.listing.illustrativePriceInr - b.listing.illustrativePriceInr);
    } else if (intent === "COMPARE_CAPACITY" || freshEntities.sortBy === "capacity") {
      sorted.sort((a, b) => b.listing.capacityKg - a.listing.capacityKg);
    } else if (intent === "COMPARE_TRANSPORTERS") {
      sorted.sort((a, b) => b.listing.reliabilityScore - a.listing.reliabilityScore);
    } else if (intent === "COMPARE_DELIVERY_ESTIMATES" || freshEntities.sortBy === "delivery") {
      sorted.sort((a, b) => a.listing.estimatedArrival.localeCompare(b.listing.estimatedArrival));
    }

    const rows = buildComparisonRows(sorted, weight);
    const top = rows[0]!;
    let summaryText = `DEMO DATA comparison (${rows.length} options): `;
    if (intent === "COMPARE_PRICES") {
      summaryText += `Lowest illustrative price is ${top.transporter} (${top.vehicleType}, ${top.id}) at ₹${top.estimatedCostInr.toLocaleString("en-IN")}. Note: cheapest does not imply verified safety.`;
    } else if (intent === "COMPARE_DELIVERY_ESTIMATES") {
      summaryText += `Earliest illustrative ETA is ${top.transporter} (${top.estimatedArrival}). These are demo estimates, not guaranteed delivery times.`;
    } else if (intent === "COMPARE_TRANSPORTERS") {
      summaryText += `Highest demo reliability score is ${top.transporter} (${top.reliabilityDemo}% demo rating). Live transporter verification is not enabled in demo mode.`;
    } else if (intent === "COMPARE_CAPACITY") {
      summaryText += `Most available capacity is ${top.transporter} (${top.id}) with ${top.capacityKg} kg free.`;
    } else {
      summaryText += `#1 ${top.transporter} (₹${top.estimatedCostInr.toLocaleString("en-IN")}, ${top.capacityKg} kg free)${rows[1] ? ` vs #2 ${rows[1].transporter} (₹${rows[1].estimatedCostInr.toLocaleString("en-IN")}, ${rows[1].capacityKg} kg free)` : ""}.`;
    }

    return {
      replyText: summaryText,
      intent,
      requiresConfirmation: false,
      card: { type: "comparison", title: `Comparison (Demo Data)`, rows },
      nextContext: { ...workingCtx, lastIntent: intent, lastMatches: sorted },
    };
  }

  // 3. REVERSE_LOAD
  if (intent === "REVERSE_LOAD") {
    // If user specified "going back to Chittoor" or "Bengaluru to Chittoor", resolve direction
    let returnFrom = freshEntities.from;
    let returnTo = freshEntities.to;
    if (!returnFrom && returnTo && merged.from && merged.to) {
      // User said "back to Chittoor" after Chittoor -> Bengaluru
      returnFrom = returnTo === merged.from ? merged.to : merged.to;
    }
    if (!returnFrom && !returnTo) {
      // Reverse the established context route (default Chittoor -> Bengaluru => Bengaluru -> Chittoor)
      const baseFrom = merged.from ?? "Chittoor";
      const baseTo = merged.to ?? "Bengaluru";
      returnFrom = baseTo;
      returnTo = baseFrom;
    }
    const effectiveFrom = returnFrom ?? "Bengaluru";
    const effectiveTo = returnTo ?? "Chittoor";

    // findReverseLoadOpportunities(outboundFrom, outboundTo) searches returnFrom=outboundTo, returnTo=outboundFrom
    const rev = findReverseLoadOpportunities(effectiveTo, effectiveFrom, app.vehicles, app.shipments);
    return {
      replyText: msgReverseLoadResult(nextLang, effectiveFrom, effectiveTo, rev.returnVehicles.length, rev.returnShipments.length),
      intent,
      requiresConfirmation: false,
      card: {
        type: "reverse_load",
        from: effectiveFrom,
        to: effectiveTo,
        vehicles: rev.returnVehicles,
        shipments: rev.returnShipments,
      },
      nextContext: {
        ...workingCtx,
        lastIntent: intent,
        entities: { ...merged, from: effectiveFrom, to: effectiveTo },
        lastReverseVehicles: rev.returnVehicles,
        lastReverseShipments: rev.returnShipments,
      },
    };
  }

  // 4. FIND_CAPACITY or MATCH_SHIPMENT
  if (intent === "FIND_CAPACITY" || intent === "MATCH_SHIPMENT") {
    // Follow-up: "How much capacity is left?"
    if (/\b(how much capacity is left|remaining capacity|capacity left)\b/i.test(rawText) && ctx.lastMatches.length > 0) {
      const top = ctx.lastMatches[0]!;
      return {
        replyText: `DEMO vehicle ${top.listing.id} (${top.listing.from} → ${top.listing.to}) has ${top.listing.capacityKg} kg available out of ${top.listing.totalCapacityKg} kg (${top.listing.availablePct}% free).`,
        intent,
        requiresConfirmation: false,
        card: { type: "matches" as const, title: `${top.listing.from} → ${top.listing.to}`, matches: ctx.lastMatches },
        nextContext: { ...workingCtx, lastIntent: intent, entities: merged },
      };
    }

    // Follow-up: "Show me another vehicle"
    if (/\b(another vehicle|next vehicle|other vehicle)\b/i.test(rawText) && ctx.lastMatches.length > 0) {
      if (ctx.lastMatches.length > 1) {
        const alt = ctx.lastMatches[1]!;
        const rotated = [...ctx.lastMatches.slice(1), ctx.lastMatches[0]!];
        return {
          replyText: `Another matching DEMO vehicle is ${alt.listing.id} (${alt.listing.type}, ${alt.listing.from} → ${alt.listing.to}) with ${alt.listing.capacityKg} kg available (illustrative price ₹${alt.estimatedCostInr.toLocaleString("en-IN")}).`,
          intent,
          requiresConfirmation: false,
          card: { type: "matches" as const, title: `${alt.listing.from} → ${alt.listing.to}`, matches: rotated },
          nextContext: { ...workingCtx, lastIntent: intent, entities: merged, lastMatches: rotated },
        };
      }
      const only = ctx.lastMatches[0]!;
      return {
        replyText: `Only 1 matching DEMO vehicle (${only.listing.id}, ${only.listing.from} → ${only.listing.to}) is currently listed for this route.`,
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent, entities: merged },
      };
    }

    const from = merged.from ?? "";
    const to = merged.to ?? "";
    const hasFilter = Boolean(
      from ||
        to ||
        merged.weightKg ||
        merged.vehicleCategory ||
        merged.minAvailablePct ||
        merged.maxTotalCapacityKg ||
        /\b(all|demo|show)\b/i.test(rawText),
    );
    if (!hasFilter) {
      return {
        replyText: msgAskMissing(nextLang, ["origin city", "destination city"]),
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent, entities: merged },
      };
    }

    const searchFrom = from || "";
    const searchTo = to || "";
    const requestedWeight = merged.weightKg ?? 100;
    const matches = matchCapacity(
      {
        from: searchFrom,
        to: searchTo,
        date: merged.date ?? "",
        cargoCategory: merged.cargoCategory ?? "General Parcels",
        weightKg: requestedWeight,
        volumeM3: merged.volumeM3 ?? 0.4,
        ...(merged.vehicleCategory ? { vehicleCategory: merged.vehicleCategory } : {}),
        ...(merged.minAvailablePct !== undefined ? { minAvailablePct: merged.minAvailablePct } : {}),
        ...(merged.maxTotalCapacityKg !== undefined ? { maxTotalCapacityKg: merged.maxTotalCapacityKg } : {}),
      },
      app.vehicles,
    );

    const routeLabelFrom = searchFrom || "all India origins";
    const routeLabelTo = searchTo || "all destinations";
    const topMatch = matches[0]
      ? {
          id: matches[0].listing.id,
          type: matches[0].listing.type,
          from: matches[0].listing.from,
          to: matches[0].listing.to,
          capacityKg: matches[0].listing.capacityKg,
          totalCapacityKg: matches[0].listing.totalCapacityKg,
          illustrativePriceInr: matches[0].estimatedCostInr,
          routeMatchType: matches[0].routeMatchType,
        }
      : undefined;

    let insufficientMatch: { id: string; from: string; to: string; capacityKg: number; requestedKg: number } | undefined;
    if (matches.length === 0 && searchFrom && searchTo && merged.weightKg) {
      const fNorm = searchFrom.toLowerCase();
      const tNorm = searchTo.toLowerCase();
      const underCap = app.vehicles.find(
        (v) =>
          v.from.toLowerCase().includes(fNorm) &&
          v.to.toLowerCase().includes(tNorm) &&
          v.capacityKg < merged.weightKg!,
      );
      if (underCap) {
        insufficientMatch = {
          id: underCap.id,
          from: underCap.from,
          to: underCap.to,
          capacityKg: underCap.capacityKg,
          requestedKg: merged.weightKg,
        };
      }
    }

    return {
      replyText: msgMatchesFound(nextLang, matches.length, routeLabelFrom, routeLabelTo, merged.weightKg, topMatch, insufficientMatch),
      intent,
      requiresConfirmation: false,
      ...(matches.length > 0 ? { card: { type: "matches" as const, title: `${routeLabelFrom} → ${routeLabelTo}`, matches } } : {}),
      nextContext: {
        ...workingCtx,
        lastIntent: intent,
        entities: merged,
        lastMatches: matches,
      },
    };
  }

  // 5. PRICING_INFORMATION
  if (intent === "PRICING_INFORMATION") {
    const from = merged.from;
    const to = merged.to;
    if (!from || !to) {
      return {
        replyText: "I don't have a confirmed price without a route. Please tell me the origin and destination cities to check illustrative demo rates.",
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent, entities: merged },
      };
    }
    const matches = matchCapacity(
      {
        from,
        to,
        date: merged.date ?? "",
        cargoCategory: merged.cargoCategory ?? "General Parcels",
        weightKg: merged.weightKg ?? 100,
        volumeM3: merged.volumeM3 ?? 0.5,
      },
      app.vehicles,
    );
    if (matches.length === 0) {
      return {
        replyText: `I don't have an active demo rate for ${from} → ${to} matching those specs yet.`,
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent, entities: merged },
      };
    }
    const weight = merged.weightKg ?? 100;
    const minRate = Math.min(...matches.map((m) => m.listing.ratePerKg));
    const maxRate = Math.max(...matches.map((m) => m.listing.ratePerKg));
    return {
      replyText: `For ${from} → ${to}, illustrative demo rates range from ₹${minRate} to ₹${maxRate}/kg (about ₹${(minRate * weight).toLocaleString("en-IN")}–₹${(maxRate * weight).toLocaleString("en-IN")} for ${weight} kg). These are demo estimates, not guaranteed quotes.`,
      intent,
      requiresConfirmation: false,
      card: { type: "matches", title: `Indicative Rates: ${from} → ${to}`, matches },
      nextContext: { ...workingCtx, lastIntent: intent, entities: merged, lastMatches: matches },
    };
  }

  // 6. POST_SHIPMENT (requires confirmation)
  if (intent === "POST_SHIPMENT") {
    const missing: string[] = [];
    if (!merged.from) missing.push("origin city");
    if (!merged.to) missing.push("destination city");
    if (!merged.weightKg) missing.push("cargo weight (kg)");
    if (missing.length > 0) {
      return {
        replyText: msgAskMissing(nextLang, missing),
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent, entities: merged },
      };
    }

    const payload = {
      from: merged.from!,
      to: merged.to!,
      date: merged.date ?? "2026-12-01",
      cargoCategory: merged.cargoCategory ?? ("General Parcels" as CargoCategory),
      weightKg: merged.weightKg!,
      volumeM3: merged.volumeM3 ?? Number((merged.weightKg! / 250).toFixed(1)),
      description: merged.description ?? `${merged.cargoCategory ?? "General"} cargo (${merged.weightKg} kg)`,
      budgetInr: merged.budgetInr ?? merged.weightKg! * 12,
      handlingRequirements: merged.handlingRequirements ?? "Standard handling",
    };

    const summary = `Demo shipment: ${payload.from} → ${payload.to}, ${payload.weightKg} kg (${payload.volumeM3} m³), ${payload.cargoCategory}, pickup ${payload.date}.`;
    const confirmation: PendingConfirmation = { intent: "POST_SHIPMENT", summary, payload };

    return {
      replyText: msgConfirmPrompt(
        nextLang,
        summary,
        "Should I post this shipment?",
        "ఈ షిప్‌మెంట్‌ను పోస్ట్ చేయమంటారా?",
        "क्या मैं यह शिपमेंट पोस्ट कर दूँ?",
      ),
      intent,
      requiresConfirmation: true,
      card: { type: "confirmation", confirmation },
      nextContext: { ...workingCtx, lastIntent: intent, entities: merged, pendingConfirmation: confirmation },
    };
  }

  // 7. LIST_CAPACITY (requires confirmation)
  if (intent === "LIST_CAPACITY") {
    const missing: string[] = [];
    if (!merged.from) missing.push("origin city");
    if (!merged.to) missing.push("destination city");
    if (!merged.weightKg) missing.push("available weight (kg)");
    if (missing.length > 0) {
      return {
        replyText: msgAskMissing(nextLang, missing),
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent, entities: merged },
      };
    }

    const vType: VehicleType = merged.vehicleType ?? "Truck";
    const payload: Parameters<AppActions["addVehicleCapacity"]>[0] = {
      transporter: merged.transporterName ?? "Demo Transporter (Voice)",
      vehicleNumber: merged.vehicleNumber ?? "AP-03-VOICE-01 (Demo)",
      type: vType,
      from: merged.from!,
      to: merged.to!,
      date: merged.date ?? "2026-12-01",
      when: merged.when ?? "09:00 AM",
      estimatedArrival: `${merged.date ?? "2026-12-01"}, 02:00 PM`,
      totalCapacityKg: Math.max(merged.weightKg! * 2, 1500),
      capacityKg: merged.weightKg!,
      volumeM3: merged.volumeM3 ?? Number((merged.weightKg! / 250).toFixed(1)),
      ratePerKg: merged.ratePerKg ?? 11,
      restrictions: merged.restrictions ?? ["No Hazardous Materials"],
      contactPhone: "+91 98490 00999 (Demo)",
    };

    const summary = `Demo capacity listing: ${payload.type} from ${payload.from} → ${payload.to} on ${payload.date}, ${payload.capacityKg} kg (${payload.volumeM3} m³) free at ₹${payload.ratePerKg}/kg.`;
    const confirmation: PendingConfirmation = { intent: "LIST_CAPACITY", summary, payload };

    return {
      replyText: msgConfirmPrompt(
        nextLang,
        summary,
        "Should I publish this capacity listing?",
        "ఈ వాహన సామర్థ్యాన్ని పబ్లిష్ చేయమంటారా?",
        "क्या मैं यह वाहन क्षमता लिस्ट कर दूँ?",
      ),
      intent,
      requiresConfirmation: true,
      card: { type: "confirmation", confirmation },
      nextContext: { ...workingCtx, lastIntent: intent, entities: merged, pendingConfirmation: confirmation },
    };
  }

  // 8. BOOK_CAPACITY (requires confirmation)
  if (intent === "BOOK_CAPACITY") {
    const idx = freshEntities.selectionIndex ?? 0;
    const chosen = workingCtx.lastMatches[idx] ?? workingCtx.lastMatches[0];
    if (!chosen) {
      return {
        replyText: "Please search for available capacity first so I can show you matching vehicles to book.",
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent, entities: merged },
      };
    }

    const weightKg = merged.weightKg ?? Math.min(200, chosen.listing.capacityKg);
    const volumeM3 = merged.volumeM3 ?? Math.min(0.8, chosen.listing.volumeM3);
    const cargoCategory = merged.cargoCategory ?? "General Parcels";
    const estCost = Math.round(weightKg * chosen.listing.ratePerKg);

    const summary = `Book ${chosen.listing.transporter} (${chosen.listing.type}) for ${chosen.listing.from} → ${chosen.listing.to} on ${chosen.listing.date}, ${weightKg} kg, illustrative demo total ₹${estCost.toLocaleString("en-IN")}.`;
    const confirmation: PendingConfirmation = {
      intent: "BOOK_CAPACITY",
      summary,
      payload: { listingId: chosen.listing.id, cargoCategory, weightKg, volumeM3 },
    };

    return {
      replyText: msgConfirmPrompt(
        nextLang,
        summary,
        "Would you like me to confirm this demo booking?",
        "ఈ డెమో బుకింగ్‌ను నిర్ధారించమంటారా?",
        "क्या मैं यह डेमो बुकिंग कन्फर्म कर दूँ?",
      ),
      intent,
      requiresConfirmation: true,
      card: { type: "confirmation", confirmation },
      nextContext: { ...workingCtx, lastIntent: intent, entities: merged, pendingConfirmation: confirmation },
    };
  }

  // 8b. REPORT_ISSUE (requires confirmation before submitting support case)
  if (intent === "REPORT_ISSUE") {
    const lower = rawText.toLowerCase();
    const issueCategory: "fraud" | "damage" | "delay" | "other" =
      /\b(fraud|scam)\b|మోసం|धोखाधड़ी|மோசடி|ಮೋಸ|തട്ടിപ്പ്|फसवणूक/.test(lower)
        ? "fraud"
        : /\b(damage|damaged)\b|దెబ్బతింది|नुकसान|சேதம்|ಹಾನಿ|കേടുപാട്/.test(lower)
          ? "damage"
          : /\b(delay|late|did not arrive|didn't arrive)\b/.test(lower)
            ? "delay"
            : "other";
    const bookingId = workingCtx.lastBookingId ?? app.bookings[0]?.id;
    const confirmation: PendingConfirmation = {
      intent: "REPORT_ISSUE",
      summary: `Support case (${issueCategory}): ${rawText.trim()}`,
      payload: {
        ...(bookingId ? { bookingId } : {}),
        issueCategory,
        description: rawText.trim(),
      },
    };
    return {
      replyText: msgReportIssuePrompt(nextLang, rawText.trim()),
      intent,
      requiresConfirmation: true,
      card: { type: "confirmation", confirmation },
      nextContext: { ...workingCtx, lastIntent: intent, pendingConfirmation: confirmation },
    };
  }

  // 9. TRACK_SHIPMENT
  if (intent === "TRACK_SHIPMENT") {
    const booking =
      (freshEntities.bookingReference
        ? app.bookings.find((b) => b.reference.toUpperCase() === freshEntities.bookingReference)
        : undefined) ??
      (workingCtx.lastBookingId ? app.bookings.find((b) => b.id === workingCtx.lastBookingId) : undefined) ??
      app.bookings[0];

    if (!booking) {
      return {
        replyText: "No bookings exist in your current demo session.",
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent },
      };
    }

    const text = msgTrackShipmentLocalized(nextLang, booking.reference, booking.from, booking.to, booking.status);

    return {
      replyText: text,
      intent,
      requiresConfirmation: false,
      card: { type: "tracking", booking },
      nextContext: { ...workingCtx, lastIntent: intent, lastBookingId: booking.id },
    };
  }

  // 10. CANCEL_BOOKING (requires confirmation)
  if (intent === "CANCEL_BOOKING") {
    const booking =
      (freshEntities.bookingReference
        ? app.bookings.find((b) => b.reference.toUpperCase() === freshEntities.bookingReference)
        : undefined) ??
      (workingCtx.lastBookingId ? app.bookings.find((b) => b.id === workingCtx.lastBookingId) : undefined) ??
      app.bookings.find((b) => b.status !== "Cancelled" && b.status !== "Delivered");

    if (!booking) {
      return {
        replyText: "I couldn't find an eligible active booking to cancel.",
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent },
      };
    }
    if (booking.status === "Cancelled" || booking.status === "Delivered") {
      return {
        replyText: `Booking ${booking.reference} is already "${booking.status}" and cannot be cancelled.`,
        intent,
        requiresConfirmation: false,
        nextContext: { ...workingCtx, lastIntent: intent },
      };
    }

    const summary = `Cancel demo booking ${booking.reference} (${booking.from} → ${booking.to}, ${booking.weightKg} kg, status: ${booking.status}).`;
    const confirmation: PendingConfirmation = {
      intent: "CANCEL_BOOKING",
      summary,
      payload: { bookingId: booking.id, reference: booking.reference },
    };

    return {
      replyText: msgConfirmPrompt(
        nextLang,
        summary,
        "Please confirm if you want me to cancel this booking.",
        "ఈ బుకింగ్‌ను రద్దు చేయమంటారా?",
        "क्या आप वाकई यह बुकिंग रद्द करना चाहते हैं?",
      ),
      intent,
      requiresConfirmation: true,
      card: { type: "confirmation", confirmation },
      nextContext: { ...workingCtx, lastIntent: intent, pendingConfirmation: confirmation },
    };
  }

  // 11. UPDATE_SHIPMENT (requires confirmation)
  if (intent === "UPDATE_SHIPMENT") {
    const targetDate = freshEntities.date;
    const targetBooking =
      (workingCtx.lastBookingId ? app.bookings.find((b) => b.id === workingCtx.lastBookingId) : undefined) ??
      app.bookings.find((b) => b.status !== "Cancelled" && b.status !== "Delivered");
    const targetShipment =
      (workingCtx.lastShipmentId ? app.shipments.find((s) => s.id === workingCtx.lastShipmentId) : undefined) ??
      app.shipments[0];

    if (targetDate && targetBooking) {
      const summary = `Update pickup date for booking ${targetBooking.reference} to ${targetDate}.`;
      const confirmation: PendingConfirmation = {
        intent: "UPDATE_SHIPMENT",
        summary,
        payload: { kind: "booking", id: targetBooking.id, date: targetDate },
      };
      return {
        replyText: `${summary} Should I save this change?`,
        intent,
        requiresConfirmation: true,
        card: { type: "confirmation", confirmation },
        nextContext: { ...workingCtx, lastIntent: intent, pendingConfirmation: confirmation },
      };
    }

    if (targetShipment && (freshEntities.date || freshEntities.weightKg || freshEntities.to)) {
      const summary = `Update shipment ${targetShipment.id} with${freshEntities.date ? ` date ${freshEntities.date}` : ""}${freshEntities.weightKg ? ` weight ${freshEntities.weightKg} kg` : ""}${freshEntities.to ? ` destination ${freshEntities.to}` : ""}.`;
      const confirmation: PendingConfirmation = {
        intent: "UPDATE_SHIPMENT",
        summary,
        payload: {
          kind: "shipment",
          id: targetShipment.id,
          date: freshEntities.date,
          weightKg: freshEntities.weightKg,
          to: freshEntities.to,
        },
      };
      return {
        replyText: `${summary} Should I apply this update?`,
        intent,
        requiresConfirmation: true,
        card: { type: "confirmation", confirmation },
        nextContext: { ...workingCtx, lastIntent: intent, pendingConfirmation: confirmation },
      };
    }

    return {
      replyText: "Please specify what you'd like to update—for example, \"Change my pickup date to tomorrow\" or \"Change weight to 300 kg\".",
      intent,
      requiresConfirmation: false,
      nextContext: { ...workingCtx, lastIntent: intent },
    };
  }

  return {
    replyText: msgUnknown(nextLang),
    intent: "UNKNOWN",
    requiresConfirmation: false,
    nextContext: { ...workingCtx, lastIntent: intent },
  };
}
