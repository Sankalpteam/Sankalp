package com.indoone.home.browser

import android.graphics.Bitmap
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView

/**
 * A link opened inside Sankalp instead of handed to another app.
 *
 * A link in a reply used to leave the app: ACTION_VIEW, and whatever browser the phone has took
 * over, so the conversation was gone until the person came back to it. This keeps them here - the
 * page is drawn as it is, unmodified, with only the bar above it belonging to us.
 */
@Composable
fun InAppBrowserScreen(
    url: String,
    onClose: () -> Unit,
    // Shown until the page reports its own title, and used instead when it reports none. A
    // caller that knows what it is opening should say so: the page's title is written for a
    // browser tab, not for a bar with three buttons beside it.
    title: String = "",
    // A Firebase ID token the app already holds, for a page of ours that would otherwise ask the
    // person to sign in again. Injected after the page loads, never in the URL: a token in an
    // address bar is a token in history and in every log that touches it.
    token: String = "",
) {
    var loading by remember { mutableStateOf(true) }
    var pageTitle by remember { mutableStateOf(title) }
    var webView by remember { mutableStateOf<WebView?>(null) }

    // Back steps through the page's own history first, and leaves the browser only at its start -
    // the same as any browser, so the gesture never throws away a page someone was reading.
    BackHandler(enabled = true) {
        val view = webView

        if (view != null && view.canGoBack()) {
            view.goBack()
        } else {
            onClose()
        }
    }

    Column(Modifier.fillMaxSize().background(Color.White)) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 6.dp, end = 6.dp, top = 10.dp, bottom = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BrowserBarButton(
                label = "Back",
                onClick = {
                    val view = webView

                    if (view != null && view.canGoBack()) view.goBack() else onClose()
                },
            ) {
                Icon(
                    Icons.Outlined.ArrowBack,
                    contentDescription = "Back",
                    tint = Color(0xFF17151D),
                    modifier = Modifier.size(21.dp),
                )
            }

            Text(
                text = pageTitle.ifBlank { url },
                modifier = Modifier.weight(1f).padding(horizontal = 10.dp),
                color = Color(0xFF17151D),
                fontSize = 14.sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )

            BrowserBarButton(label = "Reload", onClick = { webView?.reload() }) {
                Icon(
                    Icons.Outlined.Refresh,
                    contentDescription = "Reload",
                    tint = Color(0xFF5F566B),
                    modifier = Modifier.size(19.dp),
                )
            }

            BrowserBarButton(label = "Close", onClick = onClose) {
                Icon(
                    Icons.Outlined.Close,
                    contentDescription = "Close",
                    tint = Color(0xFF5F566B),
                    modifier = Modifier.size(20.dp),
                )
            }
        }

        Box(Modifier.fillMaxWidth().height(1.dp).background(Color(0xFFECE9F0)))

        Box(Modifier.fillMaxSize()) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { context ->
                    WebView(context).apply {
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.loadWithOverviewMode = true
                        settings.useWideViewPort = true

                        webViewClient = object : WebViewClient() {
                            override fun onPageStarted(
                                view: WebView?,
                                address: String?,
                                favicon: Bitmap?,
                            ) {
                                loading = true
                            }

                            override fun onPageFinished(view: WebView?, address: String?) {
                                loading = false

                                // onPageFinished hands the view over nullable, and there is
                                // nothing to inject into when it is null.
                                if (token.isNotBlank() && view != null) {
                                    // The page reads __sankalpConsoleToken, then is told, because
                                    // its script may have run before this injection.
                                    view.evaluateJavascript(
                                        "(function(){window.__sankalpConsoleToken=" +
                                            org.json.JSONObject.quote(token) +
                                            ";window.dispatchEvent(new Event('sankalp-console-token'));" +
                                            "if(window.SankalpConsole&&window.SankalpConsole.adoptHandover)" +
                                            "{window.SankalpConsole.adoptHandover();}" +
                                            "})()",
                                        null,
                                    )
                                }
                            }
                        }

                        webChromeClient = object : WebChromeClient() {
                            override fun onReceivedTitle(view: WebView?, reported: String?) {
                                // Only replace a caller's title when the page has one of its
                                // own; an empty report would otherwise blank the bar.
                                val incoming = reported.orEmpty().trim()
                                if (incoming.isNotEmpty()) pageTitle = incoming
                            }
                        }

                        webView = this
                        loadUrl(url)
                    }
                },
                update = { view -> webView = view },
            )

            if (loading) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 14.dp),
                    horizontalArrangement = Arrangement.Center,
                ) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        strokeWidth = 2.dp,
                        color = Color(0xFF703BE2),
                    )
                }
            }
        }
    }
}

@Composable
private fun BrowserBarButton(
    label: String,
    onClick: () -> Unit,
    content: @Composable () -> Unit,
) {
    Box(
        modifier = Modifier
            .size(38.dp)
            .clip(RoundedCornerShape(10.dp))
            .clickable(onClickLabel = label, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        content()
    }
}
