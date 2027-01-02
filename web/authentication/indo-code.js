// Indo Account sends the person back with ?code=. The code lives sixty seconds and is single
// use, so it is handed to our backend at once; the tokens stay on the server.
(() => {
  const params = new URLSearchParams(window.location.search);

  let code = params.get('code');

  if (!code) {
    try {
      code = sessionStorage.getItem('sankalp_indo_code');
    } catch (_) {
      code = '';
    }
  }

  code = String(code || '').trim();

  if (!code) {
    return;
  }

  const backend = String(window.SANKALP_BACKEND || '').replace(/\/+$/, '');

  if (!backend) {
    return;
  }

  // Keep the boot gate from drawing the sign-in screen or rewriting the address while the
  // one-time code is being exchanged. Without this, the app boot could remove ?code=.
  window.__sankalpIndoSigningIn = true;

  // The browser keeps only the backend session id. It never receives or stores an Indo
  // Account token or a Firebase token.
  const SESSION_TOKEN_KEY = 'sankalp_session_token';

  function remember(result) {
    const sessionToken = String(result.session_token || '').trim();

    try {
      localStorage.setItem('sankalp_indo_account', 'signed-in');

      if (sessionToken) {
        localStorage.setItem(SESSION_TOKEN_KEY, sessionToken);
      }
    } catch (_) {
      // A browser that blocks storage cannot keep the session; the server still answered.
    }

    if (!sessionToken) {
      console.warn('Sankalp signed in without a backend session token.');
    }
  }

  function clearRemembered() {
    try {
      sessionStorage.removeItem('sankalp_indo_code');
    } catch (_) {}

    for (const storage of [localStorage, sessionStorage]) {
      try {
        for (const key of ['sankalp_indo_account', SESSION_TOKEN_KEY]) {
          storage.removeItem(key);
        }
      } catch (_) {}
    }
  }

  params.delete('code');

  const clean = window.location.pathname +
    (params.toString() ? `?${params.toString()}` : '') +
    window.location.hash;

  fetch(`${backend}/api/v1/auth/callback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  })
    .then(response => (response.ok ? response.json() : null))
    .then(result => {
      if (!result || !result.signed_in) {
        throw new Error('The sign-in code was refused.');
      }

      return result;
    })
    .then(result => {
      remember(result);

      try {
        sessionStorage.removeItem('sankalp_indo_code');
      } catch (_) {}

      // Refresh the profile from the backend at sign-in. Nothing is copied locally.
      const token = String(result.session_token || '').trim();
      if (token) {
        void fetch(`${backend}/api/v1/me`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store'
        }).catch(() => {});
      }

      window.history.replaceState(null, '', clean);
      window.location.replace('/app/home');
    })
    .catch(() => {
      // The server refused the code. It is single use, so the stash is dropped and the
      // person gets the sign-in screen again instead of a signed-out Home.
      window.__sankalpIndoSigningIn = false;
      clearRemembered();
      window.history.replaceState(null, '', clean);
      window.SankalpVibeAuthUI?.showLogin?.();
    });
})();
