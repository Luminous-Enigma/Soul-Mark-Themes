// The Android adapter's engine: the exact Soul Mark engine and its app palette, bundled into one
// script that an Android app runs on the phone (kotlin/SoulMarkEngine.kt, through Android's
// JavaScriptSandbox). Everything goes in and out as JSON strings.
import { accentRows, choiceFromCode, composeChoice, families, glassPictures } from "../../src/app-palette";

(globalThis as unknown as { SoulMarkAndroid: unknown }).SoulMarkAndroid = {
  /** A ThemeChoice as JSON → { palette, code, notes } as JSON. */
  compose: (choiceJson: string) => JSON.stringify(composeChoice(JSON.parse(choiceJson))),
  /** A theme code → a ThemeChoice as JSON, or "null". */
  fromCode: (code: string) => JSON.stringify(choiceFromCode(code)),
  /** Every signature, grouped by family. */
  families: () => JSON.stringify(families()),
  /** The pictures Glass can sit over. */
  glassPictures: () => JSON.stringify(glassPictures()),
  /** The accent rows (Classic, Wheel). */
  accentRows: () => JSON.stringify(accentRows()),
};
