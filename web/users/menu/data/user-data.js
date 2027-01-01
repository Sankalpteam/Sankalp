// The web counterpart of android/menu/data/UserDataRepository.kt. Profile and
// memory live in the same Realtime Database paths the app uses, so the same
// account shows the same data in both. When there is no Firebase user (the
// Indo Account sign-in fell back to the backend session token), the profile
// still reads and saves through /api/profile, which is what the assistant reads.
(() => {
  const PROFILE_FIELDS = ['name', 'nickname', 'profession', 'default_language'];

  function user() {
    return window.SankalpVibeFirebase?.auth?.currentUser || null;
  }

  function requireUser() {
    const current = user();

    if (!current) {
      throw new Error('Please sign in again.');
    }

    return current;
  }

  function db() {
    const database = window.SankalpVibeFirebase?.database;

    if (!database) {
      throw new Error('Sankalp storage is unavailable.');
    }

    return database;
  }

  function userRef(child) {
    const uid = requireUser().uid;
    return db().ref('users').child(uid).child(child);
  }

  function storedSessionToken() {
    for (const storage of [localStorage, sessionStorage]) {
      try {
        const token = String(storage.getItem('sankalp_session_token') || '').trim();

        if (token) {
          return token;
        }
      } catch (_) {}
    }

    return '';
  }

  function backendBase() {
    return String(window.SANKALP_BACKEND || '').replace(/\/+$/, '');
  }

  // The Firebase ID token when there is a Firebase user, else the signed backend session token.
  async function authToken() {
    const current = user();

    if (current?.getIdToken) {
      try {
        const token = await current.getIdToken(false);

        if (token) {
          return token;
        }
      } catch (_) {}
    }

    return storedSessionToken();
  }

  async function readBackendProfile() {
    const token = await authToken();
    const base = backendBase();

    if (!token || !base) {
      return {};
    }

    try {
      const response = await fetch(`${base}/api/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        return {};
      }

      const data = await response.json().catch(() => ({}));
      return data && typeof data === 'object' ? data : {};
    } catch (_) {
      return {};
    }
  }

  async function writeBackendProfile(fields) {
    const token = await authToken();
    const base = backendBase();

    if (!token || !base) {
      return false;
    }

    try {
      const response = await fetch(`${base}/api/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(fields)
      });

      return response.ok;
    } catch (_) {
      return false;
    }
  }

  // The backend copy field by field wins when it has a value, because every save writes there
  // and the sign-in writes the name from Indo Account there. The account record fills the
  // fields the backend copy does not have yet.
  function mergeProfile(remote, local) {
    const merged = Object.assign({}, local || {});

    for (const field of PROFILE_FIELDS) {
      const value = String((remote || {})[field] || '').trim();

      if (value) {
        merged[field] = value;
      }
    }

    return merged;
  }

  async function readProfile() {
    const remote = await readBackendProfile();
    const current = user();
    let local = {};

    if (current) {
      try {
        const snapshot = await userRef('profile').get();
        local = snapshot.val() || {};
      } catch (_) {
        // The account record could not be read; the backend copy still has the profile.
        local = {};
      }
    }

    const merged = mergeProfile(remote, local);

    // Heal an older session: the name may exist only in the account record or in the sign-in
    // details kept on this device. Copy it to the backend, which is what the assistant reads,
    // so a session started before this fix learns the name without a new sign-in.
    if (!String(remote.name || '').trim()) {
      let name = String(merged.name || '').trim();

      if (!name) {
        try {
          name = String(localStorage.getItem('sankalp_indo_full_name') || '').trim();
        } catch (_) {
          name = '';
        }
      }

      if (name && (current || storedSessionToken())) {
        const synced = await writeBackendProfile({
          name,
          nickname: merged.nickname || '',
          profession: merged.profession || '',
          default_language: merged.default_language || ''
        });

        if (synced) {
          merged.name = name;
        }
      }
    }

    if (!current) {
      if (!Object.keys(merged).length && !storedSessionToken()) {
        throw new Error('Please sign in again.');
      }
    }

    return merged;
  }

  async function updateProfile({ name, nickname, profession, default_language }) {
    const fields = {
      name: name || '',
      nickname: nickname || '',
      profession: profession || '',
      default_language: default_language || ''
    };
    const current = user();

    if (!current && !storedSessionToken()) {
      throw new Error('Please sign in again.');
    }

    if (current) {
      try {
        await userRef('profile').update({
          name: fields.name,
          nickname: fields.nickname,
          profession: fields.profession,
          updated_at: Date.now()
        });
      } catch (_) {
        // The backend copy below is the one the assistant reads.
      }
    }

    const synced = await writeBackendProfile(fields);
    return { synced };
  }

  async function readMemory() {
    const snapshot = await userRef('memory').get();
    return snapshot.val() || {};
  }

  async function setMemory(key, value) {
    if (!/^[A-Za-z0-9_-]+$/.test(key)) {
      throw new Error('A memory key can use letters, digits, - and _ only.');
    }

    await userRef('memory').child(key).set({
      value,
      updated_at: Date.now()
    });
  }

  async function deleteMemory(key) {
    await userRef('memory').child(key).remove();
  }

  async function listChats() {
    const snapshot = await userRef('chats').get();
    const index = snapshot.val() || {};

    return Object.keys(index).map(id => ({ id, savedAt: index[id] }));
  }

  async function deleteChat(id) {
    await userRef('chats').child(id).remove();
  }

  window.SankalpVibeUserData = {
    readProfile,
    updateProfile,
    readMemory,
    setMemory,
    deleteMemory,
    listChats,
    deleteChat
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpUserData = window.SankalpVibeUserData;
