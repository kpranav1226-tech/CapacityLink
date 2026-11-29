import type { TranslationDict } from "./en";
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : string };

export const kn: DeepPartial<TranslationDict> = {
  nav: { home: "ಮುಖಪುಟ", findCapacity: "ಸ್ಥಳ ಹುಡುಕಿ", listCapacity: "ವಾಹನ ಸೇರಿಸಿ", shipParcel: "ಪಾರ್ಸೆಲ್ ಕಳುಹಿಸಿ", dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್", howItWorks: "ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ", forBusinesses: "ವ್ಯಾಪಾರಗಳಿಗೆ", settings: "ಸೆಟ್ಟಿಂಗ್ಸ್", login: "ಲಾಗಿನ್" },
  hero: {
    badge: "ಹಸಿರು ಭಾರತಕ್ಕಾಗಿ ಸ್ಮಾರ್ಟ್ ಲಾಜಿಸ್ಟಿಕ್ಸ್",
    titleBefore: "ಖಾಲಿ ಸರಕು ಸ್ಥಳವನ್ನು ",
    titleHighlight: "ಅವಕಾಶವಾಗಿ ಪರಿವರ್ತಿಸಿ.",
    subtitle: "ನಿಮ್ಮ ಮಾರ್ಗದಲ್ಲಿ ಪ್ರಯಾಣಿಸುವ ವಾಹನಗಳೊಂದಿಗೆ ಸರಕುಗಳನ್ನು ಸಂಪರ್ಕಿಸಿ. ಖಾಲಿ ಸರಕು ಸಾಮರ್ಥ್ಯವನ್ನು ಕಂಡುಹಿಡಿಯಿರಿ.",
    ctaFind: "ಸರಕು ಸ್ಥಳ ಹುಡುಕಿ",
    ctaList: "ವಾಹನ ಸಾಮರ್ಥ್ಯ ಪಟ್ಟಿ ಮಾಡಿ",
  },
  bookingCard: { bookShipment: "ಸರಕು ಬುಕ್ ಮಾಡಿ", findReturnLoad: "ರಿಟರ್ನ್ ಲೋಡ್ ಹುಡುಕಿ", from: "ಇಂದ", to: "ಗೆ", weight: "ತೂಕ", volume: "ಗಾತ್ರ", date: "ದಿನಾಂಕ", findVehicles: "ಲಭ್ಯವಿರುವ ವಾಹನಗಳು", findReturnLoads: "ರಿಟರ್ನ್ ಲೋಡ್‌ಗಳು" },
  dashboard: { eyebrow: "ಕಾರ್ಯಾಚರಣೆ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್", resetDemo: "ಡೆಮೊ ಡೇಟಾ ಮರುಹೊಂದಿಸಿ", activeShipments: "ಸಕ್ರಿಯ ಸರಕುಗಳು", availableCapacity: "ಲಭ್ಯವಿರುವ ಸಾಮರ್ಥ್ಯ", activeBookings: "ಸಕ್ರಿಯ ಬುಕಿಂಗ್‌ಗಳು", completedDeliveries: "ಪೂರ್ಣಗೊಂಡ ವಿತರಣೆಗಳು", reverseTitle: "ರಿವರ್ಸ್-ಲೋಡ್ ಹೊಂದಾಣಿಕೆ", demoBookings: "ಡೆಮೊ ಬುಕಿಂಗ್‌ಗಳು" },
  settings: {
    eyebrow: "ಸೆಟ್ಟಿಂಗ್ಸ್",
    pageTitle: "ಭಾಷೆ ಮತ್ತು ಧ್ವನಿ ಆದ್ಯತೆಗಳು",
    sectionTitle: "ಭಾಷೆ ಮತ್ತು ಧ್ವನಿ",
    sectionSub: "ಇಂಟರ್ಫೇಸ್ ಭಾಷೆಯನ್ನು ಬದಲಾಯಿಸಿದರೆ ಸಂಪೂರ್ಣ ವೆಬ್‌ಸೈಟ್ ಮತ್ತು ಧ್ವನಿ ಸಹಾಯಕ ತಕ್ಷಣ ಬದಲಾಗುತ್ತದೆ.",
    interfaceLangLabel: "ಇಂಟರ್ಫೇಸ್ ಭಾಷೆ",
    voiceLangLabel: "ಧ್ವನಿ ಸಹಾಯಕ ಭಾಷೆ",
    syncWithInterface: "ಇಂಟರ್ಫೇಸ್ ಭಾಷೆಯೊಂದಿಗೆ ಧ್ವನಿ ಭಾಷೆಯನ್ನು ಸಿಂಕ್ ಮಾಡಿ",
    autoDetectLabel: "ಮಾತನಾಡುವ ಭಾಷೆಯನ್ನು ಸ್ವಯಂ ಪತ್ತೆಹಚ್ಚಿ",
    femaleVoiceLabel: "ಮಹಿಳಾ ಧ್ವನಿ ಆದ್ಯತೆ",
    speechSpeedLabel: "ಮಾತಿನ ವೇಗ",
    previewVoice: "ಧ್ವನಿ ಪೂರ್ವವೀಕ್ಷಣೆ",
    resetPrefs: "ಡೀಫಾಲ್ಟ್‌ಗೆ ಮರುಹೊಂದಿಸಿ",
  },
  assistant: { title: "CapacityLink ಧ್ವನಿ AI", subtitle: "ಬಹುಭಾಷಾ · ಡೆಮೊ", ready: "ಸಿದ್ಧ", listening: "ಕೇಳುತ್ತಿದೆ…", speaking: "ಮಾತನಾಡುತ್ತಿದೆ…", inputPlaceholder: "ಯಾವುದೇ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ...", openLabel: "ಧ್ವನಿ AI", confirmBtn: "ದೃಢೀಕರಿಸಿ", cancelBtn: "ರದ್ದು" },
};
