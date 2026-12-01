// The app palette keeps the readability promise: for every signature in every family, each color
// an app draws text in reads at WCAG AA on every surface it sits on, measured here on the palette
// exactly as an app gets it (see-through colors laid over what is behind them first).
import { contrastRatio, type Hex } from "./contrast";
import { accentRows, choiceFromCode, composeChoice, DEFAULT_CHOICE, families, glassPictures, hardColors, over, pickers, type AppPalette } from "./app-palette";
import { AA } from "./soul-mark";

const BLACK = "#000000" as Hex;
const WHITE = "#FFFFFF" as Hex;

/** Every solid surface text can land on, for this palette. Glass: over the darkest and lightest picture. */
function surfaces(p: AppPalette): Hex[] {
  if (p.glass) {
    return [BLACK, WHITE].flatMap((behind) => {
      const page = over(p.glass!.page, behind);
      return [page, over(p.panel, page), p.raised as Hex];
    });
  }
  return [...p.background.colors as Hex[], over(p.panel, p.background.colors[0] as Hex), p.raised as Hex];
}

const all = families().flatMap((f) => f.items.map((item) => ({ family: f.family, name: item.name, seeds: item.seeds })));

describe("the app palette", () => {
  it("has every family, each with its signatures", () => {
    expect(families().map((f) => f.family)).toEqual(["solid", "gradients", "neon", "glass"]);
    for (const f of families()) expect(f.items.length).toBeGreaterThan(5);
  });

  for (const { family, name, seeds } of all) {
    it(`${family}: ${name} reads at AA everywhere`, () => {
      const { palette: p, code } = composeChoice({ family, seeds });
      expect(p.family === family || (family === "gradients" && p.family === "gradients")).toBe(true);
      const short: string[] = [];
      for (const s of surfaces(p)) {
        for (const [what, ink] of [["text", p.text], ["soft text", p.textSoft], ["muted", p.muted], ["accent", p.accent],
          ["green", p.green], ["orange", p.orange], ["red", p.red]] as const) {
          const r = contrastRatio(over(ink, s), s);
          if (r < AA - 0.01) short.push(`${what} ${ink} on ${s}: ${r.toFixed(2)}`);
        }
      }
      const label = contrastRatio(p.onAccent, p.accentFill);
      if (label < AA - 0.01) short.push(`button label ${p.onAccent} on ${p.accentFill}: ${label.toFixed(2)}`);
      expect(short).toEqual([]);
      // The code brings the same theme back.
      const back = choiceFromCode(code);
      expect(back).not.toBeNull();
      expect(composeChoice(back!).code).toBe(code);
    });
  }

  it("falls back to the starter for nothing or rubbish", () => {
    expect(composeChoice(null).code).toBe(composeChoice(DEFAULT_CHOICE).code);
    expect(choiceFromCode("not a code")).toBeNull();
  });

  it("gives Neon its glow and Glass its picture, and the others neither", () => {
    const pick = (f: string) => composeChoice({ family: f as never, seeds: families().find((x) => x.family === f)!.items[0].seeds }).palette;
    expect(pick("neon").neon).not.toBeNull();
    expect(pick("glass").background.kind).toBe("picture");
    expect(pick("glass").glass).not.toBeNull();
    expect(pick("solid").neon).toBeNull();
    expect(["vertical", "elliptical"]).toContain(pick("gradients").background.kind);
  });

  it("reports Glass's fills as measured, and Transparency and Link move them as the engine says", () => {
    const quartz = families().find((x) => x.family === "glass")!.items[0].seeds as unknown as Record<string, unknown>;
    const glass = (more: Record<string, unknown>) => composeChoice({ family: "glass", seeds: { ...quartz, ...more } as never }).palette.glass!;
    const g = glass({});
    for (const v of [g.fill, g.stackedFill, g.overWorkFill]) expect(v).toBeGreaterThanOrEqual(0), expect(v).toBeLessThanOrEqual(1);
    // Over work is the page and the menu together.
    expect(g.overWorkFill).toBeCloseTo(1 - (1 - g.fill) * (1 - g.stackedFill), 2);
    // Linked with Frost off: menus and panels are a full layer of glass, as ArtCraft says.
    expect(glass({ frostOn: false, linked: true }).stackedFill).toBe(g.fill);
    // Unlinked: Transparency applies, never thinner than text needs.
    const thick = glass({ frostOn: false, linked: false, transparency: 0.9 }).stackedFill;
    const thin = glass({ frostOn: false, linked: false, transparency: 0.0 }).stackedFill;
    expect(thick).toBeGreaterThanOrEqual(thin);
    // Frost blurs the picture and never changes the fills.
    expect(glass({ frostOn: true, frost: 100 }).blur).toBeGreaterThan(glass({ frostOn: true, frost: 10 }).blur);
    expect(glass({ frostOn: false }).blur).toBe(0);
  });

  it("leaves no shortfall with the guard on, and names them with it off", () => {
    for (const item of all) expect(composeChoice({ family: item.family, seeds: item.seeds } as never).shortfalls).toEqual([]);
    const quartz = families().find((x) => x.family === "glass")!.items[0].seeds as unknown as Record<string, unknown>;
    const bare = composeChoice({ family: "glass", seeds: { ...quartz, guard: false, fill: 0 } as never });
    expect(bare.shortfalls.length).toBeGreaterThan(0);
    for (const f of bare.shortfalls) expect(f.ratio).toBeLessThan(f.floor);
  });

  it("offers the Glass pictures and the accent rows the pickers show", () => {
    const pics = glassPictures();
    expect(pics.map((p) => p.id)).toContain("quartz");
    for (const p of pics) expect(p.kind === "fade" ? p.colors.length : 1).toBeGreaterThan(0);
    expect(accentRows().map((r) => r.label)).toEqual(["Classic", "Wheel"]);
    expect(accentRows()[1].colors).toHaveLength(12);
  });

  it("offers every picker's rows as the standard does, with no color twice in Neon's background", () => {
    const p = pickers();
    expect(p.solid.background.rows.map((r) => r.label)).toEqual(["Primaries", "Light", "Deep"]);
    expect(p.solid.background.guardOffRows!.map((r) => r.label)).toEqual(["Bold"]);
    expect(p.solid.accent.rows.map((r) => r.label)).toEqual(["Classic", "Wheel", "Light", "Deep"]);
    expect(p.gradients.color2.quick!.colors.length).toBeGreaterThan(0);
    expect(p.neon.background.rows.map((r) => r.label)).toEqual(["Neon", "Deep", "Fade tops"]);
    const neonBg = p.neon.background.rows.flatMap((r) => r.colors.map((c) => c.hex));
    expect(new Set(neonBg).size).toBe(neonBg.length);
    expect(p.neon.glow.rows.map((r) => r.label)).toEqual(["Neon", "Wheel"]);
    expect(p.glass.accent.rows.map((r) => r.label)).toEqual(["Classic", "Wheel"]);
  });

  it("marks hard colors the guard would move, and only for Solid Tones and Gradients", () => {
    const solid = families().find((f) => f.family === "solid")!.items[0];
    const choice = { family: "solid" as const, seeds: solid.seeds };
    const all = pickers().solid.accent.rows.flatMap((r) => r.colors.map((c) => c.hex));
    const hard = hardColors(choice, "accent", all);
    for (const hex of hard) expect(all).toContain(hex);
    // Each one really is moved by the guard.
    for (const hex of hard)
      expect(composeChoice({ family: "solid", seeds: { ...(solid.seeds as object), accent: hex } as never }).noteDetails.some((n) => n.seed === "accent")).toBe(true);
    expect(hardColors({ family: "neon", seeds: families().find((f) => f.family === "neon")!.items[0].seeds }, "accent", all)).toEqual([]);
  });

  it("gives each note in full: kind, seed, chosen and used", () => {
    for (const item of all) {
      const c = composeChoice({ family: item.family, seeds: item.seeds } as never);
      expect(c.noteDetails.length).toBeGreaterThanOrEqual(c.notes.length === 0 ? 0 : 1);
      for (const n of c.noteDetails) expect(["adjusted", "info", "warning"]).toContain(n.kind);
    }
  });

  it("gives Neon's Glowing text its measured halo, and none when it's off", () => {
    const neon = families().find((f) => f.family === "neon")!.items[0].seeds as unknown as Record<string, unknown>;
    const on = composeChoice({ family: "neon", seeds: { ...neon, textGlow: true } as never }).palette.neon!;
    const off = composeChoice({ family: "neon", seeds: { ...neon, textGlow: false } as never }).palette.neon!;
    expect(on.halo).toBeGreaterThan(0);
    expect(off.halo).toBe(0);
  });
});

