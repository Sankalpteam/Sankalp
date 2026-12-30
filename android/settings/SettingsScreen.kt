package com.indoone.settings

import android.app.Activity
import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.MailOutline
import androidx.compose.material.icons.outlined.PrivacyTip
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Logout
import androidx.compose.material.icons.outlined.NotificationsNone
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.indoone.authentication.AuthActivity
import com.indoone.menu.dataprivacy.DataPrivacyMenuScreen
import com.indoone.menu.privacypolicy.PrivacyPolicyScreen
import com.indoone.menu.security.SecurityScreen
import com.indoone.menu.termsofuse.TermsOfUseScreen
import com.indoone.menu.about.MenuAboutScreen
import com.indoone.menu.AppBottomNav
import com.indoone.menu.AppChevron
import com.indoone.menu.AppTab
import com.indoone.menu.AppTopBar
import com.indoone.settings.applock.AppLockScreen
import com.indoone.settings.applock.AppLockStore
import com.indoone.settings.applock.AppLockViewModel
import com.indoone.settings.applock.changeapplock.ChangeAppLockScreen
import com.indoone.settings.applock.disableapplock.DisableAppLockScreen
import com.indoone.settings.applock.setapplock.SetAppLockScreen
import com.indoone.settings.autolock.AutoLockScreen
import com.indoone.settings.autolock.AutoLockStore
import com.indoone.settings.biometric.BiometricAuthenticator
import com.indoone.settings.biometric.BiometricUnlockStore
import com.indoone.settings.dangerzone.DangerZoneScreen
import com.indoone.settings.logout.LogoutScreen

private val ProfileIcon = Icons.Outlined.Person
private val LockIcon = Icons.Outlined.Lock
private val BiometricIcon = Icons.Outlined.Fingerprint
private val TimerIcon = Icons.Outlined.Timer
private val InfoIcon = Icons.Outlined.Info
private val NotificationsIcon = Icons.Outlined.NotificationsNone
@Composable
private fun SettingsSectionLabel(text: String) {
    Text(
        text = text,
        modifier = Modifier.padding(start = 4.dp, top = 18.dp, bottom = 6.dp),
        color = Color(0xFFA09BAB),
        fontSize = 11.sp,
        letterSpacing = 1.2.sp,
        fontWeight = FontWeight.ExtraBold,
    )
}

private val DangerZoneIcon = Icons.Outlined.WarningAmber
private val LogoutIcon = Icons.Outlined.Logout

private val ItemTitleColor = Color(0xFF2C2733)

// The colour the app already uses for a warning that cannot be undone - the same red the
// Danger Zone screen draws its own headings in, so "this ends something" reads the same
// everywhere in Settings.
private val DestructiveColor = Color(0xFFC62828)

@Composable
fun SettingsScreen(
    onMenuClick: () -> Unit = {},
    onProfileClick: () -> Unit = {},
    onAccountsClick: () -> Unit = {},
    onLobbyClick: () -> Unit = {},
    onVibeClick: () -> Unit = {},
    onSettingsClick: () -> Unit = {},
    onNotificationsClick: () -> Unit = {},
    onCheckForUpdates: () -> Unit = {},
    onContactUs: () -> Unit = {},
    startAtAppLock: Boolean = false,
    // Log out in the menu comes here rather than signing out on the spot: the log-out page is
    // where the confirmation is, and one place that ends a session is easier to be sure of than
    // two.
    startAtLogout: Boolean = false,
    onStartAtLogoutHandled: () -> Unit = {},
    onStartAtAppLockHandled: () -> Unit = {},
) {
    val context = LocalContext.current
    val activity = context as? Activity
    val appLockStore = remember { AppLockStore(context) }
    val biometricStore = remember { BiometricUnlockStore(context) }
    val autoLockStore = remember { AutoLockStore(context) }
    val biometricAuthenticator = remember { activity?.let(::BiometricAuthenticator) }
    val flow = remember { AppLockViewModel() }
    val versionName = remember { installedVersionName(context) }

    var appLockPage by remember { mutableStateOf(false) }
    var biometricAfterPin by remember { mutableStateOf(false) }
    var autoLockPage by remember { mutableStateOf(false) }
    var dangerZonePage by remember { mutableStateOf(false) }
    var legalPage by remember { mutableStateOf("") }
    var aboutPage by remember { mutableStateOf(false) }
    var logoutPage by remember { mutableStateOf(false) }
    var biometricOn by remember { mutableStateOf(biometricStore.isEnabled()) }
    var showAppLockRequired by remember { mutableStateOf(false) }
    var showBiometricUnavailable by remember { mutableStateOf(false) }
    var biometricError by remember { mutableStateOf<String?>(null) }

    // "Lock App" in the menu sends you here when no App PIN is set yet, so you land
    // straight on the App Lock setup rather than on the top of Settings.
    LaunchedEffect(startAtLogout) {
        if (startAtLogout) {
            logoutPage = true
            onStartAtLogoutHandled()
        }
    }

    LaunchedEffect(startAtAppLock) {
        if (startAtAppLock) {
            flow.sync(appLockStore.isEnabled())
            appLockPage = true
            onStartAtAppLockHandled()
        }
    }

    fun resetToSettings() {
        flow.sync(appLockStore.isEnabled())
        flow.setStep(AppLockViewModel.Step.NONE)
        appLockPage = false
    }

    // Turns the fingerprint on once the App PIN has been given.
    fun enableBiometricNow() {
        val authenticator = biometricAuthenticator
        if (authenticator == null || !authenticator.canAuthenticate()) {
            showBiometricUnavailable = true
            return
        }
        authenticator.authenticate(
            onSuccess = { biometricStore.setEnabled(true); biometricOn = true; biometricError = null },
            onError = { message -> biometricError = message },
        )
    }

    fun requestBiometricEnable() {
        if (!appLockStore.isEnabled()) {
            showAppLockRequired = true
            return
        }
        val authenticator = biometricAuthenticator
        if (authenticator == null || !authenticator.canAuthenticate()) {
            showBiometricUnavailable = true
            return
        }
        // The App PIN is asked once before biometric is turned on: a fingerprint already enrolled
        // on the phone is not proof that the person holding it is the account's owner.
        biometricAfterPin = true
        flow.sync(true)
        flow.startChange()
        appLockPage = true
    }

    if (showAppLockRequired) {
        AlertDialog(
            onDismissRequest = { showAppLockRequired = false },
            title = { Text("App Lock required") },
            text = { Text("Set App Lock before enabling Biometric Unlock.") },
            confirmButton = {
                TextButton(onClick = {
                    showAppLockRequired = false
                    flow.sync(appLockStore.isEnabled())
                    flow.startCreate()
                    appLockPage = true
                }) { Text("Set App Lock") }
            },
            dismissButton = { TextButton(onClick = { showAppLockRequired = false }) { Text("Cancel") } },
        )
    }

    if (showBiometricUnavailable) {
        AlertDialog(
            onDismissRequest = { showBiometricUnavailable = false },
            title = { Text("Biometric unavailable") },
            text = { Text("Set up a supported fingerprint or device biometric on this Android device first.") },
            confirmButton = { TextButton(onClick = { showBiometricUnavailable = false }) { Text("OK") } },
        )
    }

    biometricError?.let { message ->
        AlertDialog(
            onDismissRequest = { biometricError = null },
            title = { Text("Biometric Unlock") },
            text = { Text(message) },
            confirmButton = { TextButton(onClick = { biometricError = null }) { Text("OK") } },
        )
    }

    // The screen behind the App Lock sheet stays readable but soft, the way a blurred backdrop
    // reads as "this is a sheet over the page", not as a broken screen.
    Surface(
        Modifier.fillMaxSize().blur(if (appLockPage || dangerZonePage || logoutPage) 16.dp else 0.dp),
        color = Color.White,
    ) {
        Column(Modifier.fillMaxSize()) {
            AppTopBar(onMenuClick = onMenuClick)
            Column(
                Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 18.dp, vertical = 18.dp),
            ) {
                Column(Modifier.padding(top = 6.dp, bottom = 10.dp)) {
                    Text("Settings", Modifier.padding(top = 3.dp), color = Color(0xFF1F1B24), fontSize = 26.sp, lineHeight = 29.sp, fontWeight = FontWeight.Bold)
                    Text("Manage your account, security and app preferences.", Modifier.padding(top = 7.dp), color = Color(0xFF77717F), fontSize = 12.sp, lineHeight = 19.sp)
                }

                SettingsSectionLabel("PROFILE")
                SettingsMenuItem(ProfileIcon, "Profile", subtitle = "Your name, email and mobile number", onClick = onProfileClick)

                SettingsSectionLabel("SECURITY")

                SettingsMenuItem(LockIcon, "App Lock") {
                    flow.sync(appLockStore.isEnabled())
                    appLockPage = true
                }
                SettingsMenuToggle(BiometricIcon, "Biometric Unlock", biometricOn) { enabled ->
                    if (enabled) {
                        requestBiometricEnable()
                    } else {
                        biometricStore.setEnabled(false)
                        biometricOn = false
                        biometricError = null
                    }
                }
                SettingsMenuItem(TimerIcon, "Auto-Lock") { autoLockPage = true }

                SettingsSectionLabel("APP")
                SettingsMenuItem(NotificationsIcon, "Notifications", onClick = onNotificationsClick)
                SettingsMenuAction(
                    icon = InfoIcon,
                    title = "Version",
                    subtitle = versionName,
                    action = "Check for updates",
                    onClick = onCheckForUpdates,
                )

                SettingsSectionLabel("LEGAL")
                SettingsMenuItem(Icons.Outlined.Description, "Terms of Use", subtitle = "The rules for using Sankalp") { legalPage = "terms" }
                SettingsMenuItem(Icons.Outlined.Visibility, "Privacy Policy", subtitle = "What we collect and how we use it") { legalPage = "privacy" }
                SettingsMenuItem(Icons.Outlined.PrivacyTip, "Data & Privacy", subtitle = "Your data and the choices you have") { legalPage = "data" }
                SettingsMenuItem(Icons.Outlined.Security, "Security", subtitle = "How your account and data are protected") { legalPage = "security" }

                SettingsSectionLabel("ABOUT")
                SettingsMenuItem(InfoIcon, "About Sankalp", subtitle = "What Sankalp is and who makes it") { aboutPage = true }
                SettingsMenuItem(Icons.Outlined.MailOutline, "Contact us", subtitle = "Reach the team on email or Instagram", onClick = onContactUs)

                SettingsSectionLabel("ACCOUNT")
                SettingsMenuItem(DangerZoneIcon, "Danger Zone", subtitle = "Delete your account - this cannot be undone") { dangerZonePage = true }
                SettingsSectionLabel("SESSION")
                SettingsMenuItem(
                    icon = LogoutIcon,
                    title = "Log out",
                    subtitle = "Sign out on this device",
                    onClick = { logoutPage = true },
                    destructive = true,
                )

                Spacer(Modifier.height(8.dp))
            }
            AppBottomNav(AppTab.SETTINGS, onAccountsClick, onLobbyClick, onVibeClick, onSettingsClick)
        }
    }

    if (appLockPage) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0x3319141F))
                // A tap on the empty area closes the sheet, the way a dialog does on a phone
                // with no pointer to cancel with.
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = ::resetToSettings,
                ),
            contentAlignment = Alignment.BottomCenter,
        ) {
            val state by flow.state.collectAsState()
            Box(
                modifier = Modifier.clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = {},
                ),
            ) {
            when (state.step) {
                AppLockViewModel.Step.CREATE -> SetAppLockScreen(state.pin, state.error, flow::appendDigit, flow::backspace, flow::clear, {
                    if (state.pin.length !in 4..12) flow.error("PIN must contain 4–12 digits.")
                    else runCatching { appLockStore.setPin(state.pin) }
                        .onSuccess { resetToSettings() }
                        .onFailure { flow.error("Could not create App PIN.") }
                }, ::resetToSettings)
                AppLockViewModel.Step.CURRENT -> ChangeAppLockScreen(
                    "Verify current PIN",
                    "Enter your current App PIN to continue.",
                    state.pin,
                    state.error,
                    "Continue",
                    flow::appendDigit,
                    flow::backspace,
                    flow::clear,
                    {
                        if (appLockStore.verifyPin(state.pin)) {
                            if (biometricAfterPin) {
                                biometricAfterPin = false
                                resetToSettings()
                                enableBiometricNow()
                            } else {
                                flow.setStep(AppLockViewModel.Step.NEW)
                                flow.resetInput()
                            }
                        } else flow.error("Incorrect current PIN")
                    },
                    ::resetToSettings,
                )
                AppLockViewModel.Step.NEW -> ChangeAppLockScreen(
                    "Create new PIN",
                    "Choose a new 4–12 digit App PIN.",
                    state.pin,
                    state.error,
                    "Continue",
                    flow::appendDigit,
                    flow::backspace,
                    flow::clear,
                    {
                        if (state.pin.length in 4..12) {
                            flow.setNewPin(state.pin)
                            flow.setStep(AppLockViewModel.Step.CONFIRM)
                            flow.resetInput()
                        } else flow.error("PIN must contain 4–12 digits.")
                    },
                    ::resetToSettings,
                )
                AppLockViewModel.Step.CONFIRM -> ChangeAppLockScreen(
                    "Confirm new PIN",
                    "Enter the new App PIN again to confirm it.",
                    state.pin,
                    state.error,
                    "Change PIN",
                    flow::appendDigit,
                    flow::backspace,
                    flow::clear,
                    {
                        if (state.pin != state.newPin) flow.error("New PINs do not match")
                        else runCatching { appLockStore.setPin(state.newPin) }
                            .onSuccess { resetToSettings() }
                            .onFailure { flow.error("Could not change App PIN.") }
                    },
                    ::resetToSettings,
                )
                AppLockViewModel.Step.DISABLE -> DisableAppLockScreen(
                    state.pin,
                    state.error,
                    flow::appendDigit,
                    flow::backspace,
                    flow::clear,
                    {
                        if (appLockStore.verifyPin(state.pin)) {
                            appLockStore.clear()
                            biometricStore.setEnabled(false)
                            biometricOn = false
                            resetToSettings()
                        } else flow.error("Incorrect current PIN")
                    },
                    ::resetToSettings,
                )
                else -> AppLockScreen(
                    appLockStore.isEnabled(),
                    { flow.startCreate(); appLockPage = true },
                    { flow.startChange(); appLockPage = true },
                    { flow.startDisable(); appLockPage = true },
                    ::resetToSettings,
                )
            }
            }
        }
    }

    if (autoLockPage) {
        AutoLockScreen(
            autoLockStore.minutes(),
            appLockStore.isEnabled(),
            biometricStore.isEnabled(),
            { autoLockStore.setMinutes(it); autoLockPage = false },
            { autoLockPage = false },
        )
    }

    if (legalPage.isNotEmpty()) {
        when (legalPage) {
            "terms" -> TermsOfUseScreen(onBack = { legalPage = "" }, onAccountsClick = onAccountsClick, onLobbyClick = onLobbyClick, onVibeClick = onVibeClick, onSettingsClick = onSettingsClick)
            "privacy" -> PrivacyPolicyScreen(onBack = { legalPage = "" }, onAccountsClick = onAccountsClick, onLobbyClick = onLobbyClick, onVibeClick = onVibeClick, onSettingsClick = onSettingsClick)
            "data" -> DataPrivacyMenuScreen(onBack = { legalPage = "" })
            "security" -> SecurityScreen(onBack = { legalPage = "" }, onAccountsClick = onAccountsClick, onLobbyClick = onLobbyClick, onVibeClick = onVibeClick, onSettingsClick = onSettingsClick)
        }
        return
    }
    if (aboutPage) {
        MenuAboutScreen(onBack = { aboutPage = false }, onAccountsClick = onAccountsClick, onLobbyClick = onLobbyClick, onVibeClick = onVibeClick, onSettingsClick = onSettingsClick)
        return
    }
    if (dangerZonePage) {
        DangerZoneScreen(
            onBack = { dangerZonePage = false },
            onAccountsClick = onAccountsClick,
            onLobbyClick = onLobbyClick,
            onVibeClick = onVibeClick,
            onSettingsClick = onSettingsClick,
        )
    }

    if (logoutPage) {
        LogoutScreen(
            onDismiss = { logoutPage = false },
            onLoggedOut = {
                logoutPage = false
                context.startActivity(
                    Intent(context, AuthActivity::class.java).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                    },
                )
                activity?.finish()
            },
        )
    }
}

/** The rounded icon tile the main menu uses for every entry. */
@Composable
private fun SettingsMenuIcon(icon: ImageVector, tint: Color = Color(0xFF51627D)) {
    Surface(
        modifier = Modifier.size(32.dp),
        shape = RoundedCornerShape(10.dp),
        color = Color.Transparent,
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Brush.linearGradient(listOf(Color.White, Color(0xFFF3EFFA)))),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, null, Modifier.size(18.dp), tint = tint)
        }
    }
}

@Composable
private fun SettingsMenuRow(
    icon: ImageVector,
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    // A row that cannot be undone is drawn in the colour of that: logging out ends the session
    // on this device, and it should not look like the rows that open a page.
    //
    // It sits before onClick and trailing on purpose: a trailing lambda binds to the last
    // parameter, so a flag placed after them would swallow every existing call's block.
    destructive: Boolean = false,
    onClick: (() -> Unit)? = null,
    trailing: @Composable (() -> Unit)? = null,
) {
    // The same card the accounts use in the Lobby and the notification toggles use:
    // a rounded white box, a light border and a small shadow.
    val cardModifier = modifier
        .fillMaxWidth()
        .padding(vertical = 5.dp)
    val cardShape = RoundedCornerShape(18.dp)
    val cardBorder = BorderStroke(1.dp, Color(0xFFECE9F0))
    val card: @Composable () -> Unit = {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                // One height for every row. The row with the switch was taller than the
                // rest, because a switch insists on a 48dp touch target; the others were
                // a minimum of 56dp. 64dp leaves exactly that 48dp inside the padding.
                .height(64.dp)
                .padding(horizontal = 14.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            SettingsMenuIcon(icon, tint = if (destructive) DestructiveColor else Color(0xFF51627D))
            Column(
                modifier = Modifier.weight(1f).padding(start = 12.dp),
            ) {
                Text(
                    text = title,
                    color = if (destructive) DestructiveColor else ItemTitleColor,
                    fontSize = 13.sp,
                    lineHeight = 17.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                if (subtitle != null) {
                    Text(
                        text = subtitle,
                        modifier = Modifier.padding(top = 2.dp),
                        color = Color(0xFF77717F),
                        fontSize = 11.sp,
                        lineHeight = 15.sp,
                    )
                }
            }
            trailing?.invoke()
        }
    }

    if (onClick != null) {
        Surface(
            onClick = onClick,
            modifier = cardModifier,
            shape = cardShape,
            color = Color.White,
            border = cardBorder,
            shadowElevation = 2.dp,
        ) { card() }
    } else {
        Surface(
            modifier = cardModifier,
            shape = cardShape,
            color = Color.White,
            border = cardBorder,
            shadowElevation = 2.dp,
        ) { card() }
    }
}

@Composable
private fun SettingsMenuItem(
    icon: ImageVector,
    title: String,
    subtitle: String? = null,
    destructive: Boolean = false,
    onClick: () -> Unit,
) {
    SettingsMenuRow(
        icon = icon,
        title = title,
        subtitle = subtitle,
        onClick = onClick,
        destructive = destructive,
    ) {
        AppChevron(contentDescription = "Open $title")
    }
}

@Composable
private fun SettingsMenuAction(
    icon: ImageVector,
    title: String,
    subtitle: String? = null,
    action: String,
    onClick: () -> Unit,
) {
    SettingsMenuRow(
        icon = icon,
        title = title,
        subtitle = subtitle,
        onClick = onClick,
    ) {
        Text(action, color = Color(0xFF20883E), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun SettingsMenuToggle(
    icon: ImageVector,
    title: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
) {
    SettingsMenuRow(icon = icon, title = title) {
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color.White,
                checkedTrackColor = Color(0xFF2A2A2A),
                checkedBorderColor = Color(0xFF2A2A2A),
            ),
        )
    }
}

/** The real installed version, so this row never shows a build number. */
private fun installedVersionName(context: android.content.Context): String = runCatching {
    context.packageManager.getPackageInfo(context.packageName, 0).versionName
}.getOrNull().orEmpty()
