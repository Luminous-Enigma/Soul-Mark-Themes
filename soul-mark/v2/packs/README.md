# Soul Mark theme packs

A theme pack is pictures and ready-made looks that apps download from inside the app, with no app
update. It is released as `pack-v<version>` on this repo's
[Releases](https://github.com/Luminous-Enigma/Soul-Mark-Themes/releases) page.

A pack never holds code. The engine that keeps text readable reaches an app only with that app's own
update (see "Engine releases" in [`../README.md`](../README.md)).

## What's in this folder

| File                | What it is                                                                     |
|---------------------|--------------------------------------------------------------------------------|
| `pack.json`         | The pack, written by hand: version, notes, pictures and looks                  |
| `manifest.json`     | Made by `soul-mark pack build`: `pack.json` plus every file's size and sha256  |
| `NOTICE.md`         | Which pictures the MIT license doesn't cover; it travels in the pack's zip     |
| `<group>/`          | Wide pictures (at least 1920×1080), one per picture id                         |
| `<group>/portrait/` | Tall pictures for phones (at least 1080×1920), same names                      |

Groups: `glass` (Glass's own nine, pack 1.0.0), and from pack 1.1.0 the owner's AI-made pictures in
`realistic`, `gaming`, `tech`, `science`, `soft`, `modders` and `fantasy`. Each tall one was made in Dreamina.
From pack 1.2.0, 23 of them have a real wide version, made in Midjourney or ChatGPT; the other 18 have a wide file
that shows the tall picture whole in the middle over a soft blur of itself.

**License:** these AI-made pictures aren't under Soul Mark's MIT license, and no license to them is granted here.
[`NOTICE.md`](NOTICE.md) lists them. Glass's own nine pictures and every look are MIT.

## Add pictures or looks

1. Put each picture in twice: wide in `<group>/<id>.jpg`, tall in `<group>/portrait/<id>.jpg`.
   Keep each under 1.5 MB (JPEG at quality 85 is plenty). The id is lowercase letters and digits,
   with hyphens before a letter (`night-city`, `rain2`; not `rain-2`), because Glass's theme
   codes name it.
2. Add it to `pictures` in `pack.json`: `id`, `name` (shown in the app), `tone` (`light` or `dark`:
   which glass suits it first) and the two paths.
   A picture that isn't yours to license under MIT also goes in `NOTICE.md`.
3. A look is a name and a theme code (SM1 to SM4), made with `soul-mark compose`. Keep the guard on.
4. Raise `version` in `pack.json`: the last number for a fix, the middle one for new pictures or looks.
5. From `soul-mark/v2`, run:

```bash
npm run build
```

```bash
node dist/cli.js pack build
```

```bash
node dist/cli.js pack check
```

`pack check` fails on a missing or wrong-shaped picture, a file too large, a stray file, an
out-of-date manifest, or a look that isn't readable (WCAG AA). When the pull request merges, the
`releases` workflow publishes `pack-v<version>`, and apps find it the next time they check.

A released pack never changes: CI fails a pull request that changes this folder without a new version.

## How apps use it

1. **Check:** the app asks GitHub for the newest `pack-v*` release (`checkForUpdates()` in
   `src/packs.ts`; `SoulMarkPacks.checkForUpdates` on Android). Only when the person taps "Check for
   updates", or at most once a day.
2. **Ask:** it shows the release notes and size, and downloads only when the person says yes.
3. **Download and check:** it reads `manifest.json` at the release's tag, downloads each file, and
   checks every file's size and sha256. One bad file and nothing changes.
4. **Use:** new pictures join Glass's picker; new looks join the signatures. Looks that need a newer
   engine wait, with "Update the app to get these". With no connection, the app keeps what it has.
