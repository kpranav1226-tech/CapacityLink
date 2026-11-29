import type { TranslationDict } from "./en";
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : string };

export const ml: DeepPartial<TranslationDict> = {
  nav: { home: "ഹോം", findCapacity: "സ്ഥലം തിരയുക", listCapacity: "വാഹനം ചേർക്കുക", shipParcel: "പാർസൽ അയയ്ക്കുക", dashboard: "ഡാഷ്ബോർഡ്", howItWorks: "പ്രവർത്തന രീതി", forBusinesses: "ബിസിനസുകൾക്ക്", settings: "സെറ്റിംഗ്സ്", login: "ലോഗിൻ" },
  hero: {
    badge: "ഹരിത ഭാരതത്തിനായി സ്മാർട്ട് ലോജിസ്റ്റിക്സ്",
    titleBefore: "ഒഴിഞ്ഞ ചരക്ക് ഇടം ",
    titleHighlight: "അവസരമാക്കൂ.",
    subtitle: "നിങ്ങളുടെ റൂട്ടിൽ യാത്ര ചെയ്യുന്ന വാഹനങ്ങളുമായി ചരക്കുകൾ ബന്ധിപ്പിക്കുക. ഉപയോഗിക്കാത്ത ചരക്ക് ശേഷി കണ്ടെത്തൂ.",
    ctaFind: "ചരക്ക് ശേഷി കണ്ടെത്തുക",
    ctaList: "വാഹന ശേഷി ലിസ്റ്റ് ചെയ്യുക",
  },
  bookingCard: { bookShipment: "ഷിപ്പ്‌മെന്റ് ബുക്ക് ചെയ്യുക", findReturnLoad: "റിട്ടേൺ ലോഡ്", from: "നിന്ന്", to: "ലേക്ക്", weight: "ഭാരം", volume: "വ്യാപ്തി", date: "തീയതി", findVehicles: "വാഹനങ്ങൾ കണ്ടെത്തുക", findReturnLoads: "റിട്ടേൺ ലോഡുകൾ" },
  dashboard: { eyebrow: "ഓപ്പറേഷൻസ് ഡാഷ്ബോർഡ്", resetDemo: "ഡെമോ ഡാറ്റ റീസെറ്റ്", activeShipments: "സജീവ ഷിപ്പ്‌മെന്റുകൾ", availableCapacity: "ലഭ്യമായ ശേഷി", activeBookings: "സജീവ ബുക്കിംഗുകൾ", completedDeliveries: "പൂർത്തിയായവ", reverseTitle: "റിവേഴ്സ്-ലോഡ് മാച്ചിംഗ്", demoBookings: "ഡെമോ ബുക്കിംഗുകൾ" },
  settings: {
    eyebrow: "സെറ്റിംഗ്സ്",
    pageTitle: "ഭാഷയും ശബ്ദ ക്രമീകരണങ്ങളും",
    sectionTitle: "ഭാഷയും ശബ്ദവും",
    sectionSub: "ഇന്റർഫേസ് ഭാഷ മാറ്റുമ്പോൾ വെബ്‌സൈറ്റും വോയ്‌സ് അസിസ്റ്റന്റും ഉടൻ മാറുന്നു.",
    interfaceLangLabel: "ഇന്റർഫേസ് ഭാഷ",
    voiceLangLabel: "വോയ്‌സ് അസിസ്റ്റന്റ് ഭാഷ",
    syncWithInterface: "ഇന്റർഫേസ് ഭാഷയുമായി ശബ്ദ ഭാഷ സമന്വയിപ്പിക്കുക",
    autoDetectLabel: "സംസാരിക്കുന്ന ഭാഷ സ്വയം തിരിച്ചറിയുക",
    femaleVoiceLabel: "സ്ത്രീ ശബ്ദ മുൻഗണന",
    speechSpeedLabel: "സംസാര വേഗത",
    previewVoice: "ശബ്ദം കേൾക്കുക",
    resetPrefs: "ഡിഫോൾട്ടിലേക്ക് മാറ്റുക",
  },
  assistant: { title: "CapacityLink വോയ്‌സ് AI", subtitle: "ബഹുഭാഷാ · ഡെമോ", ready: "തയ്യാർ", listening: "കേൾക്കുന്നു…", speaking: "സംസാരിക്കുന്നു…", inputPlaceholder: "ഏത് ഭാഷയിലും സംസാരിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക...", openLabel: "വോയ്‌സ് AI", confirmBtn: "സ്ഥിരീകരിക്കുക", cancelBtn: "റദ്ദാക്കുക" },
};
