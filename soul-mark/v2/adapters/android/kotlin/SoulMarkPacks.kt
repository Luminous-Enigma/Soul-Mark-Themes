package com.luminousenigma.soulmark

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest

/**
 * Soul Mark theme packs on Android: the same steps as the engine's src/packs.ts.
 *
 * 1. [checkForUpdates] asks GitHub for the newest pack-v* and engine-v* releases of Soul Mark Themes.
 * 2. [fetchManifest] reads that pack's list of contents, with a sha256 for every file.
 * 3. [install] downloads every file into a folder of its own, checks every size and fingerprint, and
 *    only then makes it the app's pack. One bad file and nothing changes.
 *
 * A pack holds pictures and theme codes, never code: the engine that keeps text readable arrives
 * only with an app update. Call these only when the person asks (a "Check for updates" button), or
 * at most once a day, and ask before downloading. Copied unchanged from Soul-Mark-Themes,
 * adapters/android.
 */
object SoulMarkPacks {
    /** The engine this copy came with; the same as src/version.ts (a test checks). */
    const val ENGINE_VERSION = "2.0.0"
    const val REPO = "Luminous-Enigma/Soul-Mark-Themes"
    const val REPO_URL = "https://github.com/$REPO"
    const val RELEASES_URL = "$REPO_URL/releases"
    const val RELEASES_API_URL = "https://api.github.com/repos/$REPO/releases?per_page=100"
    const val PACK_DIR = "soul-mark/v2/packs"
    const val FORMAT = 1
    private const val MAX_FILES = 400
    private const val MAX_FILE_BYTES = 3_000_000L
    private const val MAX_TOTAL_BYTES = 150_000_000L
    private val SEMVER = Regex("""^(\d+)\.(\d+)\.(\d+)$""")
    private val SHA256 = Regex("^[0-9a-f]{64}$")
    private val PICTURE_ID = Regex("^[a-z0-9]+(?:-[a-z][a-z0-9]*)*$")
    private val FILE_PATH = Regex("""^[a-z0-9][a-z0-9_-]*(?:/[a-z0-9][a-z0-9_-]*)*\.(?:jpg|jpeg|png|webp)$""")

    data class Release(val kind: String, val tag: String, val version: String, val url: String, val notes: String)
    data class Updates(val pack: Release?, val packNewer: Boolean, val engine: Release?, val engineNewer: Boolean)
    data class Picture(val id: String, val name: String, val tone: String, val wide: String, val tall: String)
    data class Look(val name: String, val code: String)
    data class PackFile(val path: String, val bytes: Long, val sha256: String)
    data class Manifest(
        val format: Int,
        val version: String,
        val engine: String,
        val notes: String,
        val pictures: List<Picture>,
        val looks: List<Look>,
        val files: List<PackFile>,
    )

    /** An installed pack: its manifest and the folder that holds its files. */
    data class Installed(val manifest: Manifest, val folder: File) {
        fun file(path: String): File = File(folder, path)
        /** A picture's file for the screen's shape; null when the pack doesn't have that picture. */
        fun picture(id: String, tall: Boolean): File? =
            manifest.pictures.firstOrNull { it.id == id }?.let { file(if (tall) it.tall else it.wide) }
    }

    /** A pack problem, in words a person can read. Nothing is changed when one is thrown. */
    class PackException(message: String) : Exception(message)

    /** Below 0 when a is older, 0 when the same, above 0 when newer. */
    fun compareVersions(a: String, b: String): Int {
        val pa = parse(a)
        val pb = parse(b)
        for (i in 0..2) if (pa[i] != pb[i]) return pa[i].compareTo(pb[i])
        return 0
    }

    /** The newest published (not draft, not pre-release) release of a kind ("pack" or "engine"). */
    fun newestRelease(releases: JSONArray, kind: String): Release? {
        val prefix = "$kind-v"
        var best: Release? = null
        for (i in 0 until releases.length()) {
            val r = releases.optJSONObject(i) ?: continue
            val tag = r.optString("tag_name")
            if (!tag.startsWith(prefix) || r.optBoolean("draft") || r.optBoolean("prerelease")) continue
            val version = tag.removePrefix(prefix)
            if (!SEMVER.matches(version)) continue
            if (best != null && compareVersions(version, best.version) <= 0) continue
            best = Release(kind, tag, version, r.optString("html_url", "$RELEASES_URL/tag/$tag"), r.optString("body"))
        }
        return best
    }

    /** Asks the repo for its newest pack and engine. Throws [PackException] when it can't be reached. */
    suspend fun checkForUpdates(context: Context): Updates = withContext(Dispatchers.IO) {
        val releases = JSONArray(String(get(RELEASES_API_URL), Charsets.UTF_8))
        val pack = newestRelease(releases, "pack")
        val engine = newestRelease(releases, "engine")
        val have = installed(context)?.manifest?.version
        Updates(
            pack = pack,
            packNewer = pack != null && (have == null || compareVersions(pack.version, have) > 0),
            engine = engine,
            engineNewer = engine != null && compareVersions(engine.version, ENGINE_VERSION) > 0,
        )
    }

    /** The raw address of a file in the pack at a release's tag. */
    fun fileUrl(tag: String, path: String): String =
        "https://raw.githubusercontent.com/$REPO/${URLEncoder.encode(tag, "UTF-8")}/$PACK_DIR/$path"

    /** Downloads and reads a release's manifest. */
    suspend fun fetchManifest(tag: String): Manifest = withContext(Dispatchers.IO) {
        val m = readManifest(JSONObject(String(get(fileUrl(tag, "manifest.json")), Charsets.UTF_8)))
        if ("pack-v${m.version}" != tag) throw PackException("The pack at $tag says it is version ${m.version}.")
        m
    }

    /** True when the pack needs a newer engine than this app has: the app shows what it can. */
    fun needsNewerEngine(m: Manifest): Boolean = compareVersions(m.engine, ENGINE_VERSION) > 0

    /**
     * Downloads the pack, checks every file, and makes it the app's pack. Files the current pack
     * already has with the same fingerprint are reused, not downloaded again.
     */
    suspend fun install(
        context: Context,
        tag: String,
        manifest: Manifest,
        onProgress: (done: Int, total: Int) -> Unit = { _, _ -> },
    ): Installed = withContext(Dispatchers.IO) {
        val root = packsRoot(context)
        val incoming = File(root, ".incoming").apply { deleteRecursively(); mkdirs() }
        val current = installed(context)
        try {
            manifest.files.forEachIndexed { i, f ->
                val target = File(incoming, f.path).also { it.parentFile?.mkdirs() }
                val reuse = current?.manifest?.files?.firstOrNull { it.sha256 == f.sha256 }?.let { current.file(it.path) }
                val bytes = if (reuse != null && reuse.isFile && sha256(reuse.readBytes()) == f.sha256) {
                    reuse.readBytes()
                } else {
                    get(fileUrl(tag, f.path))
                }
                if (bytes.size.toLong() != f.bytes) throw PackException("${f.path} didn't download whole. Nothing was changed.")
                if (sha256(bytes) != f.sha256) throw PackException("${f.path} doesn't match its fingerprint. Nothing was changed.")
                target.writeBytes(bytes)
                onProgress(i + 1, manifest.files.size)
            }
            File(incoming, "manifest.json").writeText(toJson(manifest).toString())
            val folder = File(root, manifest.version)
            folder.deleteRecursively()
            if (!incoming.renameTo(folder)) throw PackException("The pack couldn't be saved. Nothing was changed.")
            File(root, "current.txt").writeText(manifest.version)
            root.listFiles()?.filter { it.isDirectory && it.name != manifest.version }?.forEach { it.deleteRecursively() }
            Installed(manifest, folder)
        } catch (e: PackException) {
            incoming.deleteRecursively()
            throw e
        } catch (e: Exception) {
            incoming.deleteRecursively()
            throw PackException("The pack couldn't be downloaded. Nothing was changed.")
        }
    }

    /** The pack the app has downloaded, or null (the built-in pictures are used). */
    fun installed(context: Context): Installed? = runCatching {
        val root = packsRoot(context)
        val version = File(root, "current.txt").readText().trim()
        val folder = File(root, version)
        Installed(readManifest(JSONObject(File(folder, "manifest.json").readText())), folder)
    }.getOrNull()

    /** Removes the downloaded pack; the app goes back to the pictures it came with. */
    fun remove(context: Context) {
        packsRoot(context).deleteRecursively()
    }

    /** Reads a manifest and checks it before anything is downloaded. */
    fun readManifest(json: JSONObject): Manifest {
        val format = json.optInt("format", -1)
        if (format != FORMAT) {
            throw PackException(
                if (format > FORMAT) "This pack needs a newer version of the app." else "The pack's list of contents is not in a format this app knows.",
            )
        }
        val version = json.optString("version")
        val engine = json.optString("engine")
        if (!SEMVER.matches(version)) throw PackException("The pack has no version.")
        if (!SEMVER.matches(engine)) throw PackException("The pack doesn't say which engine it needs.")
        val filesJson = json.optJSONArray("files") ?: throw PackException("The pack's list of contents is missing a part.")
        if (filesJson.length() > MAX_FILES) throw PackException("The pack has too many files.")
        val files = LinkedHashMap<String, PackFile>()
        var total = 0L
        for (i in 0 until filesJson.length()) {
            val f = filesJson.getJSONObject(i)
            val path = f.optString("path")
            val sha = f.optString("sha256")
            val bytes = f.optLong("bytes", -1)
            if (!FILE_PATH.matches(path)) throw PackException("A file in the pack has an unsafe name.")
            if (!SHA256.matches(sha)) throw PackException("$path has no fingerprint.")
            if (bytes <= 0 || bytes > MAX_FILE_BYTES) throw PackException("$path is too large.")
            if (files.containsKey(path)) throw PackException("$path is listed twice.")
            files[path] = PackFile(path, bytes, sha)
            total += bytes
        }
        if (total > MAX_TOTAL_BYTES) throw PackException("The pack is too large.")
        val picturesJson = json.optJSONArray("pictures") ?: throw PackException("The pack's list of contents is missing a part.")
        val ids = HashSet<String>()
        val pictures = (0 until picturesJson.length()).map { i ->
            val p = picturesJson.getJSONObject(i)
            val id = p.optString("id")
            if (!PICTURE_ID.matches(id)) throw PackException("A picture in the pack has an unusable id.")
            if (!ids.add(id)) throw PackException("The picture $id is listed twice.")
            val tone = p.optString("tone")
            if (tone != "light" && tone != "dark") throw PackException("The picture $id is neither light nor dark.")
            val wide = p.optString("wide")
            val tall = p.optString("tall")
            if (!files.containsKey(wide) || !files.containsKey(tall)) throw PackException("The picture $id is missing a file.")
            Picture(id, p.optString("name").trim().ifEmpty { throw PackException("The picture $id has no name.") }, tone, wide, tall)
        }
        val looksJson = json.optJSONArray("looks") ?: throw PackException("The pack's list of contents is missing a part.")
        val looks = (0 until looksJson.length()).map { i ->
            val l = looksJson.getJSONObject(i)
            val name = l.optString("name").trim()
            val code = l.optString("code").trim()
            if (name.isEmpty() || code.isEmpty()) throw PackException("A look in the pack has no name or theme code.")
            Look(name, code)
        }
        return Manifest(format, version, engine, json.optString("notes"), pictures, looks, files.values.toList())
    }

    private fun toJson(m: Manifest): JSONObject = JSONObject()
        .put("format", m.format)
        .put("version", m.version)
        .put("engine", m.engine)
        .put("notes", m.notes)
        .put("pictures", JSONArray(m.pictures.map {
            JSONObject().put("id", it.id).put("name", it.name).put("tone", it.tone).put("wide", it.wide).put("tall", it.tall)
        }))
        .put("looks", JSONArray(m.looks.map { JSONObject().put("name", it.name).put("code", it.code) }))
        .put("files", JSONArray(m.files.map { JSONObject().put("path", it.path).put("bytes", it.bytes).put("sha256", it.sha256) }))

    private fun packsRoot(context: Context) = File(context.filesDir, "soulmark/packs").apply { mkdirs() }

    private fun parse(v: String): IntArray {
        val m = SEMVER.find(v.trim().removePrefix("v")) ?: throw PackException("\"$v\" is not a version like 1.2.0.")
        return intArrayOf(m.groupValues[1].toInt(), m.groupValues[2].toInt(), m.groupValues[3].toInt())
    }

    private fun sha256(bytes: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }

    private fun get(url: String): ByteArray {
        val conn = try {
            (URL(url).openConnection() as HttpURLConnection).apply {
                connectTimeout = 15_000
                readTimeout = 30_000
                setRequestProperty("Accept", "application/vnd.github+json, */*")
            }
        } catch (e: IOException) {
            throw PackException("Can't reach Soul Mark Themes right now. Check the connection and try again.")
        }
        try {
            val status = try {
                conn.responseCode
            } catch (e: IOException) {
                throw PackException("Can't reach Soul Mark Themes right now. Check the connection and try again.")
            }
            if (status == 403 || status == 429) throw PackException("GitHub asked to wait before checking again. Try again in an hour.")
            if (status !in 200..299) throw PackException("Soul Mark Themes answered with an error ($status). Try again later.")
            val limit = MAX_FILE_BYTES + 1
            val out = java.io.ByteArrayOutputStream()
            conn.inputStream.use { input ->
                val buf = ByteArray(64 * 1024)
                while (true) {
                    val n = input.read(buf)
                    if (n < 0) break
                    out.write(buf, 0, n)
                    if (out.size() > limit && !url.startsWith(RELEASES_API_URL)) throw PackException("A file in the pack is too large.")
                }
            }
            return out.toByteArray()
        } catch (e: PackException) {
            throw e
        } catch (e: IOException) {
            throw PackException("Can't reach Soul Mark Themes right now. Check the connection and try again.")
        } finally {
            conn.disconnect()
        }
    }
}
