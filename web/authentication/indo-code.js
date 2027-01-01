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

  const AUTH_UID_KEYS = [
    'sankalp_otp_verified_uid',
    'indoone_otp_verified_uid',
    'sankalp_authenticated_uid',
    'indoone_authenticated_uid'
  ];
  // Signed by the backend at the same time as the Firebase custom token. Chat uses this when
  // the browser could not become a Firebase user, so sending a message still works.
  const SESSION_TOKEN_KEY = 'sankalp_session_token';

  function signInWithFirebase(customToken) {
    const auth = window.SankalpVibeFirebase?.auth;

    if (!auth || !customToken || typeof auth.signInWithCustomToken !== 'function') {
      return Promise.resolve(null);
    }

    return auth.signInWithCustomToken(customToken)
      .then(credential => credential?.user || auth.currentUser || null);
  }

  // The app's profile record keeps the email the same way the OTP sign-in does. The new
  // Firebase project has no Realtime Database, so a failure here is ignored.
  function syncProfile(user, result, email) {
    try {
      const database = window.SankalpVibeFirebase?.database;

      if (!database || !user?.uid) {
        return;
      }

      const payload = {
        uid: user.uid,
        email: user.email || email,
        updatedAt: Date.now()
      };

      if (result.full_name) {
        payload.name = result.full_name;
      }

      void database.ref(`users/${user.uid}/profile`).update(payload).catch(() => {});
    } catch (_) {
      // The session still works without the profile copy.
    }
  }

  function remember(result, user) {
    const uid = String(user?.uid || result.firebase_uid || '').trim();
    const email = String(result.user_id || result.email || user?.email || '').trim().toLowerCase();

    try {
      localStorage.setItem('sankalp_indo_account', uid || email || 'signed-in');

      if (email) {
        localStorage.setItem('sankalp_indo_email', email);
      }

      if (result.full_name) {
        localStorage.setItem('sankalp_indo_full_name', String(result.full_name));
      }

      if (uid) {
        for (const key of AUTH_UID_KEYS) {
          localStorage.setItem(key, uid);
        }
      }

      const sessionToken = String(result.session_token || '').trim();

      if (sessionToken) {
        localStorage.setItem(SESSION_TOKEN_KEY, sessionToken);
      }
    } catch (_) {
      // A browser that blocks storage cannot keep the session; the server still answered.
    }

    if (!user) {
      console.warn(
        'Sankalp signed in without a Firebase session; chat will use the backend session token.'
      );
    }

    syncProfile(user, result, email);
  }

  function clearRemembered() {
    try {
      sessionStorage.removeItem('sankalp_indo_code');
    } catch (_) {}

    for (const storage of [localStorage, sessionStorage]) {
      try {
        for (const key of [
          'sankalp_indo_account',
          'sankalp_indo_email',
          'sankalp_indo_full_name',
          SESSION_TOKEN_KEY,
          ...AUTH_UID_KEYS
        ]) {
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

      return signInWithFirebase(result.firebase_token)
        .catch(error => {
          console.warn('Sankalp Firebase sign-in failed; keeping the Indo Account session:', error);
          return null;
        })
        .then(user => ({ result, user }));
    })
    .then(({ result, user }) => {
      remember(result, user);

      try {
        sessionStorage.removeItem('sankalp_indo_code');
      } catch (_) {}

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
