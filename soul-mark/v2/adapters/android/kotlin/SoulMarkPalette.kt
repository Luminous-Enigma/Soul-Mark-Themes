package com.luminousenigma.soulmark

import org.json.JSONArray
import org.json.JSONObject

/**
 * Soul Mark's app palette (soul-mark/v2/src/app-palette.ts), as the engine composed it: every color
 * an app paints with, every text already measured at WCAG AA. Colors are ARGB longs (0xAARRGGBB),
 * ready for Compose's Color(long). Copied unchanged from Soul-Mark-Themes, adapters/android.
 */
data class SoulMarkPalette(
    val family: String,
    val isDark: Boolean,
    val background: Background,
    /** Cards and sheets (see-through on Glass). */
    val panel: Long,
    /** Fields, chips, the selected row (always solid). */
    val raised: Long,
    val sunken: Long,
    /** Hairlines (decoration). */
    val hair: Long,
    val text: Long,
    val textSoft: Long,
    val muted: Long,
    /** Accent words and links. */
    val accent: Long,
    /** Accent lines, outlines and icons. */
    val accentAlt: Long,
    /** Filled buttons, and the text on them. */
    val accentFill: Long,
    val onAccent: Long,
    val green: Long,
    val orange: Long,
    val red: Long,
    val neon: Neon?,
    val glass: Glass?
) {
    /** kind: solid (one color), vertical or elliptical (a fade from the top), or picture (Glass). */
    data class Background(val kind: String, val colors: List<Long>, val picture: String?, val pictureIsFade: Boolean)

    /**
     * Neon: the glow around panels (bloom 0 to ~0.22), the faint grid (line strength 0 to ~0.14), the
     * grid on menus, and Glowing text's halo at its strongest point (0 when off).
     */
    data class Neon(val glow: Long, val bloom: Double, val grid: Double, val menuGrid: Double, val halo: Double = 0.0)

    /**
     * Glass: the page glass laid over the picture, the blur in CSS px, the smoke on the picture,
     * guide lines; and the fills as measured, 0 to 1: the page glass, menus and panels stacked on
     * it, and glass straight over work.
     */
    data class Glass(
        val page: Long,
        val blur: Double,
        val smoke: Long,
        val lines: Long,
        val fill: Double = 1.0,
        val stackedFill: Double = 1.0,
        val overWorkFill: Double = 1.0
    )

    companion object {
        private const val HEX_RADIX = 16
        private const val RGB_DIGITS = 6
        private const val RGBA_DIGITS = 8
        private const val ALPHA_SHIFT = 24
        private const val OPAQUE = 0xFFL

        /** "#RRGGBB" or "#RRGGBBAA" as 0xAARRGGBB. */
        fun color(hex: String): Long {
            val h = hex.removePrefix("#")
            val rgb = h.substring(0, RGB_DIGITS).toLong(HEX_RADIX)
            val alpha = if (h.length >= RGBA_DIGITS) h.substring(RGB_DIGITS, RGBA_DIGITS).toLong(HEX_RADIX) else OPAQUE
            return (alpha shl ALPHA_SHIFT) or rgb
        }

        fun fromJson(o: JSONObject): SoulMarkPalette {
            val bg = o.getJSONObject("background")
            val neon = o.optJSONObject("neon")
            val glass = o.optJSONObject("glass")
            return SoulMarkPalette(
                family = o.getString("family"),
                isDark = o.getBoolean("isDark"),
                background = Background(
                    kind = bg.getString("kind"),
                    colors = bg.getJSONArray("colors").colors(),
                    picture = bg.optString("picture").ifEmpty { null },
                    pictureIsFade = bg.optBoolean("pictureIsFade", false)
                ),
                panel = color(o.getString("panel")),
                raised = color(o.getString("raised")),
                sunken = color(o.getString("sunken")),
                hair = color(o.getString("hair")),
                text = color(o.getString("text")),
                textSoft = color(o.getString("textSoft")),
                muted = color(o.getString("muted")),
                accent = color(o.getString("accent")),
                accentAlt = color(o.getString("accentAlt")),
                accentFill = color(o.getString("accentFill")),
                onAccent = color(o.getString("onAccent")),
                green = color(o.getString("green")),
                orange = color(o.getString("orange")),
                red = color(o.getString("red")),
                neon = neon?.let {
                    Neon(
                        color(it.getString("glow")),
                        it.getDouble("bloom"),
                        it.getDouble("grid"),
                        it.getDouble("menuGrid"),
                        it.optDouble("halo", 0.0)
                    )
                },
                glass = glass?.let {
                    Glass(
                        color(it.getString("page")),
                        it.getDouble("blur"),
                        color(it.getString("smoke")),
                        color(it.getString("lines")),
                        it.optDouble("fill", 1.0),
                        it.optDouble("stackedFill", 1.0),
                        it.optDouble("overWorkFill", 1.0)
                    )
                }
            )
        }

        internal fun JSONArray.colors(): List<Long> = (0 until length()).map { color(getString(it)) }
    }
}

/**
 * A choice composed: its palette, the theme code to share (SM1 to SM4), what the guard moved, and,
 * with the guard off, what falls short of WCAG AA.
 */
data class SoulMarkComposed(
    val palette: SoulMarkPalette,
    val code: String,
    val notes: List<String>,
    val shortfalls: List<Shortfall> = emptyList(),
    val noteDetails: List<Note> = emptyList()
) {
    /** Measured contrast against what the WCAG AA standard asks for. */
    data class Shortfall(val label: String, val ratio: Double, val floor: Double)

    /**
     * A note in full: kind (adjusted, info, warning), which seed, the color chosen and used, and for
     * a moved background the nearest readable shade the other way.
     */
    data class Note(
        val kind: String,
        val seed: String,
        val chosen: String,
        val used: String,
        val message: String,
        val alternative: String?
    )

    companion object {
        fun fromJson(o: JSONObject) = SoulMarkComposed(
            palette = SoulMarkPalette.fromJson(o.getJSONObject("palette")),
            code = o.getString("code"),
            notes = o.getJSONArray("notes").let { a -> (0 until a.length()).map { a.getString(it) } },
            shortfalls = o.optJSONArray("shortfalls")?.let { a ->
                (0 until a.length()).map { i ->
                    val f = a.getJSONObject(i)
                    Shortfall(f.getString("label"), f.getDouble("ratio"), f.getDouble("floor"))
                }
            } ?: emptyList(),
            noteDetails = o.optJSONArray("noteDetails")?.let { a ->
                (0 until a.length()).map { i ->
                    val n = a.getJSONObject(i)
                    Note(
                        n.getString("kind"),
                        n.getString("seed"),
                        n.getString("chosen"),
                        n.getString("used"),
                        n.getString("message"),
                        n.optString("alternative").ifEmpty { null }
                    )
                }
            } ?: emptyList()
        )
    }
}
