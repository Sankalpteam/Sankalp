package com.indoone.vibe

import android.content.Context

/**
 * The language Sankalp Vibe greets in.
 *
 * Kept on the device: it is a preference of the person holding the phone, not a field anyone else
 * sees. English when nothing has been chosen, because a greeting in a language nobody picked is
 * worse than one in the language the app already speaks.
 *
 * The same list as the web, so a person who picks Kannada in one place means Kannada in both.
 */
object VibeLanguage {

    const val DEFAULT = "en-IN"

    private const val PREFERENCES = "sankalp_vibe"
    private const val KEY = "default_language"

    val choices: List<Pair<String, String>> = listOf(
        "en-IN" to "English",
        "kn-IN" to "ಕನ್ನಡ",
        "hi-IN" to "हिन्दी",
        "te-IN" to "తెలుగు",
        "ta-IN" to "தமிழ்",
        "ml-IN" to "മലയാളം",
        "mr-IN" to "मराठी",
        "bn-IN" to "বাংলা",
        "gu-IN" to "ગુજરાતી",
        "pa-IN" to "ਪੰਜਾਬੀ",
        "or-IN" to "ଓଡ଼ିଆ",
    )

    /** The chosen language, or English when nothing has been chosen. */
    fun stored(context: Context): String {
        val raw = preferences(context).getString(KEY, DEFAULT).orEmpty().trim()
        return if (raw.isEmpty()) DEFAULT else raw
    }

    /** Remember a choice. An empty or unknown value falls back to English rather than storing it. */
    fun store(context: Context, language: String) {
        val value = language.trim().ifBlank { DEFAULT }
        preferences(context).edit().putString(KEY, value).apply()
    }

    /** The name to show a person for a language code. */
    fun name(language: String): String {
        val code = language.trim().ifBlank { DEFAULT }
        return choices.firstOrNull { it.first == code }?.second ?: "English"
    }

    private fun preferences(context: Context) =
        context.applicationContext.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
}
