// The conversation. It is saved to the account through cloud-chat.js, which is
// what the app does; localStorage is only a cache so a reload is instant.
(() => {
  const KEY = 'indoone_chat_thread_v1';

  // Cache is per backend session: never restore one account's chat in another session.
  function sessionToken() {
    try {
      return String(localStorage.getItem('sankalp_session_token') || sessionStorage.getItem('sankalp_session_token') || '').trim();
    } catch (_) {
      return '';
    }
  }

  function cacheKey() {
    const token = sessionToken();
    return token ? `${KEY}:${token.slice(-24)}` : null;
  }
  const MAX_MESSAGES = 200;

  let conversationId = null;
  let messages = [];

  function cache() {
    const key = cacheKey();
    if (!key) return;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ conversationId, messages })
      );
    } catch (error) {
      console.warn('Sankalp chat thread could not be cached:', error);
    }
  }

  function readCache() {
    const key = cacheKey();
    if (!key) return null;
    try {
      const raw = localStorage.getItem(key);

      if (!raw) {
        return null;
      }

      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function signedIn() {
    return Boolean(sessionToken());
  }

  // Load the account's newest conversation, falling back to the cache when
  // there is nothing in the cloud yet or the account is not reachable.
  async function load() {
    // An unauthenticated session must not inherit in-memory messages from a prior user.
    conversationId = null;
    messages = [];
    if (!signedIn()) return;

    if (signedIn() && window.SankalpVibeCloudChat?.loadLatest) {
      try {
        const conversation = await window.SankalpVibeCloudChat.loadLatest();

        if (conversation) {
          conversationId = conversation.id;
          messages = conversation.messages.map(item => ({
            text: item.content,
            mine: item.role === 'user',
            sources: Array.isArray(item.sources) ? item.sources : []
          }));
          cache();
          return;
        }

        // Signed in, and the account has no conversations. A cache entry here is not a
        // conversation to restore - it is one that was deleted, and restoring it reopens the
        // thread the person just removed. The cache is for being offline, not for overriding
        // an account that has answered.
        clear();
        return;
      } catch (error) {
        console.warn('Sankalp chat could not be read from the account:', error);
      }
    }

    const saved = readCache();

    if (saved) {
      conversationId = saved.conversationId || null;
      messages = Array.isArray(saved.messages) ? saved.messages : [];
    }
  }

  function add(message) {
    messages.push(message);

    if (messages.length > MAX_MESSAGES) {
      messages = messages.slice(-MAX_MESSAGES);
    }

    cache();
    return message;
  }

  function remove(message) {
    const index = messages.indexOf(message);

    if (index >= 0) {
      messages.splice(index, 1);
      cache();
    }
  }

  function clear() {
    conversationId = null;
    messages = [];

    // Delete the cache rather than write an empty record over it. An empty record still
    // answers readCache() with a truthy object, which is how a deleted conversation kept
    // coming back: the store cleared itself, and the next load() restored it from storage.
    try {
      const key = cacheKey();
      if (key) localStorage.removeItem(key);
    } catch (error) {
      console.warn('Sankalp chat thread could not be cleared:', error);
    }
  }

  function ensureConversationId() {
    if (!conversationId) {
      conversationId = (window.crypto?.randomUUID?.() ||
        `c-${Date.now()}-${Math.random().toString(16).slice(2)}`);
    }

    return conversationId;
  }

  function replace(next) {
    messages = Array.isArray(next) ? next.slice(-MAX_MESSAGES) : [];
    cache();
  }

  window.SankalpVibeChatStore = {
    load,
    replace,
    add,
    remove,
    clear,
    // A message changed after it was added (the sources arrive with the final event), so the
    // cached copy has to be written again or a reload loses the change.
    save: cache,
    ensureConversationId,
    getMessages: () => messages,
    getConversationId: () => conversationId,
    setConversationId: id => {
      conversationId = id;
      cache();
    }
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpChatStore = window.SankalpVibeChatStore;
