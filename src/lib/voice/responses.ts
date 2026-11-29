import type { SupportedLanguage } from "./types";

type L = SupportedLanguage;

const t = (lang: L, map: Partial<Record<L, string>> & { en: string }): string => map[lang] ?? map.en;

export function msgLanguageSwitched(lang: L): string {
  return t(lang, {
    en: "Okay, I'll speak in English from now on. How can I help with your CapacityLink shipments or vehicle capacity?",
    te: "సరే, ఇక నుంచి నేను తెలుగులో మాట్లాడతాను. Capacity Link ద్వారా మీ సరుకు రవాణా కోసం సహాయం చేయగలను.",
    hi: "ठीक है, अब से मैं हिन्दी में बात करूँगी। Capacity Link में आपके माल या ट्रक की क्षमता के लिए कैसे मदद करूँ?",
    ta: "சரி, இனி நான் தமிழில் பேசுவேன். Capacity Link மூலம் உங்கள் சரக்கு போக்குவரத்திற்கு எப்படி உதவலாம்?",
    kn: "ಸರಿ, ಇನ್ನು ಮುಂದೆ ನಾನು ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡುತ್ತೇನೆ. Capacity Link ಮೂಲಕ ನಿಮ್ಮ ಸರಕು ಸಾಗಣೆಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    ml: "ശരി, ഇനി മുതൽ ഞാൻ മലയാളത്തിൽ സംസാരിക്കാം. Capacity Link വഴി നിങ്ങളുടെ ചരക്ക് നീക്കത്തിന് എങ്ങനെ സഹായിക്കാം?",
    mr: "ठीक आहे, आतापासून मी मराठीत बोलेन. Capacity Link द्वारे तुमच्या मालवाहतुकीसाठी मी कशी मदत करू?",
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

export function msgMatchesFound(lang: L, count: number, from: string, to: string, weightKg?: number): string {
  if (count === 0) {
    return t(lang, {
      en: `I couldn't find a compatible demo vehicle from ${from} to ${to} in the current listings. You can adjust the weight or date, or post a shipment request.`,
      te: `ప్రస్తుత డెమో లిస్టింగ్‌లలో ${from} నుంచి ${to} కు సరిపోయే వాహనం దొరకలేదు. బరువు లేదా తేదీ మార్చవచ్చు లేదా షిప్‌మెంట్ పోస్ట్ చేయవచ్చు.`,
      hi: `मौजूदा डेमो लिस्टिंग में ${from} से ${to} के लिए कोई उपयुक्त वाहन नहीं मिला। आप वज़न या तारीख बदल सकते हैं या शिपमेंट पोस्ट कर सकते हैं।`,
      ta: `தற்போதைய டெமோ பட்டியலில் ${from} இலிருந்து ${to} செல்லும் பொருத்தமான வாகனம் இல்லை. எடை அல்லது தேதியை மாற்றி முயற்சிக்கலாம்.`,
      kn: `ಪ್ರಸ್ತುತ ಡೆಮೊ ಪಟ್ಟಿಯಲ್ಲಿ ${from} ನಿಂದ ${to} ಗೆ ಹೊಂದಿಕೊಳ್ಳುವ ವಾಹನ ಸಿಗಲಿಲ್ಲ. ತೂಕ ಅಥವಾ ದಿನಾಂಕವನ್ನು ಬದಲಿಸಿ ನೋಡಬಹುದು.`,
      ml: `നിലവിലെ ഡെമോ ലിസ്റ്റിംഗിൽ ${from}-ൽ നിന്ന് ${to}-ലേക്ക് അനുയോജ്യമായ വാഹനം കണ്ടെത്താനായില്ല. ഭാരം അല്ലെങ്കിൽ തീയതി മാറ്റി നോക്കാം.`,
      mr: `सध्याच्या डेमो यादीत ${from} ते ${to} साठी योग्य वाहन सापडले नाही. तुम्ही वजन किंवा तारीख बदलून पाहू शकता.`,
    });
  }
  const wtEn = weightKg ? ` for ${weightKg} kg` : "";
  const wtTe = weightKg ? ` ${weightKg} కిలోల సరుకు పంపడానికి` : "";
  const wtHi = weightKg ? ` ${weightKg} किलो सामान ले जाने के लिए` : "";
  const wtTa = weightKg ? ` ${weightKg} கிலோ சரக்கை எடுத்துச் செல்ல` : "";
  const wtKn = weightKg ? ` ${weightKg} ಕೆಜಿ ಸರಕು ಸಾಗಿಸಲು` : "";
  const wtMl = weightKg ? ` ${weightKg} കിലോ ചരക്ക് കൊണ്ടുപോകാൻ` : "";
  const wtMr = weightKg ? ` ${weightKg} किलो माल वाहून नेण्यासाठी` : "";

  return t(lang, {
    en: `Sure. I found ${count} compatible demo vehicle${count === 1 ? "" : "s"} from ${from} to ${to}${wtEn}. You can review the options below or say "book the first one".`,
    te: `సరే. ${from} నుంచి ${to} కు${wtTe} ${count} సరిపోయే డెమో వాహనాలు దొరికాయి. కింద ఉన్న ఆప్షన్లను చూడండి లేదా "మొదటిదాన్ని బుక్ చేయండి" అని చెప్పండి.`,
    hi: `ठीक है, ${from} से ${to} के लिए${wtHi} ${count} उपयुक्त डेमो वाहन मिले हैं। उपलब्ध विकल्प नीचे देखें या कहें "पहला बुक करो"।`,
    ta: `சரி, ${from} இலிருந்து ${to} செல்ல${wtTa} ${count} பொருத்தமான டெமோ வாகனங்கள் கிடைத்துள்ளன. கீழே உள்ள விருப்பங்களைப் பாருங்கள்.`,
    kn: `ಸರಿ, ${from} ನಿಂದ ${to} ಗೆ${wtKn} ${count} ಹೊಂದಿಕೊಳ್ಳುವ ಡೆಮೊ ವಾಹನಗಳು ಸಿಕ್ಕಿವೆ. ಲಭ್ಯವಿರುವ ಆಯ್ಕೆಗಳನ್ನು ಕೆಳಗೆ ನೋಡಿ.`,
    ml: `ശരി, ${from}-ൽ നിന്ന് ${to}-ലേക്ക്${wtMl} ${count} അനുയോജ്യമായ ഡെമോ വാഹനങ്ങൾ കണ്ടെത്തി. ലഭ്യമായ വാഹനങ്ങൾ താഴെ കാണാം.`,
    mr: `ठीक आहे, ${from} हून ${to} ला${wtMr} ${count} योग्य डेमो वाहने सापडली आहेत. उपलब्ध पर्याय खाली पहा.`,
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
    en: "I can help you find capacity, post a shipment, list vehicle space, check reverse loads, book, track status, or cancel a demo booking. Try: \"Find a truck from Chittoor to Bengaluru tomorrow\".",
    te: "నేను వాహనాలు వెతకడం, షిప్‌మెంట్ పోస్ట్ చేయడం, ట్రక్ ఖాళీ స్థలం లిస్ట్ చేయడం, రివర్స్ లోడ్, బుకింగ్ మరియు స్టేటస్ చెప్పగలను.",
    hi: "मैं खाली ट्रक खोजने, शिपमेंट पोस्ट करने, वाहन लिस्ट करने, रिटर्न लोड, बुकिंग और स्टेटस ट्रैक करने में मदद कर सकता हूँ।",
  });
}
