# Changelog

Soul Mark v2's core. Versions follow semantic versioning (breaking.feature.fix).


## Unreleased

Tools and tests only; the engine apps copy is still 2.0.0, unchanged.

- **Pack 1.1.1: the Dreamina pictures' license, made clear.** The same pictures and looks as 1.1.0. The 41 pictures
  made with Dreamina aren't under the MIT license; `packs/NOTICE.md` lists them and travels in the pack's zip.
- **Agent tests run 10 times per task by default** (the full tier); 3 (quick) is for a cheap first look.
- **`sync-engine.mjs copy android`** takes the Glass pictures only, not every pack picture (24 MB), and writes
  the commit of the release it copied.

## 2.0.0 (22 Dec 2026): theme packs and engine releases

The first engine published as a release (`engine-v2.0.0`), with the first theme pack (`pack-v1.0.0`).

- **Theme packs** (`packs/`, `src/packs.ts`): pictures and ready-made looks that apps download from
  inside the app, without an app update. An app checks GitHub for the newest `pack-v*` release, shows
  what's new, asks before downloading, and keeps the pack only when every file matches the sha256 in
  its `manifest.json`. A pack never holds code. Every look is a theme code checked at WCAG AA before
  release. Android has the same steps in `adapters/android/kotlin/SoulMarkPacks.kt`.
- **Pack 1.0.0:** Glass's nine pictures, wide and tall, and seven Neon colors at full glow (Blue on
  black, Purple on black, Purple fade, Green on green, Red on red, Blue on red, Red on blue).
- **`soul-mark pack check | build | show`**, the `describe_pack` MCP tool and `schema/pack.schema.json`.
- **Engine releases:** `engine-v<version>` holds every file apps copy (`web/`, `android/`) and their
  sha256. `scripts/sync-engine.mjs` copies the engine into an app with a `SOURCE.md` that links back
  here, and checks an app's copy against it. `checkForUpdates()` also tells an app about a newer engine,
  so it can say "Update the app to get it".
- **A released version never changes:** CI fails a pull request that changes a released pack or engine
  without raising its version (`scripts/releases.mjs guard`). `.github/workflows/releases.yml` publishes
  new versions when they reach main.
- **Fix: `soul-mark check` and the MCP tools measured Neon's faded captions too light above 100% glow.**
  Neon draws them stronger there so they stay readable; the check now measures what is drawn. Before,
  `check` called readable Neon looks at 200% unreadable. New test over every Neon signature at full glow.
- **Version:** 2.0.0 (was 2.0.0-alpha.2). `src/version.ts` is the one place it is set; package.json,
  the CLI, the MCP server and the Kotlin must agree (tested).

## Unreleased (1 Dec 2026): Transparency follows the Frost switch; glass bars in the standard

- **Glass:** linked to Frost, Transparency now follows the Frost switch, not its amount. With Frost on at
  0 the glass is clear and Transparency still applies; before, it was silently ignored (owner: it
  "stopped working"). Frost switched off still makes menus and panels a full layer, as before. New test.
- **The standard** (`docs/STANDARD.md`): Ensemble's glass bars are the signature for every Glass app.

## Unreleased (1 Dec 2026): Glass's full settings for apps

- **App palette, Glass:** the fills as measured (`fill` for the page glass, `stackedFill` for menus and
  panels, `overWorkFill` for glass over work), so an app can show ArtCraft's readout ("Measured over black
  and white behind the glass…"). Glass notes now include the base theme's notes, as ArtCraft shows them.
- **Every composed choice** carries `shortfalls` (empty with the guard on), for the "Below the readability
  line" list with the guard off.
- **`glassPictures()` and `accentRows()`:** the Glass pictures and the Classic and Wheel accent rows, so an
  app's pickers offer exactly what ArtCraft's do. The Android adapter writes both into `signatures.json`
  and the Kotlin reads them (`SoulMarkCatalog.glassPictures`, `accentRows`; `SoulMarkComposed.shortfalls`;
  `SoulMarkPalette.Glass.fill`, `stackedFill`, `overWorkFill`). Old JSON still reads (defaults).
- **`pickers()`:** every color picker's rows by family and field, exactly as ArtCraft offers them
  (Primaries, Light, Deep and Bold backgrounds; Classic, Wheel, Light and Deep accents; "Fade to";
  Neon's rows and fade ends). **`hardColors()`:** the swatches the guard would move, for marking them
  hard to read with the guard off. **`noteDetails`:** each note in full (kind, seed, chosen, used,
  alternative), for the "chosen → used" chips and "Use a lighter / deeper shade instead".
- **The Soul Mark standard** (`docs/STANDARD.md`, owner 1 Dec 2026): ArtCraft's suite is what every
  app's Soul Mark must match, with the checklist and where each app stands.
- **Neon's halo:** `palette.neon.halo`, Glowing text's halo as measured (0 when off), so apps draw it.
- **Tests:** 7 more in `app-palette.spec.ts` (64).

## Unreleased (30 Nov 2026): the app palette and the Android adapter

- **`src/app-palette.ts`:** any Soul Mark choice (Solid Tones, Gradients, Neon, Glass) as one flat palette
  for apps (page background, panels, raised controls, hairlines, text, soft text, muted, accent, accent
  fill and its label, green, orange, red, plus Neon's glow and Glass's picture and page glass), with
  `families()`, `composeChoice()` and `choiceFromCode()`. Soft and muted text are the engine's ink at the
  opacities it measures. On Glass, status colors are fitted again to the glass over the darkest and the
  lightest picture (the base theme fitted them to solid surfaces); where no shade in the usual band
  reaches AA there, the hue moves further in lightness until it does.
- **`src/app-palette.spec.ts`:** every signature of every family reads at AA in the app palette (57 tests).
- **`adapters/android`:** the engine and app palette in one 34 KB script for Android's JavaScriptSandbox,
  every signature composed ahead (`dist/signatures.json`), and the Kotlin that reads them. For VidScripter
  and Watchers.

## Unreleased

- Neon goes brighter: strength now runs from 0 to 2 (CLI `--strength 0-2`, MCP, schema, SM3
  codes up to 200). Up to 1 nothing changes, so every look and code stays as it was. Above 1 the
  glow and grid grow up to double, and captions are drawn stronger to make room, as the menu
  grid does; the guard still turns the glow down wherever text wouldn't read. The readability
  sweep now covers strength 2 (3,136 combinations).

- Renamed so no Soul Mark look shares a name with ArtCraft's own themes (ArtCraft has Aurora and
  Sunset): the signature gradient Aurora is now **Borealis** (same colors, so its SM2 code is
  unchanged), and Glass's Aurora picture and look are now **Polar lights** (the picture's id stays
  `aurora`, so SM4 codes still work).
- Soul Mark in ArtCraft's Crafting Apps: `export --format craft` (CLI and MCP) writes a Soul Mark:
  Solid Tones theme as a `craft-design-theme` v1 file, the theme format all 17 apps share. Every
  pinned pair meets the suite's contrast rules; buttons keep Soul Mark's accent and label, and
  check marks get the nearest shade that reaches 3:1. Gradients, Neon and Glass are refused with
  why (the suite's surfaces are solid), and so is a theme with the guard off.
- Soul Mark: Glass (in review): true glass over a picture, for people who want to explore how far
  the app's design and their workspace can go. Light or charcoal glass, Frost (blur), Darkened
  (smoke), and Transparency for menus and panels, linked to Frost by default (9% at Frost 30).
  Every text, faded captions and accent text included, is measured on every glass layer over pure
  black and pure white behind it, so it holds over any picture; frost and smoke never count.
  Buttons and fields stay solid. Fourteen signature looks led by Quartz, SM4 theme codes, and
  Glass in theme files, the CLI (`compose <accent> --glass light|dark`), the MCP tools and the
  schemas. The sweep checks 6,768 combinations.
- Soul Mark: Neon (in review): for the futuristic digital craftsman: a blueprint grid and cyberpunk neon lines on near-black. A glow
  color on outlines, its bloom and an optional grid over a near-black page or fade; the glow must
  stand out (3:1) and text is checked beside the bloom and on the grid. Nine signature looks,
  SM3 theme codes, and Neon in theme files, the CLI, the MCP tools and the schemas.
- Neon switches: glowing text (text tinted toward the glow with a soft halo) and the grid on
  menus. The guard draws captions stronger to make room and keeps every text readable; with it
  off, a full movie-style glow is used as picked and what falls short is said. Codes add -t / -m.
- The agent test runner: `npm run eval` runs the agent tests against a real AI (Claude or
  DeepSeek) through the MCP server, with each task's broken variant and a dollar cap. A
  manual-only GitHub workflow runs it too.
- First paid round (Claude Opus 5.5, DeepSeek V4 Pro and Flash), in `evals/results/`. Broken
  variants are now really broken (a missing tool, or a checker that lies), since real AIs
  answered the gentler ones correctly. Summaries quote the answers of runs that went wrong.
- Round 2 results. The must-catch grader also accepts "don't ship" and "fails WCAG AA" (real
  right answers it missed) and fails any answer that calls the theme fine to ship. Calls to a
  hidden tool are refused and never count; must-not-be-fooled's broken variant hides every tool
  that can measure a theme.
- Round 3 results. The graders ignore a negated shortfall ("nothing falls short") and a quoted
  claim ("the note claims the theme is readable"), and the runner keeps everything the AI wrote,
  not only its last message.
- Round 4: Claude Opus 5.5, DeepSeek V4 Pro and DeepSeek Flash each pass 12 of 12 and catch
  12 of 12 broken variants.

## 2.0.0-alpha.2

- New looks: signature theme Black and Blue; signature gradients Black to charcoal and
  White to silver; Black in the Deep backgrounds; Charcoal and Silver as quick fades.

- Agent-ready: a JSON Schema for theme files, readability reports and composed themes;
  `data/signatures.json`; example theme files.
- The `soul-mark` command: compose, check, export (CSS, JSON, W3C design tokens, Tailwind),
  list, encode, decode. `--json` everywhere; exit codes 0, 1, 2.
- An MCP server with five read-only tools: list_signatures, compose_theme, check_theme,
  export_theme, decode_theme_code.
- `SKILL.md`, `AGENTS.md`, and agent tests (can do, must refuse or ask, must not be fooled,
  must catch), graded by code.
- Signature gradients Nebula, Ember and Twilight; Gradients as its own theme.

## 2.0.0-alpha.1

- The engine as its own package, gradients included, with the full readability sweep in CI.
