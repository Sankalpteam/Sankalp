(() => {
  // Every name the session lives under. The auth module writes both while the console pages move
  // across, and this file copied only the old pair - so the new names never reached sessionStorage,
  // and anything reading them there found nothing. A third file with the same two literals.
  const VERIFIED_KEYS = ['sankalp_otp_verified_uid', 'indoone_otp_verified_uid'];
  const AUTH_KEYS = ['sankalp_authenticated_uid', 'indoone_authenticated_uid'];

  const copyAcross = (from, to) => {
    for (const key of [...VERIFIED_KEYS, ...AUTH_KEYS]) {
      const value = from.getItem(key);
      if (value) to.setItem(key, value);
    }
  };

  const copyVerifiedSessionToLocal = () => copyAcross(sessionStorage, localStorage);

  const restorePersistentSession = () => copyAcross(localStorage, sessionStorage);

  restorePersistentSession();

  const auth = window.SankalpVibeFirebaseAuth;
  if (!auth || auth.__persistentSessionWrapped) return;

  const wrap = name => {
    if (typeof auth[name] !== 'function') return;
    const original = auth[name];
    auth[name] = async (...args) => {
      const result = await original(...args);
      copyVerifiedSessionToLocal();
      return result;
    };
  };

  wrap('verifyLoginOtp');
  wrap('finishSignupAfterOtp');
  auth.__persistentSessionWrapped = true;
})();
