// Theme packs and releases: an app only ever keeps a pack that is whole, safe and readable.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020";
import { afterEach, describe, expect, it } from "vitest";
import { NEON_SIGNATURES } from "../src/neon-presets";
import { buildManifest, imageSize, packProblems } from "../src/pack-files";
import {
  checkForUpdates,
  compareVersions,
  downloadPack,
  ENGINE_VERSION,
  fetchManifest,
  needsNewerEngine,
  newestRelease,
  type PackManifest,
  packFileUrl,
  readManifest,
  sha256Hex,
  usableLooks,
} from "../src/packs";
import { checkTheme, themeFile } from "../src/tools";
import { here, readJson } from "./helpers";

const PACKS = fileURLToPath(here("packs"));
const temps: string[] = [];

afterEach(() => {
  for (const t of temps.splice(0)) rmSync(t, { recursive: true, force: true });
});

describe("the pack in this repo", () => {
  it("is whole, safe and readable (soul-mark pack check)", () => {
    expect(packProblems(PACKS)).toEqual([]);
  });

  it("manifest.json and pack.json match the schema", () => {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    const validate = ajv.compile(readJson("schema/pack.schema.json"));
    for (const f of ["packs/manifest.json", "packs/pack.json"]) {
      expect(validate(readJson(f)), `${f}: ${JSON.stringify(validate.errors)}`).toBe(true);
    }
  });

  it("every picture has a wide and a tall file the right shape", () => {
    const m = buildManifest(PACKS);
    for (const p of m.pictures) {
      const wide = imageSize(readFileSync(join(PACKS, p.wide)))!;
      const tall = imageSize(readFileSync(join(PACKS, p.tall)))!;
      expect(wide.width > wide.height, p.wide).toBe(true);
      expect(tall.height > tall.width, p.tall).toBe(true);
    }
  });

  it("NOTICE.md, here and at the top of the repo, lists every picture outside Glass's own nine", () => {
    for (const file of ["packs/NOTICE.md", "../../NOTICE.md"]) {
      const listed = [...readFileSync(fileURLToPath(here(file)), "utf8").matchAll(/\(`([a-z0-9-]+)`\)/g)].map((m) => m[1]).sort();
      const others = buildManifest(PACKS).pictures.filter((p) => !p.wide.startsWith("glass/")).map((p) => p.id).sort();
      expect(listed, file).toEqual(others);
    }
  });

  it("needs no newer engine than this one", () => {
    expect(needsNewerEngine(readManifest(buildManifest(PACKS)))).toBe(false);
  });
});

describe("pack check catches", () => {
  it("a manifest that is out of date", () => {
    const dir = copyPack();
    const m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
    m.files[0].sha256 = "0".repeat(64);
    writeFileSync(join(dir, "manifest.json"), JSON.stringify(m));
    expect(packProblems(dir).join("\n")).toMatch(/out of date/);
  });

  it("a file no picture uses", () => {
    const dir = copyPack();
    cpSync(join(dir, "glass/ink.jpg"), join(dir, "glass/stray.jpg"));
    expect(packProblems(dir).join("\n")).toMatch(/glass\/stray\.jpg is in the folder/);
  });

  it("a wide picture that is really tall", () => {
    const dir = copyPack();
    editPack(dir, (p) => (p.pictures[0].wide = p.pictures[0].tall));
    expect(packProblems(dir).join("\n")).toMatch(/wider than tall/);
  });

  it("a look that falls short with the guard off, and one that isn't a theme code", () => {
    const dir = copyPack();
    editPack(dir, (p) =>
      p.looks.push(
        { name: "Red on white, guard off", code: "SM1-FFFFFF-FF8080-50-soft-open" },
        { name: "Not a code", code: "SM9-hello" },
      ),
    );
    const problems = packProblems(dir).join("\n");
    expect(problems).toMatch(/Red on white, guard off has the readability guard off/);
    expect(problems).toMatch(/Not a code/);
  });

  it("a Glass look over a picture nobody has", () => {
    const dir = copyPack();
    editPack(dir, (p) => p.looks.push({ name: "Somewhere", code: "SM4-l-2D81FF-nowhere-30-f-9-k-x-l" }));
    expect(packProblems(dir).join("\n")).toMatch(/Somewhere uses the picture nowhere/);
  });
});

describe("reading a manifest before downloading anything", () => {
  const good = () => buildManifest(PACKS) as PackManifest;

  it("reads this repo's pack", () => {
    expect(readManifest(good()).pictures.length).toBeGreaterThan(0);
  });

  it.each([
    ["a path that climbs out of the folder", (m: PackManifest) => (m.files[0].path = "../secrets.jpg"), /unsafe name/],
    ["a path to something that isn't a picture", (m: PackManifest) => (m.files[0].path = "glass/run.sh"), /unsafe name/],
    ["a file with no fingerprint", (m: PackManifest) => (m.files[0].sha256 = "abc"), /no fingerprint/],
    ["a file too large", (m: PackManifest) => (m.files[0].bytes = 50_000_000), /too large/],
    ["a picture whose file isn't listed", (m: PackManifest) => (m.pictures[0].wide = "glass/missing.jpg"), /missing a file/],
    ["a picture id a theme code can't name", (m: PackManifest) => (m.pictures[0].id = "my-2nd"), /unusable id/],
    ["a newer format", (m: PackManifest) => (m.format = 2), /newer version of the app/],
  ])("refuses %s", (_, change, message) => {
    const m = good();
    change(m);
    expect(() => readManifest(m)).toThrow(message);
  });
});

describe("downloading a pack", () => {
  it("returns every file when every fingerprint matches", async () => {
    const m = readManifest(buildManifest(PACKS));
    const files = await downloadPack("pack-v1.0.0", m, { fetch: serve(m) });
    expect(files.size).toBe(m.files.length);
    expect(await sha256Hex(files.get(m.files[0].path)!)).toBe(m.files[0].sha256);
  });

  it("keeps nothing when one file has been changed", async () => {
    const m = readManifest(buildManifest(PACKS));
    const tampered = m.files[3].path;
    await expect(downloadPack("pack-v1.0.0", m, { fetch: serve(m, { [tampered]: "flip" }) })).rejects.toThrow(
      /doesn't match its fingerprint\. Nothing was changed/,
    );
  });

  it("keeps nothing when a file comes back cut short", async () => {
    const m = readManifest(buildManifest(PACKS));
    await expect(downloadPack("pack-v1.0.0", m, { fetch: serve(m, { [m.files[0].path]: "cut" }) })).rejects.toThrow(
      /didn't download whole/,
    );
  });

  it("skips files the app already has", async () => {
    const m = readManifest(buildManifest(PACKS));
    const files = await downloadPack("pack-v1.0.0", m, { fetch: serve(m), have: (f) => f.path.startsWith("glass/portrait/") });
    expect([...files.keys()].some((p) => p.startsWith("glass/portrait/"))).toBe(false);
    expect(files.size).toBe(m.files.filter((f) => !f.path.startsWith("glass/portrait/")).length);
  });

  it("says plainly when GitHub can't be reached or asks to wait", async () => {
    const m = readManifest(buildManifest(PACKS));
    await expect(downloadPack("pack-v1.0.0", m, { fetch: async () => Promise.reject(new Error("offline")) })).rejects.toThrow(
      /Can't reach Soul Mark Themes/,
    );
    await expect(checkForUpdates({}, async () => response(403, null))).rejects.toThrow(/Try again in an hour/);
  });

  it("fetchManifest refuses a manifest whose version isn't the tag's", async () => {
    const m = buildManifest(PACKS);
    const fetch = async (url: string) => response(200, url.endsWith("manifest.json") ? { ...m, version: "9.9.9" } : null);
    await expect(fetchManifest("pack-v1.0.0", fetch)).rejects.toThrow(/says it is version 9\.9\.9/);
  });

  it("reads files at the release's tag, never at main", () => {
    expect(packFileUrl("pack-v1.2.0", "glass/ink.jpg")).toBe(
      "https://raw.githubusercontent.com/Luminous-Enigma/Soul-Mark-Themes/pack-v1.2.0/soul-mark/v2/packs/glass/ink.jpg",
    );
  });
});

describe("checking for updates", () => {
  const RELEASES = [
    { tag_name: "pack-v1.9.0", html_url: "https://example.test/p190", draft: false, prerelease: false, body: "nine" },
    { tag_name: "pack-v1.10.0", html_url: "https://example.test/p1100", draft: false, prerelease: false, body: "ten" },
    { tag_name: "pack-v2.0.0", draft: true, prerelease: false },
    { tag_name: "pack-v1.11.0", draft: false, prerelease: true },
    { tag_name: "engine-v2.1.0", html_url: "https://example.test/e210", draft: false, prerelease: false },
    { tag_name: "v0.5.0", draft: false, prerelease: false },
    { tag_name: "pack-vnext", draft: false, prerelease: false },
  ];

  it("finds the newest published pack and engine, by number, skipping drafts and pre-releases", () => {
    expect(newestRelease(RELEASES, "pack")).toMatchObject({ tag: "pack-v1.10.0", version: "1.10.0", notes: "ten" });
    expect(newestRelease(RELEASES, "engine")).toMatchObject({ tag: "engine-v2.1.0" });
    expect(newestRelease([], "pack")).toBeNull();
    expect(newestRelease({ message: "Not Found" }, "pack")).toBeNull();
  });

  it("says which are newer than what the app has", async () => {
    const fetch = async () => response(200, RELEASES);
    const r = await checkForUpdates({ pack: "1.10.0", engine: "2.0.0" }, fetch);
    expect([r.pack?.newer, r.engine?.newer]).toEqual([false, true]);
    const fresh = await checkForUpdates({}, fetch);
    expect(fresh.pack?.newer).toBe(true);
  });

  it("compares versions as numbers", () => {
    expect(compareVersions("1.10.0", "1.9.9")).toBeGreaterThan(0);
    expect(compareVersions("v2.0.0", "2.0.0")).toBe(0);
    expect(compareVersions("1.0.0", "1.0.1")).toBeLessThan(0);
    expect(() => compareVersions("1.0", "1.0.0")).toThrow(/not a version/);
  });

  it("holds back looks this engine can't show, without breaking", () => {
    const m = readManifest(buildManifest(PACKS));
    m.looks.push({ name: "From the future", code: "SM5-anything" });
    m.engine = "9.0.0";
    expect(needsNewerEngine(m)).toBe(true);
    const { usable, later } = usableLooks(m);
    expect(later.map((l) => l.name)).toEqual(["From the future"]);
    expect(usable.length).toBe(m.looks.length - 1);
  });
});

describe("versions agree", () => {
  it("package.json, the CLI and the MCP server say the engine's version", async () => {
    expect(readJson("package.json").version).toBe(ENGINE_VERSION);
    const r = spawnSync("node", [fileURLToPath(here("dist/cli.js")), "--version"], { encoding: "utf8" });
    expect(r.stdout.trim()).toBe(ENGINE_VERSION);
    expect((await import("../src/mcp")).VERSION).toBe(ENGINE_VERSION);
    const kotlin = readFileSync(here("adapters/android/kotlin/SoulMarkPacks.kt"), "utf8");
    expect(kotlin.match(/const val ENGINE_VERSION = "([^"]+)"/)?.[1]).toBe(ENGINE_VERSION);
    expect(kotlin.match(/const val FORMAT = (\d+)/)?.[1]).toBe(String(readManifest(buildManifest(PACKS)).format));
  });
});

describe("the check command measures Neon's captions as drawn", () => {
  // Above 100% glow, Neon draws faded captions stronger so they stay readable; the check must
  // measure what is drawn, not the theme's lighter captions (fixed 21 Dec 2026).
  it.each(NEON_SIGNATURES.map((s) => s.name))("%s at full glow reads", (name) => {
    const s = NEON_SIGNATURES.find((x) => x.name === name)!;
    const r = checkTheme(themeFile({ ...s, strength: 2, grid: true }));
    expect(r.shortfalls).toEqual([]);
  });
});

function copyPack(): string {
  const dir = mkdtempSync(join(tmpdir(), "pack-"));
  temps.push(dir);
  cpSync(PACKS, dir, { recursive: true });
  return dir;
}

function editPack(dir: string, change: (p: Record<string, any>) => void) {
  const p = JSON.parse(readFileSync(join(dir, "pack.json"), "utf8"));
  change(p);
  writeFileSync(join(dir, "pack.json"), JSON.stringify(p));
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(buildManifest(dir)));
}

/** A stand-in for GitHub: serves the pack's files from disk, optionally spoiled. */
function serve(m: PackManifest, spoil: Record<string, "flip" | "cut"> = {}) {
  return async (url: string) => {
    const path = m.files.find((f) => url.endsWith(`/packs/${f.path}`))?.path;
    if (!path) return response(404, null);
    let bytes = new Uint8Array(readFileSync(join(PACKS, path)));
    if (spoil[path] === "flip") bytes[bytes.length - 3] ^= 0xff;
    if (spoil[path] === "cut") bytes = bytes.slice(0, bytes.length - 10);
    return response(200, null, bytes);
  };
}

function response(status: number, json: unknown, bytes = new Uint8Array()) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => json,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
  };
}
