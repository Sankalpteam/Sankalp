(() => {
  // The web counterpart of android/settings/profile/ProfileScreen.kt - the
  // ACCOUNT screen, not the drawer's profile editor, which is menu/profile.
  //
  // This screen is a menu feature, opened by menu/script.js the same way Danger
  // Zone and Log out are: the loader fetches the fragment into #modal, calls
  // this initializer, then shows the page.
  //
  // The app draws three rows here, not two. The third is
  //   ProfileActionRow("Connections & plugins", gmailConnectionSummary)
  // and its description is not a fixed line - ProfileScreen.kt fills it from the
  // Gmail connection status:
  //
  //   "Checking saved connections…"                        while it looks
  //   "Gmail linked · ${status.emailAddress}"               connected, with an address
  //   "Gmail linked to this Sankalp profile"                connected, no address
  //   "Connect Gmail and manage your plugin connections"    not connected
  //   "Could not load saved connections"                    the call failed
  //
  // The same five strings are used here, from the same endpoint the plugins
  // screen reads: api/integrations/gmail/status.

  // One place, not five: see /config.js. A page can override it before this loads.
    // config.js owns the address, and this is read when a request is made rather than when the
  // file loads: the modules load in a fixed order, and a copy captured at load time is how the
  // old host survived in five files after the shared one was fixed.
  function backendBase() {
    const value = String(window.SANKALP_BACKEND || '').replace(/\/+$/, '');

    if (!value) {
      console.error('Sankalp: config.js did not load, so the backend address is unknown.');
    }

    return value;
  }

  function currentUser() {
    return window.SankalpVibeFirebase?.auth?.currentUser || null;
  }

  // The address Indo Account signed in with, kept for a session where the Firebase user is
  // not restored yet.
  function indoAccountEmail() {
    try {
      return String(localStorage.getItem('sankalp_indo_email') || '').trim();
    } catch (_) {
      return '';
    }
  }

  // The app's sentence, word for word, from the status answer.
  function connectionSummary(status) {
    if (status?.connected && String(status.emailAddress || '').trim()) {
      return `Gmail linked · ${String(status.emailAddress).trim()}`;
    }

    if (status?.connected) {
      return 'Gmail linked to this Sankalp profile';
    }

    return 'Connect Gmail and manage your plugin connections';
  }

  async function renderConnections() {
    const node = document.getElementById('profileConnections');

    if (!node) {
      return;
    }

    node.textContent = 'Checking saved connections…';

    const user = currentUser();

    if (!user?.uid) {
      node.textContent = 'Could not load saved connections';
      return;
    }

    try {
      const idToken = await user.getIdToken(false);
      const response = await fetch(
        `${backendBase()}/api/integrations/gmail/status?user_id=${encodeURIComponent(user.uid)}`,
        { headers: { Authorization: `Bearer ${idToken}` } }
      );

      if (!response.ok) {
        window.sankalpError?.report(new Error(`${response.status} from the profile request`), 'profile');
        throw new Error(window.sankalpError?.fromStatus(response.status) || 'Something went wrong.');
      }

      const status = await response.json().catch(() => ({}));
      node.textContent = connectionSummary(status);
    } catch (_) {
      node.textContent = 'Could not load saved connections';
    }
  }

  async function renderProfile() {
    const user = currentUser();
    const email = document.getElementById('profileEmail');
    const phone = document.getElementById('profilePhone');

    if (email) {
      email.textContent =
        String(user?.email || '').trim() ||
        indoAccountEmail() ||
        'Email not available';
    }

    if (phone) {
      phone.textContent = 'Mobile number not set';
    }

    if (!user || !phone) {
      return;
    }

    try {
      const db = window.SankalpVibeFirebase?.database;

      if (!db) {
        return;
      }

      const snapshot = await db
        .ref(`users/${user.uid}/profile/mobile`)
        .once('value');

      const mobile =
        window.SankalpVibeFirebaseAuthBase?.normalizeMobile?.(
          snapshot.val() || ''
        ) || String(snapshot.val() || '');

      phone.textContent =
        mobile || 'Mobile number not set';
    } catch (_) {
      phone.textContent =
        'Mobile number not available';
    }
  }

  window.initMenuAccount = function () {
    const page = document.getElementById('modal');

    if (!page) {
      return false;
    }

    void renderProfile();
    void renderConnections();

    page
      .querySelectorAll('[data-profile-action]')
      .forEach(button => {
        const action = button.dataset.profileAction;

        if (action === 'mobile') {
          button.addEventListener(
            'click',
            () => window.openMenuFeature?.('change-mobile-number')
          );
        }

        if (action === 'email') {
          button.addEventListener(
            'click',
            () => window.openMenuFeature?.('change-email')
          );
        }

        // The app's onPluginsClick opens the Plugins screen, which is where
        // Gmail is actually connected and disconnected.
        if (action === 'plugins') {
          button.addEventListener(
            'click',
            () => window.openMenuFeature?.('plugins')
          );
        }
      });

    return true;
  };
})();

// The default language, kept on this device.
//
// Sankalp Vibe greets a person by name when it connects, and it should greet them in their own
// language. Nothing else in the product stores a language, so this is the one place it is set and
// the one place it is read. English is the default when it has never been chosen, because a
// greeting in a language someone did not pick is worse than one in the language the app already
// speaks.
const LANGUAGE_KEY = 'sankalp_default_language';
const LANGUAGE_DEFAULT = 'en-IN';

(function () {
  const field = document.getElementById('profileLanguage');
  if (!field) return;

  let stored = '';
  try { stored = localStorage.getItem(LANGUAGE_KEY) || ''; } catch (error) {}

  field.value = stored || LANGUAGE_DEFAULT;

  field.addEventListener('change', function () {
    try {
      localStorage.setItem(LANGUAGE_KEY, field.value);
    } catch (error) {
      return;
    }
  });
})();
