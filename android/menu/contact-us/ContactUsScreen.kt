package com.indoone.menu.contactus

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.indoone.menu.AppBackButton

/**
 * Contact us: the two ways to reach Sankalp, each one a link that opens where it belongs -
 * the phone's mail app for the address, and Instagram for the handle.
 */
@Composable
fun ContactUsScreen(onBack: () -> Unit) {
    val context = LocalContext.current

    fun openEmail() {
        val intent = Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:${ContactUs.EMAIL}"))
        runCatching { context.startActivity(intent) }
            .onFailure {
                // No mail app: open the same address in the app's browser instead of doing nothing.
                val fallback = Intent(Intent.ACTION_VIEW, Uri.parse(ContactUs.URL))
                runCatching { context.startActivity(fallback) }
            }
    }

    fun openInstagram() {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(ContactUs.INSTAGRAM_URL))
        runCatching { context.startActivity(intent) }
    }

    Surface(modifier = Modifier.fillMaxSize(), color = Color.White) {
        Column(
            modifier = Modifier.fillMaxSize().padding(horizontal = 18.dp, vertical = 10.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                AppBackButton(onClick = onBack)
                Text(
                    "Contact us",
                    modifier = Modifier.padding(start = 6.dp),
                    color = Color(0xFF17151D),
                    fontSize = 21.sp,
                    fontWeight = FontWeight.Bold,
                )
            }

            Spacer(Modifier.height(14.dp))

            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                ContactRow(
                    label = "Email",
                    value = ContactUs.EMAIL,
                    note = "Sankalp's own inbox",
                    onClick = ::openEmail,
                )
                ContactRow(
                    label = "Instagram",
                    value = ContactUs.HANDLE,
                    note = "Follow Sankalp on Instagram",
                    onClick = ::openInstagram,
                )
            }
        }
    }
}

@Composable
private fun ContactRow(
    label: String,
    value: String,
    note: String,
    onClick: () -> Unit,
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = Color.White,
        border = BorderStroke(1.dp, Color(0xFFE6E4EE)),
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().clickable(onClick = onClick).padding(16.dp),
        ) {
            Text(label, color = Color(0xFF8B8694), fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.6.sp)
            Text(value, modifier = Modifier.padding(top = 4.dp), color = Color(0xFF2A2A2A), fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            Text(note, modifier = Modifier.padding(top = 2.dp), color = Color(0xFF8B8694), fontSize = 12.sp)
        }
    }
}
