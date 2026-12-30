package com.indoone.lobby.accounts.addaccount

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.layout.size
import androidx.compose.ui.Alignment
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Keyboard
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.indoone.menu.AppBackButton
import com.indoone.menu.AppBottomNav
import com.indoone.menu.AppTab
import com.indoone.menu.AppTopBar

@Composable
fun AddAccountScreen(
    state: AddAccountState,
    onOtpUriChanged: (String) -> Unit,
    onBack: () -> Unit,
    onScanQr: () -> Unit,
    onEnterSetupKey: () -> Unit,
    onImportOtpUri: (String) -> Unit,
    onMenuClick: () -> Unit = {},
    onSearchClick: () -> Unit = {},
    onAccountsClick: () -> Unit = onBack,
    onLobbyClick: () -> Unit = {},
    onVibeClick: () -> Unit = {},
    onSettingsClick: () -> Unit = {},
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.White),
    ) {
        AppTopBar(onMenuClick = onMenuClick, onSearchClick = onAccountsClick)

        Column(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(start = 18.dp, end = 18.dp, top = 8.dp, bottom = 110.dp),
        ) {
            AppBackButton(onClick = onBack)

            Column(modifier = Modifier.padding(top = 22.dp)) {
                Text(
                    "Add Account",
                    modifier = Modifier.padding(top = 3.dp),
                    color = Color(0xFF17151D),
                    fontSize = 25.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    "Choose how you want to add your TOTP account.",
                    modifier = Modifier.padding(top = 8.dp),
                    color = Color(0xFF2E2A33),
                    fontSize = 14.sp,
                    lineHeight = 20.sp,
                )
            }

            // Two rows of a list, the way the web draws them, not two cards side by side.
            Column(modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) {
                AddAccountOption(
                    icon = Icons.Outlined.QrCode2,
                    title = "Scan QR Code",
                    description = "Use your camera to scan a TOTP QR code.",
                    onClick = onScanQr,
                )
                AddAccountOption(
                    icon = Icons.Outlined.Keyboard,
                    title = "Enter Setup Key",
                    description = "Enter the secret key and account details manually.",
                    onClick = onEnterSetupKey,
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 18.dp)
                    .border(1.dp, Color(0xFFEEE9F1), RoundedCornerShape(18.dp))
                    .background(Color(0xFFFAF9FC), RoundedCornerShape(18.dp))
                    .padding(18.dp),
            ) {
                Text(
                    "PASTE OTPAUTH URI",
                    color = Color(0xFF625D68),
                    fontSize = 10.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 0.4.sp,
                )
                BasicTextField(
                    value = state.otpUri,
                    onValueChange = onOtpUriChanged,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 7.dp)
                        .height(46.dp)
                        .border(1.dp, Color(0xFFE3DFE8), RoundedCornerShape(12.dp))
                        .background(Color(0xFFFBFAFC), RoundedCornerShape(12.dp))
                        .padding(horizontal = 12.dp, vertical = 13.dp),
                    singleLine = true,
                    textStyle = androidx.compose.ui.text.TextStyle(
                        color = Color(0xFF17151D),
                        fontSize = 13.sp,
                    ),
                    decorationBox = { inner ->
                        if (state.otpUri.isBlank()) {
                            Text("otpauth://totp/...", color = Color(0xFF9B95A1), fontSize = 13.sp)
                        }
                        inner()
                    },
                )
                OutlinedButton(
                    onClick = { onImportOtpUri(state.otpUri) },
                    enabled = state.isImportEnabled,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 10.dp)
                        .height(46.dp),
                    shape = RoundedCornerShape(13.dp),
                    border = BorderStroke(1.dp, Color(0xFFE3DFE8)),
                    contentPadding = PaddingValues(horizontal = 12.dp),
                ) {
                    Text(
                        "Import OTP URI",
                        color = Color(0xFF5F5966),
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }

        AppBottomNav(
            activeTab = AppTab.LOBBY,
            onAccountsClick = onAccountsClick,
            onLobbyClick = onLobbyClick,
            onVibeClick = onVibeClick,
            onSettingsClick = onSettingsClick,
        )
    }
}

@Composable
private fun AddAccountOption(
    icon: ImageVector,
    title: String,
    description: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 22.dp, horizontal = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        // The icon sits in the tinted disc the web uses.
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(Color(0xFFF1EFF6)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                modifier = Modifier.size(22.dp),
                tint = Color(0xFF2A2A2A),
            )
        }
        Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(title, color = Color(0xFF14121A), fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
            Text(description, color = Color(0xFF8B8694), fontSize = 12.sp, lineHeight = 17.sp)
        }
    }
}
