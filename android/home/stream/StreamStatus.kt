package com.indoone.home.stream

import com.indoone.home.stream.tools.Calculator
import com.indoone.home.stream.tools.CurrentTime
import com.indoone.home.stream.tools.DateCalc
import com.indoone.home.stream.tools.FestivalLookup
import com.indoone.home.stream.tools.FinanceCalc
import com.indoone.home.stream.tools.SearchWeb
import com.indoone.home.stream.tools.UnitConvert
import com.indoone.home.stream.tools.WebFetchPage

// The live status under a question: what the server is doing right now.
//
// The web keeps this in its own home/stream folder - the labels in stream.js, the bubble and
// its look in stream.css, and one file per tool under stream/tools. This is the same shape:
// the labels here, the bubble in StreamBubble.kt, a tool's own status line in its own file.

// A status event on the stream, as the server sends it:
//   {"type":"status","stage":"searching","detail":"...","site":"","icon":""}
data class StreamStatus(
    val stage: String = "",
    val site: String = "",
    val detail: String = "",
    val icon: String = "",
)

// The labels the app shows when the server has not sent a live status.
object StreamLabels {
    const val RECEIVED = "Received"
    const val THINKING = "Thinking…"
    const val PREPARING = "Preparing your answer…"
}

// A tool's own status line, from its own file under stream/tools/.
private val toolLabels: Map<String, String> = mapOf(
    Calculator.NAME to Calculator.LABEL,
    FestivalLookup.NAME to FestivalLookup.LABEL,
    CurrentTime.NAME to CurrentTime.LABEL,
    UnitConvert.NAME to UnitConvert.LABEL,
    DateCalc.NAME to DateCalc.LABEL,
    FinanceCalc.NAME to FinanceCalc.LABEL,
    SearchWeb.NAME to SearchWeb.LABEL,
    WebFetchPage.NAME to WebFetchPage.LABEL,
)

// The label for a status event, worded as the web's labelFor() words it.
//
// A search and a page being read say what they are doing; a tool that is running takes its
// own label from its file, so a new tool is a new file and no change here; anything else
// falls back to Thinking.
fun streamStatusLabel(status: StreamStatus): String = when (status.stage) {
    "searching" -> "Searching the web…"
    "reading" -> "Reading ${status.site.ifBlank { "the page" }}…"
    "working" -> toolLabels[status.detail] ?: "Working…"
    "received" -> StreamLabels.RECEIVED
    "thinking" -> StreamLabels.THINKING
    "preparing" -> StreamLabels.PREPARING
    else -> StreamLabels.THINKING
}
