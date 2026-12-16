(() => {
  const getFirebase = () => window.SankalpVibeFirebase;
  const cleanEmail = value => String(value || '').trim().toLowerCase();
  const normalizeMobile = value => String(value || '').replace(/[^0-9+]/g, '').replace(/^00/, '+');

  function errorMessage(error) {
    const map = {
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/user-not-found': 'No Sankalp account was found.',
      'auth/wrong-password': 'Email or password is incorrect.',
      'auth/invalid-credential': 'Email or password is incorrect.',
      'auth/too-many-requests': 'Too many attempts. Please try again later.',
      'auth/network-request-failed': 'Network error. Check your connection and try again.',
      'auth/email-already-in-use': 'An account already exists with this email.',
      'auth/weak-password': 'Password should be at least 6 characters.',
      // The one code that is not an auth/ code. It arrives from the database read that turns
      // a mobile number into the email the account is filed under, and it used to be mapped
      // here and in firebase-auth-otp.js. Consolidating the map dropped it from this file and
      // deleted the other copy, so the screen started showing "PERMISSION_DENIED: Permission
      // denied" - a code with no sentence.
      'PERMISSION_DENIED': 'Sankalp account data is temporarily unavailable. Please try again or use your email address.'
    };
    return map[error?.code] || window.sankalpError?.fromError(error) || 'Authentication failed.';
  }

  function db() {
    const fb = getFirebase();
    if (!fb?.database) throw new Error('Firebase Realtime Database is not initialized.');
    return fb.database;
  }

  async function emailForMobile(mobile) {
    const snapshot = await db().ref(`mobileIndex/${encodeURIComponent(mobile)}`).once('value');
    const value = snapshot.val();
    if (!value?.email) throw new Error('No Sankalp account is linked to this mobile number.');
    return value.email;
  }

  async function syncProfile(user, profile = {}) {
    if (!user) return;
    const now = Date.now();
    const payload = {
      uid: user.uid,
      email: user.email || profile.email || '',
      mobile: profile.mobile || '',
      updatedAt: now
    };
    await db().ref(`users/${user.uid}/profile`).update(payload);
    if (payload.mobile) {
      await db().ref(`mobileIndex/${encodeURIComponent(normalizeMobile(payload.mobile))}`).set({
        uid: user.uid,
        email: payload.email,
        updatedAt: now
      });
    }
  }

  // This module only exposes shared Firebase helpers. The OTP-aware auth
  // implementation in firebase-auth-otp.js owns window.SankalpVibeFirebaseAuth.
  window.SankalpVibeFirebaseAuthBase = {
    getFirebase,
    cleanEmail,
    normalizeMobile,
    errorMessage,
    db,
    emailForMobile,
    syncProfile,
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpFirebaseAuthBase = window.SankalpVibeFirebaseAuthBase;
