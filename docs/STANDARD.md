# The Soul Mark standard

**Owner's rule (Luminous, 26 Dec 2026):** the **latest published Soul Mark is the standard**, for every
app, until the owner sets a new precedent. An app meets it when it:

1. **Runs the newest released engine** (`engine-v*` on the
   [Releases](https://github.com/Luminous-Enigma/Soul-Mark-Themes/releases) page; 2.0.0 today).
2. **Downloads theme packs by itself**, from inside the app, when the person says yes.
3. **Offers everything on the checklist below**, in the same order and words.

A theme pack brings pictures and looks with no app update. The engine is code, so it only arrives with an
app update; the app says when a newer one is out.

**Before this:** ArtCraft's suite was the standard from 1 Dec 2026, and Ensemble Editor's from 5 Dec 2026.
Ensemble is folded into the published version now ("Ensemble should simply be folded in to the latest
version of Soul Mark"). What the owner liked in both is kept in the checklist: ArtCraft's settings and
words, and Ensemble's crisp lines and glass bars.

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
      Transparency sets), blurred by Frost (the top bar always at least a light frost, 14 px). Lists leave
      room at their end so nothing stays hidden under the tab bar.
- [ ] **The tab bar is never fully clear by itself** (owner, 26 Dec 2026: "It follows all the way... til it can't
      due to readability... only way to get full is the switch after that"): it matches Frost and Transparency
      exactly while its names read over the page's words, 4.5 to 1 over a mid-gray picture and 3 to 1 over pure
      black and pure white, and stops there, with more blur first and then more tint. **Fully clear bottom bar**,
      in Glass's settings and off by default, takes its glass away. It's the app's own setting, so theme codes
      don't change. It's measured on words, so a very bright picture under a very clear bar can still make a name
      faint. Kotlin and JavaScript apps carry the same rule with the same numbers (`GlassBars.kt`, `glassBar.js`).

## Where each app stands

Update this whenever an app's Soul Mark changes. A pull request isn't in people's hands until it's merged
and the app is updated; change its row then.

| App                 | Engine | Theme packs | Checklist  | Where it is (26 Dec 2026) |
|---------------------|--------|-------------|------------|---------------------------|
| Browser Gaming Pad  | 2.0.0  | yes         | see gaps   | Released, 0.18.0          |
| Ensemble Editor     | 2.0.0  | yes         | all        | Merged, 0.8.0; 0.8.1 next |
| VidScripter         | 2.0.0  | yes         | all it can | Released, 0.38.2          |
| Watchers            | 2.0.0  | yes         | all it can | Merged 26 Dec 2026        |
| Wisdom Collections  | 2.0.0  | yes         | all        | Merged 26 Dec 2026        |
| ArtCraft (the fork) | 2.0.0  | yes         | all        | The fork's pull request 7 |
| Hurricane Mesh      | none   | no          | no         | Not on this engine yet    |

"All" means every line was checked on its screen; "all it can" leaves out only what its platform has no place for
(under Known gaps). The owner's private apps are tracked in the owner's private notes, not here.

### Known gaps

- **Ensemble Editor:** the tab bar that stops where its names read is in 0.8.1, still a pull request.
- **Browser Gaming Pad (0.18.0):**
  - With the guard off: no hard-to-read marks on the colors, and no "Below the readability line".
  - Readability notes: no "chosen → used" chips, no "Use a lighter / deeper shade instead", and no "Every
    color is used exactly as you chose it".
  - No Copy button on the theme code, and no "Not a Soul Mark code" in those words.
  - No "Start again from …", and one About for all of Soul Mark, not one per family.
  - Glass: no Details readout. It has no top or tab bar, so no glass bars either.
  - Glow strength stops at 100%; the engine and the pack go to 200%.
  - Its on-screen game controls keep their own look, on purpose.
- **VidScripter:** no system color wheel beside the hex box (Android has none built in). Grid on menus is
  drawn on the bottom bar.
- **Watchers:** no color wheel beside the hex box, and no menu bars, so Grid on menus runs inside the floating
  watcher panels; those keep the glass colors only, with no picture behind them.
- **Hurricane Mesh:** an older single-file Soul Mark, not this engine. Moving it is a bigger job than an update.
