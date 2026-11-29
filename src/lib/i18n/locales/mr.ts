import type { TranslationDict } from "./en";
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : string };

export const mr: DeepPartial<TranslationDict> = {
  nav: { home: "मुख्यपृष्ठ", findCapacity: "क्षमता शोधा", listCapacity: "वाहन जोडा", shipParcel: "पार्सल पाठवा", dashboard: "डॅशबोर्ड", howItWorks: "हे कसे चालते", forBusinesses: "व्यवसायांसाठी", settings: "सेटिंग्ज", login: "लॉग इन" },
  hero: {
    badge: "हरित भारतासाठी स्मार्ट लॉजिस्टिक्स",
    titleBefore: "रिकाम्या माल जागेचे ",
    titleHighlight: "संधीत रूपांतर करा.",
    subtitle: "तुमच्या मार्गावर आधीच जाणाऱ्या वाहनांशी माल जोडा. न वापरलेली मालवाहतूक क्षमता शोधा.",
    ctaFind: "माल क्षमता शोधा",
    ctaList: "वाहन क्षमता जोडा",
  },
  bookingCard: { bookShipment: "शिपमेंट बुक करा", findReturnLoad: "रिटर्न लोड शोधा", from: "पासून", to: "पर्यंत", weight: "वजन", volume: "आकारमान", date: "तारीख", findVehicles: "उपलब्ध वाहने शोधा", findReturnLoads: "रिटर्न लोड" },
  dashboard: { eyebrow: "ऑपरेशन्स डॅशबोर्ड", resetDemo: "डेमो डेटा रीसेट", activeShipments: "सक्रिय शिपमेंट्स", availableCapacity: "उपलब्ध क्षमता", activeBookings: "सक्रिय बुकिंग्ज", completedDeliveries: "पूर्ण डिलिव्हरी", reverseTitle: "रिव्हर्स-लोड जुळणी", demoBookings: "डेमो बुकिंग्ज" },
  settings: {
    eyebrow: "सेटिंग्ज",
    pageTitle: "भाषा आणि आवाज प्राधान्ये",
    sectionTitle: "भाषा आणि आवाज",
    sectionSub: "इंटरफेस भाषा बदलल्यावर संपूर्ण वेबसाइट आणि व्हॉइस असिस्टंट त्वरित बदलतो.",
    interfaceLangLabel: "इंटरफेस भाषा",
    voiceLangLabel: "व्हॉइस असिस्टंट भाषा",
    syncWithInterface: "इंटरफेस भाषेशी व्हॉइस भाषा सिंक करा",
    autoDetectLabel: "बोललेली भाषा आपोआप ओळखा",
    femaleVoiceLabel: "महिला आवाज प्राधान्य",
    speechSpeedLabel: "बोलण्याचा वेग",
    previewVoice: "आवाज ऐका",
    resetPrefs: "डीफॉल्टवर रीसेट करा",
  },
  assistant: { title: "CapacityLink व्हॉइस AI", subtitle: "बहुभाषिक · डेमो", ready: "तयार", listening: "ऐकत आहे…", speaking: "बोलत आहे…", inputPlaceholder: "कोणत्याही भाषेत बोला किंवा टाइप करा...", openLabel: "व्हॉइस AI", confirmBtn: "पुष्टी करा", cancelBtn: "रद्द करा" },
};
