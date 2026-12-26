// Keeps an app's copy of the engine the same as this one, and says where it came from.
// Run from soul-mark/v2:
//   node scripts/sync-engine.mjs check web <app theme folder>
//   node scripts/sync-engine.mjs copy  web <app theme folder>
//   node scripts/sync-engine.mjs check android <app kotlin folder> <app assets/soulmark folder>
//   node scripts/sync-engine.mjs copy  android <app kotlin folder> <app assets/soulmark folder>
// check: exit 0 when the copy matches, 1 when it differs (lists each file).
// copy:  copies every engine file and writes SOURCE.md beside them: the engine version, a link back
//        to this repo and its release, and every file's sha256, so anyone can see where the copy
//        came from and check it is unchanged.
// Known, intended difference: a web app's meaning.ts may read status colors from its own Tailwind
// palette instead of data/meaning-colors.json (ArtCraft does); check allows that.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { ENGINE_FILES } from "./releases.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VERSION = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
const REPO = "https://github.com/Luminous-Enigma/Soul-Mark-Themes";

const [command, platform, ...folders] = process.argv.slice(2);
if (!["check", "copy"].includes(command) || !["web", "android"].includes(platform) || folders.length !== (platform === "web" ? 1 : 2)) {
  console.error(
    "usage: node scripts/sync-engine.mjs check|copy web <app theme folder>\n" +
      "       node scripts/sync-engine.mjs check|copy android <app kotlin folder> <app assets/soulmark folder>",
  );
  process.exit(2);
}

const pairs = filesFor(platform, folders);
if (command === "copy") {
  if (platform === "android") execFileSync("node", ["adapters/android/build.mjs"], { cwd: ROOT, stdio: "inherit" });
  for (const { from, to, name } of pairs) {
    // A host's own meaning.ts (status colors from its Tailwind palette) is kept when it matches ours
    // apart from that; anything else in it is overwritten like every other file.
    if (name === "meaning.ts" && existsSync(to) && normalize(name, readFileSync(from, "utf8")) === normalize(name, readFileSync(to, "utf8"))) {
      console.log("Kept the app's own meaning.ts (it reads its status colors from the app's palette).");
      continue;
    }
    mkdirSync(dirname(to), { recursive: true });
    cpSync(from, to);
  }
  writeFileSync(join(folders[0], "SOURCE.md"), sourceNote(platform, pairs));
  console.log(`Copied engine ${VERSION} (${pairs.length} files) and wrote SOURCE.md.`);
} else {
  let differ = 0;
  for (const { from, to, name } of pairs) {
    if (!existsSync(from)) {
      console.log(`NOT BUILT ${name} (run: node adapters/android/build.mjs)`);
      differ++;
    } else if (!existsSync(to)) {
      console.log(`MISSING   ${name}`);
      differ++;
    } else if (normalize(name, readFileSync(from, "utf8")) !== normalize(name, readFileSync(to, "utf8"))) {
      console.log(`DIFFERS   ${name}`);
      differ++;
    } else {
      console.log(`SAME      ${name}`);
    }
  }
  console.log(differ ? `\n${differ} file(s) differ from engine ${VERSION}.` : `\nThe copy is engine ${VERSION}, unchanged.`);
  process.exit(differ ? 1 : 0);
}

/** Where each engine file goes in an app. Web apps keep the theme folder flat. */
function filesFor(platform, folders) {
  if (platform === "web") {
    // app-palette.ts only for apps that already use it.
    const extras = ENGINE_FILES.webExtras.filter((f) => f.endsWith(".ts") && existsSync(join(folders[0], basename(f))));
    return [...ENGINE_FILES.web, ...extras].map((f) => ({ name: basename(f), from: join(ROOT, f), to: join(folders[0], basename(f)) }));
  }
  const [kotlin, assets] = folders;
  return [
    ...ENGINE_FILES.android
      .filter((f) => f.includes("/kotlin/"))
      .map((f) => ({ name: basename(f), from: join(ROOT, f), to: join(kotlin, basename(f)) })),
    ...["soul-mark-engine.js", "signatures.json"].map((f) => ({
      name: f,
      from: join(ROOT, "adapters/android/dist", f),
      to: join(assets, f),
    })),
    { name: "LICENSE", from: join(ROOT, "../../LICENSE"), to: join(kotlin, "LICENSE") },
    // Glass's own nine pictures, built in, so Glass works before any pack is downloaded. The pack's
    // other pictures stay out: people download them from inside the app, only if they want them.
    ...JSON.parse(readFileSync(join(ROOT, "packs/manifest.json"), "utf8")).files.filter((f) => f.path.startsWith("glass/")).map((f) => ({
      name: f.path,
      from: join(ROOT, "packs", f.path),
      to: join(assets, f.path),
    })),
  ];
}

/** The folder both copies sit under (Android: app/src/main), so SOURCE.md's paths can be checked from it. */
function commonParent(paths) {
  const parts = paths.map((p) => resolve(p).split(sep));
  const out = [];
  for (let i = 0; parts.every((p) => i < p.length - 1 && p[i] === parts[0][i]); i++) out.push(parts[0][i]);
  return out.join(sep) || sep;
}

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

function sourceNote(platform, pairs) {
  const base = commonParent(pairs.map((p) => p.to));
  const sha = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
  let commit = "";
  try {
    commit = git(ROOT, "rev-list", "-1", `engine-v${VERSION}`); // the release itself, when its tag is here
  } catch {
    try {
      commit = git(ROOT, "rev-parse", "HEAD");
    } catch {
      commit = "unknown";
    }
  }
  let from = "";
  try {
    from = relative(git(base, "rev-parse", "--show-toplevel"), base);
  } catch {
    from = relative(process.cwd(), base);
  }
  return [
    "# Soul Mark engine (copy)",
    "",
    `Soul Mark engine **${VERSION}**, copied unchanged from [Soul Mark Themes](${REPO})`,
    `(\`soul-mark/v2\`, commit \`${commit}\`). Release: ${REPO}/releases/tag/engine-v${VERSION}`,
    "MIT license.",
    ...(platform === "android" ? ["", `The Glass pictures are theme pack 1.0.0's, built in; newer packs download from inside the app.`] : []),
    "",
    "**Never edit these files here.** Change Soul Mark Themes first, then copy again:",
    "",
    "```bash",
    platform === "web"
      ? "node scripts/sync-engine.mjs copy web <this folder>"
      : "node scripts/sync-engine.mjs copy android <kotlin folder> <assets/soulmark folder>",
    "```",
    "",
    `To see how Soul Mark is doing, what's new and what's next: ${REPO}`,
    "",
    `Every file's sha256, from \`${platform === "android" ? from || "." : "this folder"}\`:`,
    "",
    "```",
    ...pairs.map(({ to }) => `${sha(to)}  ${relative(base, to).split(sep).join("/")}`),
    "```",
    "",
  ].join("\n");
}

function normalize(name, text) {
  if (name !== "meaning.ts") return text;
  return text
    .split("\n")
    .filter(
      (l) =>
        !/tailwindcss\/colors|meaning-colors\.json|palette\.families|colors\[family\]|toUpperCase\(\) as Hex|^\s+shade$|^\s+\]\.toUpperCase|String\(shade\)|^\s+\] as Hex,$|^\/\*\* (Must match|The families and shades|Every meaning color as)/.test(
          l,
        ),
    )
    .join("\n");
}
