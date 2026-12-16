// The product is becoming Sankalp Vibe, and the web client's modules still call each other by
// their old names - 49 of them, about 283 references.
//
// This file is the first step of that rename and it changes nothing on its own: for every old name
// it defines the new one as a getter and a setter over the same property, so both names are the
// same object. A module that still writes window.IndooneX is visible as window.SankalpVibeX, and a
// page that has been moved across and writes SankalpVibeX is visible as IndooneX.
//
// That means the files can move one at a time, in any order, without a flag day and without a page
// that loads an old script breaking. When every caller uses the new name, this file is deleted.
(function () {
  const NAMES = {
    'IndooneAccountEdit': 'SankalpVibeAccountEdit',
    'IndooneAccountsView': 'SankalpVibeAccountsView',
    'IndooneAddAccount': 'SankalpVibeAddAccount',
    'IndooneAddAccountImport': 'SankalpVibeAddAccountImport',
    'IndooneAddAccountManual': 'SankalpVibeAddAccountManual',
    'IndooneAddAccountQr': 'SankalpVibeAddAccountQr',
    'IndooneAuthUI': 'SankalpVibeAuthUI',
    'IndooneBranding': 'SankalpVibeBranding',
    'IndooneChatActions': 'SankalpVibeChatActions',
    'IndooneChatApi': 'SankalpVibeChatApi',
    'IndooneChatHome': 'SankalpVibeChatHome',
    'IndooneChatScroll': 'SankalpVibeChatScroll',
    'IndooneChatStore': 'SankalpVibeChatStore',
    'IndooneCloudAccounts': 'SankalpVibeCloudAccounts',
    'IndooneCloudChat': 'SankalpVibeCloudChat',
    'IndooneFirebase': 'SankalpVibeFirebase',
    'IndooneFirebaseAuth': 'SankalpVibeFirebaseAuth',
    'IndooneFirebaseAuthBase': 'SankalpVibeFirebaseAuthBase',
    'IndooneForgotPassword': 'SankalpVibeForgotPassword',
    'IndooneHome': 'SankalpVibeHome',
    'IndooneHomeAccount': 'SankalpVibeHomeAccount',
    'IndooneHomeScreenshot': 'SankalpVibeHomeScreenshot',
    'IndooneHomeSearch': 'SankalpVibeHomeSearch',
    'IndooneIcons': 'SankalpVibeIcons',
    'IndooneIndoVerification': 'SankalpVibeIndoVerification',
    'IndooneInflight': 'SankalpVibeInflight',
    'IndooneLoginFeature': 'SankalpVibeLoginFeature',
    'IndooneMessages': 'SankalpVibeMessages',
    'IndooneNative': 'SankalpVibeNative',
    'IndooneNavigationIcons': 'SankalpVibeNavigationIcons',
    'IndoonePageState': 'SankalpVibePageState',
    'IndoonePersistence': 'SankalpVibePersistence',
    'IndoonePluginMarks': 'SankalpVibePluginMarks',
    'IndoonePlugins': 'SankalpVibePlugins',
    'IndoonePlusCamera': 'SankalpVibePlusCamera',
    'IndoonePlusFiles': 'SankalpVibePlusFiles',
    'IndoonePlusPhotos': 'SankalpVibePlusPhotos',
    'IndoonePlusSheet': 'SankalpVibePlusSheet',
    'IndooneQrScanner': 'SankalpVibeQrScanner',
    'IndooneSafeLayout': 'SankalpVibeSafeLayout',
    'IndooneSecureSession': 'SankalpVibeSecureSession',
    'IndooneSend': 'SankalpVibeSend',
    'IndooneSignupFeature': 'SankalpVibeSignupFeature',
    'IndooneTotpController': 'SankalpVibeTotpController',
    'IndooneUserData': 'SankalpVibeUserData',
    'IndooneVibe': 'SankalpVibeVibe',
    'IndooneVibeLive': 'SankalpVibeVibeLive',
    'IndooneVoice': 'SankalpVibeVoice',
    'IndooneZoho': 'SankalpVibeZoho',
  };

  Object.keys(NAMES).forEach(function (oldName) {
    const newName = NAMES[oldName];

    if (Object.prototype.hasOwnProperty.call(window, newName)) return;

    Object.defineProperty(window, newName, {
      configurable: true,
      enumerable: false,
      get: function () { return window[oldName]; },
      set: function (value) { window[oldName] = value; },
    });
  });

  window.SANKALP_BRAND_ALIASES = NAMES;
})();
