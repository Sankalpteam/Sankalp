(() => {
  // Settings -> Profile. The account now comes from Indo Account, so this screen
  // shows the name and email read from GET /api/v1/me and one button that opens
  // the Indo Account management panel in the same tab. Nothing is copied locally.
  const INDO_ACCOUNT_MANAGEMENT = 'https://indoaccount.indoworkspace.in/frontend/management/';

  function backendBase() {
    const value = String(window.SANKALP_BACKEND || '').replace(/\/+$/, '');

    if (!value) {
      console.error('Sankalp: config.js did not load, so the backend address is unknown.');
    }

    return value;
  }

  function sessionToken() {
    for (const storage of [localStorage, sessionStorage]) {
      try {
        const token = String(storage.getItem('sankalp_session_token') || '').trim();

        if (token) {
          return token;
        }
      } catch (_) {}
    }

    return '';
  }

  function paint(me) {
    const name = String(me?.full_name || '').trim() || 'Your Indo Account';
    const email = String(me?.email || '').trim();
    const nameNode = document.getElementById('profileName');
    const emailNode = document.getElementById('profileEmail');
    const avatar = document.getElementById('profileAvatar');

    if (nameNode) nameNode.textContent = name;
    if (emailNode) emailNode.textContent = email || 'Email not available';
    if (avatar) avatar.textContent = (name || 'P').trim().charAt(0).toUpperCase() || 'P';
  }

  async function refreshProfile() {
    const token = sessionToken();
    const base = backendBase();

    if (!token || !base) {
      paint({ full_name: 'Please sign in again', email: '' });
      return;
    }

    try {
      const response = await fetch(`${base}/api/v1/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      });

      if (!response.ok) {
        paint({ full_name: 'Could not load your profile', email: '' });
        return;
      }

      paint(await response.json().catch(() => ({})));
    } catch (_) {
      paint({ full_name: 'Could not load your profile', email: '' });
    }
  }

  window.initMenuAccount = function () {
    const page = document.getElementById('modal');

    if (!page) {
      return false;
    }

    const button = page.querySelector('#profileManageAccount');

    if (button) {
      button.setAttribute('href', INDO_ACCOUNT_MANAGEMENT);
      button.addEventListener('click', event => {
        event.preventDefault();
        window.location.href = INDO_ACCOUNT_MANAGEMENT;
      });
    }

    void refreshProfile();
    return true;
  };
})();
