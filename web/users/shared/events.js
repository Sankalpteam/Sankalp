
  // The session key is written under both names while the console pages move across, so reading
  // one name and clearing one name is how a signed-out developer stays verified. Every read here
  // accepts either, and every clear removes both.
  const AUTH_KEYS = [
    'sankalp_otp_verified_uid',
    'indoone_otp_verified_uid',
    // Signing in through Indo Account leaves this one behind.
    'sankalp_indo_account',
  ];
  const AUTH_UID_KEYS = [
    'sankalp_authenticated_uid',
    'indoone_authenticated_uid',
  ];

  // If the session never answers, show the page anyway. A screen that stays blank because a listener
  // did not fire is worse than the flash this was added to remove.
  function revealPage() {
    document.documentElement.classList.remove('booting');
    window.clearTimeout(window.__sankalpBootWatchdog);
  }

  // Ten seconds, not four.
  //
  // Four was short enough that a hard refresh - nothing cached, the auth SDK downloading, the session
  // round trip - hit the watchdog before the answer arrived. The page was revealed showing the sign-in
  // screen, and then the session landed and it switched away. That is the flash you see: not a
  // rendering bug, this timer.
  window.__sankalpBootWatchdog = window.setTimeout(revealPage, 10000);

  function authUid() {
    for (const key of AUTH_KEYS) {
      const value = localStorage.getItem(key);
      if (value) return value;
    }
    return null;
  }

  function clearAuthKeys() {
    for (const key of [...AUTH_KEYS, ...AUTH_UID_KEYS, 'sankalp_session_token']) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  }
(() => {
  const $ = id => document.getElementById(id);
  const overlay = $('overlay');
  const ADD_ROUTE_PREFIX = '/app/add-account';

  let authResolved = false;
  let authGateRunning = false;
  let authStateResolved = false;

  function markAuthReady() {
    if (authResolved) return;

    authResolved = true;
    document.body.classList.add('auth-ready');
    document.body.classList.remove('auth-boot');
  }

  function renderLoginNow() {
    // An Indo Account sign-in is in flight or completed. It has no Firebase currentUser,
    // so without these checks the boot gate drew the sign-in screen over it and, after
    // five seconds, erased the session flag.
    if (window.__sankalpIndoSigningIn) {
      return false;
    }

    if (localStorage.getItem('sankalp_indo_account')) {
      markAuthReady();
      return false;
    }

    // A signed-in session must never be covered by the sign-in screen. This
    // used to call showLogin() whenever the overlay was not already showing an
    // .auth-page, which put the beige backdrop back over the app after a
    // restored session - the half-page of colour in the bug report.
    if (window.SankalpVibeFirebase?.auth?.currentUser) {
      markAuthReady();
      return false;
    }

    // /signup is its own page: opening the sign-in screen over it would show the same
    // screen for both addresses.
    if (/^\/signup\/?$/.test(window.location.pathname)) {
      markAuthReady();
      return false;
    }

    try {
      if (window.SankalpVibeAuthUI?.showLogin) {
        const overlayNode = $('overlay');
        const modal = $('modal');
        const authOpen = document.body.classList.contains('auth-open');
        const activeInput = document.activeElement;
        const authInputFocused =
          !!activeInput &&
          !!activeInput.closest?.('#modal') &&
          !!activeInput.matches?.(
            'input, textarea, [contenteditable="true"]'
          );

        if (
          authOpen &&
          overlayNode &&
          !overlayNode.classList.contains('hidden') &&
          modal?.querySelector('.auth-page')
        ) {
          markAuthReady();
          return true;
        }

        if (authInputFocused) {
          markAuthReady();
          return true;
        }

        window.SankalpVibeAuthUI.showLogin();
        markAuthReady();
        return true;
      }
    } catch (error) {
      console.error('Sankalp login UI error:', error);
    }

    return false;
  }

  function bindClick(element, handler) {
    if (
      !element ||
      element.dataset.indooneBound === 'true'
    ) {
      return;
    }

    element.dataset.indooneBound = 'true';
    element.addEventListener('click', handler);
  }

  // One implementation, in shared/core.js, so the tab, the brand button and
  // the menu all land in the same place.
  // The app's search field is hidden until the top-bar search icon is tapped
  // (AccountsScreen.kt: searchVisible starts false), and the icon itself is
  // drawn only where the search field lives. The web draws it on the accounts
  // screen and nowhere else.
  function setSearchControlVisible(visible) {
    $('searchBtn')?.toggleAttribute('hidden', !visible);

    if (!visible) {
      $('searchWrap')?.setAttribute('hidden', '');
    }
  }

  function showHome(options) {
    closeDrawer();
    closeModal();
    setSearchControlVisible(false);
    window.showHome?.(options);
  }

  function showAccounts({ remember = true } = {}) {
    if (remember) {
      window.SankalpVibePageState?.set('home');
    }

    closeDrawer();
    closeModal();

    $('homeContent')?.setAttribute('hidden', '');
    $('content')?.removeAttribute('hidden');
    $('settingsContent')?.setAttribute('hidden', '');
    $('lobbyContent')?.setAttribute('hidden', '');
    $('addBtn')?.removeAttribute('hidden');
    setSearchControlVisible(true);
    $('homeNav')?.classList.add('active');
    $('lobbyNav')?.classList.remove('active');
    $('settingsNav')?.classList.remove('active');

    window.SankalpVibeHome?.restoreHome?.();
  }

  // The menu's Accounts row means the accounts page. It used to click the Home
  // tab, which shows the chat page, so the row landed on the wrong screen.
  window.showAccounts = showAccounts;

  function showSettingsPanel({ remember = true } = {}) {
    if (remember) {
      window.SankalpVibePageState?.set('settings');
    }

    closeDrawer();
    $('homeContent')?.setAttribute('hidden', '');
    $('content')?.removeAttribute('hidden');
    $('lobbyContent')?.setAttribute('hidden', '');
    $('addBtn')?.setAttribute('hidden', '');
    setSearchControlVisible(false);
    $('settingsNav')?.classList.add('active');
    $('homeNav')?.classList.remove('active');
    $('lobbyNav')?.classList.remove('active');

    window.showSettings?.({ remember: false });
  }

  // Lobby is the accounts screen. AccountsScreen.kt is what the app shows when
  // Lobby is the active tab - "Your accounts", the Sort button, a row per
  // account with its code and countdown, and the "+" button - and the web has
  // had that screen all along behind #content. The tab used to open a
  // placeholder saying the Lobby was still being built, which was wrong.
  //
  // The accounts page itself is showAccounts above; this is the same view with
  // Lobby carrying the active tab instead of Home.
  function showLobbyPanel({ remember = true } = {}) {
    closeDrawer();
    closeModal();

    $('homeContent')?.setAttribute('hidden', '');
    $('content')?.removeAttribute('hidden');
    $('settingsContent')?.setAttribute('hidden', '');
    $('lobbyContent')?.setAttribute('hidden', '');
    $('addBtn')?.removeAttribute('hidden');
    setSearchControlVisible(true);

    $('lobbyNav')?.classList.add('active');
    $('homeNav')?.classList.remove('active');
    $('settingsNav')?.classList.remove('active');

    window.SankalpVibeHome?.restoreHome?.();

    // After restoreHome: it sets the page to home, and that put the address back to /app/home
    // the moment Lobby was chosen.
    if (remember) {
      window.SankalpVibePageState?.set('lobby');
    }
  }

  function clearStaleAddAccountRoute() {
    if (!window.location.hash.startsWith(ADD_ROUTE_PREFIX)) {
      return;
    }

    history.replaceState(
      {},
      '',
      window.location.pathname + window.location.search
    );
  }

  async function restoreSavedPage() {
    const hash = window.location.pathname || '';
    const savedPage =
      window.SankalpVibePageState?.get?.() || 'home';

    // A menu page in the address wins. This restore runs after the auth gate, which is after
    // the menu module has already reopened the page a reload was on - and its default branch
    // called showHome, which closed that page again. That is why a refresh on Plugins always
    // landed on the chat.
    if (window.isMenuPath?.(hash)) {
      return;
    }

    if (hash.startsWith(ADD_ROUTE_PREFIX)) {
      if (savedPage === 'add-account') {
        try {
          await window.SankalpVibeHome?.showAddAccount?.({
            push: false
          });
          return;
        } catch (error) {
          console.warn('Add Account route restore failed:', error);
        }
      } else {
        clearStaleAddAccountRoute();
      }
    }

    switch (savedPage) {
      case 'settings':
        showSettingsPanel({ remember: false });
        break;

      case 'profile':
        // The drawer's Profile is the menu's own screen (menu/profile), not the Settings one.
        // 'account' maps to settings/profile, which is a different screen.
        showSettingsPanel({ remember: false });
        window.openMenuFeature?.('profile');
        break;

      case 'mobile':
        showSettingsPanel({ remember: false });
        window.openMenuFeature?.('account');
        window.openMenuFeature?.('change-mobile-number');
        break;

      case 'email':
        showSettingsPanel({ remember: false });
        window.openMenuFeature?.('account');
        window.openMenuFeature?.('change-email');
        break;




      case 'add-account':
        await window.SankalpVibeHome?.showAddAccount?.({
          push: false
        });
        break;

      case 'home':
      default:
        showHome({ remember: false });
        break;
    }
  }

  if (!authUid()) {
    renderLoginNow();
  }

  bindClick($('menuBtn'), () => window.toggleMenu?.());
  bindClick($('addBtn'), () => window.showAdd?.());
  bindClick($('emptyAddBtn'), () => window.showAdd?.());
  bindClick($('clearSearch'), () => window.SankalpVibeHomeSearch?.clear?.());
  bindClick($('brandBtn'), showHome);
  bindClick($('homeNav'), showHome);
  bindClick($('settingsNav'), showSettingsPanel);
  bindClick($('lobbyNav'), showLobbyPanel);

  // Named, because a reload has to be able to put the tab back. These were local to this
  // closure, so nothing outside could ask for them.
  window.showSettingsPanel = showSettingsPanel;
  window.showLobbyPanel = showLobbyPanel;
  // Vibe keeps the button it has on Home: same call, same screen.
  bindClick($('vibeNav'), () => window.SankalpVibeVibe?.open?.());
  bindClick(
    $('sortBtn'),
    () => window.handleSortAccounts?.()
  );

  $('drawerBackdrop')?.addEventListener(
    'click',
    () => window.closeDrawer?.()
  );

  // There was a second click handler on the drawer here, for favourites, trash, security, about,
  // the danger zone and log out. It never ran: the menu's own handler sits on .drawer-panel, which
  // is inside the drawer, so it runs first and calls stopPropagation - the event never reaches
  // this one. The menu's handler falls back to openMenuFeature for exactly those names, and all six
  // are in its map, so removing this changes nothing a person can see and stops a future reader
  // from fixing a row here and finding it still does nothing.

  document.addEventListener('click', event => {
    const card = event.target.closest('.account');

    if (
      card &&
      !event.target.closest('[data-fav]')
    ) {
      window.openAccount?.(card.dataset.id);
    }

    const fav = event.target.closest('[data-fav]');

    if (fav) {
      event.stopPropagation();
      window.toggleFavorite?.(fav.dataset.fav);
    }
  });

  document.addEventListener('keydown', event => {
    const card = event.target.closest('.account');

    if (
      card &&
      (event.key === 'Enter' || event.key === ' ')
    ) {
      event.preventDefault();
      window.openAccount?.(card.dataset.id);
    }
  });

  overlay?.addEventListener('click', event => {
    if (
      event.target === overlay ||
      event.target.closest('[data-close]')
    ) {
      return window.closeModal?.();
    }

    if (event.target.closest('[data-camera]')) {
      return window.SankalpVibeQrScanner?.start?.();
    }

    if (event.target.closest('[data-save-account]')) {
      return window.saveAccount?.();
    }

    if (event.target.closest('[data-copy]')) {
      return window.copyCurrentCode?.();
    }

    if (event.target.closest('[data-delete]')) {
      return window.deleteCurrent?.();
    }

    if (event.target.closest('[data-edit]')) {
      return window.editCurrent?.();
    }

    if (event.target.closest('[data-about]')) {
      return window.openMenuFeature?.('about');
    }

    if (event.target.closest('[data-security]')) {
      return window.showSecurity?.();
    }

    if (event.target.closest('[data-sort-modal]')) {
      window.handleSortAccounts?.();
      return window.closeModal?.();
    }

    if (event.target.closest('[data-stop-scan]')) {
      window.SankalpVibeQrScanner?.stop?.();
      return window.closeModal?.();
    }
  });

  async function loadFirebaseAccounts() {
    if (!window.SankalpVibeCloudAccounts?.load) {
      throw new Error(
        'Firebase account storage is unavailable.'
      );
    }

    return window.SankalpVibeCloudAccounts.load();
  }

  window.loadFirebaseAccounts = loadFirebaseAccounts;

  /**
   * Where to go once the person is signed in, when they arrived asking for somewhere.
   *
   * The console sends someone here with ?next=console when it finds no session, and until now
   * nothing read it: they signed in and landed on the app's home, having lost the screen they
   * asked for. Only known destinations are honoured - a ?next= that could be a URL would let a
   * link choose where this page sends people.
   */
  function nextDestination() {
    let asked = '';

    try {
      asked = new URL(window.location.href).searchParams.get('next') || '';
    } catch (error) {
      return '';
    }

    if (asked === 'console') return 'developers/console/';

    return '';
  }

  async function enterIndoAccountSession(indoAccount) {
    authStateResolved = true;
    window.SankalpVibeAuthUI?.close?.();

    for (const key of [...AUTH_KEYS, ...AUTH_UID_KEYS]) {
      sessionStorage.setItem(key, indoAccount);
    }

    await restoreSavedPage();
    revealPage();
  }

  async function showAuthOrHome(user) {
    if (authGateRunning) return;

    authGateRunning = true;

    try {
      if (window.__indooneAuthPending) return;

      const persistedUid = authUid();
      const indoAccount = localStorage.getItem('sankalp_indo_account');

      if (!user && window.__sankalpIndoSigningIn) return;

      if (!user && indoAccount) {
        await enterIndoAccountSession(indoAccount);
        return;
      }

      if (!user) {
        if (persistedUid && !authStateResolved) return;

        clearAuthKeys();
        renderLoginNow();
        // After, not before: revealing first paints whatever is in the DOM, which is the sign-in
        // screen the person should never have seen.
        revealPage();
        return;
      }

      authStateResolved = true;

      // Nothing else closes the sign-in screen on this path. firebase-auth-otp
      // closes it, but a session that is simply restored never went through the
      // OTP flow - so the backdrop stayed up over the app, which is the panel of
      // colour in the bug report. Close it here, before anything else runs.
      window.SankalpVibeAuthUI?.close?.();

      if (!persistedUid || persistedUid !== user.uid) {
        clearAuthKeys();

        await window.SankalpVibeFirebase?.auth?.signOut?.().catch(
          () => {}
        );

        renderLoginNow();
        // After, not before: revealing first paints whatever is in the DOM, which is the sign-in
        // screen the person should never have seen.
        revealPage();
        return;
      }

      // Both names, through the same list the reads and the clear use. This restore path wrote
      // only the old pair, so a reloaded page put the session back under the previous brand's
      // name and the new one never appeared.
      for (const key of [...AUTH_KEYS, ...AUTH_UID_KEYS]) {
        sessionStorage.setItem(key, persistedUid);
      }

      const destination = nextDestination();

      if (destination) {
        window.location.replace(destination);
        return;
      }

      await loadFirebaseAccounts();
      await restoreSavedPage();

      if (typeof startDemoTimers === 'function') {
        startDemoTimers();
      }

      revealPage();
    } catch (error) {
      console.error('Sankalp auth gate error:', error);
      renderLoginNow();
      revealPage();
    } finally {
      authGateRunning = false;
      markAuthReady();
    }
  }

  window.addEventListener('load', async () => {
    const auth = window.SankalpVibeFirebase?.auth;

    window.__indooneAuthPending = false;

    if (!auth) {
      const indoAccount = localStorage.getItem('sankalp_indo_account');

      if (indoAccount) {
        await enterIndoAccountSession(indoAccount);
        return;
      }

      return renderLoginNow();
    }

    try {
      await (
        window.SankalpVibeFirebase?.persistenceReady ||
        Promise.resolve()
      );
    } catch (error) {
      console.warn(
        'Sankalp Firebase persistence initialization failed:',
        error
      );
    }

    if (typeof auth.onAuthStateChanged === 'function') {
      auth.onAuthStateChanged(showAuthOrHome);

      // Belt and braces. Whatever order the auth scripts settle in, a signed-in
      // session must never be left under the sign-in backdrop.
      const clearAuthScreenIfSignedIn = () => {
        if (!auth.currentUser) return;

        const overlayNode = document.getElementById('overlay');

        if (overlayNode?.classList.contains('hidden')) return;

        window.SankalpVibeAuthUI?.close?.();
        overlayNode?.classList.remove('indoone-auth-screen');
        overlayNode?.classList.add('hidden');
        document.body.classList.remove('auth-open', 'auth-pending');
      };

      [400, 1500, 4000].forEach(delay =>
        setTimeout(clearAuthScreenIfSignedIn, delay)
      );

      // Five seconds is enough for Firebase to restore a session it is going to restore.
      // If it still reports nobody, the flag in localStorage is a memory of a session that no
      // longer exists - expired, revoked, or this browser has been offline the whole time -
      // and it must not be the reason the sign-in screen stays away. It used to be exactly
      // that: the condition refused to draw the screen while the flag was there, and the flag
      // is only cleared on a path that had already given up. The result was an app with
      // nothing working and no way in.
      setTimeout(() => {
        if (authStateResolved || auth.currentUser) return;
        if (window.__sankalpIndoSigningIn || localStorage.getItem('sankalp_indo_account')) return;

        clearAuthKeys();
        renderLoginNow();
      }, 5000);
    } else {
      renderLoginNow();
    }
  });

  // ---- which tab a reload comes back to ---------------------------------------
  //
  // SankalpVibePageState was written on every tab change and read by nothing: set('settings'),
  // set('lobby'), set('home') - and no .get() anywhere in the web tree. So the value was
  // stored, and a refresh always landed on Home.
  //
  // Restored before the menu page restores, so a menu page that was open on Settings still
  // returns to Settings when it closes.
  function restoreTab() {
    // Only for someone who is signed in.
    //
    // This ran for everyone, and both branches it can take call closeModal() - which hides
    // #overlay, the element the sign-in screen is drawn in. So a refresh on a device with a
    // remembered tab closed the sign-in screen and left the chat on display, signed in or not.
    const signedIn = localStorage.getItem('indoone_otp_verified_uid') ||
      localStorage.getItem('sankalp_indo_account');

    if (!signedIn) {
      return;
    }

    const page = String(window.SankalpVibePageState?.get?.() || '').trim();

    if (page === 'lobby') {
      showLobbyPanel({ remember: false });
      return;
    }

    if (page === 'settings') {
      showSettingsPanel({ remember: false });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        restoreTab();
        window.SankalpVibeHome?.init?.();
      },
      { once: true }
    );
  } else {
    restoreTab();
    window.SankalpVibeHome?.init?.();
  }
})();
