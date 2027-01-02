// Profile and memory for the web. Profile comes from GET /api/v1/me on demand and is
// never copied to local storage. Memory is read and written through /api/memory.
(() => {
  function backendBase() {
    return String(window.SANKALP_BACKEND || '').replace(/\/+$/, '');
  }

  function sessionToken() {
    for (const storage of [localStorage, sessionStorage]) {
      try {
        const token = String(storage.getItem('sankalp_session_token') || '').trim();
        if (token) return token;
      } catch (_) {}
    }
    return '';
  }

  async function api(path, options = {}) {
    const token = sessionToken();
    if (!token) throw new Error('Please sign in again.');
    const response = await fetch(`${backendBase()}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });
    if (!response.ok) {
      throw new Error(window.sankalpError?.fromStatus?.(response.status) || 'Something went wrong.');
    }
    return response.status === 204 ? null : response.json();
  }

  async function readProfile() {
    const me = await api('/api/v1/me');
    return {
      name: String(me?.full_name || '').trim(),
      full_name: String(me?.full_name || '').trim(),
      email: String(me?.email || '').trim(),
      plan: String(me?.plan || '').trim()
    };
  }

  // The profile is read-only now: the name and email live in Indo Account.
  async function updateProfile() {
    return { synced: false };
  }

  async function readMemory() {
    const body = await api('/api/memory');
    const out = {};
    for (const item of Array.isArray(body?.memories) ? body.memories : []) {
      const key = String(item?.key || '').trim();
      if (!key) continue;
      out[key] = { id: String(item?.id || ''), value: String(item?.value || ''), updated_at: item?.updated_at };
    }
    return out;
  }

  async function setMemory(key, value) {
    if (!/^[A-Za-z0-9_-]+$/.test(key)) {
      throw new Error('A memory key can use letters, digits, - and _ only.');
    }
    await api('/api/memory', {
      method: 'POST',
      body: JSON.stringify({ key, value, confidence: 1, source: 'user' })
    });
  }

  async function deleteMemory(key) {
    const memory = await readMemory();
    const id = String(memory[key]?.id || '').trim();
    if (!id) return;
    await api('/api/memory', { method: 'DELETE', body: JSON.stringify({ memory_id: id }) });
  }

  async function listChats() {
    const body = await api('/api/conversations');
    return (Array.isArray(body?.conversations) ? body.conversations : []).map(item => ({
      id: String(item.conversation_id || ''),
      savedAt: Number(item.updated_ms) || 0
    }));
  }

  async function deleteChat(id) {
    if (!id) return;
    await api(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' });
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

window.SankalpUserData = window.SankalpVibeUserData;
