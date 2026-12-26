// Soul Mark's two kinds of release, both published from main by .github/workflows/releases.yml:
//   pack-v<version>    a theme pack: pictures and looks (packs/), downloaded by apps from inside them
//   engine-v<version>  the engine apps copy in: the readability math and each platform's adapter
//
// Run from soul-mark/v2:
//   node scripts/releases.mjs guard          Fails when a released version's files have changed
//                                            without a new version (run on every pull request).
//   node scripts/releases.mjs plan           Prints the tags main has that aren't released yet.
//   node scripts/releases.mjs assets <tag> <folder>
//                                            Writes that release's files and notes into <folder>.
// Needs git with tags fetched.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO_DIR = "soul-mark/v2";

/** Every file an app copies to have the engine. Apps compare their copy with these (scripts/sync-engine.mjs). */
export const ENGINE_FILES = {
  // Web apps (ArtCraft, Ensemble Editor and others) copy these into their theme folder.
  web: [
    "src/contrast.ts",
    "src/soul-mark.ts",
    "src/presets.ts",
    "src/meaning.ts",
    "src/neon.ts",
    "src/neon-presets.ts",
    "src/glass.ts",
    "src/glass-presets.ts",
    "src/packs.ts",
    "src/version.ts",
    "src/soul-mark.spec.ts",
    "src/neon.spec.ts",
    "src/glass.spec.ts",
  ],
  // Web apps that use the flat app palette, or read status colors from the JSON, also copy these.
  webExtras: ["src/app-palette.ts", "data/meaning-colors.json"],
  // Android apps copy the built script and signatures into assets, and the Kotlin into their source.
  android: [
    "adapters/android/entry.ts",
    "adapters/android/build.mjs",
    "adapters/android/kotlin/SoulMarkCatalog.kt",
    "adapters/android/kotlin/SoulMarkEngine.kt",
    "adapters/android/kotlin/SoulMarkPalette.kt",
    "adapters/android/kotlin/SoulMarkPacks.kt",
  ],
};

const KINDS = {
  pack: {
    version: () => JSON.parse(readFileSync(join(ROOT, "packs/pack.json"), "utf8")).version,
    paths: () => ["packs"],
  },
  engine: {
    version: () => JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version,
    paths: () => [...ENGINE_FILES.web, ...ENGINE_FILES.webExtras, ...ENGINE_FILES.android],
  },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2);
  if (command === "guard") process.exit(guard());
  else if (command === "plan") plan();
  else if (command === "assets") assets(args[0], args[1]);
  else {
    console.error("usage: node scripts/releases.mjs guard | plan | assets <tag> <folder>");
    process.exit(2);
  }
}

/** A released version never changes: changed files need a new version number. */
function guard() {
  let bad = 0;
  for (const [kind, k] of Object.entries(KINDS)) {
    const tag = `${kind}-v${k.version()}`;
    if (!tagExists(tag)) {
      console.log(`${tag}: not released yet; it will be when this reaches main.`);
      continue;
    }
    const changed = git(["diff", "--name-only", tag, "--", ...k.paths().map((p) => `${REPO_DIR}/${p}`)]).trim();
    if (changed) {
      bad++;
      console.log(
        `${tag} is already released, and these changed since:\n${changed.replace(/^/gm, "  ")}\n` +
          (kind === "pack"
            ? "Raise \"version\" in soul-mark/v2/packs/pack.json, then run `soul-mark pack build`."
            : "Raise the version in soul-mark/v2/package.json and src/version.ts, and add a CHANGELOG entry."),
      );
    } else {
      console.log(`${tag}: released, unchanged.`);
    }
  }
  return bad ? 1 : 0;
}

/** The tags to release now: each kind's current version, if it has no tag yet. */
function plan() {
  for (const [kind, k] of Object.entries(KINDS)) {
    const tag = `${kind}-v${k.version()}`;
    if (!tagExists(tag)) console.log(tag);
  }
}

/** Writes a release's files into `out`, with notes.md for its description. */
function assets(tag, out) {
  const m = /^(pack|engine)-v(\d+\.\d+\.\d+)$/.exec(tag ?? "");
  if (!m || !out) {
    console.error("usage: node scripts/releases.mjs assets <pack-vX.Y.Z | engine-vX.Y.Z> <folder>");
    process.exit(2);
  }
  const [, kind, version] = m;
  if (KINDS[kind].version() !== version) throw new Error(`${tag} isn't the current ${kind} version (${KINDS[kind].version()}).`);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  return kind === "pack" ? packAssets(tag, version, out) : engineAssets(tag, version, out);
}

function packAssets(tag, version, out) {
  const manifest = JSON.parse(readFileSync(join(ROOT, "packs/manifest.json"), "utf8"));
  if (manifest.version !== version) throw new Error("packs/manifest.json is out of date: run `soul-mark pack build`.");
  cpSync(join(ROOT, "packs/manifest.json"), join(out, "manifest.json"));
  const stage = join(out, ".stage", `soul-mark-pack-${version}`);
  cpSync(join(ROOT, "packs"), stage, { recursive: true });
  zip(join(out, ".stage"), `soul-mark-pack-${version}`, join(out, `soul-mark-pack-${version}.zip`));
  rmSync(join(out, ".stage"), { recursive: true, force: true });
  const mb = (manifest.files.reduce((a, f) => a + f.bytes, 0) / 1e6).toFixed(1);
  writeFileSync(
    join(out, "notes.md"),
    [
      `**Soul Mark theme pack ${version}.** ${manifest.notes}`,
      "",
      `- **Pictures (${manifest.pictures.length}):** ${manifest.pictures.map((p) => p.name).join(", ") || "none"}`,
      `- **Looks (${manifest.looks.length}):** ${manifest.looks.map((l) => l.name).join(", ") || "none"}`,
      `- **Size:** ${manifest.files.length} files, ${mb} MB. Needs engine ${manifest.engine} or newer.`,
      "",
      "Apps with Soul Mark find this in Settings, under Theme pack: they show what's new, ask before downloading,",
      "and keep the pack only when every file matches the sha256 in `manifest.json`. A pack holds pictures and theme",
      "codes, never code. Every look was checked for readability (WCAG AA) before release.",
      "",
      "Soul Mark is under the MIT License, except the pictures listed in `NOTICE.md`, in the zip.",
      "",
      `To look by hand: download \`soul-mark-pack-${version}.zip\`.`,
    ].join("\n") + "\n",
  );
  console.log(`Wrote ${tag}'s files to ${out}.`);
}

function engineAssets(tag, version, out) {
  // Build the Android script and signatures exactly as an app would.
  execFileSync("node", ["adapters/android/build.mjs"], { cwd: ROOT, stdio: "inherit" });
  const name = `soul-mark-engine-${version}`;
  const stage = join(out, ".stage", name);
  const files = [];
  const add = (from, to) => {
    mkdirSync(dirname(join(stage, to)), { recursive: true });
    cpSync(join(ROOT, from), join(stage, to));
    const bytes = readFileSync(join(stage, to));
    files.push({ path: to, bytes: bytes.byteLength, sha256: createHash("sha256").update(bytes).digest("hex") });
  };
  for (const f of ENGINE_FILES.web) add(f, `web/${f.replace(/^src\//, "")}`);
  for (const f of ENGINE_FILES.webExtras) add(f, `web/${f.replace(/^src\//, "")}`);
  for (const f of ENGINE_FILES.android.filter((f) => f.includes("/kotlin/"))) add(f, `android/kotlin/${f.split("/").pop()}`);
  for (const f of ["soul-mark-engine.js", "signatures.json"]) add(`adapters/android/dist/${f}`, `android/assets/${f}`);
  add("../../LICENSE", "LICENSE");
  const manifest = { engine: version, tag, repo: "https://github.com/Luminous-Enigma/Soul-Mark-Themes", files };
  writeFileSync(join(stage, "engine-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  cpSync(join(stage, "engine-manifest.json"), join(out, "engine-manifest.json"));
  zip(join(out, ".stage"), name, join(out, `${name}.zip`));
  rmSync(join(out, ".stage"), { recursive: true, force: true });
  writeFileSync(
    join(out, "notes.md"),
    [
      `**Soul Mark engine ${version}.**`,
      "",
      changelogSection(version),
      "",
      "**For apps:** `web/` is what web apps copy into their theme folder; `android/` holds the Kotlin and the built",
      "script and signatures for an Android app's assets. `engine-manifest.json` lists every file's sha256, so an",
      "app's copy can be checked (`node scripts/sync-engine.mjs check`). The engine arrives in an app with that",
      "app's own update; it is never downloaded and run by itself.",
    ].join("\n") + "\n",
  );
  console.log(`Wrote ${tag}'s files to ${out}.`);
}

/** The CHANGELOG section for a version: "## <version> …" up to the next "## ". */
function changelogSection(version) {
  const text = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8");
  const start = text.search(new RegExp(`^## ${version.replace(/\./g, "\\.")}\\b`, "m"));
  if (start < 0) throw new Error(`CHANGELOG.md has no "## ${version}" section.`);
  const rest = text.slice(start);
  const next = rest.slice(3).search(/^## /m);
  return (next < 0 ? rest : rest.slice(0, next + 3)).trim();
}

function zip(cwd, folder, to) {
  execFileSync("zip", ["-q", "-r", "-X", to, folder], { cwd });
}

function tagExists(tag) {
  try {
    git(["rev-parse", "-q", "--verify", `refs/tags/${tag}`]);
    return true;
  } catch {
    return false;
  }
}

function git(args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

