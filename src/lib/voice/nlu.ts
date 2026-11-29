import type { CargoCategory, VehicleType } from "@/lib/listings";
import type { AssistantIntent, ConversationContext, ExtractedEntities, SupportedLanguage } from "./types";

const CITY_ALIASES: Array<{ canonical: string; patterns: RegExp[] }> = [
  { canonical: "Chittoor", patterns: [/\bchittoor\b/i, /\bchittor\b/i, /చిత్తూరు/, /चित्तूर/] },
  { canonical: "Bengaluru", patterns: [/\bbengaluru\b/i, /\bbangalore\b/i, /\bblr\b/i, /బెంగళూరు/, /बेंगलुरु/, /बैंगलोर/, /ಬೆಂಗಳೂರು/, /பெங்களூரு/] },
  { canonical: "Tirupati", patterns: [/\btirupati\b/i, /\bthirupati\b/i, /తిరుపతి/, /तिरुपति/] },
  { canonical: "Chennai", patterns: [/\bchennai\b/i, /\bmadras\b/i, /చెన్నై/, /चेन्नई/, /சென்னை/] },
  { canonical: "Hyderabad", patterns: [/\bhyderabad\b/i, /\bhyd\b/i, /హైదరాబాద్/, /हैदराबाद/] },
  { canonical: "Vijayawada", patterns: [/\bvijayawada\b/i, /విజయవాడ/, /विजयवाड़ा/] },
  { canonical: "Mumbai", patterns: [/\bmumbai\b/i, /\bbombay\b/i, /ముంబై/, /मुंबई/] },
  { canonical: "Pune", patterns: [/\bpune\b/i, /పుణె/, /पुणे/] },
  { canonical: "Delhi", patterns: [/\bdelhi\b/i, /\bnew delhi\b/i, /దిల్లీ/, /ఢిల్లీ/, /दिल्ली/] },
  { canonical: "Ahmedabad", patterns: [/\bahmedabad\b/i, /అహ్మదాబాద్/, /अहमदाबाद/] },
];

export function detectLanguage(text: string, fallback: SupportedLanguage = "en"): SupportedLanguage {
  if (/[\u0C00-\u0C7F]/.test(text)) return "te";
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml";
  if (/[\u0900-\u097F]/.test(text)) {
    // Distinguish Marathi vs Hindi by common Marathi markers
    if (/(आहे|पाहिजे|पासून|मध्ये|माझ्या|गाडीचे)/.test(text)) return "mr";
    return "hi";
  }

  const lower = text.toLowerCase();
  // Romanized Telugu markers
  if (/\b(nunchi|nundi|pampali|cheyyi|cheyandi|saruku|vahanam|repu|undi|unda|naa|tirigi|kaavali|kavala)\b/.test(lower)) {
    return "te";
  }
  // Romanized Hindi markers
  if (/\b(bhejna|chahiye|gaadi|wapas|kya|batao|mera|meri|khali|samaan|aaj|kal|hai|se|ke liye)\b/.test(lower)) {
    return "hi";
  }
  // Romanized Tamil markers
  if (/\b(irukka|anuppanum|vandi|naalai)\b/.test(lower)) return "ta";
  // Romanized Kannada markers
  if (/\b(beku|kalisabeku|naale|gaadi)\b/.test(lower)) return "kn";
  // Romanized Marathi markers
  if (/\b(pahije|pasun|madhe|pathvaycha)\b/.test(lower)) return "mr";

  return fallback;
}

function findCityMentions(text: string): Array<{ city: string; index: number }> {
  const hits: Array<{ city: string; index: number }> = [];
  for (const entry of CITY_ALIASES) {
    let earliest = -1;
    for (const pat of entry.patterns) {
      const m = pat.exec(text);
      if (m && (earliest === -1 || m.index < earliest)) {
        earliest = m.index;
      }
    }
    if (earliest !== -1) {
      hits.push({ city: entry.canonical, index: earliest });
    }
  }
  return hits.sort((a, b) => a.index - b.index);
}

function resolveDemoDate(text: string): string | undefined {
  const iso = text.match(/\b(202\d-\d{2}-\d{2})\b/);
  if (iso?.[1]) return iso[1];

  const lower = text.toLowerCase();
  if (/\b(today|aaj|ee roju|eeroju|innaiku|ivattu)\b/.test(lower) || /(ఈరోజు|आज|இன்று|ಇಂದು)/.test(text)) {
    return "2026-11-30";
  }
  if (/\b(tomorrow|repu|kal|naalai|naale|udya)\b/.test(lower) || /(రేపు|कल|நாளை|ನಾಳೆ|उद्या)/.test(text)) {
    return "2026-12-01";
  }
  return undefined;
}

function extractCargoCategory(text: string): CargoCategory | undefined {
  const lower = text.toLowerCase();
  if (/\b(perishable|milk|fruit|vegetable|frozen|cold)\b/.test(lower)) return "Perishables";
  if (/\b(electronic|laptop|router|pos|tv|mobile)\b/.test(lower)) return "Electronics";
  if (/\b(fragile|glass|ceramic|mirror)\b/.test(lower)) return "Fragile Goods";
  if (/\b(agri|grain|rice|mango|produce|farm)\b/.test(lower)) return "Agri & Produce";
  if (/\b(textile|fabric|garment|cloth|cotton)\b/.test(lower)) return "Textiles";
  if (/\b(industrial|machinery|spare|part|hardware|furniture|metal)\b/.test(lower)) return "Industrial Parts";
  if (/\b(fmcg|retail|grocery|carton|food)\b/.test(lower)) return "FMCG & Retail";
  return undefined;
}

function extractVehicleType(text: string): VehicleType | undefined {
  const lower = text.toLowerCase();
  if (/\bmini\s*truck\b/.test(lower)) return "Mini Truck";
  if (/\bcontainer\b/.test(lower)) return "Container Truck";
  if (/\brefrigerated|reefer|cold\b/.test(lower)) return "Refrigerated Van";
  if (/\bbus\b/.test(lower)) return "Bus (Cargo Hold)";
  if (/\b(van|pickup)\b/.test(lower)) return "Pickup Van";
  if (/\b(truck|lorry|gaadi|vahanam|ట్రక్|ట్రక్కు|ट्रक|गाड़ी)\b/.test(lower)) return "Truck";
  return undefined;
}

function extractSelectionIndex(text: string): number | undefined {
  const lower = text.toLowerCase();
  if (/\b(first|1st|one|pahla|modati)\b/.test(lower) || /(पहला|మొదటి)/.test(text)) return 0;
  if (/\b(second|2nd|two|dusra|rendo)\b/.test(lower) || /(दूसरा|రెండో|రెండవ)/.test(text)) return 1;
  if (/\b(third|3rd|three|teesra|moodo)\b/.test(lower) || /(तीसरा|మూడో)/.test(text)) return 2;
  const optionNum = lower.match(/\boption\s*(\d)\b/);
  if (optionNum?.[1]) return Math.max(0, Number(optionNum[1]) - 1);
  return undefined;
}

function extractTargetPage(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (/\b(dashboard|my bookings|bookings|tracking)\b/.test(lower)) return "/dashboard";
  if (/\b(reverse[- ]?load|return[- ]?load)\b/.test(lower) && /\b(open|go|show|page)\b/.test(lower)) return "/dashboard";
  if (/\b(list capacity|list my truck|transporter listing)\b/.test(lower) && /\b(open|go|show|page)\b/.test(lower)) return "/list-capacity";
  if (/\b(find capacity|capacity search|available vehicles)\b/.test(lower) && /\b(open|go|show|page)\b/.test(lower)) return "/find-capacity";
  if (/\b(ship a parcel|my shipments|post shipment)\b/.test(lower) && /\b(open|go|show|page)\b/.test(lower)) return "/ship-a-parcel";
  if (/\b(how it works)\b/.test(lower) && /\b(open|go|show|page)\b/.test(lower)) return "/how-it-works";
  if (/\b(for businesses|business)\b/.test(lower) && /\b(open|go|show|page)\b/.test(lower)) return "/for-businesses";
  if (/\b(pricing page|open pricing)\b/.test(lower)) return "/pricing";
  if (/\b(about)\b/.test(lower) && /\b(open|go|show|page)\b/.test(lower)) return "/about";
  if (/\b(home|homepage)\b/.test(lower) && /\b(open|go|show)\b/.test(lower)) return "/";
  return undefined;
}

function extractLanguageSwitch(text: string): SupportedLanguage | undefined {
  const lower = text.toLowerCase();
  const hasSwitchCue =
    /\b(speak|switch|talk|change|use|reply|respond|language|voice|baat|bolo|matladu|matladandi|maarchandi|badlo)\b/i.test(lower) ||
    /(మాట్లాడండి|మార్చండి|భాష|बात करो|बोलो|बदलो|भाषा|பேசுங்கள்|ಮಾತನಾಡಿ|സംസാരിക്കൂ|बोला)/.test(text);
  if (!hasSwitchCue) return undefined;

  if (/\btelugu\b/i.test(lower) || /(తెలుగు|तेलुगु|தெலுங்கு|ತೆಲುಗು)/.test(text)) return "te";
  if (/\bhindi\b/i.test(lower) || /(హిందీ|हिन्दी|हिंदी|இந்தி|ಹಿಂದಿ)/.test(text)) return "hi";
  if (/\btamil\b/i.test(lower) || /(తమిళ|तमिल|தமிழ்|தமிழில்|ತಮಿಳು)/.test(text)) return "ta";
  if (/\bkannada\b/i.test(lower) || /(కన్నడ|कन्नड़|கன்னடம்|ಕನ್ನಡ)/.test(text)) return "kn";
  if (/\bmalayalam\b/i.test(lower) || /(మలయాళ|मलयालम|മലയാളം|മലയാളത്തിൽ)/.test(text)) return "ml";
  if (/\bmarathi\b/i.test(lower) || /(మరాఠీ|मराठी)/.test(text)) return "mr";
  if (/\benglish\b/i.test(lower) || /(ఇంగ్లీష్|अंग्रेज़ी|अंग्रेजी|ஆங்கிலம்|ஆங்கிலத்தில்|ಇಂಗ್ಲಿಷ್)/.test(text)) return "en";
  return undefined;
}

export function extractEntities(text: string): ExtractedEntities {
  const entities: ExtractedEntities = {};
  const cities = findCityMentions(text);

  if (cities.length >= 2) {
    if (cities[0]?.city) entities.from = cities[0].city;
    if (cities[1]?.city) entities.to = cities[1].city;
  } else if (cities.length === 1) {
    const only = cities[0]!.city;
    const lower = text.toLowerCase();
    // If phrase indicates destination ("to Bengaluru", "బెంగళూరుకు", "Bengaluru ki", "back to Chittoor")
    if (/(?:\bto\b|\bki\b|\bku\b|కు|కోసం|से\s+नहीं|जाना|going back to)/i.test(lower) || /కు\b/.test(text)) {
      entities.to = only;
    } else if (/(?:\bfrom\b|\bnunchi\b|\bnundi\b|\bse\b|నుంచి|से)/.test(lower)) {
      entities.from = only;
    } else {
      entities.to = only;
    }
  }

  const date = resolveDemoDate(text);
  if (date) entities.date = date;

  const weightMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(kg|kgs|kilograms?|tons?|tonnes?|కిలో|किलो)/i);
  if (weightMatch?.[1] && weightMatch[2]) {
    const val = Number(weightMatch[1].replace(",", "."));
    const isTon = /ton/i.test(weightMatch[2]);
    if (!Number.isNaN(val) && val > 0) entities.weightKg = Math.round(isTon ? val * 1000 : val);
  }

  const volMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(m3|m³|cubic\s*met(?:er|re)s?|cbm)/i);
  if (volMatch?.[1]) {
    const val = Number(volMatch[1].replace(",", "."));
    if (!Number.isNaN(val) && val > 0) entities.volumeM3 = val;
  }

  const budgetMatch = text.match(/(?:₹|rs\.?|inr)\s*(\d+)/i);
  if (budgetMatch?.[1]) {
    entities.budgetInr = Number(budgetMatch[1]);
  }

  const bookingRef = text.match(/\b(CL-(?:BK-)?(?:\d{4}-)?\d{3,6})\b/i);
  if (bookingRef?.[1]) entities.bookingReference = bookingRef[1].toUpperCase();

  const cargo = extractCargoCategory(text);
  if (cargo) entities.cargoCategory = cargo;

  const vehicle = extractVehicleType(text);
  if (vehicle) entities.vehicleType = vehicle;

  const sel = extractSelectionIndex(text);
  if (sel !== undefined) entities.selectionIndex = sel;

  const targetPage = extractTargetPage(text);
  if (targetPage) entities.targetPage = targetPage;

  const targetLanguage = extractLanguageSwitch(text);
  if (targetLanguage) entities.targetLanguage = targetLanguage;

  return entities;
}

export function detectIntent(text: string, entities: ExtractedEntities, ctx: ConversationContext): AssistantIntent {
  const lower = text.toLowerCase().trim();

  // 1. Pending confirmation replies
  if (ctx.pendingConfirmation) {
    if (/^(yes|yeah|yep|confirm|ok|okay|sure|proceed|do it|go ahead|haan|ha|avunu|cheyyi|cheyandi|சரி|ಹೌದು|हो)$/i.test(lower) ||
        /\b(confirm|yes|proceed|haan|avunu|cheyyi)\b/i.test(lower) && !/\b(no|cancel|nahi|vaddu|don't)\b/i.test(lower)) {
      return "CONFIRM_YES";
    }
    if (/^(no|nope|cancel|stop|nevermind|nahi|vaddu|వద్దు|नहीं)$/i.test(lower) || /\b(don't|do not|nahi|vaddu)\b/i.test(lower)) {
      return "CONFIRM_NO";
    }
  }

  // 2. Language & Speech Control Intents (must precede logistics intents)
  if (entities.targetLanguage) {
    if (/\bvoice\b/i.test(lower)) return "SET_VOICE_LANGUAGE";
    return "CHANGE_LANGUAGE";
  }
  if (/\b(repeat|say that again|repeat that)\b/i.test(lower) || /(మళ్ళీ చెప్పండి|फिर से बोलो|दोबारा बोलो)/.test(text)) {
    return "REPEAT_RESPONSE";
  }
  if (/\b(speak slowly|slower|slow down|slowly)\b/i.test(lower) || /(నెమ్మదిగా|धीरे बोलो)/.test(text)) {
    return "SLOWER_SPEECH";
  }
  if (/\b(stop speaking|stop talking|be quiet|mute voice)\b/i.test(lower) || /(మాట్లాడటం ఆపండి|चुप रहो|बंद करो)/.test(text)) {
    return "STOP_SPEAKING";
  }
  if (/^(continue|resume|resume speaking|keep talking)\b/i.test(lower) || /(కొనసాగించండి|जारी रखो)/.test(text)) {
    return "RESUME_SPEAKING";
  }
  if (/\b(change voice|female voice|speech voice)\b/i.test(lower)) {
    return "CHANGE_SPEECH_VOICE";
  }

  // 3. Explicit navigation
  if (entities.targetPage && /\b(open|go to|show|navigate|take me)\b/i.test(lower)) {
    return "NAVIGATION";
  }

  // 4. Cancel booking
  if (/\b(cancel|abort)\b/i.test(lower) && /\b(booking|shipment|order|transport|trip|cl-)\b/i.test(lower) ||
      /(रद्द|క్యాన్సిల్)/.test(text)) {
    return "CANCEL_BOOKING";
  }

  // 5. Track shipment / booking status
  if (/\b(track|status|where is|delivered)\b/i.test(lower) || /(స్టేటస్|स्टेटस|ఎక్కడ|कहाँ)/.test(text)) {
    return "TRACK_SHIPMENT";
  }

  // 6. Update shipment / booking
  if (/\b(change|update|modify|reschedule)\b/i.test(lower) && /\b(date|weight|destination|volume|pickup|shipment|booking)\b/i.test(lower)) {
    return "UPDATE_SHIPMENT";
  }

  // 7. Reverse-load matching
  if (/\b(return|reverse|return[- ]?load|return trip|return cargo|going back|wapas|tirigi)\b/i.test(lower) ||
      /(తిరిగి|वापस)/.test(text)) {
    return "REVERSE_LOAD";
  }

  // 8. Help / knowledge base
  if (/\b(what is|how does|how do i|explain|help)\b/i.test(lower) &&
      /\b(capacity ?link|reverse[- ]?load|part[- ]?load|work|list capacity|post a? shipment|matching)\b/i.test(lower)) {
    if (/reverse/.test(lower)) entities.helpTopic = "reverse_load";
    else if (/list/.test(lower)) entities.helpTopic = "list_capacity";
    else if (/post|shipment/.test(lower)) entities.helpTopic = "post_shipment";
    else if (/match/.test(lower)) entities.helpTopic = "matching";
    else entities.helpTopic = "overview";
    return "HELP";
  }

  // 9. Pricing info
  if (/\b(price|pricing|cost|rate|how much|estimate|compare prices)\b/i.test(lower) || /(ధర|कितना|कीमत)/.test(text)) {
    return "PRICING_INFORMATION";
  }

  // 10. Book capacity (selecting from matches or confirming booking)
  if (/\b(book|reserve)\b/i.test(lower) || /(బుక్|बुक)/.test(text)) {
    if (entities.selectionIndex !== undefined || ctx.lastMatches.length > 0 || /\b(this|that|second|first|third|option|vehicle|truck)\b/i.test(lower)) {
      return "BOOK_CAPACITY";
    }
  }

  // 11. List vehicle capacity (transporter)
  if (
    (/\b(list|publish|post)\b/i.test(lower) && /\b(truck|vehicle|capacity|space|van)\b/i.test(lower)) ||
    (/\b(my truck|i have a?n? (?:available )?truck|khali jagah|khali space|space undi|ఖాళీ స్థలం|खाली जगह)\b/i.test(lower))
  ) {
    return "LIST_CAPACITY";
  }

  // 12. Match shipment
  if (/\b(match|compatible vehicles|best truck|which truck)\b/i.test(lower)) {
    return "MATCH_SHIPMENT";
  }

  // 13. Post shipment
  if (
    (/\b(post|create|send)\b/i.test(lower) && /\b(shipment|cargo|goods|parcel|freight|furniture|saruku|samaan)\b/i.test(lower)) ||
    /\b(pampali|bhejna)\b/i.test(lower) ||
    /(సరుకు|పంపాలి|सामान|भेजना)/.test(text)
  ) {
    // If user is asking "find a truck ... to send", prefer FIND_CAPACITY unless "post/create"
    if (/\b(find|search|available|is any|show)\b/i.test(lower) && !/\b(post|create)\b/i.test(lower)) {
      return "FIND_CAPACITY";
    }
    return "POST_SHIPMENT";
  }

  // 14. Find capacity
  if (
    /\b(find|search|available|need|show|looking for|chahiye|kaavali)\b/i.test(lower) ||
    entities.from ||
    entities.to ||
    entities.weightKg ||
    entities.volumeM3
  ) {
    // Context continuation: e.g. "Actually 300 kg"
    if (ctx.lastIntent === "POST_SHIPMENT" && !/\b(find|search)\b/i.test(lower)) {
      return "POST_SHIPMENT";
    }
    return "FIND_CAPACITY";
  }

  return "UNKNOWN";
}
