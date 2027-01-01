// Chat history is written and read by the backend. The browser sends only its
// backend session id; it never writes Firestore directly and never holds a token.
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

  async function call(path, options = {}) {
    const token = sessionToken();
    if (!token) {
      throw new Error('Please sign in again.');
    }
    const response = await fetch(`${backendBase()}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });
    if (!response.ok) {
      window.sankalpError?.report(new Error(`${response.status} from ${path}`), 'chat history');
      throw new Error(window.sankalpError?.fromStatus(response.status) || 'Something went wrong.');
    }
    return response.status === 204 ? null : response.json();
  }

  function mapDetail(detail) {
    if (!detail) return null;
    return {
      id: String(detail.id || ''),
      title: String(detail.title || 'Conversation'),
      messages: (Array.isArray(detail.messages) ? detail.messages : [])
        .map(item => ({
          role: item.role || 'assistant',
          content: String(item.content || ''),
          sources: Array.isArray(item.sources) ? item.sources : []
        }))
        .filter(item => item.content)
    };
  }

  // The backend already stores each turn when /api/chat or /api/chat/stream answers.
  async function appendMessage() {
    return;
  }

  async function loadConversation(conversationId) {
    if (!conversationId) return null;
    const detail = await call(`/api/conversations/${encodeURIComponent(conversationId)}`);
    return mapDetail(detail);
  }

  async function loadLatest() {
    const detail = await call('/api/conversations/latest');
    return mapDetail(detail);
  }

  async function truncateFrom(conversationId, keepCount) {
    if (!conversationId) return;
    await call(`/api/conversations/${encodeURIComponent(conversationId)}/truncate`, {
      method: 'POST',
      body: JSON.stringify({ keep: Math.max(0, Number(keepCount) || 0) })
    });
  }

  async function deleteConversation(conversationId) {
    if (!conversationId) return;
    await call(`/api/conversations/${encodeURIComponent(conversationId)}`, { method: 'DELETE' });
  }

  async function listConversations(limit = 50) {
    const capped = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const body = await call(`/api/conversations?limit=${capped}`);
    return (Array.isArray(body?.conversations) ? body.conversations : []).map(item => ({
      id: String(item.conversation_id || ''),
      title: String(item.title || '').trim() || 'New chat',
      messageCount: Number(item.message_count) || 0,
      updatedAt: Number(item.updated_ms) || Date.parse(item.updated_at || '') || 0
    }));
  }

  async function renameConversation(conversationId, title) {
    const value = String(title || '').trim().slice(0, 120);
    if (!conversationId || !value) return;
    await call(`/api/chat/threads/${encodeURIComponent(conversationId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: value })
    });
  }

  window.SankalpVibeCloudChat = {
    appendMessage,
    truncateFrom,
    loadConversation,
    loadLatest,
    listConversations,
    deleteConversation,
    renameConversation
  };
})();

window.SankalpCloudChat = window.SankalpVibeCloudChat;
