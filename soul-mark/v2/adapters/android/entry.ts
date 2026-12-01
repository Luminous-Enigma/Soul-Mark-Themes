// The Android adapter's engine: the exact Soul Mark engine and its app palette, bundled into one
// script that an Android app runs on the phone (kotlin/SoulMarkEngine.kt, through Android's
// JavaScriptSandbox). Everything goes in and out as JSON strings.
import { accentRows, choiceFromCode, composeChoice, families, glassPictures, hardColors, pickers } from "../../src/app-palette";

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
  /** Every color picker's rows, by family and field. */
  pickers: () => JSON.stringify(pickers()),
  /** With the guard off: which of these colors (a JSON array) the guard would move for this field. */
  hardColors: (choiceJson: string, field: string, colorsJson: string) =>
    JSON.stringify(hardColors(JSON.parse(choiceJson), field as "background" | "accent", JSON.parse(colorsJson))),
};
