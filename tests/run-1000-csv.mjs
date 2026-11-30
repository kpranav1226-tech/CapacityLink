import fs from "node:fs";
import assert from "node:assert/strict";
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

const { listings } = await import(pathToFileURL(path.resolve("src/lib/listings.ts")).href);
const { parseQuestionsCsv, evaluateCsvDataset } = await import(
  pathToFileURL(path.resolve("src/lib/voice/routeEvaluator.ts")).href
);

const csvText = fs.readFileSync("public/data/capacitylink-1000-questions.csv", "utf8");
const records = parseQuestionsCsv(csvText);
assert.equal(records.length, 1000, `Expected 1000 CSV records, got ${records.length}`);

const summary = evaluateCsvDataset(records, listings);
console.log(
  JSON.stringify(
    {
      totalQuestions: summary.totalQuestions,
      questionsTested: summary.questionsTested,
      passedTests: summary.passedTests,
      failedTests: summary.failedTests,
      routeExtractionAccuracy: summary.routeExtractionAccuracy,
      languageRecognitionAccuracy: summary.languageRecognitionAccuracy,
      capacityValidationAccuracy: summary.capacityValidationAccuracy,
      availabilityDetectionAccuracy: summary.availabilityDetectionAccuracy,
      byLanguage: summary.byLanguage,
      sampleFailures: summary.results.filter((r) => !r.passed).slice(0, 15).map((r) => ({
        id: r.record.question_id,
        lang: r.record.language,
        question: r.record.question,
        reasons: r.failureReasons,
      })),
    },
    null,
    2,
  ),
);

assert.equal(summary.failedTests, 0, `Expected 0 failed tests, got ${summary.failedTests}`);
