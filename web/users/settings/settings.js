(() => {

  // The web counterpart of android/settings/SettingsScreen.kt.
  //
  // The app draws, in this order, with no section heading and no eyebrow above
  // the title:
  //
  //   SettingsMenuItem(ProfileIcon,       "Profile",       ...)
  //   SettingsMenuItem(LockIcon,          "App Lock")
  //   SettingsMenuToggle(BiometricIcon,   "Biometric Unlock", ...)
  //   SettingsMenuItem(TimerIcon,         "Auto-Lock")
  //   SettingsMenuItem(NotificationsIcon, "Notifications")
  //   SettingsMenuAction(InfoIcon,        "Version", versionName,
  //                                       "Check for updates")
  //   SettingsMenuItem(DangerZoneIcon,    "Danger Zone")
  //   SettingsMenuItem(LogoutIcon,        "Log out")
  //
  // Four of those rows are deliberately absent on the web. App Lock, Biometric
  // Unlock and Auto-Lock are device features - a device PIN, a device biometric
  // and a device auto-lock timer - with nothing to do in a browser tab, and
  // Notifications has no web push parity here. They are left out rather than
  // drawn as rows that open nothing.
  //
  // The Version row is NOT drawn here.
  //
  // The app has one, and it is right there: it reports the installed package version and opens
  // the update check. A browser tab has no installed package, so the row could only report a
  // number from a file - a version for something that is not installed, in a menu of things you
  // can do. It is gone, and the update screen it opened is still reachable from About.
  //
  // Profile, Danger Zone and Log out are menu features whose folders live under
  // settings/ (see featurePaths in menu/script.js). They are opened through
  // openMenuFeature, which loads the fragment, its stylesheet and its script -
  // the same way the drawer opens them.
  const SETTINGS = [
    {
      id: 'profile',
      title: 'Profile',
      section: 'PROFILE',
      subtitle: 'Your Indo Account name, email and plan',
      icon: 'profile',
      // Opened through the menu loader, exactly like Danger Zone and Log out,
      // so Profile is a full page rather than a dimmed card over the app.
      action: () => window.openMenuFeature?.('account')
    },
    {
      id: 'terms-of-use',
      title: 'Terms of use',
      section: 'LEGAL',
      subtitle: 'The rules for using Sankalp',
      icon: 'terms',
      action: () => window.open('/terms/', '_blank')
    },
    {
      id: 'privacy-policy',
      title: 'Privacy policy',
      subtitle: 'What we collect and how we use it',
      icon: 'privacy',
      action: () => window.open('/privacy/', '_blank')
    },
    {
      id: 'data-privacy',
      title: 'Data & privacy',
      subtitle: 'Your data and the choices you have',
      icon: 'data',
      action: () => window.open('/data/', '_blank')
    },
    {
      id: 'security',
      title: 'Security',
      subtitle: 'How your account and data are protected',
      icon: 'security',
      action: () => window.open('/security/', '_blank')
    },
    {
      id: 'about-sankalp',
      title: 'About Sankalp',
      section: 'ABOUT',
      subtitle: 'What Sankalp is and who makes it',
      icon: 'about',
      action: () => window.openMenuFeature?.('about')
    },
    {
      id: 'contact-us',
      title: 'Contact us',
      subtitle: 'Reach the team on email or Instagram',
      icon: 'mail',
      action: () => {
        window.location.href = '../#contact';
      }
    },
    {
      id: 'danger-zone',
      title: 'Danger Zone',
      section: 'ACCOUNT',
      subtitle: 'Delete your account - this cannot be undone',
      icon: 'warning',
      action: () => window.openMenuFeature?.('danger-zone')
    },
    {
      id: 'logout',
      title: 'Log out',
      section: 'SESSION',
      subtitle: 'Sign out on this device',
      icon: 'logout',
      // Logging out ends the session on this device and cannot be undone, so it is drawn in
      // the colour of that rather than looking like the rows that open a page.
      destructive: true,
      action: () => window.openMenuFeature?.('logout')
    }
  ];

  const ICONS = {
    // Icons.Outlined.Person, the app's ProfileIcon
    profile: `
      <circle cx="12" cy="8" r="3.1"></circle>
      <path d="M5.5 19.5c.8-3.1 3.1-4.8 6.5-4.8s5.7 1.7 6.5 4.8"></path>
    `,
    // Icons.Outlined.Info, the app's InfoIcon (the Version row)
    info: `
      <circle cx="12" cy="12" r="8"></circle>
      <path d="M12 10.5v5"></path>
      <path d="M12 7.5h.01"></path>
    `,
    // Icons.Outlined.WarningAmber, the app's DangerZoneIcon
    warning: `
      <path d="M12 3.6 2.6 20.2h18.8z"></path>
      <path d="M12 9.6v4.6"></path>
      <path d="M12 17.1h.01"></path>
    `,
    // Icons.Outlined.Logout, the app's LogoutIcon
    logout: `
      <path d="M14.5 4.8H7a2 2 0 0 0-2 2v10.4a2 2 0 0 0 2 2h7.5"></path>
      <path d="m16.6 8.3 3.4 3.7-3.4 3.7"></path>
      <path d="M20 12H10"></path>
    `,
    // A document for the terms, a shield for privacy, a lock for security, a chart for data.
    terms: `
      <path d="M7 3.5h7l4 4v13H7z"></path>
      <path d="M14 3.5v4h4"></path>
      <path d="M10 12h5"></path>
      <path d="M10 15.5h5"></path>
    `,
    privacy: `
      <path d="M12 3.6 5 6.2v5.1c0 4.2 2.8 7.2 7 8.6 4.2-1.4 7-4.4 7-8.6V6.2z"></path>
      <path d="M9.4 11.9l1.9 1.9 3.4-3.6"></path>
    `,
    data: `
      <path d="M4.5 19.5v-5"></path>
      <path d="M9.5 19.5v-9"></path>
      <path d="M14.5 19.5v-13"></path>
      <path d="M19.5 19.5v-7"></path>
    `,
    security: `
      <rect x="5" y="10.5" width="14" height="9.5" rx="2"></rect>
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"></path>
      <path d="M12 14.4v2.4"></path>
    `,
    about: `
      <circle cx="12" cy="12" r="8.4"></circle>
      <path d="M12 10.6v5.2"></path>
      <path d="M12 7.4h.01"></path>
    `,
    mail: `
      <rect x="3.6" y="5.6" width="16.8" height="12.8" rx="2"></rect>
      <path d="m4.2 7.2 7.8 6 7.8-6"></path>
    `,
    next: `
      <path d="m9 5 7 7-7 7"></path>
    `
  };

  function makeIcon(type) {
    // createElementNS needs BOTH arguments. Without the tag name this throws
    // "2 arguments required, but only 1 present" on the first row, so
    // renderSettingsPage() died and the Settings tab kept showing the accounts
    // page underneath. Every other createElementNS in web/ passes 'svg'.
    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg'
    );

    svg.setAttribute('class', 'settings-option-icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.innerHTML = ICONS[type] || ICONS.info;

    return svg;
  }

  function rowMarkup(item) {
    const subtitle =
      typeof item.subtitle === 'function'
        ? item.subtitle()
        : item.subtitle;

    const icon = makeIcon(item.icon);

    const button = document.createElement('button');
    button.type = 'button';
    button.className =
      'settings-row settings-row-button settings-option-row'
      + (item.destructive ? ' is-destructive' : '');
    button.dataset.settingsAction = item.id;

    const iconWrap = document.createElement('span');
    iconWrap.className = 'settings-option-icon-wrap';
    iconWrap.appendChild(icon);

    const text = document.createElement('span');
    text.className = 'settings-row-text';
    // The app's SettingsMenuItem takes subtitle: String? = null and every
    // call leaves it out, so a row with no subtitle shows only its title.
    text.innerHTML = subtitle
      ? `
      <b>${item.title}</b>
      <small>${subtitle}</small>
    `
      : `
      <b>${item.title}</b>
    `;

    // SettingsMenuAction draws its action as text on the row - Text(action,
    // color = Color(0xFF6330DB), fontSize = 12.sp, fontWeight = SemiBold) -
    // where SettingsMenuItem draws an AppChevron.
    const trailing = document.createElement('span');

    if (item.trailing) {
      trailing.className = 'settings-row-action';
      trailing.textContent = item.trailing;
    } else {
      // The arrow mark on the right is gone: the row is a list line, not a chevron button.
      trailing.className = 'settings-arrow';
      trailing.setAttribute('aria-hidden', 'true');
    }

    button.append(iconWrap, text, trailing);
    return button;
  }

  function hideSettingsPage() {
    document
      .getElementById('settingsContent')
      ?.setAttribute('hidden', '');
  }

  function showSettingsPage() {
    const page = document.getElementById('settingsContent');
    const content = document.getElementById('content');
    const search = document.getElementById('searchWrap');
    const add = document.getElementById('addBtn');

    content?.setAttribute('hidden', '');
    search?.setAttribute('hidden', '');
    add?.setAttribute('hidden', '');
    page?.removeAttribute('hidden');

    document
      .getElementById('settingsNav')
      ?.classList.add('active');
    document
      .getElementById('homeNav')
      ?.classList.remove('active');
    document
      .getElementById('lobbyNav')
      ?.classList.remove('active');
  }

  function renderSettingsPage() {
    let page = document.getElementById('settingsContent');

    if (!page) {
      page = document.createElement('section');
      page.className = 'settings-content';
      page.id = 'settingsContent';
      page.hidden = true;

      const app = document.getElementById('app');
      const nav = document.querySelector('.bottom-nav');

      app?.insertBefore(page, nav || null);
    }

    page.innerHTML = '';

    // The app's head is the title and one line under it. There is no eyebrow
    // above it and no section heading under it.
    const head = document.createElement('div');
    head.className = 'settings-page-head';
    head.innerHTML = `
      <h1>Settings</h1>
      <p>Manage your account, security and app preferences.</p>
    `;
    page.appendChild(head);

    // Every row is drawn and every row is wired.
    SETTINGS.forEach(item => {
      // A group name in small caps, not a line: the sections are read apart by their name.
      if (item.section) {
        const label = document.createElement('div');
        label.className = 'settings-section-label';
        label.textContent = item.section;
        page.appendChild(label);
      }

      const row = rowMarkup(item);
      row.addEventListener('click', () => item.action());
      page.appendChild(row);
    });

    return page;
  }

  window.showSettings = function ({ remember = true } = {}) {
    if (remember) {
      window.SankalpVibePageState?.set('settings');
    }

    closeModal?.();
    renderSettingsPage();
    showSettingsPage();
  };

  document.addEventListener('click', event => {
    const target = event.target;

    if (target.closest('#settingsNav')) {
      return;
    }

    if (
      target.closest(
        '#homeNav, #lobbyNav, .drawer-item'
      )
    ) {
      hideSettingsPage();
    }
  });
})();
