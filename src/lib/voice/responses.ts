import type { SupportedLanguage } from "./types";

type L = SupportedLanguage;

const t = (lang: L, map: Partial<Record<L, string>> & { en: string }): string => map[lang] ?? map.en;

export function msgLanguageSwitched(lang: L): string {
  return t(lang, {
    en: "Sure, I've switched the website to English. You can continue speaking in English.",
    te: "సరే, వెబ్‌సైట్‌ను తెలుగులోకి మార్చాను. ఇప్పుడు మీరు తెలుగులో మాట్లాడవచ్చు.",
    hi: "ठीक है, मैंने वेबसाइट को हिन्दी में बदल दिया है। अब आप हिन्दी में बात कर सकते हैं।",
    ta: "சரி, இணையதளத்தை தமிழுக்கு மாற்றிவிட்டேன். இனி நீங்கள் தமிழில் பேசலாம்.",
    kn: "ಸರಿ, ವೆಬ್‌ಸೈಟ್ ಅನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ. ಈಗ ನೀವು ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಬಹುದು.",
    ml: "ശരി, വെബ്‌സൈറ്റ് മലയാളത്തിലേക്ക് മാറ്റിയിട്ടുണ്ട്. ഇനി നിങ്ങൾക്ക് മലയാളത്തിൽ സംസാരിക്കാം.",
    mr: "ठीक आहे, वेबसाइट मराठीत बदलली आहे. आता तुम्ही मराठीत बोलू शकता.",
  });
}

export function msgAskMissing(lang: L, fields: string[]): string {
  const joined = fields.join(", ");
  return t(lang, {
    en: `To proceed, please share: ${joined}.`,
    te: `ముందుకు వెళ్లడానికి, దయచేసి వీటిని చెప్పండి: ${joined}.`,
    hi: `आगे बढ़ने के लिए कृपया यह जानकारी दें: ${joined}।`,
    ta: `தொடர, தயவுசெய்து இதைச் சொல்லுங்கள்: ${joined}.`,
    kn: `ಮುಂದುವರಿಸಲು, ದಯವಿಟ್ಟು ಇದನ್ನು ತಿಳಿಸಿ: ${joined}.`,
    ml: `തുടരാൻ, ദയവായി ഇവ നൽകുക: ${joined}.`,
    mr: `पुढे जाण्यासाठी कृपया ही माहिती द्या: ${joined}.`,
  });
}

export interface MatchReplyDetail {
  id: string;
  type: string;
  from: string;
  to: string;
  capacityKg: number;
  totalCapacityKg: number;
  illustrativePriceInr: number;
  routeMatchType: "Exact Route" | "Route Segment" | "Corridor Proximity";
}

export interface InsufficientCapacityDetail {
  id: string;
  from: string;
  to: string;
  capacityKg: number;
  requestedKg: number;
}

export function msgMatchesFound(
  lang: L,
  count: number,
  from: string,
  to: string,
  weightKg?: number,
  topMatch?: MatchReplyDetail,
  insufficientMatch?: InsufficientCapacityDetail,
): string {
  if (count === 0) {
    if (insufficientMatch) {
      const m = insufficientMatch;
      return t(lang, {
        en: `DEMO listing ${m.id} (${m.from} → ${m.to}) only has ${m.capacityKg} kg available capacity, which is insufficient for ${m.requestedKg} kg. Currently, no matching vehicle capacity is available for this route in our demo listings. Try reducing the shipment size or post your shipment.`,
        te: `డెమో వాహనం ${m.id} (${m.from} → ${m.to}) లో ${m.capacityKg} కిలోల సామర్థ్యం మాత్రమే ఖాళీగా ఉంది, ${m.requestedKg} కిలోలకు సరిపోదు. బరువు తగ్గించి చూడండి లేదా షిప్‌మెంట్ పోస్ట్ చేయండి.`,
        hi: `डेमो वाहन ${m.id} (${m.from} → ${m.to}) में केवल ${m.capacityKg} किलो जगह खाली है, जो ${m.requestedKg} किलो के लिए अपर्याप्त है। कृपया वज़न कम करें या शिपमेंट पोस्ट करें।`,
        ta: `டெமோ வாகனம் ${m.id} (${m.from} → ${m.to}) இல் ${m.capacityKg} கிலோ மட்டுமே உள்ளது; ${m.requestedKg} கிலோவுக்குப் போதாது. எடையைக் குறைத்து முயற்சிக்கவும்.`,
        kn: `ಡೆಮೊ ವಾಹನ ${m.id} (${m.from} → ${m.to}) ನಲ್ಲಿ ${m.capacityKg} ಕೆಜಿ ಮಾತ್ರ ಲಭ್ಯವಿದೆ, ${m.requestedKg} ಕೆಜಿಗೆ ಸಾಲುವುದಿಲ್ಲ. ತೂಕವನ್ನು ಕಡಿಮೆ ಮಾಡಿ ಪ್ರಯತ್ನಿಸಿ.`,
        ml: `ഡെമോ വാഹനം ${m.id} (${m.from} → ${m.to})-ൽ ${m.capacityKg} കിലോ മാത്രമേ ലഭ്യമുള്ളൂ, ${m.requestedKg} കിലോയ്ക്ക് മതിയാകില്ല. ഭാരം കുറച്ച് ശ്രമിക്കുക.`,
        mr: `डेमो वाहन ${m.id} (${m.from} → ${m.to}) मध्ये फक्त ${m.capacityKg} किलो जागा शिल्लक आहे, ${m.requestedKg} किलोसाठी अपुरी आहे. वजन कमी करून पहा.`,
      });
    }
    return t(lang, {
      en: `Currently, no matching vehicle capacity is available for ${from} → ${to} in our demo listings. You can try another date, check nearby routes, reduce shipment size, or post your shipment so transporters can respond.`,
      te: `ప్రస్తుతం ${from} నుంచి ${to} కు సరిపోయే వాహనం మా డెమో లిస్టింగ్స్‌లో అందుబాటులో లేదు. మీరు మరో తేదీ ప్రయత్నించవచ్చు, సమీప రూట్లు చూడవచ్చు లేదా మీ షిప్‌మెంట్ పోస్ట్ చేయవచ్చు.`,
      hi: `फिलहाल हमारी डेमो लिस्टिंग में ${from} से ${to} के लिए कोई उपयुक्त वाहन उपलब्ध नहीं है। आप दूसरी तारीख़ आज़मा सकते हैं, नज़दीकी रूट देख सकते हैं या शिपमेंट पोस्ट कर सकते हैं।`,
      ta: `தற்போது எங்கள் டெமோ பட்டியலில் ${from} இலிருந்து ${to} செல்லும் பொருத்தமான வாகனம் இல்லை. வேறு தேதி அல்லது அருகிலுள்ள வழித்தடத்தை முயற்சிக்கவும்.`,
      kn: `ಪ್ರಸ್ತುತ ನಮ್ಮ ಡೆಮೊ ಪಟ್ಟಿಯಲ್ಲಿ ${from} ನಿಂದ ${to} ಗೆ ಹೊಂದಿಕೊಳ್ಳುವ ವಾಹನ ಲಭ್ಯವಿಲ್ಲ. ಬೇರೆ ದಿನಾಂಕ ಅಥವಾ ಹತ್ತಿರದ ಮಾರ್ಗವನ್ನು ಪ್ರಯತ್ನಿಸಿ.`,
      ml: `നിലവിൽ ഞങ്ങളുടെ ഡെമോ ലിസ്റ്റിംഗിൽ ${from}-ൽ നിന്ന് ${to}-ലേക്ക് അനുയോജ്യമായ വാഹനം ലഭ്യമല്ല. മറ്റൊരു തീയതിയോ അടുത്തുള്ള റൂട്ടുകളോ ശ്രമിക്കുക.`,
      mr: `सध्या आमच्या डेमो यादीत ${from} ते ${to} साठी कोणतेही योग्य वाहन उपलब्ध नाही. तुम्ही दुसरी तारीख किंवा जवळचे मार्ग पाहू शकता.`,
    });
  }

  const wtEn = weightKg ? ` for ${weightKg} kg` : "";
  const wtTe = weightKg ? ` ${weightKg} కిలోల సరుకు పంపడానికి` : "";
  const wtHi = weightKg ? ` ${weightKg} किलो सामान ले जाने के लिए` : "";
  const wtTa = weightKg ? ` ${weightKg} கிலோ சரக்கை எடுத்துச் செல்ல` : "";
  const wtKn = weightKg ? ` ${weightKg} ಕೆಜಿ ಸರಕು ಸಾಗಿಸಲು` : "";
  const wtMl = weightKg ? ` ${weightKg} കിലോ ചരക്ക് കൊണ്ടുപോകാൻ` : "";
  const wtMr = weightKg ? ` ${weightKg} किलो माल वाहून नेण्यासाठी` : "";

  if (topMatch) {
    const altNoteEn = topMatch.routeMatchType === "Corridor Proximity" ? " (nearby alternative route)" : "";
    const priceEn = `₹${topMatch.illustrativePriceInr.toLocaleString("en-IN")}`;
    return t(lang, {
      en: `Yes, I found ${count} DEMO vehicle${count === 1 ? "" : "s"}${altNoteEn}: ${topMatch.id} (${topMatch.type}, ${topMatch.from} → ${topMatch.to}) with ${topMatch.capacityKg} kg available out of ${topMatch.totalCapacityKg} kg (illustrative price ${priceEn})${wtEn}.`,
      te: `అవును, ${topMatch.from} నుంచి ${topMatch.to} కు${wtTe} ${count} డెమో వాహనం దొరికింది: ${topMatch.id} (${topMatch.type}), ${topMatch.capacityKg} కిలోలు అందుబాటులో ఉన్నాయి (మొత్తం ${topMatch.totalCapacityKg} కిలోలు, అంచనా ధర ${priceEn}).`,
      hi: `हाँ, ${topMatch.from} से ${topMatch.to} के लिए${wtHi} ${count} डेमो वाहन मिला: ${topMatch.id} (${topMatch.type}), कुल ${topMatch.totalCapacityKg} किलो में से ${topMatch.capacityKg} किलो उपलब्ध है (अनुमानित मूल्य ${priceEn})।`,
      ta: `ஆம், ${topMatch.from} இலிருந்து ${topMatch.to} செல்ல${wtTa} ${count} டெமோ வாகனம் கிடைத்தது: ${topMatch.id} (${topMatch.type}), ${topMatch.capacityKg} கிலோ உள்ளது (மொத்தம் ${topMatch.totalCapacityKg} கிலோ, மதிப்பீட்டு விலை ${priceEn}).`,
      kn: `ಹೌದು, ${topMatch.from} ನಿಂದ ${topMatch.to} ಗೆ${wtKn} ${count} ಡೆಮೊ ವಾಹನ ಸಿಕ್ಕಿದೆ: ${topMatch.id} (${topMatch.type}), ${topMatch.totalCapacityKg} ಕೆಜಿಯಲ್ಲಿ ${topMatch.capacityKg} ಕೆಜಿ ಲಭ್ಯವಿದೆ (ಅಂದಾಜು ದರ ${priceEn}).`,
      ml: `അതെ, ${topMatch.from}-ൽ നിന്ന് ${topMatch.to}-ലേക്ക്${wtMl} ${count} ഡെമോ വാഹനം കണ്ടെത്തി: ${topMatch.id} (${topMatch.type}), ${topMatch.totalCapacityKg} കിലോയിൽ ${topMatch.capacityKg} കിലോ ലഭ്യമാണ് (ഏകദേശ നിരക്ക് ${priceEn}).`,
      mr: `होय, ${topMatch.from} हून ${topMatch.to} ला${wtMr} ${count} डेमो वाहन सापडले: ${topMatch.id} (${topMatch.type}), एकूण ${topMatch.totalCapacityKg} किलोपैकी ${topMatch.capacityKg} किलो उपलब्ध आहे (अंदाजे दर ${priceEn}).`,
    });
  }

  return t(lang, {
    en: `Sure. I found ${count} compatible DEMO vehicle${count === 1 ? "" : "s"} from ${from} to ${to}${wtEn}.`,
    te: `సరే అండి, ${from} నుంచి ${to} కు${wtTe} ${count} డెమో వాహనాలు అందుబాటులో ఉన్నాయి.`,
    hi: `ठीक है, ${from} से ${to} के लिए${wtHi} ${count} उपयुक्त डेमो वाहन मिले हैं।`,
    ta: `சரி, ${from} இலிருந்து ${to} செல்ல${wtTa} ${count} பொருத்தமான டெமோ வாகனங்கள் கிடைத்துள்ளன.`,
    kn: `ಸರಿ, ${from} ನಿಂದ ${to} ಗೆ${wtKn} ${count} ಹೊಂದಿಕೊಳ್ಳುವ ಡೆಮೊ ವಾಹನಗಳು ಸಿಕ್ಕಿವೆ.`,
    ml: `ശരി, ${from}-ൽ നിന്ന് ${to}-ലേക്ക്${wtMl} ${count} അനുയോജ്യമായ ഡെമോ വാഹനങ്ങൾ കണ്ടെത്തി.`,
    mr: `ठीक आहे, ${from} हून ${to} ला${wtMr} ${count} योग्य डेमो वाहने सापडली आहेत.`,
  });
}

export function msgReverseLoadResult(lang: L, returnFrom: string, returnTo: string, vehicleCount: number, shipmentCount: number): string {
  if (vehicleCount === 0 && shipmentCount === 0) {
    return t(lang, {
      en: `No reverse-load vehicles or shipments are currently listed for ${returnFrom} to ${returnTo} in demo data.`,
      te: `డెమో డేటాలో ${returnFrom} నుంచి ${returnTo} కు తిరిగి వచ్చే లోడ్లు ప్రస్తుతం లేవు.`,
      hi: `डेमो डेटा में ${returnFrom} से ${returnTo} के लिए कोई रिटर्न लोड या वाहन अभी उपलब्ध नहीं है।`,
      ta: `${returnFrom} இலிருந்து ${returnTo} திரும்பும் லோடுகள் தற்போது இல்லை.`,
      kn: `${returnFrom} ನಿಂದ ${returnTo} ಗೆ ರಿಟರ್ನ್ ಲೋಡ್‌ಗಳು ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ.`,
      ml: `${returnFrom}-ൽ നിന്ന് ${returnTo}-ലേക്കുള്ള റിട്ടേൺ ലോഡുകൾ നിലവിൽ ലഭ്യമല്ല.`,
      mr: `${returnFrom} ते ${returnTo} साठी रिटर्न लोड सध्या उपलब्ध नाही.`,
    });
  }
  return t(lang, {
    en: `For the return leg ${returnFrom} → ${returnTo}, I found ${vehicleCount} return vehicle${vehicleCount === 1 ? "" : "s"} and ${shipmentCount} return shipment request${shipmentCount === 1 ? "" : "s"} in demo data.`,
    te: `తిరుగు ప్రయాణం ${returnFrom} → ${returnTo} కోసం ${vehicleCount} వాహనాలు మరియు ${shipmentCount} సరుకు అభ్యర్థనలు దొరికాయి.`,
    hi: `वापसी मार्ग ${returnFrom} → ${returnTo} के लिए ${vehicleCount} वाहन और ${shipmentCount} शिपमेंट अनुरोध मिले हैं।`,
    ta: `திரும்பும் வழி ${returnFrom} → ${returnTo} க்கு ${vehicleCount} வாகனங்களும் ${shipmentCount} சரக்குகளும் உள்ளன.`,
    kn: `ರಿಟರ್ನ್ ಮಾರ್ಗ ${returnFrom} → ${returnTo} ಗಾಗಿ ${vehicleCount} ವಾಹನಗಳು ಮತ್ತು ${shipmentCount} ಸರಕು ವಿನಂತಿಗಳು ಸಿಕ್ಕಿವೆ.`,
    ml: `മടക്കയാത്രയായ ${returnFrom} → ${returnTo}-ലേക്ക് ${vehicleCount} വാഹനങ്ങളും ${shipmentCount} ഷിപ്പ്‌മെന്റുകളും കണ്ടെത്തി.`,
    mr: `परतीच्या ${returnFrom} → ${returnTo} मार्गावर ${vehicleCount} वाहने आणि ${shipmentCount} शिपमेंट विनंत्या सापडल्या.`,
  });
}

export function msgConfirmPrompt(lang: L, summary: string, questionEn: string, questionTe: string, questionHi: string): string {
  const q = lang === "te" ? questionTe : lang === "hi" ? questionHi : questionEn;
  return `${summary} ${q}`;
}

export function msgCancelled(lang: L): string {
  return t(lang, {
    en: "Okay, I did not execute that action.",
    te: "సరే, ఆ చర్యను రద్దు చేశాను.",
    hi: "ठीक है, मैंने वह कार्रवाई रद्द कर दी है।",
    ta: "சரி, அந்த செயலை நிறுத்திவிட்டேன்.",
    kn: "ಸರಿ, ಆ ಕ್ರಿಯೆಯನ್ನು ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ.",
    ml: "ശരി, ആ നടപടി റദ്ദാക്കിയിരിക്കുന്നു.",
    mr: "ठीक आहे, ती कृती रद्द केली आहे.",
  });
}

export function msgHelp(lang: L, topic: "overview" | "reverse_load" | "post_shipment" | "list_capacity" | "matching" | "limitations" = "overview"): string {
  if (topic === "reverse_load") {
    return t(lang, {
      en: "Reverse-load matching helps transporters find compatible cargo for their return journey—for example, finding a Bengaluru → Chittoor load after delivering Chittoor → Bengaluru—to reduce empty return trips.",
      te: "రివర్స్-లోడ్ మ్యాచింగ్ ద్వారా ట్రక్కు తిరుగు ప్రయాణంలో (ఉదాహరణకు బెంగళూరు → చిత్తూరు) ఖాళీగా రాకుండా సరుకును కనుగొనవచ్చు.",
      hi: "रिवर्स-लोड मैचिंग से ट्रांसपोर्टर को वापसी की यात्रा (जैसे बेंगलुरु → चित्तूर) के लिए सामान मिल जाता है, जिससे खाली वापसी कम होती है।",
    });
  }
  if (topic === "list_capacity") {
    return t(lang, {
      en: "To list vehicle capacity, tell me your route, departure date, vehicle type, and available weight/volume—or open List Capacity. I'll read back the details and ask for confirmation before publishing in demo mode.",
      te: "వాహన సామర్థ్యాన్ని లిస్ట్ చేయడానికి మీ రూట్, తేదీ, వాహన రకం మరియు ఖాళీ బరువు చెప్పండి. నిర్ధారణ తర్వాత డెమోలో పబ్లిష్ చేస్తాను.",
      hi: "वाहन की खाली जगह लिस्ट करने के लिए रूट, तारीख, गाड़ी का प्रकार और खाली वज़न बताएं। आपकी पुष्टि के बाद मैं इसे डेमो में लिस्ट कर दूँगा।",
    });
  }
  if (topic === "post_shipment") {
    return t(lang, {
      en: "To post a shipment, share pickup city, destination, date, weight, and cargo type. I'll read back the summary and confirm before saving and matching.",
      te: "షిప్‌మెంట్ పోస్ట్ చేయడానికి పికప్ నగరం, గమ్యం, తేదీ, బరువు చెప్పండి. నిర్ధారణ తర్వాత పోస్ట్ చేసి మ్యాచ్ చేస్తాను.",
      hi: "शिपमेंट पोस्ट करने के लिए पिकअप शहर, गंतव्य, तारीख और वज़न बताएं। पुष्टि के बाद मैं इसे पोस्ट करके मैच खोजूँगा।",
    });
  }
  return t(lang, {
    en: "CapacityLink is a shared freight-capacity marketplace prototype. It matches part-load shipments with unused space on existing routes and supports reverse-load discovery. Note: current listings, tracking, and OTP handovers are demo-only (no live GPS or guaranteed commercial quotes).",
    te: "CapacityLink అనేది ఉన్న వాహన రూట్లలోని ఖాళీ స్థలంతో సరుకులను కలిపే షేర్డ్ ఫ్రైట్ మార్కెట్‌ప్లేస్ డెమో. ఇది పార్ట్-లోడ్ మరియు రివర్స్-లోడ్ మ్యాచింగ్‌ను చూపిస్తుంది.",
    hi: "CapacityLink एक शेयर्ड फ्रेट-कैपेसिटी मार्केटप्लेस प्रोटोटाइप है जो मौजूदा रूट्स की खाली जगह से माल को मैच करता है और रिवर्स-लोड खोजने में मदद करता है। ध्यान दें: यह डेमो डेटा पर चलता है।",
  });
}

export function msgUnknown(lang: L): string {
  return t(lang, {
    en: "I can help you find capacity, post a shipment, list vehicle space, check reverse loads, book, track status, report an issue, or cancel a booking. Try: \"Find a truck from Chittoor to Bengaluru tomorrow\".",
    te: "నేను వాహనాలు వెతకడం, షిప్‌మెంట్ పోస్ట్ చేయడం, ట్రక్ ఖాళీ స్థలం లిస్ట్ చేయడం, రివర్స్ లోడ్, బుకింగ్, ఫిర్యాదు మరియు స్టేటస్ చెప్పగలను.",
    hi: "मैं खाली ट्रक खोजने, शिपमेंट पोस्ट करने, वाहन लिस्ट करने, रिटर्न लोड, बुकिंग, शिकायत और स्टेटस ट्रैक करने में मदद कर सकता हूँ।",
    ta: "வாகனங்களைத் தேட, சரக்கு பதிவு செய்ய, ரிட்டர்ன் லோட், முன்பதிவு, புகார் மற்றும் நிலையை அறிய நான் உதவ முடியும்.",
    kn: "ವಾಹನಗಳನ್ನು ಹುಡುಕಲು, ಸರಕು ಪೋಸ್ಟ್ ಮಾಡಲು, ರಿಟರ್ನ್ ಲೋಡ್, ಬುಕಿಂಗ್, ದೂರು ಮತ್ತು ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲು ನಾನು ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.",
    ml: "വാഹനങ്ങൾ കണ്ടെത്താനും ഷിപ്പ്‌മെന്റ് പോസ്റ്റ് ചെയ്യാനും റിട്ടേൺ ലോഡ്, ബുക്കിംഗ്, പരാതി, സ്റ്റാറ്റസ് എന്നിവ പരിശോധിക്കാനും ഞാൻ സഹായിക്കാം.",
    mr: "वाहने शोधणे, शिपमेंट पोस्ट करणे, रिटर्न लोड, बुकिंग, तक्रार आणि स्थिती तपासण्यात मी मदत करू शकतो.",
  });
}

export function msgReportIssuePrompt(lang: L, summary: string): string {
  return t(lang, {
    en: `I can submit a support case for: "${summary}". Please confirm before I record it.`,
    te: `"${summary}" కోసం సపోర్ట్ కేసు నమోదు చేయమంటారా? దయచేసి నిర్ధారించండి.`,
    hi: `मैं "${summary}" के लिए सपोर्ट केस दर्ज कर सकता हूँ। कृपया पुष्टि करें।`,
    ta: `"${summary}" குறித்து புகார் பதிவு செய்யலாமா? தயவுசெய்து உறுதிப்படுத்தவும்.`,
    kn: `"${summary}" ಕುರಿತು ದೂರು ದಾಖಲಿಸಲೇ? ದಯವಿಟ್ಟು ದೃಢೀಕರಿಸಿ.`,
    ml: `"${summary}" എന്നതിനായി സപ്പോർട്ട് കേസ് രജിസ്റ്റർ ചെയ്യട്ടേ? ദയവായി സ്ഥിരീകരിക്കുക.`,
    mr: `"${summary}" साठी तक्रार नोंदवू का? कृपया पुष्टी करा.`,
  });
}

export function msgReportIssueSubmitted(lang: L): string {
  return t(lang, {
    en: "Your support case has been recorded and sent to the admin review queue.",
    te: "మీ ఫిర్యాదు నమోదు చేయబడింది మరియు అడ్మిన్ సమీక్షకు పంపబడింది.",
    hi: "आपकी शिकायत दर्ज हो गई है और एडमिन समीक्षा के लिए भेज दी गई है।",
    ta: "உங்கள் புகார் பதிவு செய்யப்பட்டு நிர்வாகப் பரிசீலனைக்கு அனுப்பப்பட்டுள்ளது.",
    kn: "ನಿಮ್ಮ ದೂರು ದಾಖಲಾಗಿದೆ ಮತ್ತು ನಿರ್ವಾಹಕರ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
    ml: "നിങ്ങളുടെ പരാതി രേഖപ്പെടുത്തി അഡ്മിൻ അവലോകനത്തിനായി അയച്ചിട്ടുണ്ട്.",
    mr: "तुमची तक्रार नोंदवली गेली आहे आणि प्रशासक पुनरावलोकनासाठी पाठवली आहे.",
  });
}

export function msgTrackShipmentLocalized(
  lang: L,
  ref: string,
  from: string,
  to: string,
  status: string,
): string {
  return t(lang, {
    en: `Booking ${ref} (${from} → ${to}) is currently "${status}". Note: CapacityLink provides status-based manual milestone tracking, not live GPS tracking.`,
    te: `బుకింగ్ ${ref} (${from} → ${to}) ప్రస్తుత స్టేటస్: ${status}. ఇది మాన్యువల్ మైల్‌స్టోన్ ట్రాకింగ్ (లైవ్ GPS కాదు).`,
    hi: `बुकिंग ${ref} (${from} → ${to}) का वर्तमान स्टेटस: ${status}। यह मैनुअल माइलस्टोन ट्रैकिंग है (लाइव GPS नहीं)।`,
    ta: `முன்பதிவு ${ref} (${from} → ${to}) தற்போதைய நிலை: ${status}. இது நிலை அடிப்படையிலான கண்காணிப்பு (நேரலை GPS அல்ல).`,
    kn: `ಬುಕಿಂಗ್ ${ref} (${from} → ${to}) ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ: ${status}. ಇದು ಹಂತ-ಆಧಾರಿತ ಟ್ರ್ಯಾಕಿಂಗ್ ಆಗಿದೆ (ಲೈವ್ GPS ಅಲ್ಲ).`,
    ml: `ബുക്കിംഗ് ${ref} (${from} → ${to}) ഇപ്പോഴത്തെ നില: ${status}. ഇത് മാനുവൽ മൈൽസ്റ്റോൺ ട്രാക്കിംഗാണ് (ലൈവ് GPS അല്ല).`,
    mr: `बुकिंग ${ref} (${from} → ${to}) ची सध्याची स्थिती: ${status}. ही मॅन्युअल माइलस्टोन ट्रॅकिंग आहे (लाइव्ह GPS नाही).`,
  });
}
