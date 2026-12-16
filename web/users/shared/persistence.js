window.SankalpVibePersistence = (() => {
  // The app-lock PIN, under the new name, with the old one still written and still read.
  //
  // Renaming this outright would lose the PIN of every user who has an app lock: their browser
  // holds the old key, the code would look for the new one, find nothing and ask them to set it up
  // again - or worse, not lock at all. So it is written to both, read from either, and removed from
  // both. The old name goes only when nothing in the wild can still hold it.
  const PIN_KEY = 'sankalp.app.lock.pin.v1';
  const LEGACY_PIN_KEY = 'indoone.app.lock.pin.v1';
  let unlocked = false;

  const encoder = new TextEncoder();

  function bytesToHex(bytes) {
    return Array.from(bytes)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  async function hashPin(pin, salt) {
    const data = encoder.encode(
      `${salt}:${String(pin)}`
    );
    const digest = await crypto.subtle.digest(
      'SHA-256',
      data
    );

    return bytesToHex(new Uint8Array(digest));
  }

  async function save(_accounts, pin) {
    if (!/^\d{4,12}$/.test(String(pin))) {
      throw new Error('PIN must be 4–12 digits');
    }

    const saltBytes = crypto.getRandomValues(
      new Uint8Array(16)
    );
    const salt = bytesToHex(saltBytes);
    const hash = await hashPin(pin, salt);

    const record = JSON.stringify({
      v: 1,
      salt,
      hash
    });

    localStorage.setItem(PIN_KEY, record);
    localStorage.setItem(LEGACY_PIN_KEY, record);

    unlocked = true;
  }

  async function unlock(pin) {
    const raw =
      localStorage.getItem(PIN_KEY) ||
      localStorage.getItem(LEGACY_PIN_KEY);

    if (!raw) {
      return false;
    }

    let record;
    try {
      record = JSON.parse(raw);
    } catch (_) {
      return false;
    }

    if (!record?.salt || !record?.hash) {
      return false;
    }

    const hash = await hashPin(pin, record.salt);

    if (hash !== record.hash) {
      return false;
    }

    SankalpVibeSecureSession.unlock(pin);
    unlocked = true;

    return true;
  }

  function isUnlocked() {
    return unlocked && !SankalpVibeSecureSession.isLocked();
  }

  function lock() {
    unlocked = false;
    SankalpVibeSecureSession.lock();
    window.indooneState.accounts = [];

    if (typeof renderAccounts === 'function') {
      renderAccounts();
    }
  }

  async function persistCurrent() {
    if (!isUnlocked()) {
      throw new Error('App is locked');
    }
  }

  return {
    save,
    unlock,
    lock,
    isUnlocked,
    persistCurrent,
    clear: () => {
      localStorage.removeItem(PIN_KEY);
      localStorage.removeItem(LEGACY_PIN_KEY);
      unlocked = false;
      SankalpVibeSecureSession.lock();
    },
    storageKey: PIN_KEY
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpPersistence = window.SankalpVibePersistence;
