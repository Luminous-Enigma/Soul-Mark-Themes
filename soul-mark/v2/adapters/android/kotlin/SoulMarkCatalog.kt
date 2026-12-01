package com.luminousenigma.soulmark

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Every Soul Mark signature, already composed by the engine at build time (assets
 * soulmark/signatures.json, from adapters/android/build.mjs). The app paints from these at once,
 * and they work even on a phone that can't run the engine script. A choice is kept as JSON:
 * {"family": "solid" | "gradients" | "neon" | "glass", "seeds": {…}}.
 * Copied unchanged from Soul-Mark-Themes, adapters/android.
 */
class SoulMarkCatalog private constructor(
    val families: List<Family>,
    val engineSha: String,
    /** The pictures Glass can sit over: id, name, "image" or "fade", and a fade's colors. */
    val glassPictures: List<Picture> = emptyList(),
    /** The accent rows Glass offers (Classic, Wheel). */
    val accentRows: List<AccentRow> = emptyList(),
    /** Every color picker's rows, by family then field ("background", "accent", "color2", "glow"…). */
    val pickers: Map<String, Map<String, Picker>> = emptyMap()
) {
    data class Family(val family: String, val label: String, val items: List<Signature>)
    data class Picture(val id: String, val name: String, val kind: String, val colors: List<Long>)
    data class AccentRow(val label: String, val colors: List<Pair<String, String>>)

    /** A picker: its rows, one-tap choices above them, and rows offered only with the guard off. */
    data class Picker(val rows: List<AccentRow>, val quick: AccentRow?, val guardOffRows: List<AccentRow>)
    data class Signature(
        val name: String,
        val family: String,
        val choiceJson: String,
        val swatch: List<Long>,
        val composed: SoulMarkComposed
    )

    /** The signature this choice is, if it is one (same family and seeds). */
    fun signatureFor(choiceJson: String?): Signature? {
        val want = choiceJson?.takeIf { it.isNotBlank() }?.let { runCatching { JSONObject(it) }.getOrNull() }
        return want?.let { w ->
            families.asSequence().flatMap { it.items.asSequence() }.firstOrNull { same(JSONObject(it.choiceJson), w) }
        }
    }

    /** The first signature: what an app starts on before anything is chosen. */
    val starter: Signature get() = families.first().items.first()

    companion object {
        const val ASSET = "soulmark/signatures.json"

        @Volatile private var loaded: SoulMarkCatalog? = null

        fun get(context: Context): SoulMarkCatalog = loaded ?: synchronized(this) {
            loaded ?: parse(context.assets.open(ASSET).bufferedReader().use { it.readText() }).also { loaded = it }
        }

        fun parse(json: String): SoulMarkCatalog {
            val root = JSONObject(json)
            val fams = root.getJSONArray("families")
            val families = (0 until fams.length()).map { i ->
                val f = fams.getJSONObject(i)
                val family = f.getString("family")
                val items = f.getJSONArray("items")
                Family(
                    family,
                    f.getString("label"),
                    (0 until items.length()).map { j ->
                        val it = items.getJSONObject(j)
                        val choice = JSONObject().put("family", family).put("seeds", it.getJSONObject("seeds"))
                        Signature(
                            name = it.getString("name"),
                            family = family,
                            choiceJson = choice.toString(),
                            swatch = with(SoulMarkPalette) { it.getJSONArray("swatch").colors() },
                            composed = SoulMarkComposed.fromJson(it.getJSONObject("composed"))
                        )
                    }
                )
            }
            val pictures = root.optJSONArray("glassPictures")?.let { a ->
                (0 until a.length()).map { i ->
                    val p = a.getJSONObject(i)
                    Picture(
                        p.getString("id"),
                        p.getString("name"),
                        p.optString("kind", "image"),
                        p.optJSONArray("colors")?.let { c -> with(SoulMarkPalette) { c.colors() } } ?: emptyList()
                    )
                }
            } ?: emptyList()
            val accents = root.optJSONArray("accentRows")?.let { rows(it) } ?: emptyList()
            val pickers = root.optJSONObject("pickers")?.let { fams ->
                fams.keys().asSequence().associateWith { fam ->
                    val fields = fams.getJSONObject(fam)
                    fields.keys().asSequence().associateWith { field ->
                        val f = fields.getJSONObject(field)
                        Picker(
                            rows(f.getJSONArray("rows")),
                            f.optJSONObject("quick")?.let { row(it) },
                            f.optJSONArray("guardOffRows")?.let { rows(it) } ?: emptyList()
                        )
                    }
                }
            } ?: emptyMap()
            return SoulMarkCatalog(families, root.optString("engine"), pictures, accents, pickers)
        }

        private fun rows(a: JSONArray): List<AccentRow> = (0 until a.length()).map { row(a.getJSONObject(it)) }

        private fun row(r: JSONObject): AccentRow {
            val c = r.getJSONArray("colors")
            return AccentRow(
                r.getString("label"),
                (0 until c.length()).map { j ->
                    val color = c.getJSONObject(j)
                    color.getString("name") to color.getString("hex")
                }
            )
        }

        private fun same(a: JSONObject, b: JSONObject): Boolean = a.optString("family") == b.optString("family") &&
            canonical(a.optJSONObject("seeds")) == canonical(b.optJSONObject("seeds"))

        private fun canonical(o: JSONObject?): String =
            o?.keys()?.asSequence()?.sorted()?.joinToString(",") { k -> "$k=${o.get(k).toString().lowercase()}" } ?: ""
    }
}
