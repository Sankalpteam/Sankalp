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
      if (result && result.signed_in) {
        try {
          localStorage.setItem('sankalp_indo_account', String(result.user_id || 'signed-in'));
        } catch (_) {}
        try {
          sessionStorage.removeItem('sankalp_indo_code');
        } catch (_) {}
        window.history.replaceState(null, '', clean);
        window.location.replace('/app/home');
        return;
      }

      // The server refused the code. It is single use, so the stash is dropped and the
      // person gets the sign-in screen again instead of a signed-out Home.
      window.__sankalpIndoSigningIn = false;
      try {
        sessionStorage.removeItem('sankalp_indo_code');
      } catch (_) {}
      window.history.replaceState(null, '', clean);
      window.SankalpVibeAuthUI?.showLogin?.();
    })
    .catch(() => {
      // A network failure may not have consumed the code; keep the stash for a reload.
      window.__sankalpIndoSigningIn = false;
      window.history.replaceState(null, '', clean);
      window.SankalpVibeAuthUI?.showLogin?.();
    });
})();
