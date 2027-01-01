window.initMenuLogoutThisDevice = function () {
  const confirmButton = document.getElementById('confirmThisDeviceLogout');

  if (!confirmButton) {
    return;
  }

  // Every name the app stores a session under. This used to clear only keys starting with
  // "indoone" - so an Indo Account session kept "sankalp_indo_account" (and the uid, email and
  // name keys). On the next load the auth gate read that flag and put the person straight back
  // into the app after logging out. Home's tab memory is per-tab in sessionStorage and is
  // cleared too, so the next sign-in starts on Home.
  const SESSION_PREFIXES = [
    'indoone',
    'sankalp_indo_',
    'sankalp_otp_',
    'sankalp_authenticated_',
    'sankalp_session_'
  ];
  const SESSION_KEYS = [
    'sankalp_current_page',
    'indoone_current_page'
  ];

  const clearStorage = storage => {
    try {
      Object.keys(storage).forEach(key => {
        if (
          SESSION_KEYS.includes(key) ||
          SESSION_PREFIXES.some(prefix => key.startsWith(prefix))
        ) {
          storage.removeItem(key);
        }
      });
    } catch (_) {}
  };

  const clearLocalSession = () => {
    clearStorage(localStorage);
    clearStorage(sessionStorage);

    try {
      window.SankalpVibePersistence?.lock?.();
    } catch (_) {}

    try {
      window.SankalpVibePersistence?.clear?.();
    } catch (_) {}
  };

  confirmButton.addEventListener('click', async () => {
    if (confirmButton.disabled) return;
    confirmButton.disabled = true;

    clearLocalSession();

    try {
      await window.SankalpVibeFirebase?.auth?.signOut?.();
    } catch (error) {
      console.warn('Sankalp Firebase sign-out failed; the local session is cleared.', error);
    }

    closeModal();
    window.location.replace('/app/home');
  });
};
