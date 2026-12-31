// The chat page: the thread on screen, the composer, attachments, the history
// sheet and the cleanup when the page goes away. HomeScreen.kt is the same
// screen.
(() => {
  function store() {
    return window.SankalpVibeChatStore;
  }

  function cloud() {
    return window.SankalpVibeCloudChat;
  }

  // The version that is on the server, beside the one the browser has loaded.
  //
  // Every module is requested as ?v=<release>, where the release is the value in
  // index.html and in the script tags below. A page left open across a deploy
  // keeps the old files - and, worse, the old files ask the server for the new
  // API. Reading the release from a script tag means this file does not have to
  // agree with index.html to notice, it only has to be able to count.
  async function serverRelease() {
    try {
      const response = await fetch('/users/index.html', { cache: 'no-store' });

      if (!response.ok) {
        return null;
      }

      const html = await response.text();
      const match = html.match(/chat-home\.js\?v=([^"'&]+)/);
      return match ? decodeURIComponent(match[1]) : null;
    } catch (error) {
      return null;
    }
  }

  function currentRelease() {
    const script = document.querySelector('script[src*="chat-home.js"]');

    if (!script) {
      return null;
    }

    const match = String(script.src || '').match(/[?&]v=([^&]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  // Only the release string is compared, not a stored flag. A flag written when a
  // new release was first seen had to be cleared by hand or every later load
  // announced the same release again; and a tab that was already current
  // announced it too whenever the flag had been lost. Here there is nothing to
  // remember: the page knows what it loaded and asks what the server has.
  async function watchRelease() {
    const loaded = currentRelease();
    const latest = await serverRelease();

    if (!loaded || !latest || loaded === latest) {
      return;
    }

    document.getElementById('releaseUpdate')?.removeAttribute('hidden');
  }

  function paintThread(activity) {
    const messages = store()?.getMessages?.() || [];
    const list = document.getElementById('chatList');
    const welcome = document.getElementById('chatWelcome');

    if (welcome) {
      if (messages.length) {
        welcome.setAttribute('hidden', '');
      } else {
        welcome.removeAttribute('hidden');
      }
    }

    window.SankalpVibeMessages?.render(list, messages, activity ?? null);
    window.SankalpVibeChatScroll?.toBottom?.();
  }

  // The composer is a single row that grows with its text until it reaches a
  // ceiling, after which the text scrolls inside it. The send button sits at the
  // bottom right of that row. It used to be sized by a fixed max-height in the
  // stylesheet, which meant the button drifted away from the last line as soon
  // as the text wrapped, and the field looked like a different control entirely.
  function syncComposer() {
    const input = document.getElementById('chatInput');
    const bar = document.querySelector('.composer');
    const send = document.getElementById('sendBtn');
    const sheet = document.getElementById('chatSheet');
    const sendWrap = document.getElementById('sendWrap');

    if (!input) {
      return;
    }

    const max = 148;

    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight || 0, max)}px`;
    input.style.overflowY = (input.scrollHeight || 0) > max ? 'auto' : 'hidden';

    if (!bar || !sendWrap) {
      return;
    }

    // The geometry. The send button is placed in the bottom-right corner of
    // the composer strip, inside the padding, not in the flowing row. In the
    // flow it was pushed sideways by a long line and sat in a different place
    // for one line than for four. Anchored to the strip it is always in the
    // same place, and the text has the full width above it.
    const barRect = bar.getBoundingClientRect();
    const inputRect = input.getBoundingClientRect();
    const size = send ? send.offsetWidth || 48 : 48;

    if (inputRect.height > 0) {
      sendWrap.style.top = `${Math.round(inputRect.bottom - barRect.top - size)}px`;
      sendWrap.style.right = `${Math.round(barRect.right - inputRect.right)}px`;
    }

    if (input.scrollHeight > max) {
      input.scrollTop = input.scrollHeight;
    }

    const hasText = input.value.trim().length > 0;
    const hasFiles = (window.SankalpVibeSend?.getPending?.() || []).length > 0;

    if (send && !send.querySelector('.send-spinner:not([hidden])')) {
      send.classList.toggle('is-ready', hasText || hasFiles);
    }

    if (sheet && !sheet.hidden) {
      positionSheet();
    }
  }

  // The history sheet's position: a right-aligned card near the composer when
  // there is room, otherwise a nearly full-width card.
  function positionSheet() {
    const sheet = document.getElementById('chatSheet');
    const send = document.getElementById('sendBtn');

    if (!sheet || sheet.hidden || !send) {
      return;
    }

    const rect = send.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));

    sheet.style.left = `${Math.round(left)}px`;
    sheet.style.top = '';
    sheet.style.bottom = `${
      Math.round(window.innerHeight - rect.top + 8)
    }px`;
  }

  // The thread sheet: the same card position, above the message box.
  function positionThreadSheet() {
    const sheet = document.getElementById('threadSheet');
    const send = document.getElementById('sendBtn');

    if (!sheet || sheet.hidden || !send) {
      return;
    }

    const rect = send.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));

    sheet.style.left = `${Math.round(left)}px`;
    sheet.style.top = '';
    sheet.style.bottom = `${
      Math.round(window.innerHeight - rect.top + 8)
    }px`;
  }

  // The greeting: the account's first name on the phone, "there" on the web.
  // It is filled from the Firebase user, the same profile the app reads.
  function paintGreeting() {
    const name = document.getElementById('greetName');

    if (!name) {
      return;
    }

    const user = window.SankalpVibeFirebase?.auth?.currentUser;
    const full = String(user?.displayName || '').trim();
    name.textContent = full ? full.split(/\s+/)[0] : 'there';
  }

  function renderAttachContext() {
    const input = document.getElementById('chatInput');
    const bar = document.querySelector('.composer');
    const send = document.getElementById('sendBtn');
    const sheet = document.getElementById('chatSheet');
    const sendWrap = document.getElementById('sendWrap');

    if (!input || !bar || !sendWrap) {
      return;
    }

    const max = 148;

    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight || 0, max)}px`;
    input.style.overflowY = (input.scrollHeight || 0) > max ? 'auto' : 'hidden';

    const barRect = bar.getBoundingClientRect();
    const inputRect = input.getBoundingClientRect();
    const size = send ? send.offsetWidth || 48 : 48;

    if (inputRect.height > 0) {
      sendWrap.style.top = `${Math.round(inputRect.bottom - barRect.top - size)}px`;
      sendWrap.style.right = `${Math.round(barRect.right - inputRect.right)}px`;
    }

    if (input.scrollHeight > max) {
      input.scrollTop = input.scrollHeight;
    }

    const hasText = input.value.trim().length > 0;
    const hasFiles = (window.SankalpVibeSend?.getPending?.() || []).length > 0;

    if (send && !send.querySelector('.send-spinner:not([hidden])')) {
      send.classList.toggle('is-ready', hasText || hasFiles);
    }

    if (sheet && !sheet.hidden) {
      positionSheet();
    }
  }

  // The conversation list in the thread sheet: the account's newest threads.
  // Each row is a title and a time; the current one is marked. The sheet is
  // opened from the history button, which is the same icon as the app.
  async function loadHistory() {
    const list = document.getElementById('chatSheet');

    if (!list) {
      return;
    }

    const host = list.querySelector('.sheet-list');

    if (!host) {
      return;
    }

    host.textContent = '';

    if (!window.SankalpVibeFirebase?.auth?.currentUser) {
      const empty = document.createElement('div');
      empty.className = 'sheet-empty';
      empty.textContent = 'Sign in to see your chat history.';
      host.appendChild(empty);
      return;
    }

    let conversations = [];

    try {
      conversations = await cloud()?.listConversations?.(50) || [];
    } catch (error) {
      console.warn('Sankalp chat history failed:', error);
    }

    if (!conversations.length) {
      const empty = document.createElement('div');
      empty.className = 'sheet-empty';
      empty.textContent = 'No conversations yet.';
      host.appendChild(empty);
      return;
    }

    const current = store()?.getConversationId?.();

    conversations.forEach(item => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'sheet-row' + (item.id === current ? ' is-current' : '');

      const title = document.createElement('span');
      title.className = 'sheet-row-title';
      title.textContent = item.title;

      const meta = document.createElement('span');
      meta.className = 'sheet-row-meta';
      meta.textContent = item.messageCount
        ? `${item.messageCount} message${item.messageCount === 1 ? '' : 's'}`
        : 'No messages yet';

      row.appendChild(title);
      row.appendChild(meta);
      row.addEventListener('click', async () => {
        list.setAttribute('hidden', '');
        await openConversation(item.id);
      });

      host.appendChild(row);
    });
  }

  async function openConversation(id) {
    try {
      const conversation = await cloud()?.loadConversation?.(id);

      if (!conversation) {
        return;
      }

      const next = conversation.messages.map(item => ({
        text: item.content,
        mine: item.role === 'user',
        sources: Array.isArray(item.sources) ? item.sources : []
      }));

      store()?.replace?.(next);
      store()?.setConversationId?.(conversation.id);
      paintThread(null);
      syncComposer();
    } catch (error) {
      console.warn('Sankalp conversation open failed:', error);
      window.toast?.('Could not open that conversation.');
    }
  }

  function sheetRow(label, onClick) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'sheet-row';
    row.textContent = label;
    row.addEventListener('click', onClick);
    return row;
  }

  // The composer's overflow menu: New chat, the thread sheet, and the history
  // sheet. The app has the same three in its own menu.
  function wireMenu() {
    const menu = document.getElementById('composerMenu');
    const trigger = document.getElementById('menuBtn');

    if (!menu || !trigger) {
      return;
    }

    trigger.addEventListener('click', event => {
      event.stopPropagation();
      menu.toggleAttribute('hidden');
      if (!menu.hidden) {
        positionSheet();
      }
    });

    document.addEventListener('click', event => {
      if (!menu.hidden && !menu.contains(event.target) && event.target !== trigger) {
        menu.setAttribute('hidden', '');
      }
    });

    menu.querySelector('[data-action="new"]')?.addEventListener('click', () => {
      menu.setAttribute('hidden', '');
      newChat();
    });

    menu.querySelector('[data-action="threads"]')?.addEventListener('click', () => {
      menu.setAttribute('hidden', '');
      window.SankalpVibeThreadSheet?.open?.();
    });

    menu.querySelector('[data-action="history"]')?.addEventListener('click', () => {
      menu.setAttribute('hidden', '');
      openHistory();
    });
  }

  async function openHistory() {
    const sheet = document.getElementById('chatSheet');

    if (!sheet) {
      return;
    }

    sheet.removeAttribute('hidden');
    await loadHistory();
    positionSheet();
  }

  function newChat() {
    canvas()?.cancel?.();
    store()?.clear?.();
    paintThread(null);
    syncComposer();
    document.getElementById('chatInput')?.focus();
  }

  // The canvas sheet: the settings that used to be scattered across the
  // header and the composer, in one place: the model, the mode (the web's
  // research toggle is the app's Deep Research), and the account.
  async function openSettings() {
    const sheet = document.getElementById('settingsSheet');

    if (!sheet) {
      return;
    }

    sheet.removeAttribute('hidden');
    positionSheet();
    await paintSettings();
  }

  async function paintSettings() {
    const sheet = document.getElementById('settingsSheet');

    if (!sheet) {
      return;
    }

    const email = sheet.querySelector('[data-settings="email"]');
    const name = sheet.querySelector('[data-settings="name"]');
    const user = window.SankalpVibeFirebase?.auth?.currentUser;

    if (email) {
      email.textContent = user?.email || 'Not signed in';
    }

    if (name) {
      name.textContent = String(user?.displayName || '').trim() || 'Sankalp user';
    }
  }

  // Keeping the page in step with the account: the same three things the app
  // does on sign-in. The greeting gets the name, and the thread is the one
  // the account last had open.
  function wireAccount() {
    const auth = window.SankalpVibeFirebase?.auth;

    if (!auth || typeof auth.onAuthStateChanged !== 'function') {
      return;
    }

    auth.onAuthStateChanged(async user => {
      if (!user) {
        return;
      }

      paintGreeting();

      try {
        await store()?.load?.();
        paintThread(null);
        syncComposer();
      } catch (error) {
        console.warn('Sankalp thread load failed:', error);
      }
    });
  }

  function init() {
    paintGreeting();
    paintThread(null);
    bindComposer();
    wireMenu();
    wireAccount();
    window.SankalpVibeThreadSheet?.init?.();
    window.SankalpVibeChatCanvas?.init?.();
    watchRelease();
    syncComposer();
  }

  window.SankalpVibeChatHome = {
    init,
    paintThread,
    syncComposer,
    positionSheet,
    positionThreadSheet,
    openHistory,
    openSettings,
    newChat
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpChatHome = window.SankalpVibeChatHome;
