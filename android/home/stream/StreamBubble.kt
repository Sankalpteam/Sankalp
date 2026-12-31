package com.indoone.home.stream

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

// The live status bubble under a question: the spinner, the label and - when the server is
// reading a page - that site's icon. The web draws it from home/stream/stream.js and its
// stream.css; this is the same bubble.

@Composable
fun StreamBubble(
    label: String,
    iconUrl: String = "",
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.Start,
        verticalAlignment = Alignment.Bottom,
    ) {
        Surface(
            shape = RoundedCornerShape(
                topStart = 18.dp,
                topEnd = 18.dp,
                bottomStart = 5.dp,
                bottomEnd = 18.dp,
            ),
            color = Color(0xFFF5F2FB),
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 15.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                if (iconUrl.isNotBlank()) {
                    ActivityIcon(iconUrl)
                }
                CircularProgressIndicator(
                    modifier = Modifier.size(14.dp),
                    color = Color(0xFF2A2A2A),
                    strokeWidth = 1.8.dp,
                )
                Text(
                    label,
                    color = Color(0xFF6F6578),
                    fontSize = 13.sp,
                )
            }
        }
    }
}

// The site a live status is reading, at the size the web draws it. A picture that does not
// load leaves nothing behind, which is what the web's img does on its error handler.
@Composable
private fun ActivityIcon(url: String) {
    var bitmap by remember(url) { mutableStateOf<ImageBitmap?>(null) }

    LaunchedEffect(url) {
        bitmap = runCatching { withContext(Dispatchers.IO) { fetchImage(url) } }.getOrNull()
    }

    val image = bitmap ?: return

    Image(
        bitmap = image,
        contentDescription = null,
        modifier = Modifier.size(16.dp).clip(RoundedCornerShape(4.dp)),
        contentScale = ContentScale.Fit,
    )
}

// A small picture fetched once and decoded, for the site icons this screen shows. Shared with
// the sources row, which asks the Google favicon service the same way the web does.
internal fun fetchImage(address: String): ImageBitmap? {
    val connection = (java.net.URL(address).openConnection() as java.net.HttpURLConnection).apply {
        connectTimeout = 5000
        readTimeout = 5000
    }

    return try {
        connection.inputStream.use { stream -> BitmapFactory.decodeStream(stream)?.asImageBitmap() }
    } catch (error: Exception) {
        null
    } finally {
        connection.disconnect()
    }
}
