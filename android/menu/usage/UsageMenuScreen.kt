package com.indoone.menu.usage

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.indoone.home.message.ChatApi
import com.indoone.menu.AppBackButton
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

/**
 * Usage: how much of this window is gone, as a share - never as a count of questions.
 */
@Composable
fun UsageMenuScreen(onBack: () -> Unit) {
    var share by remember { mutableStateOf<Int?>(null) }
    var plan by remember { mutableStateOf("Free") }
    var resetText by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("") }

    LaunchedEffect(Unit) {
        runCatching { withContext(Dispatchers.IO) { ChatApi.usageLimits() } }
            .onSuccess { body ->
                val json = JSONObject(body)
                val used = json.optInt("used", 0)
                val limit = json.optInt("limit", 0)
                share = if (limit > 0) minOf(100, Math.round(used * 100f / limit)) else 0
                plan = json.optString("plan").ifBlank { "Free" }
                val until = json.optLong("resetAt", 0L)
                resetText = if (until > 0) {
                    val seconds = (until - System.currentTimeMillis() / 1000).coerceAtLeast(0)
                    val hours = seconds / 3600
                    val minutes = (seconds % 3600) / 60
                    if (hours > 0) "Resets in ${hours}h ${minutes}m" else "Resets in ${minutes}m"
                } else "Resets every five hours"
            }
            .onFailure { status = it.message ?: "Usage could not be read just now." }
    }

    Surface(modifier = Modifier.fillMaxSize(), color = Color.White) {
        Column(Modifier.fillMaxSize().padding(horizontal = 18.dp, vertical = 10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                AppBackButton(onClick = onBack)
                Text(
                    "Usage",
                    modifier = Modifier.padding(start = 6.dp),
                    color = Color(0xFF17151D),
                    fontSize = 21.sp,
                    fontWeight = FontWeight.Bold,
                )
            }

            Spacer(Modifier.height(14.dp))

            Column(
                modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, Color(0xFFE6E4EE)),
                ) {
                    Column(Modifier.fillMaxWidth().padding(16.dp)) {
                        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                            Text("Messages this window", Modifier.weight(1f), color = Color(0xFF8B8694), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            Text(plan, color = Color(0xFF2A2A2A), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                        Text(
                            text = share?.let { "$it%" } ?: "—",
                            modifier = Modifier.padding(top = 10.dp),
                            color = Color(0xFF17151D),
                            fontSize = 30.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text("used this window", color = Color(0xFF8B8694), fontSize = 12.sp)
                        Spacer(Modifier.height(10.dp))
                        Box(
                            Modifier.fillMaxWidth().height(8.dp)
                                .background(Color(0xFFF1EFF6), RoundedCornerShape(999.dp)),
                        ) {
                            val fraction = ((share ?: 0) / 100f).coerceIn(0.02f, 1f)
                            if ((share ?: 0) > 0) {
                                Box(
                                    Modifier.fillMaxWidth(fraction).height(8.dp)
                                        .background(Color(0xFF2A2A2A), RoundedCornerShape(999.dp)),
                                )
                            }
                        }
                        if (resetText.isNotBlank()) {
                            Text(resetText, Modifier.padding(top = 8.dp), color = Color(0xFF8B8694), fontSize = 12.sp)
                        }
                    }
                }
                if (status.isNotBlank()) {
                    Text(status, color = Color(0xFFB42318), fontSize = 12.sp)
                }
                Box(Modifier.fillMaxWidth().height(4.dp))
            }
        }
    }
}
