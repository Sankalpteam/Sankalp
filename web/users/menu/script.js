(() => {
  const drawer = document.getElementById('drawer');
  const panel = drawer?.querySelector('.drawer-panel');
  const backdrop = drawer?.querySelector('.drawer-backdrop');
  const loadedScripts = new Set();
  const loadedStyles = new Set();
  // Bumped with the three plugin stylesheets added in this change: they are
  // fetched as <base>/style.css?v=<this>, and that exact URL used to 404, so a
  // browser that cached the miss would otherwise keep asking for it.
  // One version for every asset this loader pulls in, and the same string is written into
  // index.html's tags. They have to move together: index.html pinned menu/script.js to a
  // version from October while this constant had been bumped several times, so a returning
  // browser kept the old loader, which kept asking for the old section scripts - and the
  // plugins page went on showing a provider that had been removed weeks earlier.
  // Bumped whenever a menu feature's own script or stylesheet changes: the browser keeps the
  // old copy otherwise, and a fix can be deployed and still not be the code the page runs.
  const ASSET_VERSION = '20270101a';
  let suppressNextUnderlyingClick = false;

  const featureInitializers = {
    'plugins-custom': 'initMenuPluginsCustom',
    favorites: 'initMenuFavorites',
    trash: 'initMenuTrash',
    about: 'initMenuAbout',
    // The Settings row's About is a different screen from the drawer's About,
    // so it gets its own key and its own folder (see the note under
    // featurePaths).
    'settings-about': 'initSettingsAbout',
    'danger-zone': 'initMenuDangerZone',
    logout: 'initMenuLogout',
    profile: 'initMenuProfile',
    account: 'initMenuAccount',
    memory: 'initMenuMemory',
    'chat-history': 'initMenuChatHistory',
    usage: 'initMenuUsage',
    plugins: 'initMenuPlugins',
    update: 'initMenuUpdate',
    'change-mobile-number': 'initMenuChangeMobile',
    'change-email': 'initMenuChangeEmail'
  };

  // Two sections moved out of the menu and into settings, and one was renamed
  // to match the app, so the action name and the folder are no longer the same.
  const featurePaths = {
    // Inside plugins/, not beside it.
    'plugins-custom': 'menu/plugins/custom',
    'danger-zone': 'settings/danger-zone',
    // The Delete-account screen lives INSIDE the danger-zone folder, and a nested path does not
    // inherit its parent's prefix: getFeatureBase turned 'danger-zone/delete-account' into
    // menu/danger-zone/delete-account, which does not exist. So pressing "Delete Sankalp
    // account" failed to open the screen at all - the loader could not find the folder and the
    // page showed "Could not open menu item".
    'danger-zone/delete-account': 'settings/danger-zone/delete-account',
    logout: 'settings/logout',
    // About is NOT listed, for the same reason as profile: the drawer's About
    // is android/menu/about/MenuAboutScreen.kt, and getFeatureBase resolves
    // 'about' to menu/about, which draws it in full - About Sankalp, Sync, OTP
    // Standard, Account Storage, Legal, Licenses. The Settings row's About is
    // android/settings/about/AboutScreen.kt, a different screen, and it is
    // listed below under 'settings-about'.
    //
    // Profile is NOT listed: the drawer's Profile is android/menu/profile/
    // ProfileMenuScreen.kt - the name, nickname and profession editor - and
    // that is what getFeatureBase resolves 'profile' to. The Settings row's
    // Profile is a different screen, android/settings/profile/ProfileScreen.kt
    // - the account screen - and it has its own key, 'account'. Listing
    // 'profile' here made the drawer open the settings screen instead of its
    // own, and both scripts defined the same initMenuProfile, so one silently
    // overwrote the other.
    account: 'settings/profile',
    // The Settings row's About Sankalp is android/settings/about/AboutScreen.kt
    // - the sheet with Version and Updates - which is a different screen from
    // the drawer's About (android/menu/about/MenuAboutScreen.kt). getFeatureBase
    // resolves 'about' to menu/about, so the settings screen needs its own key.
    'settings-about': 'settings/about',
    update: 'settings/update',
    'change-mobile-number': 'settings/profile/change-mobile-number',
    'change-email': 'settings/profile/change-email',
    // Same trap as the delete screen: this one lives inside settings/logout, and a nested
    // path does not inherit its parent's prefix.
    'logout/this-device': 'settings/logout/this-device'
  };

  const nestedInitializers = {
    'danger-zone/delete-account': 'initMenuDeleteAccount',
    'logout/this-device': 'initMenuLogoutThisDevice',
    // the plugin screens sit under Plugins, as they do in the app: each provider's own screen.
    // GitHub's used to be listed here too, behind a Browse button - a stub that only showed a
    // toast saying to use the Plugins list. The app has no such screen, and the button was the
    // only way in, so both are gone.
    // The paths have to be the folders' own names, because getFeatureBase turns
    // them into menu/<path>. The Zoho Mail folder is zoho_mail, not zoho-mail,
    // and the email screen sits under email/gmail, not email - so those two
    // used to resolve to folders with no index.html and the screens never
    // opened.
    'plugins/zoho_mail': 'initMenuPluginZohoMail'
    // Gmail's used to be listed here too, and it was the same kind of stub as GitHub's: a page
    // that only showed a toast saying to use the Plugins list. The app has no Gmail screen either -
    // it connects and disconnects inline in the list - so the page is gone and the two now match.
  };

  const createSvg = paths => {
    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg'
    );
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.style.flex = '0 0 20px';
    svg.innerHTML = paths.join('');
    return svg;
  };

  const termsIcon = () => createSvg([
    '<path d="M7 3.5h7l3.5 3.5v13.5H7z"></path>',
    '<path d="M14 3.5V7h3.5"></path>',
    '<path d="M9.5 11h5"></path>',
    '<path d="M9.5 14.5h5"></path>',
    '<path d="M9.5 18h3.5"></path>'
  ]);

  const privacyIcon = () => createSvg([
    '<path d="M2.5 12s3.3-5 9.5-5 9.5 5 9.5 5-3.3 5-9.5 5-9.5-5-9.5-5z"></path>',
    '<circle cx="12" cy="12" r="2.2"></circle>'
  ]);

  function createLegalMenuItem(type, label) {
    const item = document.createElement('button');
    const icon = type === 'terms' ? termsIcon() : privacyIcon();
    item.type = 'button';
    item.className = 'drawer-item';
    item.dataset.action = type === 'terms' ? 'terms-of-use' : 'privacy-policy';
    item.appendChild(icon);
    const text = document.createElement('span');
    text.textContent = label;
    item.appendChild(text);
    return item;
  }

  function ensureLegalMenuItems() {
    if (!panel) return;
    const securityItem = panel.querySelector('[data-action="security"]');
    const aboutItem = panel.querySelector('[data-action="about"]');
    if (!securityItem || !aboutItem) return;
    if (!panel.querySelector('[data-action="terms-of-use"]')) {
      securityItem.insertAdjacentElement('afterend', createLegalMenuItem('terms', 'Terms of Use'));
    }
    if (!panel.querySelector('[data-action="privacy-policy"]')) {
      const termsItem = panel.querySelector('[data-action="terms-of-use"]');
      termsItem?.insertAdjacentElement('afterend', createLegalMenuItem('privacy', 'Privacy Policy'));
    }
  }

  // A menu feature is a page. MenuDrawer.kt replaces the whole screen, and the
  // web was putting each one into a 430px card over a dimmed page. The card
  // and the dimming are gone; the feature takes the shell's page area, and the
  // four tabs keep their place on the right.
  const PAGE_IDS = [
    'homeContent',
    'content',
    'lobbyContent',
    'settingsContent'
  ];

  // which page to come back to, remembered when the first feature is opened
  let pageBeforeMenu = null;

  // and which menu page, when one menu page opened another. GitHub's Browse
  // opens GitHub from Plugins, and the app's back returns to Plugins.
  let menuStack = [];

  function visiblePage() {
    return PAGE_IDS.find(id => {
      const element = document.getElementById(id);
      return element && !element.hasAttribute('hidden');
    }) || 'homeContent';
  }

  function showMenuPage() {
    const page = document.getElementById('modal');
    if (!page) return;

    if (pageBeforeMenu === null) pageBeforeMenu = visiblePage();
    else menuStack = [];

    PAGE_IDS.forEach(id => {
      document.getElementById(id)?.setAttribute('hidden', '');
    });
    document.getElementById('addBtn')?.setAttribute('hidden', '');
    document.getElementById('searchWrap')?.setAttribute('hidden', '');

    page.removeAttribute('hidden');
    page.scrollTop = 0;
  }

  // Going back puts the page that was there before, exactly as it was. Nothing
  // about that page is rebuilt, so nothing about it can be disturbed.
  function closeMenuPage() {
    const page = document.getElementById('modal');
    if (!page || page.hasAttribute('hidden')) return;

    // one menu page opening another: back goes to the one underneath
    const under = menuStack.pop();

    if (under) {
      void openPath(under.path, under.initializer);
      return;
    }

    const back = pageBeforeMenu || 'homeContent';
    pageBeforeMenu = null;
    rememberPath('');

    page.setAttribute('hidden', '');
    document.getElementById(back)?.removeAttribute('hidden');

    // #content is the accounts screen - "Your accounts" is its heading. It was mapped to
    // homeNav, so returning to it highlighted Home.
    const tab = back === 'content' ? 'lobbyNav'
      : back === 'lobbyContent' ? 'lobbyNav'
      : back === 'settingsContent' ? 'settingsNav'
      : 'homeNav';

    ['homeNav', 'lobbyNav', 'settingsNav'].forEach(id => {
      document.getElementById(id)?.classList.toggle('active', id === tab);
    });

    if (back === 'content') {
      document.getElementById('addBtn')?.removeAttribute('hidden');
      document.getElementById('searchWrap')?.removeAttribute('hidden');
    } else {
      document.getElementById('addBtn')?.setAttribute('hidden', '');
      document.getElementById('searchWrap')?.setAttribute('hidden', '');
    }
  }

  window.closeMenuPage = closeMenuPage;

  // Leaving every menu page, for the flows that jump straight to Home: the
  // drawer's New Chat, opening a saved conversation, and finishing Add account.
  // closeMenuPage() only steps back ONE level, so on a nested page (Plugins ->
  // GitHub) it re-opens the parent underneath instead of clearing the way home.
  // That is why the menu page stayed on screen behind Home.
  function closeAllMenuPages() {
    const page = document.getElementById('modal');
    const wasOpen = Boolean(page && !page.hasAttribute('hidden'));

    menuStack = [];
    pageBeforeMenu = null;
    page?.setAttribute('hidden', '');

    // The address follows the screen - but only when a screen was actually left. This runs
    // during startup too, from showHome, and clearing the address there threw away the menu
    // page the reload was about to restore.
    if (wasOpen) {
      rememberPath('');
    }
  }

  window.closeAllMenuPages = closeAllMenuPages;

  // The features' own close buttons carry data-close. shared/events.js watches
  // for those on the overlay, which is where a feature used to live; now that
  // it is a page, the page has to watch for them itself.
  document.getElementById('modal')?.addEventListener('click', event => {
    if (event.target.closest('[data-close]')) {
      closeMenuPage();
    }
  });

  function getFeatureBase(path) {
    return featurePaths[path] || `menu/${path}`;
  }

  async function loadStyle(base) {
    if (loadedStyles.has(base)) return;

    // The four information pages share one stylesheet. It is loaded here, with the version,
    // rather than by an @import inside each style.css: an @import carries no query string, so
    // the browser kept serving its cached copy and a colour change never arrived.
    const shared = document.createElement('link');
    shared.rel = 'stylesheet';
    shared.href = `menu/legal-shared.css?v=${ASSET_VERSION}`;
    document.head.appendChild(shared);

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `${base}/style.css?v=${ASSET_VERSION}`;
    document.head.appendChild(link);
    loadedStyles.add(base);
  }

  async function loadScript(base) {
    const src = `${base}/script.js?v=${ASSET_VERSION}`;
    if (loadedScripts.has(src)) return;
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Menu feature script could not be loaded.'));
      document.body.appendChild(script);
    });
    loadedScripts.add(src);
  }

  async function loadFeatureMarkup(base) {
    const response = await fetch(`${base}/index.html?v=${ASSET_VERSION}`, { cache: 'no-store' });
    if (!response.ok) throw new Error('Menu feature could not be loaded.');
    const modal = document.getElementById('modal');
    if (!modal) throw new Error('Menu modal is unavailable.');
    modal.innerHTML = await response.text();
  }

  // ---- which screen a reload comes back to ------------------------------------
  //
  // A menu page used to exist only in memory. Refresh on Plugins, on Chat History, on any of
  // them, and the page came back to Home - the screen was thrown away and the address bar had
  // never been told about it.
  //
  // The open page is recorded in the address, with replaceState rather than a hash change: it
  // must survive a reload without adding a history entry per menu, and without firing the
  // events that would make a restore loop back into itself.
  function knownPath(path) {
    if (!path) return null;
    if (featureInitializers[path]) return { path, initializer: featureInitializers[path] };
    if (nestedInitializers[path]) return { path, initializer: nestedInitializers[path] };
    return null;
  }

  // Asked by the page restore in shared/events.js: if the address names a menu page, that page
  // is what a reload should show, and the tab restore must not put Home over it.
  window.isMenuPath = path => Boolean(knownPath(String(path || '').replace(/^#/, '').trim()));

  // A menu page is a path of its own (/app/memory, /app/chat-history), not a hash: a hash is
  // not a page, so a reload on one fell back to the landing page and the address could not be
  // shared. The screen part of the address stays /app/home (or whatever screen is open).
  function rememberPath(path) {
    try {
      const url = new URL(window.location.href);
      const screen = (url.pathname.match(/^\/app\/([a-z-]+)/) || [])[1] || 'home';
      url.pathname = path ? `/app/${path}` : `/app/${screen}`;
      url.hash = '';
      window.history.replaceState(null, '', url);
    } catch (error) {
      // A blocked history call must not break navigation itself.
    }
  }

  function rememberedPath() {
    try {
      const raw = window.location.pathname.replace(/^\/+/, '').replace(/^app\//, '').replace(/\/+$/, '').trim();
      if (!raw || raw === 'home' || raw === 'lobby' || raw === 'settings') return null;
      return knownPath(decodeURIComponent(raw));
    } catch (error) {
      return null;
    }
  }

  async function openPath(path, initializerName) {
    closeDrawer();

    // A reply being read aloud belongs to the conversation that is leaving the screen.
    window.SankalpVibeMessages?.stopSpeaking?.();

    // a menu page opening another keeps the one underneath, so back returns to it
    const open = document.getElementById('modal');
    if (open && !open.hasAttribute('hidden') && open.dataset.menuPath) {
      menuStack.push({ path: open.dataset.menuPath, initializer: open.dataset.menuInitializer });
    }

    try {
      const base = getFeatureBase(path);
      await loadFeatureMarkup(base);
      await loadStyle(base);
      await loadScript(base);
      const initializer = window[initializerName];
      if (typeof initializer !== 'function') throw new Error('Menu feature initializer is unavailable.');
      const result = await initializer();
      if (result === false) closeMenuPage();
      else {
        const shown = document.getElementById('modal');
        if (shown) {
          shown.dataset.menuPath = path;
          shown.dataset.menuInitializer = initializerName;
        }
        showMenuPage();
        rememberPath(path);
      }
    } catch (error) {
      closeMenuPage();
      window.toast?.(error?.message || 'Could not open menu item');
    }
  }

  // On a wide screen the panel also comes out when the pointer reaches the
  // left edge. It slides over the app; the app never moves aside.
  const hoverZone = document.getElementById('drawerHoverZone');

  hoverZone?.addEventListener('mouseenter', () => {
    drawer?.classList.add('open');
    drawer?.setAttribute('aria-hidden', 'false');
  });

  document
    .getElementById('drawerClose')
    ?.addEventListener('click', () => window.closeDrawer?.());

  window.toggleMenu = function () {
    if (!drawer) return;
    ensureLegalMenuItems();
    const open = !drawer.classList.contains('open');
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
  };

  window.closeDrawer = function () {
    drawer?.classList.remove('open');
    drawer?.setAttribute('aria-hidden', 'true');
  };

  // The four tabs and the brand leave a menu page behind when they are used.
  document.getElementById('homeNav')?.addEventListener('click', () => {
    closeMenuPage();

    // The accounts screen is a section of its own, not a menu page, so closing the menu does
    // not leave it. Pressing Home did nothing at all from there.
    document.getElementById('content')?.setAttribute('hidden', '');
    document.getElementById('addBtn')?.setAttribute('hidden', '');
    document.getElementById('searchWrap')?.setAttribute('hidden', '');
    window.SankalpVibeHome?.restoreHome?.();

    // One timer, on the screen that shows the codes.
    window.SankalpVibeTotpController?.stop?.();
  });
  document.getElementById('settingsNav')?.addEventListener('click', closeMenuPage);

  // Lobby is the accounts screen, as it is in the app. Both of these used to call
  // closeMenuPage, which returns to Home - so the Lobby tab did nothing at all, and the brand
  // button, whose label is "Go to accounts", went to the chat instead.
  document.getElementById('lobbyNav')?.addEventListener('click', () => {
    window.showAccounts?.();
  });
  document.getElementById('brandBtn')?.addEventListener('click', () => {
    window.showAccounts?.();
  });

  window.openMenuFeature = function (feature) {
    const initializerName = featureInitializers[feature];
    if (!initializerName) return;
    void openPath(feature, initializerName);
  };

  window.openMenuNested = function (path) {
    const initializerName = nestedInitializers[path];
    if (!initializerName) return;
    void openPath(path, initializerName);
  };

  panel?.addEventListener('click', event => {
    const item = event.target.closest('[data-action]');
    if (!item || !panel.contains(item)) return;
    event.preventDefault();
    event.stopPropagation();
    const action = item.dataset.action;
    if (action === 'contact-us') {
      closeDrawer();
      // The contact section is on the landing page, which is this site's root - one step up from
      // /app/. The fragment matters: without it the person lands at the top of the page.
      window.location.href = '../#contact';
      return;
    }

    if (action === 'developer-console') {
      closeDrawer();
      // The console is a page of ours, so this is a navigation rather than a new window: the
      // person stays on the site, signed in, and Back brings them here.
      //
      // Relative to /app/, because that is where the site builds the console - the root path
      // is a 404, which is what a first tap used to land on.
      window.location.href = 'developers/console/';
      return;
    }

    if (action === 'accounts') {
      closeDrawer();
      window.showAccounts?.();
      return;
    }

    if (action === 'new-chat') {
      closeDrawer();
      window.SankalpVibeMessages?.stopSpeaking?.();
      window.SankalpVibeChatStore?.clear?.();
      window.showHome?.();
      window.SankalpVibeChatHome?.refresh?.();
      return;
    }

    window.openMenuFeature(action);
  });

  const closeFromOutside = event => {
    if (!drawer?.classList.contains('open')) return;
    if (panel && panel.contains(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    suppressNextUnderlyingClick = true;
    closeDrawer();
  };

  drawer?.addEventListener('pointerdown', closeFromOutside);
  backdrop?.addEventListener('pointerdown', closeFromOutside, true);

  document.addEventListener('click', event => {
    if (!suppressNextUnderlyingClick) return;
    suppressNextUnderlyingClick = false;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
  }, true);

  // A reload comes back to the screen it was on, not to Home - but only for someone who is
  // signed in. A menu page opened over the sign-in screen is a page nobody asked to see, and
  // closing it takes the sign-in screen with it.
  const signedIn = Boolean(localStorage.getItem('indoone_otp_verified_uid'));
  const remembered = signedIn ? rememberedPath() : null;

  if (remembered) {
    // After the first paint: the markup loader needs the page to exist, and the app shell
    // has to be in place before a menu page can cover it.
    window.requestAnimationFrame(() => {
      void openPath(remembered.path, remembered.initializer);
    });
  }
})();
