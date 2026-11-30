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

const { CONVERSATION_TEST_LIBRARY } = await import(
  pathToFileURL(path.resolve("src/lib/voice/conversation-library.ts")).href
);
const { extractEntities, detectIntent } = await import(pathToFileURL(path.resolve("src/lib/voice/nlu.ts")).href);
const { createInitialContext } = await import(pathToFileURL(path.resolve("src/lib/voice/action-router.ts")).href);

let passed = 0;
const failures = [];

for (const tc of CONVERSATION_TEST_LIBRARY) {
  const ctx = createInitialContext();
  const entities = extractEntities(tc.utterance);
  const intent = detectIntent(tc.utterance, entities, ctx);
  const reasons = [];

  if (!tc.expectedIntents.includes(intent)) {
    reasons.push(`Intent mismatch: expected [${tc.expectedIntents.join(", ")}], got ${intent}`);
  }
  if (tc.expectedEntities?.from && entities.from !== tc.expectedEntities.from) {
    reasons.push(`Origin mismatch: expected ${tc.expectedEntities.from}, got ${entities.from ?? "none"}`);
  }
  if (tc.expectedEntities?.to && entities.to !== tc.expectedEntities.to) {
    reasons.push(`Destination mismatch: expected ${tc.expectedEntities.to}, got ${entities.to ?? "none"}`);
  }
  if (tc.expectedEntities?.weightKg !== undefined && entities.weightKg !== tc.expectedEntities.weightKg) {
    reasons.push(`Weight mismatch: expected ${tc.expectedEntities.weightKg}, got ${entities.weightKg ?? "none"}`);
  }
  if (tc.expectedEntities?.vehicleCategory && entities.vehicleCategory !== tc.expectedEntities.vehicleCategory) {
    reasons.push(`Category mismatch: expected ${tc.expectedEntities.vehicleCategory}, got ${entities.vehicleCategory ?? "none"}`);
  }

  if (reasons.length === 0) {
    passed++;
  } else {
    failures.push({ id: tc.id, utterance: tc.utterance, reasons });
  }
}

console.log(
  JSON.stringify(
    {
      totalLibraryCases: CONVERSATION_TEST_LIBRARY.length,
      passed,
      failed: failures.length,
      failures,
    },
    null,
    2,
  ),
);

assert.equal(failures.length, 0, `Expected 0 failures in Conversation Test Library, got ${failures.length}`);
