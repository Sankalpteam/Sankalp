// The console is for a signed-in account, and it is the app's own session - the same sign-in, no
// second account. Without one, back to it.
//
// This was the same twelve-line block copy-pasted into twelve pages, each with its own copy of the
// same condition and the same hardcoded key. One page fixed and the rest left behind is exactly the
// failure the config file's own comment describes.
//
// The key is read under either name while the session moves across, and the inApp exception stays:
// the app passes inApp=1 and hands over the token it already holds, so someone who can only reach
// this row by being signed in is not asked again. Without a token the gateway answers 401 and the
// screen shows nothing, so it is not a way in - it is a way to skip a question whose answer is
// already known.
(function () {
  try {
    const KEYS = ['sankalp_otp_verified_uid', 'indoone_otp_verified_uid'];

    const signedIn = KEYS.some(function (key) {
      return Boolean(localStorage.getItem(key));
    });

    if (signedIn) return;

    const params = new URL(window.location.href).searchParams;
    if (params.get('inApp')) return;

    const script = document.currentScript;
    const back = (script && script.getAttribute('data-back')) || '../index.html';

    window.location.replace(back + '?next=console');
  } catch (error) {}
})();
