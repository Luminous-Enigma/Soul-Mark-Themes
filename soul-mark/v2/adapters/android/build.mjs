// Builds the Android adapter (run from soul-mark/v2: `node adapters/android/build.mjs`):
//   dist/soul-mark-engine.js  the engine and app palette in one script (the app runs it on the phone)
//   dist/signatures.json      every signature, already composed, so an app paints at once and the
//                             signatures work even where the phone can't run the script; plus the
//                             Glass pictures and every picker's color rows
// An app copies both into its assets, with kotlin/*.kt, unchanged (see README.md).
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const here = new URL(".", import.meta.url).pathname;
mkdirSync(`${here}dist`, { recursive: true });
await build({
  entryPoints: [`${here}entry.ts`],
  outfile: `${here}dist/soul-mark-engine.js`,
  bundle: true,
  format: "iife",
  target: "es2020",
  minify: true,
  legalComments: "none",
  logLevel: "warning",
});

// Run the bundle exactly as the phone will, and keep its answers for every signature.
const script = readFileSync(`${here}dist/soul-mark-engine.js`, "utf8");
new Function(script)();
const api = globalThis.SoulMarkAndroid;
const families = JSON.parse(api.families()).map((f) => ({
  ...f,
  items: f.items.map((item) => ({ ...item, composed: JSON.parse(api.compose(JSON.stringify({ family: f.family, seeds: item.seeds }))) })),
}));
const sha = createHash("sha256").update(script).digest("hex");
writeFileSync(`${here}dist/signatures.json`, JSON.stringify({
  engine: sha, families, glassPictures: JSON.parse(api.glassPictures()), accentRows: JSON.parse(api.accentRows()), pickers: JSON.parse(api.pickers()),
}, null, 1) + "\n");
console.log(`soul-mark-engine.js ${(script.length / 1024).toFixed(0)} KB, sha256 ${sha.slice(0, 16)}…; ` +
  `${families.reduce((a, f) => a + f.items.length, 0)} signatures composed`);
