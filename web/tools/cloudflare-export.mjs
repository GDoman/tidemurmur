import { constants } from "node:fs";
import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  stat,
  writeFile,
} from "node:fs/promises";
import { extname, join, resolve } from "node:path";
const [outputArg, demoArg] = process.argv.slice(2);
if (!outputArg || !demoArg) {
  console.error(
    "Usage: node tools/cloudflare-export.mjs <empty destination> <Expo /demo export>",
  );
  process.exit(1);
}
const out = resolve(outputArg),
  expo = resolve(demoArg);
const site = resolve("site");
const permitted = new Set([
  ".html",
  ".js",
  ".css",
  ".jpg",
  ".webp",
  ".ico",
  ".svg",
  ".mp3",
  ".woff",
  ".ttf",
]);
const written = [];
const home = (await readFile(join(site, "index.html"), "utf8"))
  .replace(
    /(class="nav-action" href=")#listen("[^>]*>[\s\S]*?<\/svg>)\s*Listen/,
    "$1/demo/$2 Open demo",
  )
  .replace(
    /(class="hero-secondary" href=")#player("\s*>\s*)App preview/,
    "$1/demo/$2Try the demo",
  )
  .replace(
    /(class="hero-secondary" href=")#listen("[^>]*>[\s\S]*?<\/svg>)\s*Open the player/,
    "$1/demo/$2 Open the demo",
  );
if (!home.includes("Try the demo") || !home.includes('href="/demo/"'))
  throw new Error("Missing prominent demo links");
const demo = (await readFile(join(expo, "index.html"), "utf8"))
  .replace(
    /<meta charset="utf-8"\s*\/>/,
    '$&\n    <meta name="robots" content="noindex, nofollow">',
  )
  .replace(
    /<title>[^<]+<\/title>/,
    "<title>Tidemurmur — Listening demo</title>",
  );
if (
  !demo.includes('src="/demo/_expo/') ||
  !demo.includes('content="noindex, nofollow"')
)
  throw new Error("Expo must export with base path /demo");
await mkdir(out);
async function put(file, content) {
  await mkdir(join(out, ...file.split("/").slice(0, -1)), { recursive: true });
  await writeFile(join(out, file), content, { flag: "wx" });
  written.push(file);
}
async function tree(root, prefix) {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules")
      throw new Error("Unexpected hidden asset: " + entry.name);
    const file = join(root, entry.name);
    if (entry.isDirectory()) {
      await tree(file, prefix + entry.name + "/");
      continue;
    }
    if (!entry.isFile()) throw new Error("Unexpected entry: " + entry.name);
    if (
      entry.name === "waves.json" ||
      entry.name === "metadata.json" ||
      entry.name === "index.html"
    )
      continue;
    if (!permitted.has(extname(entry.name)))
      throw new Error("Unexpected asset: " + entry.name);
    const dest = prefix + entry.name;
    await mkdir(join(out, ...dest.split("/").slice(0, -1)), {
      recursive: true,
    });
    await copyFile(file, join(out, dest), constants.COPYFILE_EXCL);
    written.push(dest);
  }
}
await tree(site, "");
await tree(expo, "demo/");
await put("index.html", home);
await put("demo/index.html", demo);
await put(
  "_headers",
  "/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n",
);
await put(
  "404.html",
  '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tidemurmur — Page not found</title><link rel="stylesheet" href="/style.css"><main style="padding:60px max(23px,9vw)"><h1>Page not found.</h1><a style="text-decoration:underline" href="/">Back to Tidemurmur</a></main>',
);
const measurements = await Promise.all(
  written.map(async (file) => ({
    file,
    bytes: (await stat(join(out, file))).size,
  })),
);
const heaviest = measurements.reduce((a, b) => (a.bytes >= b.bytes ? a : b));
if (written.length > 1000 || heaviest.bytes > 25 * 1024 * 1024)
  throw new Error("Cloudflare Direct Upload limit");
console.log(
  JSON.stringify(
    {
      directory: out,
      files: written.length,
      totalBytes: measurements.reduce((n, x) => n + x.bytes, 0),
      heaviest,
    },
    null,
    2,
  ),
);
