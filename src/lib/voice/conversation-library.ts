import type { AssistantIntent, SupportedLanguage } from "./types";

export interface ConversationLibraryCase {
  id: string;
  section:
    | "A. Shipment Search (Incomplete)"
    | "B. Routes, Stops & Compatibility"
    | "C. Cargo, Handling & Vehicle"
    | "D. Date, Urgency & Schedule"
    | "E. Pricing & Comparison"
    | "F. Booking & Changes"
    | "G. Tracking, Delivery & Problems"
    | "H. Transporter Operations"
    | "I. Business & Bulk"
    | "J. Help, Platform & Trust"
    | "K. Multilingual & Code-Mix";
  language: SupportedLanguage;
  utterance: string;
  expectedIntents: AssistantIntent[];
  expectedEntities?: {
    from?: string;
    to?: string;
    weightKg?: number;
    vehicleCategory?: string;
    targetLanguage?: SupportedLanguage;
  };
  expectedAssistantReply: string;
  expectedUiBackendResult: string;
  implementationNote: string;
}

export const CONVERSATION_TEST_LIBRARY: ConversationLibraryCase[] = [
  // A. SHIPMENT SEARCH — BASIC AND INCOMPLETE REQUESTS
  {
    id: "LIB-A01",
    section: "A. Shipment Search (Incomplete)",
    language: "en",
    utterance: "I want to send goods.",
    expectedIntents: ["POST_SHIPMENT", "FIND_CAPACITY"],
    expectedAssistantReply: "Sure. Where should the goods be picked up, and where do you need them delivered?",
    expectedUiBackendResult: "Start shipment flow; empty origin/destination fields; no search yet.",
    implementationNote: "Collect route first; do not guess.",
  },
  {
    id: "LIB-A02",
    section: "A. Shipment Search (Incomplete)",
    language: "en",
    utterance: "I need a truck.",
    expectedIntents: ["FIND_CAPACITY"],
    expectedAssistantReply: "I can help find one. What route will the truck need to travel, and when should your goods be picked up?",
    expectedUiBackendResult: "Shipment-search form opened with route and pickup date highlighted.",
    implementationNote: "Ask for route and date.",
  },
  {
    id: "LIB-A03",
    section: "A. Shipment Search (Incomplete)",
    language: "en",
    utterance: "I have 500 kilograms to send.",
    expectedIntents: ["POST_SHIPMENT", "FIND_CAPACITY"],
    expectedEntities: { weightKg: 500 },
    expectedAssistantReply: "I can help find suitable capacity for 500 kilograms. Where is the pickup, where is the delivery, and when do you need it moved?",
    expectedUiBackendResult: "Shipment draft: weight 500 kg; remaining fields unset.",
    implementationNote: "Preserve supplied weight.",
  },
  {
    id: "LIB-A04",
    section: "A. Shipment Search (Incomplete)",
    language: "en",
    utterance: "Find transport to Chennai.",
    expectedIntents: ["FIND_CAPACITY"],
    expectedEntities: { to: "Chennai" },
    expectedAssistantReply: "Which city or location should the goods be picked up from, and what pickup date do you need?",
    expectedUiBackendResult: "Destination=Chennai; origin/date pending.",
    implementationNote: "Don't search incomplete criteria.",
  },
  {
    id: "LIB-A05",
    section: "A. Shipment Search (Incomplete)",
    language: "en",
    utterance: "I need to send goods from Chittoor to Chennai.",
    expectedIntents: ["FIND_CAPACITY", "POST_SHIPMENT"],
    expectedEntities: { from: "Chittoor", to: "Chennai" },
    expectedAssistantReply: "Got it: Chittoor to Chennai. When do you need pickup, and approximately how much cargo are you transporting?",
    expectedUiBackendResult: "Origin/destination populated; date and cargo pending.",
    implementationNote: "Clarify relevant fields.",
  },
  {
    id: "LIB-A06",
    section: "A. Shipment Search (Incomplete)",
    language: "en",
    utterance: "Find a vehicle tomorrow from Tirupati to Bengaluru.",
    expectedIntents: ["FIND_CAPACITY"],
    expectedEntities: { from: "Tirupati", to: "Bengaluru" },
    expectedAssistantReply: "I'll check the Tirupati to Bengaluru route for tomorrow. What cargo and approximate weight should I use for the search?",
    expectedUiBackendResult: "Route and date set; cargo and weight pending.",
    implementationNote: "Resolve relative date using local time/date.",
  },
  {
    id: "LIB-A07",
    section: "A. Shipment Search (Incomplete)",
    language: "en",
    utterance: "I need a truck for 2 tonnes of rice tomorrow.",
    expectedIntents: ["FIND_CAPACITY"],
    expectedEntities: { weightKg: 2000 },
    expectedAssistantReply: "I can search for 2 tonnes of rice for tomorrow. Where is pickup and where is delivery?",
    expectedUiBackendResult: "Cargo=rice; weight=2000 kg; date set; route pending.",
    implementationNote: "Convert tonnes correctly.",
  },
  {
    id: "LIB-A08",
    section: "A. Shipment Search (Incomplete)",
    language: "en",
    utterance: "I want to send a parcel.",
    expectedIntents: ["POST_SHIPMENT", "FIND_CAPACITY"],
    expectedAssistantReply: "Sure. Where is it going from and to, and when should it be picked up?",
    expectedUiBackendResult: "Parcel/shipment creation flow.",
    implementationNote: "Use same shipment system.",
  },

  // B. ROUTES, STOPS, AND ROUTE COMPATIBILITY
  {
    id: "LIB-B01",
    section: "B. Routes, Stops & Compatibility",
    language: "en",
    utterance: "Find a vehicle from Chittoor to Chennai.",
    expectedIntents: ["FIND_CAPACITY"],
    expectedEntities: { from: "Chittoor", to: "Chennai" },
    expectedAssistantReply: "I'll search eligible capacity for Chittoor to Chennai. What pickup date, cargo and weight should I use?",
    expectedUiBackendResult: "Route search draft.",
    implementationNote: "Route is not availability.",
  },
  {
    id: "LIB-B02",
    section: "B. Routes, Stops & Compatibility",
    language: "en",
    utterance: "Find a vehicle passing through Tirupati.",
    expectedIntents: ["FIND_CAPACITY"],
    expectedEntities: { to: "Tirupati" },
    expectedAssistantReply: "What is your pickup and delivery route? I'll check vehicles that pass through or can reasonably accommodate that corridor.",
    expectedUiBackendResult: "Route-corridor search.",
    implementationNote: "Route overlap must be calculated.",
  },
  {
    id: "LIB-B03",
    section: "B. Routes, Stops & Compatibility",
    language: "en",
    utterance: "Change my destination to Hyderabad.",
    expectedIntents: ["UPDATE_SHIPMENT", "FIND_CAPACITY"],
    expectedEntities: { to: "Hyderabad" },
    expectedAssistantReply: "Understood. I'll update the destination to Hyderabad and keep the other shipment details unchanged. I'll rerun the search.",
    expectedUiBackendResult: "Destination replaced; search refreshed.",
    implementationNote: "Correction should replace, not duplicate.",
  },
  {
    id: "LIB-B04",
    section: "B. Routes, Stops & Compatibility",
    language: "en",
    utterance: "Find a return-load vehicle from Chennai to Chittoor.",
    expectedIntents: ["REVERSE_LOAD", "FIND_CAPACITY"],
    expectedEntities: { from: "Chennai", to: "Chittoor" },
    expectedAssistantReply: "I'll check return-trip capacity on Chennai to Chittoor. What date and cargo details should I use?",
    expectedUiBackendResult: "Reverse-load search.",
    implementationNote: "Search actual trip data.",
  },

  // C. CARGO, HANDLING, AND VEHICLE REQUIREMENTS
  {
    id: "LIB-C01",
    section: "C. Cargo, Handling & Vehicle",
    language: "en",
    utterance: "I have 800 kilograms of furniture.",
    expectedIntents: ["FIND_CAPACITY", "POST_SHIPMENT"],
    expectedEntities: { weightKg: 800 },
    expectedAssistantReply: "Where is pickup and delivery, and when should it be moved? If you know the furniture dimensions, that will help identify suitable cargo space.",
    expectedUiBackendResult: "Cargo=furniture; weight=800 kg.",
    implementationNote: "Weight alone doesn't determine vehicle.",
  },
  {
    id: "LIB-C02",
    section: "C. Cargo, Handling & Vehicle",
    language: "en",
    utterance: "I need a refrigerated truck.",
    expectedIntents: ["FIND_CAPACITY"],
    expectedEntities: { vehicleCategory: "Refrigerated" },
    expectedAssistantReply: "I'll use refrigerated-vehicle preference. What cargo, temperature requirement, route and pickup date should I search for?",
    expectedUiBackendResult: "Refrigerated preference; temperature field.",
    implementationNote: "Check real vehicle capabilities.",
  },

  // D. DATE, URGENCY, AND SCHEDULE
  {
    id: "LIB-D01",
    section: "D. Date, Urgency & Schedule",
    language: "en",
    utterance: "Can you find same-day delivery?",
    expectedIntents: ["FIND_CAPACITY"],
    expectedAssistantReply: "I'll check eligible same-day capacity for your route. Please provide the pickup and destination locations and cargo details.",
    expectedUiBackendResult: "Same-day filter.",
    implementationNote: "Only claim if actual schedule supports it.",
  },

  // E. PRICING, COMPARISON, AND EXPLANATION
  {
    id: "LIB-E01",
    section: "E. Pricing & Comparison",
    language: "en",
    utterance: "How much will it cost?",
    expectedIntents: ["PRICING_INFORMATION"],
    expectedAssistantReply: "I'll check actual listing prices or estimates for your shipment. What's the route, pickup date and cargo weight?",
    expectedUiBackendResult: "Pricing/search form.",
    implementationNote: "No invented quote.",
  },
  {
    id: "LIB-E02",
    section: "E. Pricing & Comparison",
    language: "en",
    utterance: "Find the cheapest vehicle.",
    expectedIntents: ["COMPARE_PRICES"],
    expectedAssistantReply: "I'll rank eligible options by their listed price. I'll also show any price basis or additional charges that are known.",
    expectedUiBackendResult: "Price sort and price basis.",
    implementationNote: "Compare only eligible listings.",
  },
  {
    id: "LIB-E03",
    section: "E. Pricing & Comparison",
    language: "en",
    utterance: "Compare the two vehicles.",
    expectedIntents: ["COMPARE_VEHICLES"],
    expectedAssistantReply: "I'll compare route fit, pickup, estimated delivery, available capacity, price, transporter verification and any restrictions.",
    expectedUiBackendResult: "Comparison panel.",
    implementationNote: "Compare sourced fields.",
  },

  // F. BOOKING AND BOOKING CHANGES
  {
    id: "LIB-F01",
    section: "F. Booking & Changes",
    language: "en",
    utterance: "Book the first vehicle.",
    expectedIntents: ["BOOK_CAPACITY"],
    expectedAssistantReply: "I'll review the first vehicle and your shipment details before submitting the booking request. Please confirm the pickup, destination, date, cargo, weight and price.",
    expectedUiBackendResult: "Booking review screen.",
    implementationNote: "Confirmation before action.",
  },
  {
    id: "LIB-F02",
    section: "F. Booking & Changes",
    language: "en",
    utterance: "I want the second option.",
    expectedIntents: ["BOOK_CAPACITY"],
    expectedAssistantReply: "I've selected the second option. I'll show its details for confirmation before submitting.",
    expectedUiBackendResult: "Selection state.",
    implementationNote: "Index based on current results.",
  },
  {
    id: "LIB-F03",
    section: "F. Booking & Changes",
    language: "en",
    utterance: "Cancel my booking.",
    expectedIntents: ["CANCEL_BOOKING"],
    expectedAssistantReply: "Which booking should I cancel? I'll check whether cancellation is permitted before submitting a cancellation request.",
    expectedUiBackendResult: "Booking selector and cancellation rules.",
    implementationNote: "Confirm consequential action.",
  },

  // G. TRACKING, DELIVERY, AND PROBLEMS
  {
    id: "LIB-G01",
    section: "G. Tracking, Delivery & Problems",
    language: "en",
    utterance: "Track my shipment.",
    expectedIntents: ["TRACK_SHIPMENT"],
    expectedAssistantReply: "Please provide your shipment or booking reference, or I can look up your active shipments if you're signed in.",
    expectedUiBackendResult: "Tracking search.",
    implementationNote: "Identity/access checks.",
  },
  {
    id: "LIB-G02",
    section: "G. Tracking, Delivery & Problems",
    language: "en",
    utterance: "Has it been picked up?",
    expectedIntents: ["TRACK_SHIPMENT"],
    expectedAssistantReply: "I'll check the latest pickup milestone for your booking.",
    expectedUiBackendResult: "Pickup status.",
    implementationNote: "Actual event.",
  },

  // H. TRANSPORTER — LISTING, LOAD FINDING, AND OPERATIONS
  {
    id: "LIB-H01",
    section: "H. Transporter Operations",
    language: "en",
    utterance: "List my vehicle.",
    expectedIntents: ["LIST_CAPACITY"],
    expectedAssistantReply: "Where is the vehicle going, when is it departing, and how much capacity is available?",
    expectedUiBackendResult: "Trip-listing flow.",
    implementationNote: "Collect essentials.",
  },
  {
    id: "LIB-H02",
    section: "H. Transporter Operations",
    language: "en",
    utterance: "I'm returning empty from Chennai.",
    expectedIntents: ["REVERSE_LOAD"],
    expectedEntities: { from: "Chennai" },
    expectedAssistantReply: "I'll check shipment requests that match your return route and capacity. What date will you return?",
    expectedUiBackendResult: "Return-load search.",
    implementationNote: "Actual listings only.",
  },

  // J. HELP, PLATFORM INFORMATION, AND TRUST
  {
    id: "LIB-J01",
    section: "J. Help, Platform & Trust",
    language: "en",
    utterance: "What is CapacityLink?",
    expectedIntents: ["HELP"],
    expectedAssistantReply: "CapacityLink connects shippers with transporters who have available vehicle capacity, helping people find transport and transporters find suitable loads.",
    expectedUiBackendResult: "About panel.",
    implementationNote: "Grounded product explanation.",
  },
  {
    id: "LIB-J02",
    section: "J. Help, Platform & Trust",
    language: "en",
    utterance: "How does CapacityLink work?",
    expectedIntents: ["HELP"],
    expectedAssistantReply: "You create a shipment or list vehicle capacity. The marketplace checks eligible route, schedule and capacity matches, then supports booking and shipment updates.",
    expectedUiBackendResult: "How-it-works steps.",
    implementationNote: "Explain actual features.",
  },
  {
    id: "LIB-J03",
    section: "J. Help, Platform & Trust",
    language: "en",
    utterance: "Stop.",
    expectedIntents: ["STOP_SPEAKING"],
    expectedAssistantReply: "Okay, I'll stop speaking. You can resume when you're ready.",
    expectedUiBackendResult: "Speech stops; state retained appropriately.",
    implementationNote: "Immediate stop.",
  },

  // K. MULTILINGUAL CONVERSATION EXAMPLES & CODE-MIX
  {
    id: "LIB-K01",
    section: "K. Multilingual & Code-Mix",
    language: "en",
    utterance: "I need to send 500 kilograms from Chittoor to Chennai tomorrow.",
    expectedIntents: ["FIND_CAPACITY", "POST_SHIPMENT"],
    expectedEntities: { from: "Chittoor", to: "Chennai", weightKg: 500 },
    expectedAssistantReply: "Sure. I'll help you find a vehicle for 500 kilograms from Chittoor to Chennai tomorrow.",
    expectedUiBackendResult: "Shipment draft with origin, destination, date and weight.",
    implementationNote: "Extract route, date and weight.",
  },
  {
    id: "LIB-K02",
    section: "K. Multilingual & Code-Mix",
    language: "en",
    utterance: "Chittoor nunchi Chennai ki 500 kilos rice tomorrow send cheyyali.",
    expectedIntents: ["FIND_CAPACITY", "POST_SHIPMENT"],
    expectedEntities: { from: "Chittoor", to: "Chennai", weightKg: 500 },
    expectedAssistantReply: "Telugu code-mix recognized with route Chittoor → Chennai and weight 500 kg.",
    expectedUiBackendResult: "Language detection and entity extraction test.",
    implementationNote: "Handle Telugu-English code-mix.",
  },
  {
    id: "LIB-K03",
    section: "K. Multilingual & Code-Mix",
    language: "en",
    utterance: "Chennai se Bengaluru truck chahiye kal.",
    expectedIntents: ["FIND_CAPACITY"],
    expectedEntities: { from: "Chennai", to: "Bengaluru" },
    expectedAssistantReply: "Hindi code-mix recognized with route Chennai → Bengaluru and tomorrow date.",
    expectedUiBackendResult: "Code-mixed intent and date.",
    implementationNote: "Handle Hindi-English code-mix.",
  },
  {
    id: "LIB-K04",
    section: "K. Multilingual & Code-Mix",
    language: "en",
    utterance: "Actually, make it 2 tonnes, not 500 kilos.",
    expectedIntents: ["FIND_CAPACITY", "UPDATE_SHIPMENT"],
    expectedEntities: { weightKg: 2000 },
    expectedAssistantReply: "Understood. I'll update the weight to 2,000 kilograms and keep the other details unchanged.",
    expectedUiBackendResult: "Weight replaced; search refreshed.",
    implementationNote: "Correction replaces weight.",
  },
];

export const EXTENDED_UTTERANCE_BANK: Record<string, string[]> = {
  "Shipment search": [
    "Find me a truck.",
    "I want to ship something.",
    "Is there transport available?",
    "Can you find a vehicle for today?",
    "Can I send 1,500 kilos?",
    "Find transport for 10 boxes.",
    "I need a vehicle for my factory goods.",
    "I need a truck for household items.",
    "Find a vehicle to my destination.",
    "Search transport on this route.",
    "Can you find a vehicle with space?",
    "I need a parcel transported.",
    "I have a small shipment.",
    "I need full-load transport.",
    "Can I book partial capacity?",
    "Find a refrigerated vehicle.",
  ],
  "Route and schedule": [
    "Is there a truck going through Tirupati?",
    "Can it pick up midway?",
    "Can it deliver to a village?",
    "Find a vehicle on my route.",
    "Search the return route.",
    "Can I add one more stop?",
    "Change pickup to tomorrow.",
    "I need delivery by Saturday.",
    "Find a direct route.",
    "Find a route with less detour.",
  ],
  "Cargo and capacity": [
    "How much can this vehicle carry?",
    "Is there enough volume?",
    "Can it carry 30 boxes?",
    "My cargo is fragile.",
    "My cargo needs cooling.",
    "The cargo is oversized.",
    "Can I carry mixed goods?",
    "Can two shipments share the vehicle?",
  ],
  Pricing: [
    "What's the price?",
    "How much is this trip?",
    "Show the cheapest option.",
    "Compare the prices.",
    "Why does the price differ?",
    "Does this include tolls?",
    "Show the estimated total.",
    "Show the price basis.",
  ],
  Booking: [
    "Book this vehicle.",
    "Book the cheapest one.",
    "Book option three.",
    "Submit my booking.",
    "Is the booking confirmed?",
    "Can I cancel this?",
    "Change the pickup date.",
    "Change the destination.",
  ],
  Tracking: [
    "Track my shipment.",
    "Where is my parcel?",
    "Has the truck picked it up?",
    "When will it arrive?",
    "Has delivery been completed?",
    "Can I get GPS tracking?",
    "My shipment is missing.",
    "My goods are damaged.",
    "I need to report a problem.",
  ],
  Transporter: [
    "List my truck.",
    "I have capacity available.",
    "Find a load.",
    "Find a return load.",
    "I'm going back empty.",
    "Accept this booking.",
    "Reject this request.",
    "Pause my trip.",
    "Show completed trips.",
  ],
  "Support and platform": [
    "What is CapacityLink?",
    "How does this marketplace work?",
    "How do I verify my vehicle?",
    "I need support.",
    "I want to complain.",
    "Can you speak Telugu?",
    "Stop speaking.",
    "Repeat that more slowly.",
  ],
};

export const RESPONSE_TEMPLATES: Array<{
  scenario: string;
  spokenTemplate: string;
  uiBackendResult: string;
}> = [
  {
    scenario: "Successful search",
    spokenTemplate: "I found [N] eligible vehicle listings. [Short comparison]. Would you like to view or compare them?",
    uiBackendResult: "Result cards: only backend-returned matches; route, capacity, date, price, verification evidence and match explanations.",
  },
  {
    scenario: "No matches",
    spokenTemplate: "I couldn't find an eligible vehicle for those requirements. I can search another date or adjust criteria if you choose.",
    uiBackendResult: "No-result state; preserve criteria; alternative actions.",
  },
  {
    scenario: "Search failure",
    spokenTemplate: "I couldn't complete the search because [verified error]. Your search details are saved in this conversation state.",
    uiBackendResult: "Error state; retry; no fabricated listings.",
  },
  {
    scenario: "Incomplete details",
    spokenTemplate: "I have [known fields]. I still need [one or two relevant fields] to search.",
    uiBackendResult: "Draft form; highlight missing fields.",
  },
  {
    scenario: "Booking confirmation prompt",
    spokenTemplate: "Please confirm [route/date/cargo/weight/vehicle/price]. Should I submit the booking request?",
    uiBackendResult: "Confirmation screen; no action yet.",
  },
  {
    scenario: "Booking successful",
    spokenTemplate: "Your booking request was submitted successfully. Reference: [backend reference]. Status: [actual status].",
    uiBackendResult: "Booking detail; actual status and reference.",
  },
  {
    scenario: "Tracking",
    spokenTemplate: "Latest recorded update: [event], [location if available], [timestamp]. [ETA if reliable].",
    uiBackendResult: "Timeline; distinguish manual and GPS data.",
  },
  {
    scenario: "Price estimate",
    spokenTemplate: "Estimated price: [actual estimate] based on [source/basis]. It may change until confirmed.",
    uiBackendResult: "Estimate label and basis.",
  },
  {
    scenario: "Language fallback",
    spokenTemplate: "I can continue in [supported fallback] because the selected voice/language is unavailable in this configuration.",
    uiBackendResult: "Language settings; retain context.",
  },
];
