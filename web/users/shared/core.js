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

    // The address bar follows the screen: /app/lobby, /app/settings. Home is the plain /app/.
    if (window.__SANKALP_KEEP_PATH) return;

    // The sign-in and sign-up pages have addresses of their own; a screen change must not put
    // /app/home back over them while the account screen is what is on display.
    if (/^\/(signin|signup)\/?$/.test(window.location.pathname)) return;

    try {
      const name = String(page || 'home');
      const asked = new URLSearchParams(window.location.search).get('screen');

      if (asked === 'login' || asked === 'signup' || asked === 'forgot-password') return;

      // A menu page (a path of its own, like /app/memory) is not replaced by the screen it sits
      // over: that would put the address back to /app/home and lose the page.
      const menu = (window.location.pathname.match(/^\/app\/([a-z-]+)/) || [])[1];
      if (menu && !['home', 'lobby', 'settings', 'add-account'].includes(menu) && window.isMenuPath?.(menu)) {
        return;
      }

      const target = '/app/' + encodeURIComponent(name);
      const signInCode = new URLSearchParams(window.location.search).get('code');
      const keepCode = signInCode ? `?code=${encodeURIComponent(signInCode)}` : '';
      const here = window.location.pathname.replace(/\/+$/, '') || '/app';

      if (here !== target.replace(/\/+$/, '') || keepCode) {
        history.replaceState(null, '', target + keepCode + window.location.hash);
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

  if (!hash.startsWith('#add-account')) return;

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
