package com.luminousenigma.soulmark

import android.annotation.SuppressLint
import android.content.Context
import androidx.concurrent.futures.await
import androidx.javascriptengine.JavaScriptIsolate
import androidx.javascriptengine.JavaScriptSandbox
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject

/**
 * The exact Soul Mark engine, running on the phone (assets soulmark/soul-mark-engine.js, from
 * adapters/android/build.mjs) in Android's JavaScriptSandbox: for "Mark it with your own taste" and
 * theme codes, where the signatures in [SoulMarkCatalog] aren't enough. The app never composes
 * colors itself: this is the same code the web apps run, so every text stays at WCAG AA.
 *
 * Needs a WebView that supports the sandbox (current Android System WebView does); [available]
 * says so. Where it can't run, signatures still work from the catalog.
 * Copied unchanged from Soul-Mark-Themes, adapters/android.
 */
object SoulMarkEngine {
    const val ASSET = "soulmark/soul-mark-engine.js"
    private val lock = Mutex()

    // One sandbox for the whole app. It holds only the application context (created below from
    // context.applicationContext), which lives as long as the app, so this is no leak.
    @SuppressLint("StaticFieldLeak")
    private var sandbox: JavaScriptSandbox? = null
    private var isolate: JavaScriptIsolate? = null

    fun available(): Boolean = runCatching { JavaScriptSandbox.isSupported() }.getOrDefault(false)

    private suspend fun evaluate(context: Context, expression: String): String? = lock.withLock {
        if (!available()) return null
        runCatching {
            val iso = isolate ?: run {
                val sb = sandbox ?: JavaScriptSandbox.createConnectedInstanceAsync(context.applicationContext).await()
                sandbox = sb
                sb.createIsolate().also { iso ->
                    val script = context.assets.open(ASSET).bufferedReader().use { it.readText() }
                    iso.evaluateJavaScriptAsync(script).await()
                    isolate = iso
                }
            }
            iso.evaluateJavaScriptAsync(expression).await()
        }.onFailure { close() }.getOrNull()
    }

    /**
     * A choice ({"family", "seeds"} as JSON) composed by the engine, as its JSON (to save, so the app
     * paints at once next time; read it with SoulMarkComposed.fromJson). Null when it can't run.
     */
    suspend fun composeJson(context: Context, choiceJson: String): String? =
        evaluate(context, "SoulMarkAndroid.compose(${JSONObject.quote(choiceJson)})")
            ?.takeIf { runCatching { SoulMarkComposed.fromJson(JSONObject(it)) }.isSuccess }

    /** A choice composed by the engine; null when it can't run. */
    suspend fun compose(context: Context, choiceJson: String): SoulMarkComposed? =
        composeJson(context, choiceJson)?.let { SoulMarkComposed.fromJson(JSONObject(it)) }

    /** A theme code (SM1 to SM4) back into a choice as JSON; null if it isn't one or the engine can't run. */
    suspend fun choiceFromCode(context: Context, code: String): String? =
        evaluate(context, "SoulMarkAndroid.fromCode(${JSONObject.quote(code.trim())})")?.takeIf { it != "null" }

    /**
     * With the guard off: which of [colors] ("#RRGGBB") the guard would move for [field] ("background"
     * or "accent"), so a picker can mark them hard to read. Empty when the engine can't run.
     */
    suspend fun hardColors(context: Context, choiceJson: String, field: String, colors: List<String>): Set<String> {
        val list = JSONArray(colors).toString()
        val out = evaluate(
            context,
            "SoulMarkAndroid.hardColors(" +
                "${JSONObject.quote(choiceJson)}, ${JSONObject.quote(field)}, ${JSONObject.quote(list)})"
        ) ?: return emptySet()
        return runCatching { JSONArray(out).let { a -> (0 until a.length()).map { a.getString(it) }.toSet() } }
            .getOrDefault(emptySet())
    }

    private fun close() {
        runCatching { isolate?.close() }
        runCatching { sandbox?.close() }
        isolate = null
        sandbox = null
    }
}
