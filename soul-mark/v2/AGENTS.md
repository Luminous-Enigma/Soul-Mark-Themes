# Notes for AI agents working on Soul Mark v2

This package is the Soul Mark engine plus its agent-ready surface. It follows
[Cornerstone](https://github.com/Luminous-Enigma/Cornerstone): data files with a schema, a CLI,
CI checks, an MCP server, a skill and agent tests.

## Layout

| Path                   | What it is                                                                    |
|------------------------|-------------------------------------------------------------------------------|
| `src/soul-mark.ts`     | The engine: composes a theme from its seeds, with the readability guard       |
| `src/contrast.ts`      | Contrast and color math                                                       |
| `src/meaning.ts`       | Status colors, fitted without changing hue                                    |
| `src/presets.ts`       | Every ready-made color, signature theme and signature gradient (the source)   |
| `src/neon.ts`          | Soul Mark: Neon: the glow, bloom and grid, checked; built on the engine       |
| `src/neon-presets.ts`  | Neon's glows, near-black pages, fades and signature looks                     |
| `src/glass.ts`         | Soul Mark: Glass: see-through layers, frost and smoke, checked; on the engine |
| `src/glass-presets.ts` | Glass's pictures, fades and signature looks                                   |
| `src/craft.ts`         | Solid Tones as a theme file for ArtCraft's Crafting Apps (`--format craft`)   |
| `src/packs.ts`         | Theme packs and releases: update check and safe download (copied into apps)   |
| `src/pack-files.ts`    | Builds and checks the pack on disk (`soul-mark pack`; Node only)              |
| `src/version.ts`       | The engine's version, the one place it is set                                 |
| `packs/`               | The theme pack: `pack.json` by hand, `manifest.json` built, pictures          |
| `scripts/releases.mjs` | Release guard, plan and files for `pack-v*` and `engine-v*`                   |
| `scripts/sync-engine.mjs` | Copies the engine into an app with SOURCE.md, and checks a copy            |
| `src/tools.ts`         | Shared by the CLI and MCP: theme files, check, export, signature lookup       |
| `src/cli.ts`           | The `soul-mark` command                                                       |
| `src/mcp.ts`           | The MCP server; every tool is effect READ                                     |
| `schema/`              | JSON Schemas: theme file, readability report, composed theme                  |
| `data/signatures.json` | Generated from `presets.ts` by `npm run data`; never edit by hand             |
| `examples/`            | Example theme files, checked against the schema in the tests                  |
| `evals/`               | Agent tests: tasks, graders, and the paid runner (`npm run eval`)             |
| `SKILL.md`             | Teaches an AI agent to use this well                                          |

## Build and test

```bash
npm ci
```

```bash
npm run typecheck
```

```bash
npm test
```

`npm test` builds `dist/` first, then runs everything, including the full readability sweep
(about 10 minutes).

## Rules

- The engine files (`ENGINE_FILES` in `scripts/releases.mjs`) are copied into apps. Change them here
  first; `node scripts/sync-engine.mjs check web <folder>` shows drift.
- A released pack or engine never changes. Changing one means a new version: `packs/pack.json` (then
  `soul-mark pack build`), or `package.json` with `src/version.ts` and `SoulMarkPacks.kt`'s
  `ENGINE_VERSION`. CI's release guard enforces it.
- After changing `presets.ts`, run `npm run data` and commit `data/signatures.json`.
- A new MCP tool needs an entry in `test/mcp.test.ts`'s EXPECTED, with annotations that match
  its effect. Tools that change, spend, send or delete need a person's confirmation in the app.
- Never weaken a test to make it pass. Readability is the promise.
- `npm run eval` calls a paid AI. Run it only with the owner's approval of a budget, always with
  `--max-usd`, and commit the report it writes to `evals/results/`.
- After changing dependencies, rebuild the lock file from scratch with npm 11
  (`rm -rf node_modules package-lock.json && npx npm@11.6.2 install`), then confirm
  `npm ci` works with Node 22's own npm 10, which CI uses. npm 10 itself fails to resolve
  vitest 4's peer packages, and an in-place npm 11 update can leave a lock npm 10 rejects.
- Bump the version in `package.json`, `src/version.ts` and `SoulMarkPacks.kt` together (a test checks),
  and add a `## <version>` section to `CHANGELOG.md`: it becomes the release notes.
