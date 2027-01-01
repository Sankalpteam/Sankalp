// The web counterpart of android/home/message/CloudChatRepository.kt.
//
// Same shape: the conversation and its messages live in Firestore, and the
// Realtime Database keeps a light index at users/<uid>/chats/<id>. Without this
// the web kept the thread in the browser only, so it never reached another
// device and the Chat History page had nothing to list.
(() => {
  const COLLECTION = 'conversations';

  function firebase() {
    return window.SankalpVibeFirebase;
  }

  function uid() {
    const user = firebase()?.auth?.currentUser;

    if (!user) {
      throw new Error('Please sign in again.');
    }

    return user.uid;
  }

  function firestore() {
    const db = firebase()?.firestore;

    if (!db) {
      throw new Error('Sankalp storage is unavailable.');
    }

    return db;
  }

  function indexRef(conversationId) {
    return firebase().database.ref('users').child(uid()).child('chats')
      .child(conversationId);
  }

  // The app writes the parent with a merge so it never resets messageCount.
  async function appendMessage(conversationId, role, content, sources = []) {
    const text = String(content || '').trim();

    if (!conversationId || !text) {
      return;
    }

    const db = firestore();
    const user = uid();
    const conversation = db.collection(COLLECTION).doc(conversationId);
    const now = firebase().fieldValue.serverTimestamp();

    const parent = {
      userId: user,
      updatedAt: now
    };

    if (role === 'user') {
      parent.title = text.slice(0, 60);
    }

    await conversation.set(parent, { merge: true });

    const snapshot = await conversation.get();
    const existing = snapshot.exists ? snapshot.data() || {} : {};
    const title = String(existing.title || '').trim() ||
      (role === 'user' ? text.slice(0, 60) : 'New chat');

    const messageRef = conversation.collection('messages').doc();
    const batch = db.batch();
    const sourceList = (Array.isArray(sources) ? sources : [])
      .map(source => ({
        title: String(source?.title || '').trim(),
        url: String(source?.url || '').trim()
      }))
      .filter(source => source.url);

    batch.set(messageRef, { role, content: text, createdAt: now, sources: sourceList });
    // The count is incremented by the database, not by us.
    //
    // Reading it, adding one and writing it back is a race: the user's turn and the answer to
    // it are appended without waiting for each other, so both reads saw the same number and
    // both wrote it plus one. A two-message thread could end up recorded as one.
    batch.set(conversation, {
      userId: user,
      title,
      updatedAt: now,
      messageCount: firebase().fieldValue.increment(1),
      closed: false,
      closedAt: null
    }, { merge: true });

    await batch.commit();

    // The index is only a pointer; a failure here must not fail the save.
    try {
      await indexRef(conversationId).set(true);
    } catch (error) {
      console.warn('Sankalp chat index update failed:', error);
    }
  }

  async function loadConversation(conversationId) {
    const db = firestore();
    const snapshot = await db.collection(COLLECTION).doc(conversationId).get();

    if (!snapshot.exists) {
      return null;
    }

    const messages = await snapshot.ref
      .collection('messages')
      .orderBy('createdAt', 'asc')
      .get();

    return {
      id: conversationId,
      title: snapshot.data()?.title || 'Conversation',
      messages: messages.docs
        .map(doc => ({
          role: doc.data()?.role || 'assistant',
          content: doc.data()?.content || '',
          sources: Array.isArray(doc.data()?.sources) ? doc.data().sources : []
        }))
        .filter(item => item.content)
    };
  }

  // Editing a message cuts the thread back to it. The local store was cut but Firestore kept
  // the old question and its answer, so a reload showed both the old and the new pair.
  async function truncateFrom(conversationId, keepCount) {
    if (!conversationId) {
      return;
    }

    const db = firestore();
    const conversation = db.collection(COLLECTION).doc(conversationId);
    const snapshot = await conversation.collection('messages').orderBy('createdAt', 'asc').get();
    const docs = snapshot.docs.slice(Math.max(0, Number(keepCount) || 0));

    if (!docs.length) {
      return;
    }

    const batch = db.batch();

    docs.forEach(doc => batch.delete(doc.ref));
    batch.set(conversation, {
      updatedAt: firebase().fieldValue.serverTimestamp(),
      messageCount: firebase().fieldValue.increment(-docs.length)
    }, { merge: true });

    await batch.commit();
  }

  async function loadLatest() {
    const db = firestore();
    let snapshot;
    try {
      snapshot = await db.collection(COLLECTION)
        .where('userId', '==', uid())
        .orderBy('updatedAt', 'desc')
        .limit(1)
        .get();
    } catch (error) {
      // Missing composite index: keep chat available until the index is deployed.
      console.warn('Sankalp latest conversation query failed, falling back:', error);
      snapshot = await db.collection(COLLECTION)
        .where('userId', '==', uid())
        .limit(50)
        .get();
    }

    if (snapshot.empty) return null;
    const latest = snapshot.docs
      .slice()
      .sort((a, b) => (b.data()?.updatedAt?.toMillis?.() || 0) -
        (a.data()?.updatedAt?.toMillis?.() || 0))[0];
    return loadConversation(latest.id);
  }

  async function deleteConversation(conversationId) {
    const db = firestore();
    const conversation = db.collection(COLLECTION).doc(conversationId);
    const messages = await conversation.collection('messages').get();
    const batch = db.batch();

    messages.docs.forEach(doc => batch.delete(doc.ref));
    batch.delete(conversation);
    await batch.commit();

    try {
      await indexRef(conversationId).remove();
    } catch (error) {
      console.warn('Sankalp chat index remove failed:', error);
    }

    // The account's copy is gone; the backend keeps its own copy of the same conversation,
    // keyed by this id, and it is that copy that answers the next message. Deleting only here
    // left the backend believing the thread was still open.
    try {
      const user = window.SankalpVibeFirebase?.auth?.currentUser ||
        window.firebase?.auth?.()?.currentUser;
      let token = '';

      if (user) {
        try {
          token = (await user.getIdToken(false)) || '';
        } catch (_) {
          token = '';
        }
      }

      if (!token) {
        try {
          token = String(
            localStorage.getItem('sankalp_session_token') ||
            sessionStorage.getItem('sankalp_session_token') || ''
          ).trim();
        } catch (_) {
          token = '';
        }
      }

      if (token) {
        const response = await fetch(
          `${String(window.SANKALP_BACKEND || '').replace(/\/+$/, '')}/api/chat/conversations/${encodeURIComponent(conversationId)}`,
          { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
        );

        // 404 is acceptable: the backend may never have stored this thread, and the delete
        // that matters - the account's - has already succeeded.
        if (!response.ok && response.status !== 404) {
          console.warn('Sankalp backend conversation delete failed:', response.status);
        }
      }
    } catch (error) {
      console.warn('Sankalp backend conversation delete failed:', error);
    }
  }

  // The web counterpart of CloudChatRepository.loadConversations(limit). The
  // app sorts the same query by updatedAt descending and falls back to
  // "New chat" for a document with no title yet. The welcome screen reads the
  // first two of these to offer "Pick up where you left off".
  async function listConversations(limit = 50) {
    const db = firestore();
    const capped = Math.min(Math.max(Number(limit) || 50, 1), 100);
    // Newest first, from the database.
    //
    // The query used to take an arbitrary fifty - Firestore returns documents in id order when
    // no orderBy is given - and only then sorted them here. So once a person had more than
    // fifty threads, the fifty that came back were not the newest ones: recent conversations
    // could be missing from the list while old ones showed up.
    //
    // orderBy on a second field needs a composite index. If the index has not been created yet
    // the query throws, so it falls back to the old shape rather than leaving the user with an
    // empty history.
    let snapshot;

    try {
      snapshot = await db.collection(COLLECTION)
        .where('userId', '==', uid())
        .orderBy('updatedAt', 'desc')
        .limit(capped)
        .get();
    } catch (error) {
      console.warn('Sankalp ordered conversation query failed, falling back:', error?.message || error);
      snapshot = await db.collection(COLLECTION)
        .where('userId', '==', uid())
        .limit(capped)
        .get();
    }

    return snapshot.docs
      .map(doc => ({ id: doc.id, data: doc.data() || {} }))
      .sort((a, b) => {
        const at = a.data.updatedAt?.toMillis?.() || 0;
        const bt = b.data.updatedAt?.toMillis?.() || 0;
        return bt - at;
      })
      .map(item => ({
        id: item.id,
        title: String(item.data.title || '').trim() || 'New chat',
        messageCount: Number(item.data.messageCount) || 0,
        updatedAt: item.data.updatedAt?.toMillis?.() || 0
      }));
  }

  async function renameConversation(conversationId, title) {
    const value = String(title || '').trim().slice(0, 120);

    if (!conversationId || !value) {
      return;
    }

    // Only the title. The count, the timestamp and the owner belong to the messages.
    await firestore().collection(COLLECTION).doc(conversationId).set(
      { title: value },
      { merge: true },
    );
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

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpCloudChat = window.SankalpVibeCloudChat;
