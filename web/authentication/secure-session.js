window.SankalpVibeSecureSession = (() => {
  let pin = null;
  let locked = true;

  return {
    unlock(value) {
      if (!/^\d{4,12}$/.test(String(value))) {
        throw new Error('Invalid PIN');
      }

      pin = String(value);
      locked = false;
      return true;
    },

    lock() {
      pin = null;
      locked = true;
    },

    isLocked() {
      return locked;
    },

    getPin() {
      if (locked || !pin) {
        throw new Error('Vault is locked');
      }

      return pin;
    },

    verifyPin(value) {
      if (locked || !pin) return false;
      return pin === String(value);
    }
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpSecureSession = window.SankalpVibeSecureSession;
