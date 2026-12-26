// Building and checking a theme pack on disk (Node only: the CLI and the tests use it).
// packs/pack.json is written by hand; `soul-mark pack build` adds every file's size and sha256 and
// writes packs/manifest.json, which is what apps download. `soul-mark pack check` proves the pack
// is whole, safe and readable before it can be released.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { decodeGlass } from "./glass";
import { GLASS_PICTURES } from "./glass-presets";
import { compareVersions, type PackFile, type PackManifest, PACK_FORMAT, PackError, readManifest, usableLooks } from "./packs";
import { checkTheme, themeFromText } from "./tools";
import { ENGINE_VERSION } from "./version";

/** A picture's size rules: wide for computers and tablets on their side, tall for phones. */
export const PICTURE_RULES = {
  wide: { minWidth: 1920, minHeight: 1080 },
  tall: { minWidth: 1080, minHeight: 1920 },
  /** Kept well under the download limit so packs stay quick on a phone. */
  maxBytes: 1_500_000,
};

type PackSource = Omit<PackManifest, "files" | "format">;

/** pack.json plus every file's size and fingerprint: the manifest apps download. */
export function buildManifest(dir: string): PackManifest {
  const source = JSON.parse(readFileSync(join(dir, "pack.json"), "utf8")) as PackSource & { $schema?: string };
  const paths = [...new Set(source.pictures.flatMap((p) => [p.wide, p.tall]))].sort();
  const files: PackFile[] = paths.map((path) => {
    const bytes = readFileSync(join(dir, path));
    return { path, bytes: bytes.byteLength, sha256: createHash("sha256").update(bytes).digest("hex") };
  });
  return {
    format: PACK_FORMAT,
    version: source.version,
    engine: source.engine,
    notes: source.notes,
    pictures: source.pictures,
    looks: source.looks,
    files,
  };
}

/** Everything wrong with the pack in `dir`, in plain words. Empty means it can be released. */
export function packProblems(dir: string): string[] {
  const problems: string[] = [];
  let built: PackManifest;
  try {
    built = buildManifest(dir);
  } catch (e) {
    return [`Can't build the pack: ${(e as Error).message}`];
  }
  let manifest: PackManifest;
  try {
    manifest = readManifest(built);
  } catch (e) {
    return [e instanceof PackError ? e.message : String(e)];
  }

  // manifest.json must be exactly what `pack build` makes, so apps get what was checked.
  let onDisk: unknown = null;
  try {
    onDisk = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  } catch {
    problems.push("manifest.json is missing: run `soul-mark pack build`.");
  }
  if (onDisk && JSON.stringify(onDisk) !== JSON.stringify(built)) {
    problems.push("manifest.json is out of date: run `soul-mark pack build`.");
  }

  if (compareVersions(manifest.engine, ENGINE_VERSION) > 0) {
    problems.push(`The pack asks for engine ${manifest.engine}, newer than this engine (${ENGINE_VERSION}).`);
  }

  // Every file in the folder is in the pack, and every file is a picture the right shape and size.
  const listed = new Set(manifest.files.map((f) => f.path));
  for (const path of filesIn(dir)) {
    if (path === "pack.json" || path === "manifest.json" || path === "README.md" || path === "NOTICE.md") continue;
    if (!listed.has(path)) problems.push(`${path} is in the folder but no picture uses it.`);
  }
  const builtIn = new Set(GLASS_PICTURES.map((p) => p.id));
  for (const p of manifest.pictures) {
    if (builtIn.has(p.id) && !GLASS_PICTURES.some((g) => g.id === p.id && g.kind === "image")) {
      problems.push(`The picture id ${p.id} is already one of Glass's fades.`);
    }
    for (const side of ["wide", "tall"] as const) {
      const path = p[side];
      const bytes = readFileSync(join(dir, path));
      if (bytes.byteLength > PICTURE_RULES.maxBytes) {
        problems.push(`${path} is ${(bytes.byteLength / 1e6).toFixed(1)} MB; keep pictures under 1.5 MB.`);
      }
      const size = imageSize(bytes);
      if (!size) {
        problems.push(`${path} is not a JPEG or PNG picture.`);
        continue;
      }
      const rule = PICTURE_RULES[side];
      const shapeOk = side === "wide" ? size.width > size.height : size.height > size.width;
      if (!shapeOk || size.width < rule.minWidth || size.height < rule.minHeight) {
        problems.push(
          `${path} is ${size.width}×${size.height}; the ${side} picture needs at least ${rule.minWidth}×${rule.minHeight}` +
            `, ${side === "wide" ? "wider than tall" : "taller than wide"}.`,
        );
      }
    }
  }

  // Every look is a theme code that this engine composes and that reads at WCAG AA.
  const names = new Set<string>();
  for (const look of manifest.looks) {
    if (names.has(look.name)) problems.push(`Two looks are named ${look.name}.`);
    names.add(look.name);
    try {
      const result = checkTheme({ ...themeFromText(look.code), name: look.name });
      if (!result.guard) problems.push(`${look.name} has the readability guard off; looks in a pack keep it on.`);
      if (!result.readable) {
        problems.push(`${look.name} falls short: ${result.shortfalls.map((s) => `${s.label} ${s.ratio}:1`).join(", ")}.`);
      }
    } catch (e) {
      problems.push(`${look.name}: ${(e as Error).message}`);
    }
  }
  const { later } = usableLooks(manifest);
  for (const look of later) {
    const glass = decodeGlass(look.code);
    problems.push(glass ? `${look.name} uses the picture ${glass.picture}, which isn't built in or in the pack.` : `${look.name} can't be shown.`);
  }
  return problems;
}

/** Width and height of a JPEG or PNG, read from its header; null for anything else. */
export function imageSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: v.getUint32(16), height: v.getUint32(20) };
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const marker = bytes[i + 1];
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    // Start-of-frame markers (baseline, progressive and the rest) carry the size.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8] };
    }
    i += 2 + length;
  }
  return null;
}

function filesIn(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? filesIn(full, root) : [relative(root, full).split(sep).join("/")];
  });
}
