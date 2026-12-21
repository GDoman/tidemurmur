import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const entry = process.env.PLAYWRIGHT_MODULE;
export const { chromium, devices } = await import(
  entry ? pathToFileURL(resolve(entry)).href : "playwright"
);
export function launch() {
  return chromium.launch({
    ...(process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}),
  });
}
