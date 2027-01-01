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

  if (!code || String(code).trim().length < 8) {
    return;
  }

  try {
    sessionStorage.removeItem('sankalp_indo_code');
  } catch (_) {}

  const backend = String(window.SANKALP_BACKEND || '').replace(/\/+$/, '');

  if (!backend) {
    return;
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
      if (result && result.signed_in) {
        try {
          localStorage.setItem('sankalp_indo_account', String(result.user_id || ''));
        } catch (_) {}
      }

      window.history.replaceState(null, '', clean);
      window.location.replace('/app/home');
    })
    .catch(() => {
      window.history.replaceState(null, '', clean);
    });
})();
