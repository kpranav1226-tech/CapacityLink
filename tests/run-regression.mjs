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

await import(pathToFileURL(path.resolve("tests/voice-assistant-regression.ts")).href);
