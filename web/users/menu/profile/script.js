window.initMenuProfile = function () {
  const form = document.getElementById('menuProfileForm');
  const name = document.getElementById('menuProfileName');
  const nickname = document.getElementById('menuProfileNickname');
  // Where the chosen language lives. The same key the voice screen reads when it opens a session,
  // so what is set here is what the AI is told - through the token, not through a guess.
  const LANGUAGE_KEY = 'sankalp_default_language';
  const LANGUAGE_DEFAULT = 'en-IN';

  const LANGUAGE_NAMES = {
    'en-IN': 'English',
    'kn-IN': '\u0c95\u0ca8\u0ccd\u0ca8\u0ca1',
    'hi-IN': '\u0939\u093f\u0928\u094d\u0926\u0940',
    'te-IN': '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
    'ta-IN': '\u0ba4\u0bae\u0bbf\u0bb4\u0bcd',
    'ml-IN': '\u0d2e\u0d32\u0d2f\u0d3e\u0d33\u0d02',
    'mr-IN': '\u092e\u0930\u093e\u0920\u0940',
    'bn-IN': '\u09ac\u09be\u0982\u09b2\u09be',
    'gu-IN': '\u0a97\u0ac1\u0a9c\u0ab0\u0abe\u0aa4\u0ac0',
    'pa-IN': '\u0a2a\u0a70\u0a1c\u0a3e\u0a2c\u0a40',
    'or-IN': '\u0b13\u0b21\u0b3c\u0b3f\u0b06',
  };

  function storedLanguage() {
    try {
      return localStorage.getItem(LANGUAGE_KEY) || LANGUAGE_DEFAULT;
    } catch (error) {
      return LANGUAGE_DEFAULT;
    }
  }

  function storeLanguage(value) {
    try {
      localStorage.setItem(LANGUAGE_KEY, value || LANGUAGE_DEFAULT);
    } catch (error) {}
  }

  const profession = document.getElementById('menuProfileProfession');
  const language = document.getElementById('menuProfileLanguage');
  const status = document.getElementById('menuProfileStatus');
  const details = document.getElementById('menuProfileDetails');
  const initials = document.getElementById('menuProfileInitials');
  const displayName = document.getElementById('menuProfileDisplayName');
  const email = document.getElementById('menuProfileEmail');
  const editButton = document.getElementById('menuProfileEdit');
  const cancelButton = document.getElementById('menuProfileCancel');
  const saveButton = document.getElementById('menuProfileSave');

  const nameValue = document.getElementById('menuProfileNameValue');
  const nicknameValue = document.getElementById('menuProfileNicknameValue');
  const professionValue = document.getElementById('menuProfileProfessionValue');
  const languageValue = document.getElementById('menuProfileLanguageValue');

  let editing = false;

  function setStatus(text, kind) {
    if (!status) {
      return;
    }

    status.textContent = text || '';
    status.classList.toggle('is-ok', kind === 'ok');
    status.classList.toggle('is-error', kind === 'error');
  }

  // The app's displayName: the name, then the nickname, then "Sankalp User".
  function shownName(profile) {
    const full = String(profile.name || '').trim();
    const nick = String(profile.nickname || '').trim();

    return full || nick || 'Sankalp User';
  }

  function shownInitials(label) {
    const letters = label
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(word => word.charAt(0).toUpperCase())
      .join('');

    return letters || 'I';
  }

  function paint(profile) {
    const label = shownName(profile);

    if (displayName) displayName.textContent = label;
    if (initials) initials.textContent = shownInitials(label);

    if (nameValue) nameValue.textContent = String(profile.name || '').trim() || 'Not set';
    if (nicknameValue) nicknameValue.textContent = String(profile.nickname || '').trim() || 'Not set';
    if (professionValue) professionValue.textContent = String(profile.profession || '').trim() || 'Not set';

    // The language Sankalp Vibe greets in. Stored on the device under the key the voice screen
    // reads, because that is where the session picks it up to send with the token.
    const spoken = storedLanguage();
    if (languageValue) languageValue.textContent = LANGUAGE_NAMES[spoken] || 'English';

    if (name) name.value = profile.name || '';
    if (nickname) nickname.value = profile.nickname || '';
    if (profession) profession.value = profile.profession || '';
    if (language) language.value = storedLanguage();
  }

  function setEditing(next) {
    editing = next;

    details?.toggleAttribute('hidden', editing);
    form?.toggleAttribute('hidden', !editing);
    editButton?.toggleAttribute('hidden', editing);
    cancelButton?.toggleAttribute('hidden', !editing);
    saveButton?.toggleAttribute('hidden', !editing);
  }

  async function load() {
    setStatus('Loading…');

    try {
      const profile = await window.SankalpVibeUserData.readProfile();
      paint(profile);
      setStatus('');
    } catch (error) {
      setStatus(error?.message || 'Could not load your profile.', 'error');
    }
  }

  // The account, read when it exists rather than when this file happens to run.
  //
  // Everything below used to read currentUser at script time. On a fresh page load that is null -
  // the session is restored a moment later - so the screen painted "Sankalp User", the fields stayed
  // empty, and load() failed with "Please sign in again" for someone who was signed in. Opening the
  // Profile section afterwards worked, because by then the session had arrived.
  function paintAccount() {
    const account = window.SankalpVibeFirebase?.auth?.currentUser;
    if (email) email.textContent = account?.email || 'Your Sankalp profile';
    return account;
  }

  editButton?.addEventListener('click', () => {
    setStatus('');
    setEditing(true);
  });

  cancelButton?.addEventListener('click', () => {
    setStatus('');
    setEditing(false);
    // Reload the saved values, so a cancelled edit is discarded.
    void load();
  });

  saveButton?.addEventListener('click', event => {
    event.preventDefault();
    form?.requestSubmit?.();
  });

  form?.addEventListener('submit', async event => {
    event.preventDefault();

    if (saveButton) {
      saveButton.disabled = true;
    }

    setStatus('Saving…');

    try {
      await window.SankalpVibeUserData.updateProfile({
        name: name?.value || '',
        nickname: nickname?.value || '',
        profession: profession?.value || '',
        language: language?.value || LANGUAGE_DEFAULT
      });

      // Written to the device as well as the profile: the voice session reads it from here to send
      // with the token, so the AI is told the language rather than left to infer it.
      storeLanguage(language?.value);

      // And to the backend, which is where the model reads it from.
      //
      // This is the missing link: the profile screen saved to the account record, and the model's
      // context is built from the backend's memory store, which nothing ever wrote to. That is why
      // it answered "I don't know your name" for a person whose name was filled in.
      try {
        const user = window.SankalpVibeFirebase?.auth?.currentUser;
        if (user) {
          const base = String(window.SANKALP_BACKEND || '').replace(/\/+$/, '') || 'https://api.sankalp.indoworkspace.in';
          await fetch(base + '/api/profile', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + (await user.getIdToken()),
            },
            body: JSON.stringify({
              name: name?.value || '',
              nickname: nickname?.value || '',
              profession: profession?.value || '',
              default_language: language?.value || LANGUAGE_DEFAULT,
            }),
          });
        }
      } catch (error) {
        // The account record is saved; this copy is what the model reads. Say so rather than
        // reporting a clean save that the assistant will not see.
        setStatus('Saved, but the assistant may not see it yet.', 'warn');
      }

      setEditing(false);
      await load();
      setStatus('Profile saved.', 'ok');
    } catch (error) {
      setStatus(error?.message || 'Could not save your profile.', 'error');
    } finally {
      if (saveButton) {
        saveButton.disabled = false;
      }
    }
  });

  setEditing(false);

  // Paint what can be painted now, then again when the session arrives - which is the moment the
  // profile can actually be read. Reading currentUser at script time is what painted "Sankalp User"
  // over a real profile and answered "Please sign in again" to someone who was signed in.
  // The counts under the avatar: real numbers, and a dash when a source is not there.
  async function paintStats() {
    const chats = document.getElementById('pfChatCount');
    const plugins = document.getElementById('pfPluginCount');
    const devices = document.getElementById('pfDeviceCount');

    try {
      const list = await window.SankalpVibeCloudChat?.listConversations?.(50);
      if (chats && Array.isArray(list)) chats.textContent = String(list.length);
    } catch (_) {}

    try {
      const providers = window.SankalpVibePlugins?.PROVIDERS || [];
      let connected = 0;
      for (const provider of providers) {
        const status = await window.SankalpVibePlugins.statusOf?.(provider);
        if (status?.connected || status === true) connected += 1;
      }
      if (plugins) plugins.textContent = String(connected);
    } catch (_) {}

    if (devices) devices.textContent = '—';
  }

  paintAccount();
  paintStats();
  void load();

  const authState = window.SankalpVibeFirebase?.auth;
  if (authState && typeof authState.onAuthStateChanged === 'function') {
    authState.onAuthStateChanged(function (user) {
      paintAccount();
      if (user) void load();
    });
  }
};
