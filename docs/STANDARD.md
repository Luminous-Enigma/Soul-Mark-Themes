# The Soul Mark standard

**Owner's rule (Luminous, 1 Dec 2026):** the Soul Mark suite built for ArtCraft is **the standard**
for Soul Mark. Until the owner sets a new precedent, every app's Soul Mark (a first install or any
update) offers the same settings and abilities as ArtCraft's, in the same order and words. It is
the most advanced Soul Mark there is.

**Update (Luminous, 5 Dec 2026):** Ensemble Editor's version is now the standard ("we made
Ensemble's version of Soul Mark the standard"). Its screen is `src/screens/Theme.jsx` in
Ensemble-Editor. The checklist below still describes ArtCraft's set and is to be redone from
Ensemble's.

The reference is ArtCraft's Appearance settings (`AppearanceSection.tsx` and `theme/`, the
`soul-mark-gradients` branch of the ArtCraft contribution). Its theme engine files are the same
files as `soul-mark/v2/src` here (checked 1 Dec 2026: `soul-mark.ts`, `neon.ts`, `glass.ts`,
`presets.ts`, `glass-presets.ts`, `contrast.ts` identical; `meaning.ts` differs only in where it
reads the status colors from).

An app may change only what its platform forces, and says so in its own docs:

- Words that name an ArtCraft feature become the app's own ("Buttons like Generate" becomes that
  app's main button, or just "Buttons").
- Glass's **3D lines** color whatever guide lines the app has. An app with no guide lines leaves the
  **Lines** control out (owner, 2 Dec 2026: a setting that does nothing doesn't belong); a pasted
  code's Lines value still travels unchanged. Hairlines everywhere are the engine's thin ink at 12% (`palette.hair`), as
  Ensemble's (owner, 2 Dec 2026: "See how crisp it is thanks to those thin accent lines").
- **Grid on menus** applies where the app has menus or dialogs over the page.

Everything else is required. Missing a part is a gap, not a choice: list it under "Where each app
stands" below and close it.

## What apps get from the engine

Apps never pick a color themselves. Everything comes from `src/app-palette.ts` (web apps copy the
engine; Android apps use `adapters/android`):

| Need                                | From the engine                                          |
|-------------------------------------|----------------------------------------------------------|
| The four families and signatures    | `families()` (Android: `signatures.json`)                |
| The palette, theme code, notes      | `composeChoice()`: `palette`, `code`, `notes`            |
| Notes in full (chips, alternative)  | `composeChoice().noteDetails`                            |
| Shortfalls with the guard off       | `composeChoice().shortfalls`                             |
| Glass's measured readout            | `palette.glass.fill`, `stackedFill`, `overWorkFill`      |
| Glass's pictures                    | `glassPictures()`                                        |
| Every color picker's rows           | `pickers()`, by family and field                         |
| Hard-to-read marks, guard off       | `hardColors(choice, field, colors)`                      |
| A pasted code                       | `choiceFromCode()`                                       |

## The checklist

Tick every line for every family before calling an app's Soul Mark done.

### All families

- [ ] Theme chooser: the app's own look plus **Soul Mark: Solid Tones**, **Gradients**, **Neon** and
      **Glass**, each with its subtitle (Solid colors, Flowing colors, Glowing lines, See-through
      glass). "Applies instantly, to every screen."
- [ ] Signature looks first, then "Mark it with your own taste" with its one-line hint.
- [ ] **Readability guard** switch, with the on and off wording.
- [ ] Every color picker shows its rows from `pickers()` with their labels, accepts a hex, and with
      the guard off marks the hard-to-read swatches (Solid Tones and Gradients).
- [ ] **Below the readability line** with the guard off (or "Nothing falls short").
- [ ] **Readability** notes: each note with its icon by kind, "chosen → used" chips, and for a moved
      background "Use a lighter / deeper shade instead". Guard off: "With the guard on" and what it
      would change. No notes: "Every color is used exactly as you chose it."
- [ ] **Theme code**: shown, Copy (with "Copied"), paste SM1 to SM4 and **Use code**, which opens the
      code's own family; "Not a Soul Mark code" for anything else.
- [ ] **Start again from …** for the family.
- [ ] **Theme pack** (22 Dec 2026): the pack in use ("Theme pack 1.0.0" or "Built in"), **Check for
      updates**, what's new and its size, and download only when the person says yes; every file checked
      against its sha256, all or nothing. New pictures join Glass's picker, new looks the signatures.
      "Update the app to get these" for looks that need a newer engine. A link to Soul Mark Themes.
- [ ] **About Soul Mark: <family>** at the very bottom, in ArtCraft's words.
- [ ] Saved on the device and painted at once on the next start; every screen refreshes by itself
      when the theme changes.

### Solid Tones

- [ ] Signature themes; Background (Primaries, Light, Deep; Bold with the guard off); Accent
      (Classic, Wheel, Light, Deep); **Panel tint** (Subtle to Bold); **Text tone** (the
      characters); Start again from the starter colors.

### Gradients

- [ ] Signature gradients, each drawn as its gradient; Color 1; **Shape** (Top to bottom, Elliptical
      glow, each with a small preview); **Color 2** ("Fade to …" one-taps, then the background rows;
      never color 1); **Add a third color** / **Color 3** / **Remove color 3**; Accent; Panel tint;
      Text tone; Start again from Neon Deep.

### Neon

- [ ] Signature looks; Background (Neon, Deep, Fade tops); **Fade** (None, Void, Deep, Glass);
      **Glow** (Neon, Wheel); Accent (Neon, Classic); **Glow strength** (A line to Bright); **Grid**;
      **Grid on menus** (only with the grid on); **Glowing text** (its guard on and off wording);
      Neon's notes and the base notes; Start again from the starter glow.
- [ ] The glow is drawn: around panels, menus and buttons, the grid behind the page (and on menus
      when chosen), glowing text when chosen.

### Glass

- [ ] Signature looks, each with its picture; Glass (Light, Dark); **Picture** (every starter and
      fade with a thumbnail, **Upload your own**, then **Yours**); Accent (Classic, Wheel); **Frost**
      on/off and 0 to 100; **Transparency**; **Link Transparency to Frost**; **Darkened** on/off and
      0 to 100; **Lines** (dark only on light glass; only where the app has guide lines);
      Transparency greyed out while linked with Frost off; the measured readout (under Details); Glass notes; Start again
      from Quartz.
- [ ] Drawn for real: the picture behind every screen, Frost blurring it, Darkened's smoke, the page
      glass, panels at the stacked fill.
- [ ] **Nothing that does nothing** (owner, 2 Dec 2026): an app's own older settings that Soul Mark
      covers (bubble opacity, a see-through bar switch, an old background photo) are hidden while a
      Soul Mark family is in use.
- [ ] **Crisp lines** (owner, 2 Dec 2026, from Ensemble): 1 px hairlines at the engine's 12% ink;
      panels and cards without an outline (Neon keeps its glow line); the selected tab bold in the
      accent on an accent pill at 22%, the other tabs in the text color.
- [ ] **Glass bars, the signature** (owner, 1 Dec 2026, from Ensemble, whose Glass "actually works
      properly"): the top bar and the tab bar float over the page; content scrolls underneath and shows
      through each bar, blurred. A bar is panel glass at the panels' own fill (`stackedFill`, what
      Transparency sets), blurred by Frost (the top bar always at least a light frost, 14 px), exactly
      as Ensemble's CSS draws it. Lists leave room at their end so nothing stays hidden under the tab
      bar. At high Transparency with little Frost, labels on a bar sit on thin glass over whatever
      scrolls by, which the engine doesn't measure; that's Ensemble's look, kept on purpose.

## Where each app stands

Checked against the list above. Update this whenever an app's Soul Mark changes.

| App                  | Solid Tones | Gradients | Neon     | Glass    | Checked    | Notes                                  |
|----------------------|-------------|-----------|----------|----------|------------|----------------------------------------|
| ArtCraft             | standard    | standard  | standard | standard | 1 Dec 2026 | The reference                          |
| Ensemble Editor      | to audit    | to audit  | to audit | close    | 1 Dec 2026 | Glass matched ArtCraft's set on 30 Nov |
| VidScripter          | standard    | standard  | standard | standard | 2 Dec 2026 | 0.34.0, crisp lines; no color wheel    |
| Wisdom Collections   | standard    | standard  | standard | standard | 2 Dec 2026 | Crisp hairlines merged                 |
| Watchers             | standard    | standard  | standard | standard | 2 Dec 2026 | Crisp hairlines: Watchers #6, in CI    |
| Emulation Controller | Ensemble    | Ensemble  | Ensemble | Ensemble | 5 Dec 2026 | 0.2.0: Ensemble's screen; see gaps     |

### Known gaps

- **VidScripter (0.34.0):** everything on the list except ArtCraft's system color wheel beside the hex
  box (Android has none built in). Grid on menus is drawn on the bottom bar.
- **Wisdom Collections:** everything on the list. Grid on menus runs through the tab bar.
- **Watchers:** everything on the list. It has no color wheel beside the hex box, and no menu bars, so Grid on
  menus runs inside the floating watcher panels; floating watchers keep the glass
  colors only, with no picture behind them.
- **Emulation Controller (0.2.0):** Settings > Theme is Ensemble's screen in Compose, in its words, on
  Home and in the game's menu. Against the ArtCraft list above it lacks what Ensemble's screen also
  leaves out: hard-to-read marks and "Below the readability line" with the guard off, note chips and
  "Use a lighter / deeper shade", Copy on the theme code, "Start again from …", the per-family About,
  Glass's Details readout, and Glass bars (it has no top or tab bar). The on-screen game controls keep
  their own look.
- **Ensemble Editor:** audit Solid Tones, Gradients and Neon line by line.
