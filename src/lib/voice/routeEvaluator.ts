import type { Listing } from "@/lib/listings";
import { matchCapacity } from "@/lib/matching";
import { createInitialContext, processAssistantTurn, type AppActions } from "./action-router";
import { detectLanguage, extractEntities } from "./nlu";
import type { SupportedLanguage } from "./types";

export interface CsvQuestionRecord {
  question_id: string;
  language: string;
  expectedLang: SupportedLanguage;
  question: string;
  origin: string;
  destination: string;
  requested_weight: string;
  requestedWeightKg?: number | undefined;
}

export interface QuestionEvalResult {
  record: CsvQuestionRecord;
  passed: boolean;
  routeOk: boolean;
  languageOk: boolean;
  capacityOk: boolean;
  availabilityOk: boolean;
  detectedLang: SupportedLanguage;
  extractedFrom?: string | undefined;
  extractedTo?: string | undefined;
  extractedWeightKg?: number | undefined;
  expectedAvailable: boolean;
  actualAvailable: boolean;
  matchedVehicleIds: string[];
  replyText: string;
  failureReasons: string[];
}

export interface EvaluationSummary {
  totalQuestions: number;
  questionsTested: number;
  passedTests: number;
  failedTests: number;
  routeExtractionAccuracy: number;
  languageRecognitionAccuracy: number;
  capacityValidationAccuracy: number;
  availabilityDetectionAccuracy: number;
  byLanguage: Array<{
    language: string;
    total: number;
    passed: number;
    failed: number;
    accuracy: number;
  }>;
  byRoute: Array<{
    route: string;
    total: number;
    passed: number;
    failed: number;
    expectedAvailable: boolean;
  }>;
  results: QuestionEvalResult[];
}

const LANG_NAME_TO_CODE: Record<string, SupportedLanguage> = {
  english: "en",
  telugu: "te",
  hindi: "hi",
  tamil: "ta",
  kannada: "kn",
  malayalam: "ml",
  marathi: "mr",
};

function parseWeightKg(raw: string): number | undefined {
  if (!raw.trim()) return undefined;
  const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(kg|kgs|kilograms?|tons?|tonnes?)/i);
  if (!m?.[1] || !m[2]) return undefined;
  const val = Number(m[1].replace(",", "."));
  if (Number.isNaN(val) || val <= 0) return undefined;
  return Math.round(/ton/i.test(m[2]) ? val * 1000 : val);
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function parseQuestionsCsv(csvText: string): CsvQuestionRecord[] {
  const lines = csvText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const records: CsvQuestionRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]!);
    if (cols.length < 5) continue;
    const question_id = cols[0]!.trim();
    const language = cols[1]!.trim();
    const question = cols[2]!.trim();
    const origin = cols[3]!.trim();
    const destination = cols[4]!.trim();
    const requested_weight = (cols[5] ?? "").trim();
    const expectedLang = LANG_NAME_TO_CODE[language.toLowerCase()] ?? "en";
    records.push({
      question_id,
      language,
      expectedLang,
      question,
      origin,
      destination,
      requested_weight,
      requestedWeightKg: parseWeightKg(requested_weight),
    });
  }
  return records;
}

function makeEvalAppActions(vehicles: Listing[]): AppActions {
  return {
    vehicles,
    shipments: [],
    bookings: [],
    profile: {
      id: "eval-user",
      name: "Evaluator",
      phone: "9876543210",
      email: "eval@capacitylink.demo",
      accountType: "customer",
      businessName: "Eval Logistics",
      location: "Chittoor",
      address: "Main Road",
      businessDescription: "Evaluator",
      services: "",
      preferredRoutes: [],
      vehicles: [],
      verificationStatus: "Demo",
      photoLabel: "",
    },
    addVehicleCapacity: () => {
      throw new Error("read-only eval");
    },
    addShipment: () => {
      throw new Error("read-only eval");
    },
    createBooking: () => {
      throw new Error("read-only eval");
    },
    cancelBooking: () => {},
    updateShipment: () => null,
    updateBookingDate: () => null,
    updateProfile: (p) => ({ ...makeEvalAppActions(vehicles).profile, ...p }),
    addProfileVehicle: () => {
      throw new Error("read-only eval");
    },
    removeProfileVehicle: () => false,
    addPreferredRoute: () => [],
    removePreferredRoute: () => [],
    navigateTo: () => {},
  };
}

function normalizeCityAlias(c?: string): string {
  if (!c) return "";
  const lower = c.trim().toLowerCase();
  if (lower === "mangalore") return "mangaluru";
  if (lower === "mysore") return "mysuru";
  if (lower === "bangalore") return "bengaluru";
  return lower;
}

export function evaluateCsvDataset(
  records: CsvQuestionRecord[],
  vehicles: Listing[],
): EvaluationSummary {
  const app = makeEvalAppActions(vehicles);
  const results: QuestionEvalResult[] = [];

  for (const rec of records) {
    const detectedLang = detectLanguage(rec.question, "en");
    const entities = extractEntities(rec.question);

    const routeOk =
      normalizeCityAlias(entities.from) === normalizeCityAlias(rec.origin) &&
      normalizeCityAlias(entities.to) === normalizeCityAlias(rec.destination);

    const languageOk = detectedLang === rec.expectedLang;

    // Ground-truth availability computed dynamically from real vehicle database
    const questionWeight = entities.weightKg ?? rec.requestedWeightKg;
    const expectedMatches = matchCapacity(
      {
        from: rec.origin,
        to: rec.destination,
        date: "",
        cargoCategory: "General Parcels",
        weightKg: questionWeight ?? 100,
        volumeM3: 0.4,
      },
      vehicles,
    );
    const expectedAvailable = expectedMatches.length > 0;

    const capacityOk =
      rec.requestedWeightKg === undefined
        ? true
        : entities.weightKg === rec.requestedWeightKg;

    const ctx = {
      ...createInitialContext(),
      language: rec.expectedLang,
      preferredLanguage: "auto" as const,
    };
    const outcome = processAssistantTurn(rec.question, ctx, app);
    const actualAvailable = outcome.nextContext.lastMatches.length > 0;
    const availabilityOk =
      outcome.intent === "FIND_CAPACITY" && actualAvailable === expectedAvailable;

    const failureReasons: string[] = [];
    if (!routeOk) {
      failureReasons.push(
        `Route mismatch: expected ${rec.origin} → ${rec.destination}, got ${entities.from ?? "?"} → ${entities.to ?? "?"}`,
      );
    }
    if (!languageOk) {
      failureReasons.push(`Language mismatch: expected ${rec.expectedLang}, got ${detectedLang}`);
    }
    if (!capacityOk) {
      failureReasons.push(`Weight mismatch: expected ${rec.requestedWeightKg} kg, got ${entities.weightKg ?? "none"}`);
    }
    if (!availabilityOk) {
      failureReasons.push(
        `Availability mismatch (intent=${outcome.intent}): expected ${expectedAvailable}, got ${actualAvailable}`,
      );
    }

    results.push({
      record: rec,
      passed: routeOk && languageOk && capacityOk && availabilityOk,
      routeOk,
      languageOk,
      capacityOk,
      availabilityOk,
      detectedLang,
      extractedFrom: entities.from,
      extractedTo: entities.to,
      extractedWeightKg: entities.weightKg,
      expectedAvailable,
      actualAvailable,
      matchedVehicleIds: outcome.nextContext.lastMatches.map((m) => m.listing.id),
      replyText: outcome.replyText,
      failureReasons,
    });
  }

  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 1000) / 10);

  const langMap = new Map<string, { total: number; passed: number }>();
  const routeMap = new Map<string, { total: number; passed: number; expectedAvailable: boolean }>();

  for (const r of results) {
    const lEntry = langMap.get(r.record.language) ?? { total: 0, passed: 0 };
    lEntry.total++;
    if (r.passed) lEntry.passed++;
    langMap.set(r.record.language, lEntry);

    const routeKey = `${r.record.origin} → ${r.record.destination}`;
    const rEntry = routeMap.get(routeKey) ?? {
      total: 0,
      passed: 0,
      expectedAvailable: r.expectedAvailable,
    };
    rEntry.total++;
    if (r.passed) rEntry.passed++;
    routeMap.set(routeKey, rEntry);
  }

  return {
    totalQuestions: total,
    questionsTested: total,
    passedTests: passed,
    failedTests: total - passed,
    routeExtractionAccuracy: pct(results.filter((r) => r.routeOk).length),
    languageRecognitionAccuracy: pct(results.filter((r) => r.languageOk).length),
    capacityValidationAccuracy: pct(results.filter((r) => r.capacityOk).length),
    availabilityDetectionAccuracy: pct(results.filter((r) => r.availabilityOk).length),
    byLanguage: Array.from(langMap.entries()).map(([language, s]) => ({
      language,
      total: s.total,
      passed: s.passed,
      failed: s.total - s.passed,
      accuracy: s.total === 0 ? 0 : Math.round((s.passed / s.total) * 1000) / 10,
    })),
    byRoute: Array.from(routeMap.entries()).map(([route, s]) => ({
      route,
      total: s.total,
      passed: s.passed,
      failed: s.total - s.passed,
      expectedAvailable: s.expectedAvailable,
    })),
    results,
  };
}
