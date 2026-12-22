# Soul Mark v2 core

The Soul Mark engine with no framework attached: give it a few colors (a background, an accent,
optionally a gradient), and it composes a whole theme in which every piece of text meets WCAG AA.

- `src/soul-mark.ts`: composes a theme from its seeds, solid or gradient, with the readability
  guard on or off.
- `src/contrast.ts`: contrast and color math.
- `src/meaning.ts`: fits status colors (errors, warnings, badges) to a theme without changing
  their hue. Their source colors are in `data/meaning-colors.json`.
- `src/presets.ts`: the ready-made colors, signature themes and signature gradients.
- `src/packs.ts`: theme packs and releases: the update check and the safe download.
- `src/version.ts`: the engine's version.

## Run the tests

```bash
npm ci
```

```bash
npm test
```

The full readability sweep takes about 10 minutes. CI runs all of it on every pull request.

## Where it is used

Each app carries a copy of this engine, plus its own adapter (settings screen and colors). ArtCraft's
is under `frontend/apps/artcraft-webapp/src/theme/`. Changes are made here first, then copied.

## Updates: theme packs and engine releases

Two kinds of release, both published from main by `.github/workflows/releases.yml`:

| Release            | Holds                                 | Reaches an app                                    |
|--------------------|---------------------------------------|---------------------------------------------------|
| `pack-v<version>`  | Pictures and looks (`packs/`)          | From inside the app: check, ask, download, install |
| `engine-v<version>`| Every file apps copy, with sha256s     | With the app's own update                         |

- **Theme packs:** see [`packs/README.md`](packs/README.md). `src/packs.ts` is the update check and
  safe download for web apps; `adapters/android/kotlin/SoulMarkPacks.kt` for Android.
- **Engine:** the version is set in `src/version.ts` and `package.json`. Copy it into an app, with a
  `SOURCE.md` that links back here, and check a copy:

```bash
node scripts/sync-engine.mjs copy web <app theme folder>
```

```bash
node scripts/sync-engine.mjs check web <app theme folder>
```

  Android: `node scripts/sync-engine.mjs copy android <kotlin folder> <assets/soulmark folder>`.
  `checkForUpdates()` also says when a newer engine is out, so an app can say "Update the app to get it".
- **A released version never changes:** CI fails a pull request that changes a released pack or engine
  without raising its version (`node scripts/releases.mjs guard`).

## Use it from a terminal

```bash
npm run build
```

```bash
node dist/cli.js check "Neon Deep"
```

```bash
node dist/cli.js compose "#0C2F1C" "#10B981" --color2 "#000000" --json
```

```bash
node dist/cli.js export examples/borealis.theme.json --format tokens
```

```bash
node dist/cli.js pack check
```

`node dist/cli.js --help` lists every command. Exit codes: 0 readable or done, 1 falls short,
2 bad input.

## Use it from an AI assistant

`node dist/mcp.js` is an MCP server (stdio) with six read-only tools: `list_signatures`,
`compose_theme`, `check_theme`, `export_theme`, `decode_theme_code` and `describe_pack`. `SKILL.md` teaches an
assistant to use them well. Nothing it does changes an app: people apply themes themselves.

## Theme files

A theme file is a few colors (its seeds), checked by [`schema/theme.schema.json`](schema/theme.schema.json).
Examples are in [`examples/`](examples/); every ready-made look is in
[`data/signatures.json`](data/signatures.json). Agent tests are in [`evals/`](evals/).
Building on it: [`AGENTS.md`](AGENTS.md). Changes: [`CHANGELOG.md`](CHANGELOG.md).
