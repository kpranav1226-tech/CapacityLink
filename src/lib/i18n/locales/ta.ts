import type { TranslationDict } from "./en";
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : string };

export const ta: DeepPartial<TranslationDict> = {
  nav: { home: "முகப்பு", findCapacity: "இடம் தேடு", listCapacity: "வாகனம் சேர்", shipParcel: "பார்சல் அனுப்பு", dashboard: "டாஷ்போர்டு", howItWorks: "எப்படி செயல்படுகிறது", forBusinesses: "வணிகங்களுக்கு", settings: "அமைப்புகள்", login: "உள்நுழைக" },
  hero: {
    badge: "பசுமை இந்தியாவுக்கான ஸ்மார்ட் லாஜிஸ்டிக்ஸ்",
    titleBefore: "காலியான சரக்கு இடத்தை ",
    titleHighlight: "வாய்ப்பாக மாற்றுங்கள்.",
    subtitle: "உங்கள் வழியில் செல்லும் வாகனங்களுடன் சரக்குகளை இணைக்கவும். பயன்படுத்தப்படாத சரக்கு இடத்தைக் கண்டறியவும்.",
    ctaFind: "சரக்கு இடம் தேடு",
    ctaList: "வாகன இடத்தை சேர்",
  },
  bookingCard: { bookShipment: "சரக்கு முன்பதிவு", findReturnLoad: "திரும்பும் லோடு தேடு", from: "இருந்து", to: "வரை", weight: "எடை", volume: "அளவு", date: "தேதி", findVehicles: "வாகனங்களைக் காட்டு", findReturnLoads: "திரும்பும் லோடுகள்" },
  dashboard: { eyebrow: "செயல்பாட்டு டாஷ்போர்டு", resetDemo: "டெமோ தரவை மீட்டமை", activeShipments: "செயலில் உள்ள சரக்குகள்", availableCapacity: "காலியான இடம்", activeBookings: "செயலில் உள்ள முன்பதிவுகள்", completedDeliveries: "முடிந்த டெலிவரிகள்", reverseTitle: "ரிவர்ஸ்-லோட் பொருத்தம்", demoBookings: "டெமோ முன்பதிவுகள்" },
  settings: {
    eyebrow: "அமைப்புகள்",
    pageTitle: "மொழி & குரல் விருப்பங்கள்",
    sectionTitle: "மொழி & குரல்",
    sectionSub: "மொழியை மாற்றினால் முழு இணையதளமும் குரல் உதவியாளரும் உடனே மாறும்.",
    interfaceLangLabel: "இணையதள மொழி",
    voiceLangLabel: "குரல் உதவியாளர் மொழி",
    syncWithInterface: "இணையதள மொழியுடன் குரல் மொழியை ஒத்திசைக்கவும்",
    autoDetectLabel: "பேசும் மொழியை தானாக கண்டறி",
    femaleVoiceLabel: "பெண் குரல் முன்னுரிமை",
    speechSpeedLabel: "பேச்சு வேகம்",
    previewVoice: "குரல் முன்னோட்டம்",
    resetPrefs: "இயல்புநிலைக்கு மீட்டமை",
  },
  assistant: { title: "CapacityLink குரல் AI", subtitle: "பன்மொழி · டெமோ", ready: "தயார்", listening: "கேட்கிறது…", speaking: "பேசுகிறது…", inputPlaceholder: "எந்த மொழியிலும் பேசவும் அல்லது தட்டச்சு செய்யவும்...", openLabel: "குரல் AI", confirmBtn: "உறுதி செய்", cancelBtn: "ரத்து" },
};
