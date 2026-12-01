/**
 * The app palette: every Soul Mark family as one flat set of colors an app paints with.
 *
 * Luminous's apps (Wisdom Collections, VidScripter, Watchers) share one palette shape: a page
 * background, panels, raised controls, hairlines, body text, softer text, muted labels, the accent
 * (for words and lines), the accent fill (buttons) and the text on it, and green / orange / red. This
 * file turns any Soul Mark choice (Solid Tones, Gradients, Neon, Glass) into that shape, using only
 * what the engine composed and measured, so an app never picks a color itself and every text stays
 * at WCAG AA. The web apps import it; the Android apps run the same code through the bundle in
 * adapters/android (owner, 30 Nov 2026: "every app we have ever made to be updated with it").
 *
 * Softer text is the engine's own ink drawn at an opacity it measures (TEXT_OPACITIES, adjusted by
 * textFade), written as #RRGGBBAA, so what an app draws is exactly what was measured.
 */
import type { Hex } from "./contrast";
import { ACCENTS, SIGNATURE_GRADIENTS, SIGNATURE_THEMES, WHEEL } from "./presets";
import { SOUL_MARK_STARTER, composeSoulMark, decodeSeeds, encodeSeeds, sanitizeSeeds, type SoulMark, type SoulMarkSeeds } from "./soul-mark";
import { BLOOM_MAX, GRID_MAX, composeNeon, decodeNeon, encodeNeon, type NeonSeeds } from "./neon";
import { NEON_SIGNATURES } from "./neon-presets";
import { composeGlass, decodeGlass, encodeGlass, type GlassSeeds } from "./glass";
import { GLASS_PICTURES, GLASS_SIGNATURES } from "./glass-presets";
import { fitMeaningInks, type MeaningInk } from "./meaning";
import { contrastRatio, mix, nearestLightness } from "./contrast";
import { AA } from "./soul-mark";

export type Family = "solid" | "gradients" | "neon" | "glass";

export interface ThemeChoice {
  family: Family;
  seeds: SoulMarkSeeds | NeonSeeds | GlassSeeds;
}

/** What is behind everything: a color, a fade (top to bottom or a glow from the top), or a picture. */
export interface AppBackground {
  kind: "solid" | "vertical" | "elliptical" | "picture";
  /** solid: one color. vertical / elliptical: two or three. picture: the picture's own colors when it is a fade. */
  colors: Hex[];
  /** Glass: the picture's id (GLASS_PICTURES), "custom" for the person's own. */
  picture?: string;
  /** Glass: whether the picture is a drawn fade (no file needed). */
  pictureIsFade?: boolean;
}

export interface AppPalette {
  family: Family;
  isDark: boolean;
  background: AppBackground;
  /** Cards and sheets (#RRGGBBAA on Glass, where they are see-through). */
  panel: string;
  /** Fields, chips, the selected row. Always solid, as the engine requires for controls. */
  raised: string;
  /** Behind media and scrims. */
  sunken: Hex;
  /** Hairlines and dividers (decoration, not text). */
  hair: string;
  /** Body text. */
  text: Hex;
  /** A step softer (80% ink, as measured). */
  textSoft: string;
  /** Labels, hints, times (60% ink, as measured). */
  muted: string;
  /** Accent-colored words and links. */
  accent: Hex;
  /** Accent lines, outlines and icons. */
  accentAlt: Hex;
  /** Filled buttons. */
  accentFill: Hex;
  /** Text on a filled button. */
  onAccent: Hex;
  green: Hex;
  orange: Hex;
  red: Hex;
  /** Neon only: the glow around panels and the faint grid. */
  neon: { glow: Hex; bloom: number; grid: number; menuGrid: number } | null;
  /**
   * Glass only: the page glass over the picture, the blur (CSS px), the smoke on the picture and the
   * guide lines; and the fills as measured, 0 to 1: the page glass, menus and panels stacked on it,
   * and glass straight over work (both together).
   */
  glass: {
    page: string; blur: number; smoke: string; lines: Hex;
    fill: number; stackedFill: number; overWorkFill: number;
  } | null;
}

export interface ComposedChoice {
  palette: AppPalette;
  /** The theme code to share (SM1 to SM4). */
  code: string;
  /** What the guard moved, in plain words. */
  notes: string[];
  /** With the guard off: what falls short of WCAG AA (measured ratio against the floor it needs). */
  shortfalls: { label: string; ratio: number; floor: number }[];
}

export interface SignatureItem {
  name: string;
  seeds: ThemeChoice["seeds"];
  /** Colors for a small preview swatch. */
  swatch: string[];
}

export interface FamilyEntry {
  family: Family;
  label: string;
  items: SignatureItem[];
}

const solidSeeds = (t: { background: Hex; accent: Hex }): SoulMarkSeeds =>
  sanitizeSeeds({ background: t.background, accent: t.accent, tint: 0.5, character: "soft", guard: true });
const gradientSeeds = (g: (typeof SIGNATURE_GRADIENTS)[number]): SoulMarkSeeds =>
  sanitizeSeeds({
    background: g.colors[0], color2: g.colors[1], ...(g.colors[2] ? { color3: g.colors[2] } : {}),
    shape: g.shape, accent: g.accent, tint: 0.5, character: "soft", guard: true,
  });

/** Every signature, grouped as the Soul Mark layout shows them. */
export function families(): FamilyEntry[] {
  return [
    { family: "solid", label: "Soul Mark: Solid Tones",
      items: SIGNATURE_THEMES.map((t) => ({ name: t.name, seeds: solidSeeds(t), swatch: [t.background, t.accent] })) },
    { family: "gradients", label: "Soul Mark: Gradients",
      items: SIGNATURE_GRADIENTS.map((g) => ({ name: g.name, seeds: gradientSeeds(g), swatch: [...g.colors, g.accent] })) },
    { family: "neon", label: "Soul Mark: Neon",
      items: NEON_SIGNATURES.map(({ name, ...seeds }) => ({ name, seeds, swatch: [seeds.background, seeds.glow] })) },
    { family: "glass", label: "Soul Mark: Glass",
      items: GLASS_SIGNATURES.map(({ name, ...seeds }) => {
        const pic = GLASS_PICTURES.find((p) => p.id === seeds.picture);
        return { name, seeds, swatch: [...(pic && pic.colors ? pic.colors : [seeds.kind === "dark" ? "#2B2E33" : "#F2F5F8"]), seeds.accent] };
      }) },
  ];
}

export const DEFAULT_CHOICE: ThemeChoice = { family: "solid", seeds: solidSeeds(SOUL_MARK_STARTER) };

const hex2 = (a: number) => Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, "0");
/** #RRGGBB plus an alpha, as #RRGGBBAA (#RRGGBB when fully opaque). */
export const withAlpha = (h: Hex, a: number): string => (a >= 0.999 ? h : `${h}${hex2(a)}`.toUpperCase());

/**
 * The meaning ink for a color (red, orange, green), as the engine fitted it to this theme's
 * surfaces: every shade reads at its floor, so the 400 shade is taken on dark themes and the 600
 * on light ones, as the web apps use them.
 */
function meaning(mark: SoulMark, name: "red" | "orange" | "green", fallback: Hex, inks: MeaningInk[] = mark.meaning): Hex {
  const shade = mark.tokens.scheme === "dark" ? 400 : 600;
  const ink = inks.find((m) => m.variable === `--st-${name}-${shade}-rgb`);
  return ink ? ink.used : fallback;
}

/** #RRGGBB or #RRGGBBAA laid over a solid color. */
export function over(color: string, under: Hex): Hex {
  if (color.length === 7) return color as Hex;
  return mix(under, color.slice(0, 7) as Hex, parseInt(color.slice(7, 9), 16) / 255);
}

/** Ink drawn at a declared opacity, as the engine measured it (1 - (1 - o) * textFade). */
const faded = (ink: Hex, opacity: number, textFade: number) => withAlpha(ink, 1 - (1 - opacity) * textFade);

function basePalette(family: Family, mark: SoulMark, textFade = mark.tokens.textFade, ink = mark.tokens.white, fg = mark.tokens.fg): AppPalette {
  const t = mark.tokens;
  const g = mark.gradient;
  return {
    family,
    isDark: t.scheme === "dark",
    background: g ? { kind: g.shape === "elliptical" ? "elliptical" : "vertical", colors: [...g.stops] } : { kind: "solid", colors: [t.bg] },
    panel: t.panel,
    raised: t.controls,
    sunken: t.sunken,
    hair: withAlpha(ink, 0.12),
    text: fg,
    textSoft: faded(ink, 0.8, textFade),
    muted: faded(ink, 0.6, textFade),
    accent: t.accentText,
    accentAlt: t.accentLine,
    accentFill: t.accent,
    onAccent: t.white,
    green: meaning(mark, "green", t.accentText),
    orange: meaning(mark, "orange", t.accentText),
    red: meaning(mark, "red", t.accentText),
    neon: null,
    glass: null,
  };
}

/** Compose a choice into the app palette, its theme code and the guard's notes. */
export function composeChoice(choice: ThemeChoice | null | undefined): ComposedChoice {
  const c = choice && choice.seeds ? choice : DEFAULT_CHOICE;
  if (c.family === "glass") {
    const g = composeGlass(c.seeds as GlassSeeds);
    const p = basePalette("glass", g.mark, g.textFade);
    const pic = GLASS_PICTURES.find((x) => x.id === g.seeds.picture);
    p.background = { kind: "picture", colors: pic && pic.colors ? [...pic.colors] : [], picture: g.seeds.picture, pictureIsFade: !!(pic && pic.kind === "fade") };
    p.panel = withAlpha(g.mark.tokens.panel, g.stackedFill);
    p.glass = {
      page: withAlpha(g.mark.tokens.bg, g.fill), blur: g.blur, smoke: withAlpha("#101214" as Hex, g.smoke), lines: g.lines,
      fill: g.fill, stackedFill: g.stackedFill, overWorkFill: g.overWorkFill,
    };
    // Status colors sit on glass over the picture, not on the solid surfaces the base theme fitted
    // them to: the engine fits them again to the page glass and the panels over the darkest and the
    // lightest picture (guard off: as chosen).
    const onGlass = (["#000000", "#FFFFFF"] as Hex[]).flatMap((behind) => {
      const page = over(p.glass!.page, behind);
      return [page, over(p.panel, page), g.mark.tokens.controls];
    });
    const floor = g.seeds.guard === false ? 0 : AA;
    // Where no shade in the usual band reaches AA on every glass surface (dark glass over a bright
    // picture), the same hue moves further in lightness until it does: readable comes first.
    const worst = (c: Hex) => Math.min(...onGlass.map((x) => contrastRatio(c, x)));
    const inks = fitMeaningInks(onGlass, () => floor).map((m) =>
      m.ratio >= floor ? m : { ...m, used: nearestLightness(m.chosen, (c) => worst(c) >= floor, worst).hex });
    p.green = meaning(g.mark, "green", p.green, inks);
    p.orange = meaning(g.mark, "orange", p.orange, inks);
    p.red = meaning(g.mark, "red", p.red, inks);
    return { palette: p, code: encodeGlass(g.seeds), notes: [...g.mark.notes, ...g.notes].map((n) => n.message), shortfalls: short(g.shortfalls) };
  }
  if (c.family === "neon") {
    const n = composeNeon(c.seeds as NeonSeeds);
    const p = basePalette("neon", n.mark, n.textFade ?? n.mark.tokens.textFade,
      n.text ? n.text.ink : n.mark.tokens.white, n.text ? n.text.fg : n.mark.tokens.fg);
    p.onAccent = n.mark.tokens.white; // labels on filled buttons stay as the base theme made them
    p.neon = { glow: n.glow, bloom: n.bloom * BLOOM_MAX, grid: n.grid * GRID_MAX, menuGrid: n.menuGrid };
    return { palette: p, code: encodeNeon(n.seeds), notes: n.notes.map((x) => x.message), shortfalls: short(n.shortfalls) };
  }
  const mark = composeSoulMark(c.seeds as SoulMarkSeeds);
  const family: Family = mark.gradient ? "gradients" : "solid";
  return { palette: basePalette(family, mark), code: encodeSeeds(mark.seeds), notes: mark.notes.map((x) => x.message), shortfalls: short(mark.shortfalls) };
}

/** A theme code (SM1 to SM4) back into a choice; null if it isn't one. */
export function choiceFromCode(code: string): ThemeChoice | null {
  const s = String(code || "").trim();
  if (/^SM4-/i.test(s)) { const seeds = decodeGlass(s); return seeds ? { family: "glass", seeds } : null; }
  if (/^SM3-/i.test(s)) { const seeds = decodeNeon(s); return seeds ? { family: "neon", seeds } : null; }
  const seeds = decodeSeeds(s);
  if (!seeds) return null;
  return { family: seeds.color2 ? "gradients" : "solid", seeds };
}

/** Shortfalls as plain data (only reported with the guard off; the guard leaves none). */
function short(list: { label: string; ratio: number; floor: number }[]): ComposedChoice["shortfalls"] {
  return list.map(({ label, ratio, floor }) => ({ label, ratio, floor }));
}

/** The pictures Glass can sit over (starters and fades; an app adds the person's own as "custom"). */
export function glassPictures(): { id: string; name: string; kind: "image" | "fade"; colors: string[] }[] {
  return GLASS_PICTURES.map((p) => ({ id: p.id, name: p.name, kind: p.kind, colors: p.colors ? [...p.colors] : [] }));
}

/** The accent rows every Soul Mark picker offers: Classic and the painter's Wheel. */
export function accentRows(): { label: string; colors: { name: string; hex: Hex }[] }[] {
  return [["Classic", ACCENTS], ["Wheel", WHEEL]].map(([label, row]) => ({
    label: label as string,
    colors: (row as [string, Hex][]).map(([name, hex]) => ({ name, hex })),
  }));
}
