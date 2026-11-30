import type { CargoCategory, VehicleCategory, VehicleType } from "@/lib/listings";
import type { AssistantIntent, ConversationContext, ExtractedEntities, SupportedLanguage } from "./types";

const CITY_ALIASES: Array<{ canonical: string; patterns: RegExp[] }> = [
  { canonical: "Chittoor", patterns: [/\bchittoor\b/i, /\bchittor\b/i, /చిత్తూరు/, /चित्तूर/, /சித்தூர/, /ಚಿತ್ತೂರ/, /ചിറ്റൂ/] },
  { canonical: "Bengaluru", patterns: [/\bbengaluru\b/i, /\bbangalore\b/i, /\bblr\b/i, /బెంగళూరు/, /बेंगलुरु/, /बैंगलोर/, /ಬೆಂಗಳೂರ/, /பெங்களூர/, /ബെംഗളൂരു/, /बेंगळुरू/] },
  { canonical: "Tirupati", patterns: [/\btirupati\b/i, /\bthirupati\b/i, /తిరుపతి/, /तिरुपति/, /திருப்பதி/, /ತಿರುಪತಿ/, /തിരുപ്പതി/, /तिरुपती/] },
  { canonical: "Chennai", patterns: [/\bchennai\b/i, /\bmadras\b/i, /చెన్నై/, /चेन्नई/, /சென்னை/, /ಚೆನ್ನೈ/, /ചെന്നൈ/] },
  { canonical: "Hyderabad", patterns: [/\bhyderabad\b/i, /\bhyd\b/i, /హైదరాబాద్/, /हैदराबाद/, /ஹைதராபாத்/, /ಹೈದರಾಬಾದ್/, /ഹൈദരാബാദ/] },
  { canonical: "Vijayawada", patterns: [/\bvijayawada\b/i, /విజయవాడ/, /विजयवाड़ा/, /விஜயவாடா/, /ವಿಜಯವಾಡ/, /വിജയവാഡ/, /विजयवाडा/] },
  { canonical: "Mumbai", patterns: [/\bmumbai\b/i, /\bbombay\b/i, /ముంబై/, /मुंबई/, /மும்பை/, /ಮುಂಬೈ/, /മുംബൈ/] },
  { canonical: "Pune", patterns: [/\bpune\b/i, /పుణె/, /पुणे|पुण्या/, /புனே/, /ಪುಣೆ/, /പൂനെ/] },
  { canonical: "Delhi", patterns: [/\bdelhi\b/i, /\bnew delhi\b/i, /దిల్లీ/, /ఢిల్లీ/, /दिल्ली/, /டெல்லி/, /ದೆಹಲಿ/, /ഡൽഹി/] },
  { canonical: "Ahmedabad", patterns: [/\bahmedabad\b/i, /అహ్మదాబాద్/, /अहमदाबाद/, /அகமதாபாத்/, /ಅಹಮದಾಬಾದ್/, /അഹമ്മദാബാദ/] },
  { canonical: "Jaipur", patterns: [/\bjaipur\b/i, /జైపూర్/, /जयपुर/, /जयपूर/, /ஜெய்ப்பூ/, /ಜೈಪುರ/, /ജയ്പൂ/] },
  { canonical: "Kolkata", patterns: [/\bkolkata\b/i, /\bcalcutta\b/i, /కోల్‌కతా/, /కోల్కతా/, /कोलकाता/, /கொல்கத்தா/, /ಕೋಲ್ಕತ್ತಾ/, /കൊൽക്കത്ത/] },
  { canonical: "Bhubaneswar", patterns: [/\bbhubaneswar\b/i, /భువనేశ్వర్/, /भुवनेश्वर/, /புவனேஸ்வ/, /ಭುವನೇಶ್ವರ/, /ഭുവനേശ്വ/] },
  { canonical: "Kochi", patterns: [/\bkochi\b/i, /\bcochin\b/i, /కొచ్చి/, /कोच्चि|कोची/, /കൊച്ചി/, /கொச்சி/, /ಕೊಚ್ಚಿ/] },
  { canonical: "Lucknow", patterns: [/\blucknow\b/i, /లక్నో/, /लखनऊ/, /ലഖ്‌നൗ/, /லக்னோ/, /ಲಕ್ನೋ/] },
  { canonical: "Guwahati", patterns: [/\bguwahati\b/i, /గౌహతి/, /गुवाहाटी/, /ഗുവാഹത്തി/, /கவுகாத்தி/, /ಗುವಾಹಟಿ/] },
  { canonical: "Siliguri", patterns: [/\bsiliguri\b/i, /సిలిగురి/, /सिलीगुड़ी|सिलीगुडी/, /സിലിഗുരി/, /சிலிகுரி/, /ಸಿಲಿಗುರಿ/] },
  { canonical: "Nagpur", patterns: [/\bnagpur\b/i, /నాగ్‌పూర్/, /నాగ్పూర్/, /नागपुर/, /नागपूर/, /நாக்பூ/, /ನಾಗ್ಪುರ/, /നാഗ്പൂ/] },
  { canonical: "Bhopal", patterns: [/\bbhopal\b/i, /భోపాల్/, /भोपाल|भोपाळ/, /போபா/, /ಭೋಪಾಲ್/, /ഭോപ്പാല|ഭോപ്പാൽ/] },
  { canonical: "Coimbatore", patterns: [/\bcoimbatore\b/i, /\bcoimbatur\b/i, /కోయంబత్తూరు/, /कोयंबटूर/, /कोयंबतूर/, /கோயம்புத்தூ/, /ಕೊಯಮತ್ತೂರ/, /കോയമ്പത്തൂ/] },
  { canonical: "Madurai", patterns: [/\bmadurai\b/i, /మదురై/, /मदुरै/, /मदुराई/, /மதுரை/, /ಮದುರೈ/, /മധുര/] },
  { canonical: "Visakhapatnam", patterns: [/\bvisakhapatnam\b/i, /\bvishakapatnam\b/i, /\bvizag\b/i, /విశాఖపట్నం/, /विशाखापट्टनम/, /विशाखापट्टणम/, /விசாகப்பட்டின/, /ವಿಶಾಖಪಟ್ಟಣ/, /വിശാഖപട്ടണ/] },
  { canonical: "Surat", patterns: [/\bsurat\b/i, /సూరత్/, /सूरत/, /സൂറത്ത/, /சூரத்|சூரத்த/, /ಸೂರತ್/] },
  { canonical: "Vadodara", patterns: [/\bvadodara\b/i, /\bbaroda\b/i, /వడోదర/, /वडोदरा/, /വഡോദര/, /வதோதரா/, /ವಡೋದರ/] },
  { canonical: "Patna", patterns: [/\bpatna\b/i, /పాట్నా/, /पटना/, /പട്‌ന/, /பாட்னா/, /ಪಾಟ್ನಾ/] },
  { canonical: "Ranchi", patterns: [/\branchi\b/i, /రాంచీ/, /रांची/, /റാഞ്ചി/, /ராஞ்சி/, /ರಾಂಚಿ/] },
  { canonical: "Chandigarh", patterns: [/\bchandigarh\b/i, /చండీగఢ్/, /चंडीगढ़|चंडीगड/, /ചണ്ഡീഗഡ/, /சண்டிக/, /ಚಂಡೀಗಢ/] },
  { canonical: "Nashik", patterns: [/\bnashik\b/i, /నాసిక్/, /नासिक/, /नाशिक/, /നാസിക്ക|നാസിക്/, /நாசிக்|நாசிக்க/, /ನಾಸಿಕ್/] },
  { canonical: "Mysuru", patterns: [/\bmysuru\b/i, /\bmysore\b/i, /మైసూరు/, /मैसूर/, /म्हैसूर/, /மைசூ/, /ಮೈಸೂರ/, /മൈസൂ/] },
  { canonical: "Raipur", patterns: [/\braipur\b/i, /రాయ్‌పూర్/, /రాయ్పూర్/, /रायपुर|रायपूर/, /റായ്പൂ/, /ராய்ப்பூ/, /ರಾಯ್ಪುರ/] },
  { canonical: "Mangaluru", patterns: [/\bmangaluru\b/i, /\bmangalore\b/i, /మంగళూరు/, /मंगलुरु|मंगळुरू/, /മംഗളൂരു/, /மங்களூ/, /ಮಂಗಳೂರ/] },
  { canonical: "Amritsar", patterns: [/\bamritsar\b/i, /అమృత్‌సర్/, /अमृतसर/, /അമൃത്‌സ/, /அமிர்தசர/, /ಅಮೃತಸರ/] },
  { canonical: "Ludhiana", patterns: [/\bludhiana\b/i, /లుధియానా/, /लुधियाना/, /ലുധിയാന/, /லூதியானா/, /ಲುಧಿಯಾನ/] },
  { canonical: "Kanpur", patterns: [/\bkanpur\b/i, /కాన్పూర్/, /कानपुर|कानपूर/, /കാൺപൂ/, /கான்பூ/, /ಕಾನ್ಪುರ/] },
  { canonical: "Varanasi", patterns: [/\bvaranasi\b/i, /\bbanaras\b/i, /వారణాసి/, /वाराणसी/, /വാരണാസി/, /வாரணாசி/, /ವಾರಣಾಸಿ/] },
  { canonical: "Salem", patterns: [/\bsalem\b/i, /సేలం/, /सेलम/, /சேலத்|சேலம்/, /ಸೇಲಂ/, /സേല/] },
  { canonical: "Jodhpur", patterns: [/\bjodhpur\b/i, /జోధ్‌పూర్/, /जोधपुर|जोधपूर/, /ജോധ്പൂ/, /ஜோத்பூ/, /ಜೋಧ್ಪುರ/] },
  { canonical: "Guntur", patterns: [/\bguntur\b/i, /గుంటూరు/, /गुंटूर/, /குண்டூ/, /ಗುಂಟೂರ/, /ഗുണ്ടൂ/] },
  { canonical: "Indore", patterns: [/\bindore\b/i, /ఇండోర్/, /इंदौर|इंदूर/, /ഇൻഡോ/, /இந்தூ/, /ಇಂದೋರ್/] },
  { canonical: "Cuttack", patterns: [/\bcuttack\b/i, /కటక్/, /कटक/, /കട്ടക്ക/, /கட்டாக்|கட்டாக்க/, /ಕಟಕ್/] },
  { canonical: "Anantapur", patterns: [/\banantapur\b/i, /అనంతపురం/, /अनंतपुर/, /அனந்தபூ/, /ಅನಂತಪುರ/, /അനന്തപൂ/, /अनंतपूर/] },
  { canonical: "Agra", patterns: [/\bagra\b/i, /ఆగ్రా/, /आगरा/, /ஆக்ரா/, /ಆಗ್ರಾ/, /ആഗ്ര/] },
  // States
  { canonical: "Andhra Pradesh", patterns: [/\bandhra pradesh\b/i] },
  { canonical: "Karnataka", patterns: [/\bkarnataka\b/i] },
  { canonical: "Tamil Nadu", patterns: [/\btamil nadu\b/i] },
  { canonical: "Telangana", patterns: [/\btelangana\b/i] },
  { canonical: "Maharashtra", patterns: [/\bmaharashtra\b/i] },
  { canonical: "Gujarat", patterns: [/\bgujarat\b/i] },
  { canonical: "Kerala", patterns: [/\bkerala\b/i] },
  { canonical: "Rajasthan", patterns: [/\brajasthan\b/i] },
  { canonical: "Uttar Pradesh", patterns: [/\buttar pradesh\b/i] },
  { canonical: "West Bengal", patterns: [/\bwest bengal\b/i] },
  { canonical: "Odisha", patterns: [/\bodisha\b/i] },
  { canonical: "Punjab", patterns: [/\bpunjab\b/i] },
];

export function detectLanguage(text: string, fallback: SupportedLanguage = "en"): SupportedLanguage {
  if (/[\u0C00-\u0C7F]/.test(text)) return "te";
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml";
  if (/[\u0900-\u097F]/.test(text)) {
    // Distinguish Marathi vs Hindi by common Marathi markers
    if (/(आहे|पाहिजे|पासून|मध्ये|माझ्या|गाडीचे|हून|वरून|तपासा|सांगा|हवे|पाठवायचा|चालेल|दाखवा|मिळेल|वाहतूक|मार्गावरील|माहिती)/.test(text)) return "mr";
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

function findCityMentions(text: string): Array<{ city: string; index: number; end: number }> {
  const hits: Array<{ city: string; index: number; end: number }> = [];
  for (const entry of CITY_ALIASES) {
    let earliest = -1;
    let end = -1;
    for (const pat of entry.patterns) {
      const m = pat.exec(text);
      if (m && (earliest === -1 || m.index < earliest)) {
        earliest = m.index;
        end = m.index + m[0].length;
      }
    }
    if (earliest !== -1) {
      hits.push({ city: entry.canonical, index: earliest, end });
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
  if (/\b(settings|account settings)\b/.test(lower) && /\b(open|go|show|page)\b/.test(lower)) return "/settings";
  if (/\b(profile page|open profile)\b/.test(lower)) return "/profile";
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

export function detectLanguageSwitchCommand(text: string): SupportedLanguage | undefined {
  const lower = text.toLowerCase().trim();
  if (!lower) return undefined;

  const hasSwitchCue =
    /\b(speak|switch|talk|change|use|reply|respond|language|voice|back|go back|set|convert|translate|baat|bolo|matladu|matladandi|maarchandi|maarchu|maarandi|cheyandi|badlo|badaliye|pesa|pesunga|mathadi|samsarikku|bola)\b/i.test(
      lower,
    ) ||
    /\b(?:in|to)\s+(?:english|telugu|hindi|tamil|kannada|malayalam|marathi)\b/i.test(lower) ||
    /(మాట్లాడ|మార్చ|మారండి|మళ్లీ|మళ్ళీ|భాష|చేంజ్|స్విచ్|బ్యాక్|చేయండి|వెబ్సైట్|వెబ్‌సైట్|बात|बोलो|बोलें|बदल|वापस|भाषा|स्विच|चेंज|लैंग्वेज|பேசு|மாற்று|மொழி|ಮಾತನಾಡಿ|ಬದಲಿಸಿ|ಭಾಷೆ|സംസാരിക്ക|മാറ്റ|ഭാഷ|बोला|बदला|भाषा)/.test(
      text,
    );

  if (!hasSwitchCue) return undefined;

  if (/\benglish\b/i.test(lower) || /(ఇంగ్లీష్|ఇంగ్లీషు|ఆంగ్ల|अंग्रेज़ी|अंग्रेजी|इंग्लिश|ஆங்கில|ಇಂಗ್ಲಿಷ್|ഇംഗ്ലീഷ്|इंग्रजी)/.test(text)) {
    return "en";
  }
  if (/\btelugu\b/i.test(lower) || /(తెలుగు|तेलुगु|तेलुगू|தெலுங்கு|ತೆಲುಗು|തെലുങ്ക്)/.test(text)) {
    return "te";
  }
  if (/\bhindi\b/i.test(lower) || /(హిందీ|हिन्दी|हिंदी|இந்தி|ಹಿಂದಿ|ഹിന്ദി)/.test(text)) {
    return "hi";
  }
  if (/\btamil\b/i.test(lower) || /(తమిళ|तमिल|தமிழ்|தமிழில்|ತಮಿಳು|തമിഴ്)/.test(text)) {
    return "ta";
  }
  if (/\bkannada\b/i.test(lower) || /(కన్నడ|कन्नड़|கன்னடம்|ಕನ್ನಡ|കന്നഡ)/.test(text)) {
    return "kn";
  }
  if (/\bmalayalam\b/i.test(lower) || /(మలయాళ|मलयालम|മലയാളം|മലയാളത്തിൽ|மலையாளம்)/.test(text)) {
    return "ml";
  }
  if (/\bmarathi\b/i.test(lower) || /(మరాఠీ|मराठी|மராத்தி|ಮರಾಠಿ|മറാത്തി)/.test(text)) {
    return "mr";
  }
  return undefined;
}

export function stripLanguageSwitchClause(text: string): string {
  return text
    .replace(
      /(?:\band\b|\balso\b|\bthen\b|మరియు|और)?\s*(?:change|switch|set|go back|speak|talk|reply)\s+(?:the\s+)?(?:entire\s+)?(?:website\s+|interface\s+|app\s+|voice\s+)?(?:language\s+)?(?:back\s+)?(?:to|in)\s+(?:english|telugu|hindi|tamil|kannada|malayalam|marathi)\b[.!]?/gi,
      "",
    )
    .replace(
      /(?:వెబ్సైట్|వెబ్‌సైట్|భాషను|మళ్లీ)?\s*(?:తెలుగు|ఇంగ్లీష్|హిందీ)(?:లోకి|లో|కు)?\s*(?:మార్చండి|మార్చు|మారండి|మాట్లాడండి)[.!]?/g,
      "",
    )
    .replace(/^[\s,.;]+|[\s,.;]+$/g, "")
    .trim();
}

function extractLanguageSwitch(text: string): SupportedLanguage | undefined {
  return detectLanguageSwitchCommand(text);
}

export function extractEntities(text: string): ExtractedEntities {
  const entities: ExtractedEntities = {};
  const cities = findCityMentions(text);

  if (cities.length >= 2) {
    const first = cities[0]!;
    const second = cities[1]!;
    const beforeFirst = text.slice(Math.max(0, first.index - 18), first.index).toLowerCase();
    const afterFirst = text.slice(first.end, Math.min(text.length, first.end + 18));
    const beforeSecond = text.slice(Math.max(0, second.index - 18), second.index).toLowerCase();
    const afterSecond = text.slice(second.end, Math.min(text.length, second.end + 18));

    const firstIsDashRoute = /^\s*(?:–|—|-|->|→)\s*$/.test(text.slice(first.end, second.index));
    const firstIsTo =
      !firstIsDashRoute &&
      (/\b(?:to|towards|for|destination)\s*$/i.test(beforeFirst) || /^(?:కు|కి|तक|के लिए|க்கு|ಗೆ|-?ലേക്ക്|ला)\b/.test(afterFirst.trim()));
    const secondIsFrom =
      !firstIsDashRoute &&
      (/\b(?:from|origin|starting)\s*$/i.test(beforeSecond) || /^(?:నుంచి|నుండి|से|இலிருந்து|ನಿಂದ|-?ൽ നിന്ന്|हून|वरून)/.test(afterSecond.trim()));

    if (firstIsTo || secondIsFrom) {
      entities.from = second.city;
      entities.to = first.city;
    } else {
      entities.from = first.city;
      entities.to = second.city;
    }
  } else if (cities.length === 1) {
    const only = cities[0]!.city;
    const lower = text.toLowerCase();
    if (/(?:\bto\b|\btowards\b|\bdestination\b|\bki\b|\bku\b|కు|కోసం|से\s+नहीं|जाना|going back to)/i.test(lower) || /(?:కు|కి|க்கு|ಗೆ|-?ലേക്ക്|ला)\b/.test(text)) {
      entities.to = only;
    } else if (/(?:\bfrom\b|\bnunchi\b|\bnundi\b|\bse\b|నుంచి|నుండి|से|இலிருந்து|ನಿಂದ|-?ൽ നിന്ന്|हून|वरून)/.test(lower)) {
      entities.from = only;
    } else {
      entities.to = only;
    }
  }

  const date = resolveDemoDate(text);
  if (date) entities.date = date;

  const weightMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(kg|kgs|kilos?|kilograms?|tons?|tonnes?|కిలోల?|కిలోలు|किलोग्राम|किलो|टन|கிலோ|டன்|ಕೆಜಿ|ಕಿಲೋ|ಟನ್|കിലോ|ടൺ)/i);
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

  // Profile & contact entities
  const emailMatch = text.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
  if (emailMatch?.[1]) entities.email = emailMatch[1];

  const phoneMatch = text.match(/(?:\+91[\s-]?)?(\d{10})\b/);
  if (phoneMatch?.[1]) entities.phone = phoneMatch[1];

  const nameMatch = text.match(/\bmy name is\s+([a-zA-Z][a-zA-Z\s]{1,30})(?:[.,]|$)/i);
  if (nameMatch?.[1]) entities.userName = nameMatch[1].replace(/[,.;!?]+$/, "").trim();

  const bizMatch = text.match(/\bbusiness name (?:to|is)\s+([a-zA-Z0-9][a-zA-Z0-9\s&.-]{1,40})(?:[.,]|$)/i);
  if (bizMatch?.[1]) entities.businessName = bizMatch[1].replace(/[,.;!?]+$/, "").trim();

  const addrMatch = text.match(/\b(?:address|location) (?:to|is)\s+([^.,]{2,50})/i);
  if (addrMatch?.[1]) {
    if (/address/i.test(text)) entities.address = addrMatch[1].trim();
    else entities.location = addrMatch[1].trim();
  }

  const lower = text.toLowerCase();
  if (/\b(transporter|truck owner|transport company)\b/.test(lower) || /(ట్రాన్స్పోర్టర్|ట్రక్ యజమాని|ट्रांसपोर्टर|ट्रक मालिक)/.test(text)) {
    entities.profileType = "transporter";
  } else if (/\b(business profile|business account)\b/.test(lower) || /(బిజినెస్ ప్రొఫైల్|बिजनेस प्रोफाइल)/.test(text)) {
    entities.profileType = "business";
  } else if (/\b(customer|shipper)\b/.test(lower) || /(కస్టమర్|ग्राहक)/.test(text)) {
    entities.profileType = "customer";
  }

  // Route preference add/remove
  if (/\b(add|జోడించండి|जोड़िए|pannunga)\b/i.test(text) && cities.length === 1 && /\b(route|routes|profile|ప్రొఫైల్|प्रोफाइल|మార్గాల)\b/i.test(text)) {
    entities.routeAction = "add";
    entities.routeCity = cities[0]!.city;
  } else if (/\b(remove|తొలగించండి|हटाइए|remove pannunga)\b/i.test(text) && cities.length === 1) {
    entities.routeAction = "remove";
    entities.routeCity = cities[0]!.city;
  }

  // Comparison criteria & sorting
  if (/\b(cheapest|lowest.*price|price difference|compare.*price|prices)\b/i.test(lower)) {
    entities.comparisonCriteria = "price";
    if (/\bsort\b/i.test(lower)) entities.sortBy = "price";
  } else if (/\b(delivery|earliest|eta|delivery time)\b/i.test(lower)) {
    entities.comparisonCriteria = "delivery";
    if (/\bsort\b/i.test(lower)) entities.sortBy = "delivery";
  } else if (/\b(reliable|reliability|rating|ratings|verified)\b/i.test(lower)) {
    entities.comparisonCriteria = "reliability";
  } else if (/\b(most.*capacity|compare.*capacit|sufficient capacity|sort.*capacity)\b/i.test(lower)) {
    entities.comparisonCriteria = "capacity";
    if (/\bsort\b/i.test(lower)) entities.sortBy = "capacity";
  } else if (/\b(compare|difference|differences|comparison)\b/i.test(lower)) {
    entities.comparisonCriteria = "general";
  }

  // Vehicle category & capacity percentage/total filters
  if (/\b(refrigerated|cold|reefer)\b/i.test(lower) || /(శీతలీకరణ|रेफ्रिजरेटेड|குளிரூட்டப்பட்ட|ರೆಫ್ರಿಜರೇಟೆಡ್|റഫ്രിജറേറ്റഡ്)/.test(text)) {
    entities.vehicleCategory = "Refrigerated";
  } else if (/\bmini\s*truck\b/i.test(lower)) {
    entities.vehicleCategory = "Mini Truck";
  } else if (
    /\bpickup\s+(?:vehicle|truck|van)s?\b/i.test(lower) ||
    /(?:పికప్|पिकअप|பிக்கப்|ಪಿಕಪ್|പിക്കപ്പ്)\s*(?:వాహన|वाहन|வாகன|ವಾಹನ|വാഹന)/.test(text)
  ) {
    entities.vehicleCategory = "Pickup";
  } else if (/\bheavy\s*truck\b/i.test(lower)) {
    entities.vehicleCategory = "Heavy Truck";
  } else if (/\bmedium\b/i.test(lower)) {
    entities.vehicleCategory = "Light/Medium Truck";
  }

  const pctMatch = text.match(/(\d+)\s*%/);
  if (pctMatch?.[1]) entities.minAvailablePct = Number(pctMatch[1]);

  if (/\bbelow\s*5\s*ton/i.test(lower)) entities.maxTotalCapacityKg = 5000;

  if (/\bcompare\b/i.test(lower) && cities.length >= 1) {
    entities.compareCities = cities.map((c) => c.city);
  }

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
  if (/^stop[.!]?$/i.test(lower) || /\b(stop speaking|stop talking|be quiet|mute voice)\b/i.test(lower) || /(మాట్లాడటం ఆపండి|चुप रहो|बंद करो)/.test(text)) {
    return "STOP_SPEAKING";
  }
  if (/^(continue|resume|resume speaking|keep talking)\b/i.test(lower) || /(కొనసాగించండి|जारी रखो)/.test(text)) {
    return "RESUME_SPEAKING";
  }
  if (/\b(change voice|female voice|speech voice)\b/i.test(lower)) {
    return "CHANGE_SPEECH_VOICE";
  }

  // 3. Explicit navigation (do not intercept route-availability queries like "Please show matching listings")
  if (
    entities.targetPage &&
    !(entities.from || entities.to) &&
    /\b(open|go to|show|navigate|take me|chupinchu|open cheyyi|open karo|open pannunga)\b/i.test(lower)
  ) {
    return "NAVIGATION";
  }

  // 3b. Profile & Fleet Management Intents
  if (/\b(profile|account|ప్రొఫైల్|प्रोफाइल|अकाउंट|అకౌంట్)\b/i.test(text) || /\b(register as|truck owner|ట్రక్ యజమాని|ट्रक मालिक|రిజిస్టర్|रजिस्टर)\b/i.test(text)) {
    if (/\b(show|view|what information is in|complete|missing|verification status|details|chupinchu|dikhao|kaamikunga|చూపించండి|दिखाइए|ఏ వివరాలు|कौन-कौन सी|పూర్తయిందా|अधूरी|बाकी)\b/i.test(text)) {
      return "VIEW_PROFILE";
    }
    if (/\b(create|set up|setup|register|make|banana|సృష్టించండి|सृष्‍टించండి|बनाइए|बनाना|కస్టమర్గా|ట్రాన్స్పోర్టర్గా|रजिस्टर)\b/i.test(text)) {
      return "CREATE_PROFILE";
    }
    if (/\b(add.*truck|another truck|register.*vehicle|add.*vehicle|వాహనాన్ని రిజిస్టర్|మరో ట్రక్|एक और ट्रक|जोड़िए)\b/i.test(text) && /\b(truck|vehicle|ట్రక్|ట్రక్కు|ट्रक|वाहन)\b/i.test(text)) {
      return "ADD_VEHICLE";
    }
    if (/\b(remove|delete|తొలగించండి|हटाइए)\b/i.test(text) && /\b(truck|vehicle|ట్రక్|ट्रक|వాహన)\b/i.test(text)) {
      return "REMOVE_VEHICLE";
    }
    if (entities.routeAction || /\b(route|routes|మార్గాల|रूट)\b/i.test(text)) {
      return "UPDATE_ROUTE_PREFERENCES";
    }
    if (/\b(phone|email|contact|ఫోన్|ఇమెయిల్|फोन|ईमेल)\b/i.test(text)) {
      return "UPDATE_CONTACT_INFORMATION";
    }
    if (/\b(business name|company address|business description|services|logo|వ్యాపార|బిజినెస్|కంపెనీ|बिजनेस|कंपनी)\b/i.test(text)) {
      return "UPDATE_BUSINESS_INFORMATION";
    }
    if (/\b(edit|ఎడిట్)\b/i.test(text)) {
      return "EDIT_PROFILE";
    }
    if (/\b(update|change|correct|save|అప్డేట్|మార్చండి|సరిచేయండి|अपडेट|बदल|ठीक)\b/i.test(text)) {
      return "UPDATE_PROFILE";
    }
    return "VIEW_PROFILE";
  }

  // Standalone vehicle/contact/route profile updates via context
  if (/\b(remove.*old truck|remove.*truck|పాత ట్రక్|पुराना ट्रक)\b/i.test(text)) return "REMOVE_VEHICLE";
  if (/\b(add another truck|add my truck|మరో ట్రక్|एक और ट्रक)\b/i.test(text)) return "ADD_VEHICLE";
  if (entities.routeAction) return "UPDATE_ROUTE_PREFERENCES";
  if (/\b(change|update)\b/i.test(lower) && /\b(phone|email|number)\b/i.test(lower)) return "UPDATE_CONTACT_INFORMATION";
  if (/\b(change|update)\b/i.test(lower) && /\b(business name|company address|business description|profile photo|profile picture|company logo)\b/i.test(lower)) {
    return "UPDATE_BUSINESS_INFORMATION";
  }

  // 3c. Comparison Intents
  if (
    /\b(compare|comparison|difference|differences|cheapest|lowest.*price|earliest|most.*capacity|most.*reliable|highest.*rating|best match|sort.*by|sort the results)\b/i.test(lower) ||
    /\b(compare cheyyi|compare karo|compare pannunga|edi|kaunsa|edhu)\b/i.test(lower)
  ) {
    if (entities.comparisonCriteria === "price" || /\b(cheapest|price|prices)\b/i.test(lower)) return "COMPARE_PRICES";
    if (entities.comparisonCriteria === "delivery" || /\b(delivery|earliest|eta)\b/i.test(lower)) return "COMPARE_DELIVERY_ESTIMATES";
    if (entities.comparisonCriteria === "reliability" || /\b(transporter|reliable|rating|verified)\b/i.test(lower)) return "COMPARE_TRANSPORTERS";
    if (entities.comparisonCriteria === "capacity" || /\b(capacity)\b/i.test(lower)) return "COMPARE_CAPACITY";
    return "COMPARE_VEHICLES";
  }

  // 3d. Support / Damage / Fraud / Complaint Intents (must precede POST_SHIPMENT so Telugu complaints don't route to shipment)
  if (
    /\b(damage|damaged|fraud|scam|complain|complaint|missing|did not arrive|didn't arrive|report (?:fraud|a problem|issue|listing|transporter)|dispute)\b/i.test(
      lower,
    ) ||
    /(దెబ్బతింది|ఫిర్యాదు|మోసం|తప్పిపోయింది|नुकसान|धोखाधड़ी|शिकायत|गायब|சேதம்|புகார்|மோசடி|ಹಾನಿ|ದೂರು|ಮೋಸ|കേടുപാട്|പരാതി|തട്ടിപ്പ്|तक्रार|फसवणूक)/.test(
      text,
    )
  ) {
    return "REPORT_ISSUE";
  }

  // 4. Cancel booking (all 7 languages; do not match city names like சூரத்துக்கு containing ரத்து)
  if (
    (!(entities.from && entities.to) || Boolean(entities.bookingReference)) &&
    ((/\b(cancel|abort)\b/i.test(lower) && /\b(booking|shipment|order|transport|trip|cl-)\b/i.test(lower)) ||
      /(रद्द|క్యాన్సిల్|ரத்து|ರದ್ದು|റദ്ദാക്ക)/.test(text))
  ) {
    return "CANCEL_BOOKING";
  }

  // 5. Track shipment / booking status (all 7 languages)
  if (
    /\b(track|status|where is|delivered|picked up|arrived|reached|delayed)\b/i.test(lower) ||
    /(స్టేటస్|स्टेटस|ఎక్కడ|कहाँ|எங்கே|நிலை|ಎಲ್ಲಿದೆ|ಸ್ಥಿತಿ|എവിടെ|നില|कुठे|स्थिती)/.test(text)
  ) {
    return "TRACK_SHIPMENT";
  }

  // 6. Update shipment / booking (only if not changing destination during an active route search)
  if (
    /\b(change|update|modify|reschedule)\b/i.test(lower) &&
    /\b(date|weight|destination|volume|pickup|shipment|booking)\b/i.test(lower) &&
    !(ctx.lastIntent === "FIND_CAPACITY" && !ctx.lastShipmentId && /\b(destination|date|weight)\b/i.test(lower))
  ) {
    return "UPDATE_SHIPMENT";
  }

  // 7. Reverse-load matching (all 7 languages)
  if (
    /\b(return|returning|reverse|return[- ]?load|return trip|return cargo|going back|wapas|tirigi)\b/i.test(lower) ||
    /(తిరిగి|वापस|திரும்பும்|ಹಿಂತಿರುಗುವ|തിരിച്ചുള്ള|परतीच्या)/.test(text)
  ) {
    return "REVERSE_LOAD";
  }

  // 8. Help / knowledge base (do not intercept route queries like "What is available? Please show matching listings.")
  if (
    !(entities.from || entities.to) &&
    /\b(what is|how does|how do i|explain|help)\b/i.test(lower) &&
    /\b(capacity ?link|reverse[- ]?load|part[- ]?load|work|list capacity|post a? shipment|matching)\b/i.test(lower)
  ) {
    if (/reverse/.test(lower)) entities.helpTopic = "reverse_load";
    else if (/list/.test(lower)) entities.helpTopic = "list_capacity";
    else if (/post|shipment/.test(lower)) entities.helpTopic = "post_shipment";
    else if (/match/.test(lower)) entities.helpTopic = "matching";
    else entities.helpTopic = "overview";
    return "HELP";
  }

  // 9. Pricing info (all 7 languages; do not intercept "how much capacity is left?" or route availability queries)
  if (
    !(entities.from && entities.to) &&
    (/\b(price|pricing|cost|rate|how much|estimate|compare prices)\b/i.test(lower) ||
      /(ధర|कितना|कीमत|விலை|செலவாகும்|கட்டணம்|ಬೆಲೆ|ವೆಚ್ಚ|വില(?:\s|യാ|യും|കൾ|$)|ചെലവ്|किंमत|खर्च)/.test(text)) &&
    !/\bcapacity\b/i.test(lower)
  ) {
    return "PRICING_INFORMATION";
  }

  // 10. Book capacity (selecting from matches or confirming booking; do not intercept new route search)
  if (
    ((/\b(book|reserve)\b/i.test(lower) || /(బుక్|बुक|முன்பதி|ಬುಕ್|ബുക്ക്)/.test(text)) ||
      (entities.selectionIndex !== undefined && /\b(option|vehicle|truck|one)\b/i.test(lower))) &&
    !(entities.from && entities.to)
  ) {
    if (
      entities.selectionIndex !== undefined ||
      ctx.lastMatches.length > 0 ||
      /\b(it|this|that|second|first|third|option|vehicle|truck)\b/i.test(lower)
    ) {
      return "BOOK_CAPACITY";
    }
  }

  // 11. List vehicle capacity (transporter — all 7 languages)
  if (
    (/\b(list|publish|post)\b/i.test(lower) && /\b(truck|vehicle|capacity|space|van)\b/i.test(lower)) ||
    /\b(my truck|i have a?n? (?:available )?truck|khali jagah|khali space|space undi)\b/i.test(lower) ||
    /(ఖాళీ స్థలం|ట్రక్కులో ఖాళీ|లిస్ట్ చేయండి|खाली जगह|लिस्ट करना|காலி இடம்|பதிவு செய்ய|ಖಾಲಿ ಜಾಗ|ഒഴിവുള്ള സ്ഥലം|रिकामी जागा)/.test(
      text,
    )
  ) {
    return "LIST_CAPACITY";
  }

  // 12. Match shipment
  if (/\b(match|compatible vehicles|best truck|which truck)\b/i.test(lower)) {
    return "MATCH_SHIPMENT";
  }

  // 13. Post shipment (avoid misclassifying availability questions like "500 kg పంపాలి, వాహనం ఉందా?")
  const asksVehicleAvailability =
    /\b(find|search|available|availability|is there|is any|are there|any vehicle|any truck|can i get|show|looking for|vehicle|truck|pickup|lorry|transport|capacity)\b/i.test(
      text,
    ) ||
    /(ఉందా|ఉన్నాయా|దొరుకుతుందా|వాహనం|వాహనాల|ట్రక్|ట్రక్కు|उपलब्ध|मिलेगा|मिलेगी|गाड़ी|ट्रक|वाहन|கிடைக்குமா|இருக்கிறதா|வாகனம்|லாரி|ಇದೆಯಾ|ಸಿಗುತ್ತದೆಯಾ|ವಾಹನ|ಟ್ರಕ್|ഉണ്ടോ|ലഭ്യമാണോ|വാഹനം|ട്രക്ക്|आहे का|मिळेल का|वाहन|ट्रक)/.test(
      text,
    );
  if (
    (/\b(post|create|send)\b/i.test(lower) && /\b(shipment|cargo|goods|parcel|freight|furniture|saruku|samaan)\b/i.test(lower)) ||
    /\b(pampali|bhejna)\b/i.test(lower) ||
    /(సరుకు|పంపాలి|सामान|भेजना)/.test(text)
  ) {
    if (asksVehicleAvailability && !/\b(post|create)\b/i.test(lower)) {
      return "FIND_CAPACITY";
    }
    return "POST_SHIPMENT";
  }

  // 14. Find capacity (all 7 languages + follow-ups like "how much capacity is left?", "show me another vehicle")
  if (
    /\b(find|search|available|need|show|looking for|chahiye|kaavali|demo vehicles|another vehicle|next vehicle|capacity is left|what about)\b/i.test(lower) ||
    /(చూపించండి|వెతకండి|కావాలి|ఉందా|ఉన్నాయా|దొరుకుతుందా|दिखाइए|ढूँढिए|चाहिए|उपलब्ध|मिलेगा|मिलेगी|காட்டுங்கள்|தேடுங்கள்|கிடைக்குமா|இருக்கிறதா|ತೋರಿಸಿ|ಹುಡುಕಿ|ಇದೆಯಾ|ಸಿಗುತ್ತದೆಯಾ|കാണിക്കൂ|കണ്ടെത്തൂ|ഉണ്ടോ|ലഭ്യമാണോ|दाखवा|शोधा|आहे का|मिळेल का)/.test(text) ||
    entities.from ||
    entities.to ||
    entities.weightKg ||
    entities.volumeM3 ||
    entities.vehicleCategory
  ) {
    if (ctx.lastIntent === "POST_SHIPMENT" && !/\b(find|search)\b/i.test(lower)) {
      return "POST_SHIPMENT";
    }
    return "FIND_CAPACITY";
  }

  if (entities.userName || entities.phone || entities.email || entities.businessName) {
    return ctx.lastIntent === "CREATE_PROFILE" ? "CREATE_PROFILE" : "UPDATE_PROFILE";
  }

  return "UNKNOWN";
}
