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

const { listings, initialShipments, initialBookings } = await import(
  pathToFileURL(path.resolve("src/lib/listings.ts")).href
);
const { createInitialContext, processAssistantTurn } = await import(
  pathToFileURL(path.resolve("src/lib/voice/action-router.ts")).href
);

function makeApp() {
  return {
    vehicles: listings.map((v) => ({ ...v })),
    shipments: initialShipments.map((s) => ({ ...s })),
    bookings: initialBookings.map((b) => ({ ...b })),
    profile: {
      id: "USR-AUDIT",
      accountType: "customer",
      name: "Audit User",
      businessName: "Audit Logistics",
      phone: "9876543210",
      email: "audit@capacitylink.demo",
      address: "Main Road",
      location: "Chittoor",
      businessDescription: "Audit",
      services: "",
      preferredRoutes: [],
      vehicles: [],
      verificationStatus: "Demo",
      photoLabel: "",
    },
    addVehicleCapacity: (v) => ({ ...v, id: "CL-AUDIT-V1" }),
    addShipment: (s) => ({ ...s, id: "CL-AUDIT-S1", createdAt: new Date().toISOString() }),
    createBooking: (b) => ({
      id: "CL-AUDIT-B1",
      reference: "CL-2026-999",
      listingId: b.listing.id,
      transporter: b.listing.transporter,
      vehicleType: b.listing.type,
      vehicleNumber: b.listing.vehicleNumber,
      from: b.listing.from,
      to: b.listing.to,
      date: b.listing.date,
      when: b.listing.when,
      cargoCategory: b.cargoCategory,
      weightKg: b.weightKg,
      volumeM3: b.volumeM3,
      estimatedTotalInr: 3000,
      status: "Booking requested",
      pickupOtp: null,
      deliveryOtp: null,
      pickupVerified: false,
      deliveryVerified: false,
      createdAt: new Date().toISOString(),
      timeline: [],
    }),
    cancelBooking: () => {},
    updateShipment: () => null,
    updateBookingDate: () => null,
    updateProfile: () => ({}),
    addProfileVehicle: (v) => ({ ...v, id: "V1" }),
    updateProfileVehicle: () => null,
    removeProfileVehicle: () => true,
    addPreferredRoute: () => [],
    removePreferredRoute: () => [],
    navigate: () => {},
    setLanguages: () => {},
  };
}

const FEATURE_MATRIX = [
  // 1. Route Search (all 7 languages)
  { feature: "Route Search", lang: "en", expectedIntent: "FIND_CAPACITY", text: "Find a truck from Chittoor to Bengaluru for 300 kg." },
  { feature: "Route Search", lang: "te", expectedIntent: "FIND_CAPACITY", text: "చిత్తూరు నుంచి బెంగళూరుకు 300 కిలోలకు ట్రక్ ఉందా?" },
  { feature: "Route Search", lang: "hi", expectedIntent: "FIND_CAPACITY", text: "चित्तूर से बेंगलुरु के लिए 300 किलो का ट्रक मिलेगा?" },
  { feature: "Route Search", lang: "ta", expectedIntent: "FIND_CAPACITY", text: "சித்தூரிலிருந்து பெங்களூருக்கு 300 கிலோ சரக்குக்கு வாகனம் உள்ளதா?" },
  { feature: "Route Search", lang: "kn", expectedIntent: "FIND_CAPACITY", text: "ಚಿತ್ತೂರಿನಿಂದ ಬೆಂಗಳೂರಿಗೆ 300 ಕೆಜಿ ಸರಕಿಗೆ ಟ್ರಕ್ ಇದೆಯಾ?" },
  { feature: "Route Search", lang: "ml", expectedIntent: "FIND_CAPACITY", text: "ചിറ്റൂരിൽ നിന്ന് ബെംഗളൂരുവിലേക്ക് 300 കിലോയ്ക്ക് ട്രക്ക് ഉണ്ടോ?" },
  { feature: "Route Search", lang: "mr", expectedIntent: "FIND_CAPACITY", text: "चित्तूरवरून बेंगळुरूला 300 किलोसाठी ट्रक मिळेल का?" },

  // 2. Tracking (multilingual)
  { feature: "Tracking", lang: "en", expectedIntent: "TRACK_SHIPMENT", text: "Track my shipment." },
  { feature: "Tracking", lang: "te", expectedIntent: "TRACK_SHIPMENT", text: "నా షిప్మెంట్ స్టేటస్ ఎక్కడ ఉంది?" },
  { feature: "Tracking", lang: "hi", expectedIntent: "TRACK_SHIPMENT", text: "मेरा सामान कहाँ है, स्टेटस बताओ।" },
  { feature: "Tracking", lang: "ta", expectedIntent: "TRACK_SHIPMENT", text: "என் சரக்கு இப்போது எங்கே உள்ளது?" },
  { feature: "Tracking", lang: "kn", expectedIntent: "TRACK_SHIPMENT", text: "ನನ್ನ ಸರಕು ಈಗ ಎಲ್ಲಿದೆ?" },
  { feature: "Tracking", lang: "ml", expectedIntent: "TRACK_SHIPMENT", text: "എന്റെ ചരക്ക് ഇപ്പോൾ എവിടെയാണ്?" },
  { feature: "Tracking", lang: "mr", expectedIntent: "TRACK_SHIPMENT", text: "माझा माल कुठे पोहोचला आहे?" },

  // 3. Cancel Booking (multilingual)
  { feature: "Cancel Booking", lang: "en", expectedIntent: "CANCEL_BOOKING", text: "Cancel my booking." },
  { feature: "Cancel Booking", lang: "te", expectedIntent: "CANCEL_BOOKING", text: "నా బుకింగ్ క్యాన్సిల్ చేయండి." },
  { feature: "Cancel Booking", lang: "hi", expectedIntent: "CANCEL_BOOKING", text: "मेरी बुकिंग रद्द करो।" },
  { feature: "Cancel Booking", lang: "ta", expectedIntent: "CANCEL_BOOKING", text: "என் முன்பதிவை ரத்து செய்யவும்." },
  { feature: "Cancel Booking", lang: "kn", expectedIntent: "CANCEL_BOOKING", text: "ನನ್ನ ಬುಕಿಂಗ್ ರದ್ದು ಮಾಡಿ." },
  { feature: "Cancel Booking", lang: "ml", expectedIntent: "CANCEL_BOOKING", text: "എന്റെ ബുക്കിംഗ് റദ്ദാക്കൂ." },
  { feature: "Cancel Booking", lang: "mr", expectedIntent: "CANCEL_BOOKING", text: "माझी बुकिंग रद्द करा." },

  // 4. Reverse Load (multilingual)
  { feature: "Reverse Load", lang: "en", expectedIntent: "REVERSE_LOAD", text: "Find a return load from Bengaluru to Chittoor." },
  { feature: "Reverse Load", lang: "te", expectedIntent: "REVERSE_LOAD", text: "తిరిగి వెళ్ళే ట్రిప్ కోసం లోడ్ ఉందా?" },
  { feature: "Reverse Load", lang: "hi", expectedIntent: "REVERSE_LOAD", text: "वापस जाने के लिए कोई लोड मिलेगा?" },
  { feature: "Reverse Load", lang: "ta", expectedIntent: "REVERSE_LOAD", text: "திரும்பும் பயணத்திற்கு சரக்கு கிடைக்குமா?" },
  { feature: "Reverse Load", lang: "kn", expectedIntent: "REVERSE_LOAD", text: "ಹಿಂತಿರುಗುವ ಪ್ರಯಾಣಕ್ಕೆ ಲೋಡ್ ಸಿಗುತ್ತದೆಯಾ?" },
  { feature: "Reverse Load", lang: "ml", expectedIntent: "REVERSE_LOAD", text: "തിരിച്ചുള്ള യാത്രയ്ക്ക് ലോഡ് ഉണ്ടോ?" },
  { feature: "Reverse Load", lang: "mr", expectedIntent: "REVERSE_LOAD", text: "परतीच्या प्रवासासाठी लोड मिळेल का?" },

  // 5. Transporter List Capacity (multilingual)
  { feature: "List Capacity", lang: "en", expectedIntent: "LIST_CAPACITY", text: "List my truck from Chittoor to Chennai with 1000 kg." },
  { feature: "List Capacity", lang: "te", expectedIntent: "LIST_CAPACITY", text: "నా ట్రక్కులో ఖాళీ స్థలం ఉంది, లిస్ట్ చేయండి." },
  { feature: "List Capacity", lang: "hi", expectedIntent: "LIST_CAPACITY", text: "मेरे ट्रक में खाली जगह है, लिस्ट करना है।" },
  { feature: "List Capacity", lang: "ta", expectedIntent: "LIST_CAPACITY", text: "என் லாரியில் காலி இடம் உள்ளது, பதிவு செய்யவும்." },

  // 6. Support / Damage / Fraud Reporting (English + Indic)
  { feature: "Damage/Fraud Report", lang: "en", expectedIntent: "REPORT_ISSUE", text: "My goods were damaged and I want to report fraud." },
  { feature: "Damage/Fraud Report", lang: "te", expectedIntent: "REPORT_ISSUE", text: "నా సరుకు దెబ్బతింది, ఫిర్యాదు చేయాలి." },

  // 7. Pricing Inquiry (multilingual)
  { feature: "Pricing", lang: "en", expectedIntent: "PRICING_INFORMATION", text: "How much does it cost?" },
  { feature: "Pricing", lang: "te", expectedIntent: "PRICING_INFORMATION", text: "ధర ఎంత అవుతుంది?" },
  { feature: "Pricing", lang: "hi", expectedIntent: "PRICING_INFORMATION", text: "इसकी कीमत कितनी होगी?" },
  { feature: "Pricing", lang: "ta", expectedIntent: "PRICING_INFORMATION", text: "இதற்கு எவ்வளவு செலவாகும்?" },
];

const results = [];
for (const tc of FEATURE_MATRIX) {
  const ctx = createInitialContext();
  ctx.language = tc.lang;
  ctx.preferredLanguage = tc.lang;
  const out = processAssistantTurn(tc.text, ctx, makeApp());
  const intentMatched = out.intent === tc.expectedIntent;
  results.push({
    feature: tc.feature,
    lang: tc.lang,
    text: tc.text,
    expectedIntent: tc.expectedIntent,
    actualIntent: out.intent,
    passed: intentMatched,
    replyPreview: out.replyText.slice(0, 120),
  });
}

const byFeature = {};
for (const r of results) {
  if (!byFeature[r.feature]) byFeature[r.feature] = { passed: 0, total: 0, failures: [] };
  byFeature[r.feature].total++;
  if (r.passed) byFeature[r.feature].passed++;
  else byFeature[r.feature].failures.push(`${r.lang}: got ${r.actualIntent} (${r.text})`);
}

console.log(JSON.stringify({ total: results.length, passed: results.filter((r) => r.passed).length, byFeature }, null, 2));
const failedCount = results.filter((r) => !r.passed).length;
if (failedCount > 0) {
  process.exitCode = 1;
}
