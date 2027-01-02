// Sign-in and sign-up belong to Indo Account: the account is one account across the apps,
// so the person signs in there and comes back here with a ?code=.
//
// This page only sends them on; the screen that used to live here stays in the repository
// but is never shown.
(() => {
  const INDO_ACCOUNT = 'https://indoaccount.indoworkspace.in/frontend';
  const RETURN_TO = 'https://sankalp.indoworkspace.in/';
  const APP = 'SANKALPA';

  const path = String(window.location.pathname || '').toLowerCase();
  const asked = String(new URLSearchParams(window.location.search).get('screen') || '').toLowerCase();

  function target() {
    const next = encodeURIComponent(RETURN_TO);

    if (asked === 'forgot-password' || path.includes('forgot')) {
      return `${INDO_ACCOUNT}/forgot/?next=${next}&app=${APP}`;
    }

    if (path.includes('signup')) {
      return `${INDO_ACCOUNT}/signup/?next=${next}&app=${APP}`;
    }

    if (path.includes('signin') || path.includes('login')) {
      return `${INDO_ACCOUNT}/login/?next=${next}&app=${APP}`;
    }

    return '';
  }

  const url = target();

  if (url) {
    window.location.replace(url);
  }
})();
