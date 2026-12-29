const overlay = document.getElementById('overlay');
const modal = document.getElementById('modal');

window.SankalpVibePageState = window.SankalpVibePageState || {
  // The current page is sessionStorage - per tab, gone when the tab closes - so the old name is
  // read as a fallback and the new one is written. The worst case is a tab that reloads once and
  // lands on home instead of where it was.
  key: 'sankalp_current_page',
  legacyKey: 'indoone_current_page',

  set(page) {
    try {
      sessionStorage.setItem(
        this.key,
        String(page || 'home')
      );
    } catch (_) {}

    // The address bar follows the screen: a link copied while on Settings says Settings, not the
    // login screen the tab was opened on.
    // /signup and /signin are addresses of their own; the query is not rewritten there.
    if (window.__SANKALP_KEEP_PATH) return;

    try {
      const name = String(page || 'home');
      const url = new URL(window.location.href);

      // A sign-in or sign-up request in the address is the person's own ask and must survive the
      // first screen the app paints - deleting it there sent /signup to the home screen.
      const asked = url.searchParams.get('screen');
      const authAsk = asked === 'login' || asked === 'signup' || asked === 'forgot-password';

      if (!authAsk && (name === 'home' || name === 'login' || name === 'signup')) {
        if (url.searchParams.has('screen')) {
          url.searchParams.delete('screen');
          history.replaceState(null, '', url.toString());
        }
      } else if (!authAsk && url.searchParams.get('screen') !== name) {
        url.searchParams.set('screen', name);
        history.replaceState(null, '', url.toString());
      }
    } catch (_) {}
  },

  get() {
    try {
      return (
        sessionStorage.getItem(this.key) ||
        sessionStorage.getItem(this.legacyKey) ||
        ''
      );
    } catch (_) {
      return '';
    }
  },

  clear() {
    try {
      sessionStorage.removeItem(this.key);
    } catch (_) {}
  }
};

function clearHomeSubRoute() {
  const hash = window.location.hash || '';

  if (!hash.startsWith('#lobby/accounts/add-account')) return;

  history.replaceState(
    {},
    '',
    window.location.pathname + window.location.search
  );
}

window.openModal = function (html) {
  if (!modal || !overlay) return;

  modal.innerHTML = html;
  overlay.classList.remove('hidden');
};

window.closeOverlay = function (event) {
  if (event.target === overlay) {
    overlay.classList.add('hidden');
  }
};

window.closeModal = function () {
  overlay?.classList.add('hidden');
  // a menu feature is a page of the shell now, so leaving one is part of
  // closing up, not only hiding the dimming layer
  window.closeMenuPage?.();
};

// The Home tab shows the chat page, which is #homeContent.
//
// This used to unhide #content and the account "+" button, because Home was
// the accounts page before the chat moved in. So pressing Home showed the
// accounts page, left the chat hidden, and floated the accounts "+" over the
// composer. Every page that returns to Home went through this one.
window.showHome = function ({ remember = true } = {}) {
  if (remember) {
    window.SankalpVibePageState?.set('home');
  }

  clearHomeSubRoute();
  overlay?.classList.add('hidden');
  window.closeDrawer?.();
  // Any menu page goes too. showHome is reached from the drawer's New Chat and
  // from opening a saved conversation, and both of those happen with a menu
  // page open - which it used to leave on screen underneath Home. closeModal
  // above already does this; showHome did not.
  window.closeAllMenuPages?.();

  document.getElementById('homeContent')?.removeAttribute('hidden');
  document.getElementById('content')?.setAttribute('hidden', '');
  document.getElementById('settingsContent')?.setAttribute('hidden', '');
  document.getElementById('lobbyContent')?.setAttribute('hidden', '');
  document.getElementById('addBtn')?.setAttribute('hidden', '');
  document.getElementById('searchWrap')?.setAttribute('hidden', '');

  document
    .querySelectorAll('.bottom-nav button')
    .forEach(button => button.classList.remove('active'));

  document.getElementById('homeNav')?.classList.add('active');

  window.SankalpVibeChatHome?.init?.();
  window.SankalpVibeChatHome?.refresh?.();
};

window.toast = function (message) {
  let t = document.getElementById('toast');

  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.style.cssText =
      'position:fixed;left:50%;bottom:88px;transform:translateX(-50%);background:#19151f;color:#fff;padding:11px 16px;border-radius:12px;font-size:13px;z-index:9999;box-shadow:0 8px 30px #0003;';
    document.body.appendChild(t);
  }

  t.textContent = message;
  t.style.display = 'block';
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(
    () => {
      t.style.display = 'none';
    },
    1800
  );
};

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpPageState = window.SankalpVibePageState;
