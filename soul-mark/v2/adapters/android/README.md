# Soul Mark: Android adapter

The exact Soul Mark engine for Android apps written in Kotlin (Compose or Views). It closes the roadmap's
"Android/Compose adapter" item. Built for VidScripter and Watchers, 30 Nov 2026.

## What's in it

| File                         | What it is                                                                                |
|------------------------------|-------------------------------------------------------------------------------------------|
| `../../src/app-palette.ts`   | The app palette: any choice (Solid Tones, Gradients, Neon, Glass) as one flat set of colors |
| `entry.ts`, `build.mjs`      | Bundle the engine and the app palette into one script; compose every signature            |
| `dist/soul-mark-engine.js`   | The engine, 34 KB. The app runs it on the phone (JavaScriptSandbox)                        |
| `dist/signatures.json`       | Every signature, already composed (the app paints at once, even without the sandbox), plus the Glass pictures and accent rows |
| `kotlin/SoulMarkPalette.kt`  | The palette and composed result, read from the engine's JSON (colors as ARGB longs)        |
| `kotlin/SoulMarkCatalog.kt`  | The signatures, from assets                                                               |
| `kotlin/SoulMarkEngine.kt`   | Runs the engine for "Mark it with your own taste" and theme codes                          |
| `kotlin/SoulMarkPacks.kt`    | Theme packs: checks for a new release, downloads it, checks every sha256, installs it      |

Every text in the palette is measured at WCAG AA for every signature (`src/app-palette.spec.ts`), see-through
colors laid over what is behind them first. On Glass that means over the darkest and the lightest picture; status
colors there are fitted again to the glass itself.

## Using it in an app

1. From `soul-mark/v2`: `node adapters/android/build.mjs`.
2. Copy `dist/soul-mark-engine.js` and `dist/signatures.json` to the app's `src/main/assets/soulmark/`, and
   `kotlin/*.kt` to `src/main/java/com/luminousenigma/soulmark/`
   (`node scripts/sync-engine.mjs copy android <kotlin folder> <assets/soulmark folder>` does both and
   writes SOURCE.md). Glass's pictures (portrait, 1440x3200) go to
   `src/main/assets/soulmark/glass/<id>.jpg`. Copy unchanged and record the commit; never edit them in the app.
3. Dependencies: `androidx.javascriptengine:javascriptengine:1.0.0` and
   `androidx.concurrent:concurrent-futures-ktx:1.2.0` (plus coroutines). For JVM unit tests, `org.json:json`.
4. Keep the choice as JSON (`{"family": …, "seeds": {…}}`). Paint from `SoulMarkCatalog` when it is a signature,
   otherwise from `SoulMarkEngine.compose`. Map the palette onto the app's own theme; draw the background
   (`background.kind`: solid, vertical, elliptical, picture), Neon's glow and grid, and Glass's page glass.

## Theme packs

`SoulMarkPacks` needs the INTERNET permission. Offer "Check for updates" on the Theme screen, show the
release notes and size, and call `install` only when the person says yes. `installed(context)?.picture(id,
tall)` gives a pack picture's file; fall back to the built-in pictures when it is null. See
[`../../packs/README.md`](../../packs/README.md).
