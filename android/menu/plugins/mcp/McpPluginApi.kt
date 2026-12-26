package com.indoone.menu.plugins.mcp

import com.google.android.gms.tasks.Tasks
import com.google.firebase.auth.FirebaseAuth
import com.indoone.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL

/** One MCP server this account added. Shown read-only: setup lives on the site. */
data class McpServer(
    val id: String,
    val name: String,
    val url: String,
)

/**
 * The MCP servers the account has, for the Plugins screen.
 *
 * The app shows them and nothing else - adding, editing and removing an MCP server is a website
 * action. One GET, one list, no buttons.
 */
object McpPluginApi {
    private const val CONNECT_TIMEOUT_MS = 10_000
    private const val READ_TIMEOUT_MS = 20_000

    suspend fun listServers(): List<McpServer> = withContext(Dispatchers.IO) {
        val body = request("GET", "${requireBackendUrl()}/api/mcp/apps/connected")
        val apps = body.optJSONArray("apps") ?: return@withContext emptyList<McpServer>()

        buildList {
            for (index in 0 until apps.length()) {
                val app = apps.optJSONObject(index) ?: continue
                if (app.optString("kind") != "mcp") continue
                add(
                    McpServer(
                        id = app.optString("id"),
                        name = app.optString("name"),
                        url = app.optString("url"),
                    ),
                )
            }
        }
    }

    private fun requireBackendUrl(): String =
        BuildConfig.INDOONE_BACKEND_URL.trimEnd('/').takeIf { it.isNotBlank() }
            ?: throw McpPluginException("Sankalp backend URL is not configured.")

    private fun requireAuthToken(): String {
        val user = FirebaseAuth.getInstance().currentUser
            ?: throw McpPluginException("Please sign in to Sankalp first.")
        return try {
            Tasks.await(user.getIdToken(false)).token
                ?.takeIf { it.isNotBlank() }
                ?: throw McpPluginException("Could not get your Sankalp authentication token.")
        } catch (error: McpPluginException) {
            throw error
        } catch (error: Exception) {
            throw McpPluginException("Could not refresh your Sankalp authentication session.", error)
        }
    }

    private fun request(method: String, url: String): JSONObject {
        val connection = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = CONNECT_TIMEOUT_MS
            readTimeout = READ_TIMEOUT_MS
            doInput = true
            useCaches = false
            setRequestProperty("Accept", "application/json")
            setRequestProperty("Authorization", "Bearer ${requireAuthToken()}")
        }
        try {
            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val body = stream?.use { input ->
                BufferedReader(InputStreamReader(input, Charsets.UTF_8)).use { it.readText() }
            }.orEmpty()
            if (code !in 200..299) {
                throw McpPluginException("Sankalp backend returned HTTP $code.")
            }
            return if (body.isBlank()) JSONObject() else JSONObject(body)
        } catch (error: McpPluginException) {
            throw error
        } catch (error: Exception) {
            throw McpPluginException("Could not reach the Sankalp backend. Check your connection.", error)
        } finally {
            connection.disconnect()
        }
    }
}

class McpPluginException(message: String, cause: Throwable? = null) : Exception(message, cause)
