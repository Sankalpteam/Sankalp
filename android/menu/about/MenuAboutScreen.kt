package com.indoone.menu.about

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.Icon
import com.indoone.menu.AppBackButton
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.indoone.R

private val AboutPurple = Color(0xFF2A2A2A)
private val AboutInk = Color(0xFF211D27)
private val AboutMuted = Color(0xFF756F7F)
private val AboutBorder = Color(0xFFE6E4EE)
private val AboutChip = Color(0xFFF1EFF6)

private data class AboutFact(val label: String, val value: String)

@Composable
fun MenuAboutScreen(
    onBack: () -> Unit,
    onAccountsClick: () -> Unit,
    onLobbyClick: () -> Unit,
    onVibeClick: () -> Unit,
    onSettingsClick: () -> Unit,
) {
    val facts = listOf(
        AboutFact("Sync", "Secure cloud sync across your signed-in devices"),
        AboutFact("OTP standard", "TOTP • 6/8 digits • SHA-1 / SHA-256 / SHA-512"),
        AboutFact("Account storage", "Cloud synced with your Sankalp account"),
        AboutFact("WHAT SANKALP IS", "An assistant app by Indo Workspace. Ask in any of 22 Indian languages, keep your one-time codes beside the conversation, and connect the accounts you already work in."),
        AboutFact("Android and web", "One account: a conversation started on the phone continues in the browser, at the message you stopped at."),
        AboutFact("Free", "No trial, no card and no ads. Usage limits exist so the service stays available for everyone."),
        AboutFact("WHAT IT DOES", "Chat with attachments and voice input, Vibe live voice, an authenticator beside the chat, plugins for Gmail, Zoho Mail and GitHub, memory you can review and delete, and masking of Aadhaar, PAN, IFSC, UPI, card numbers, phone numbers and email addresses before the model sees them."),
        AboutFact("THE COMPANY", "Indo Workspace — a registered MSME and pure-play Indian product company. Sankalp is one of its apps."),
        AboutFact("Made in India", "Built in India, for India first: languages, identifiers and the way people actually type on a phone."),
        AboutFact("Website", "indoworkspace.in"),
        AboutFact("REACH US", "contactsankalp@indoworkspace.in — Sankalp's own inbox. contact@indoworkspace.in — the company address for Indo Workspace. Instagram @ai__sankalp."),
        AboutFact("Legal", "Privacy Policy • Terms of Service"),
        AboutFact("Licenses", "Open Source Licenses"),
    )

    Surface(modifier = Modifier.fillMaxSize(), color = Color.White) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 18.dp, vertical = 10.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                // The round back chip every other screen uses.
                AppBackButton(onClick = onBack)
                Text(
                    "About Sankalp",
                    modifier = Modifier.padding(start = 4.dp),
                    color = Color(0xFF2C2733),
                    fontSize = 21.sp,
                    fontWeight = FontWeight.Bold,
                )
            }

            Spacer(Modifier.height(12.dp))

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(18.dp),
                    color = AboutChip,
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Image(
                            painter = painterResource(R.drawable.sankalp_logo),
                            contentDescription = "Sankalp logo",
                            modifier = Modifier.size(52.dp),
                        )
                        Column(modifier = Modifier.weight(1f).padding(start = 14.dp)) {
                            Text(
                                text = "Sankalp",
                                color = AboutInk,
                                fontSize = 18.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = "Securely generate and manage time-based one-time passwords for your accounts.",
                                modifier = Modifier.padding(top = 4.dp),
                                color = AboutMuted,
                                fontSize = 12.sp,
                                lineHeight = 18.sp,
                            )
                        }
                    }
                }

                facts.forEach { fact ->
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(16.dp),
                        color = Color.White,
                        border = BorderStroke(1.dp, AboutBorder),
                        shadowElevation = 1.dp,
                    ) {
                        Column(modifier = Modifier.fillMaxWidth().padding(14.dp)) {
                            Text(
                                text = fact.label,
                                color = AboutPurple,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 0.6.sp,
                            )
                            Text(
                                text = fact.value,
                                modifier = Modifier.padding(top = 4.dp),
                                color = AboutInk,
                                fontSize = 13.sp,
                                lineHeight = 19.sp,
                            )
                        }
                    }
                }

                Box(Modifier.fillMaxWidth().height(4.dp))
            }
        }
    }

    @Suppress("UNUSED_VARIABLE")
    val keepNavigationContract = onAccountsClick to onLobbyClick to onVibeClick to onSettingsClick
}
