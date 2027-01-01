// The chat home, the web counterpart of android/home/HomeScreen.kt.
(() => {
  const MODULES = [
    // Where the backend lives, before anything that talks to it. Five files used to each
    // hold their own copy of that address.
    'config.js?v=20261115a',
    // chat-api.js was written but never listed here, so window.SankalpVibeChatApi
    // was undefined and both the composer and Vibe threw the moment they tried
    // to send. It goes first, because the others call it.
    'home/message/chat-api.js?v=20270101b',
    'home/message/cloud-chat.js?v=20261231h',
    'home/message/chat-store.js?v=20261231c',
    // The in-flight record. It has to load with the store, before anything can send.
    'home/message/inflight.js?v=20261026a',
    'home/stream/stream.js?v=20261231i',
    'home/stream/tools/calculator.js?v=20261231i',
    'home/stream/tools/festival_lookup.js?v=20261231i',
    'home/stream/tools/current_time.js?v=20261231i',
    'home/stream/tools/unit_convert.js?v=20261231i',
    'home/stream/tools/date_calc.js?v=20261231i',
    'home/stream/tools/finance_calc.js?v=20261231i',
    'home/stream/tools/search_web.js?v=20261231i',
    'home/stream/tools/web_fetch_page.js?v=20261231i',
    'home/message/message.js?v=20261231i',
    'home/send/send.js?v=20261231i',
    // Share chat and rename chat: the two actions the app has and the web did not.
    'home/message/chat-actions.js?v=20270101b',
    'home/voice/voice.js?v=20270101a',
    'home/plus/plus.js?v=20261018b',
    'home/plus/camera/camera.js?v=20261018b',
    'home/plus/photos/photos.js?v=20261018b',
    'home/plus/files/files.js?v=20261018b',
    'vibe/vibe-live.js?v=20270101a',
    // Before vibe.js, because vibe.js calls it the first time the state becomes Connecting.
    'vibe/vibe-ring.js?v=20261216a',
    'vibe/vibe.js?v=20261216a'
  ];

  // The app alternates these two, every two seconds.
  // The panel's second line. The first
  // line now says what Sankalp can actually do; "How can I help you today?"
  // was already implied by the panel asking what to do.
  const WELCOME_LINES = [
    'I can read a screenshot, plan a trip, draft a message or explain something dense.',
    'Ask me anything.'
  ];

  let ready = null;
  let welcomeTimer = null;
  let welcomeIndex = 0;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Could not load ${src}`));
      document.head.appendChild(script);
    });
  }

  // One at a time, in the order listed. Promise.all looks faster and is wrong: dynamically
  // appended scripts run in the order they finish downloading, so on a slow connection
  // message.js could run before chat-api.js - which is exactly the failure the note above
  // describes as fixed, and it would come back on any slow network.
  function loadModules() {
    if (!ready) {
      ready = MODULES.reduce(
        (chain, src) => chain.then(() => loadScript(src)),
        Promise.resolve()
      );
    }

    return ready;
  }

  function showHistorySpinner(on) {
    const list = document.getElementById('chatList');
    const welcome = document.getElementById('chatWelcome');

    if (!list) return;

    if (on) {
      welcome?.setAttribute('hidden', '');
      list.textContent = '';
      const row = document.createElement('div');
      row.className = 'chat-loading';
      row.appendChild(document.createElement('span'));
      list.appendChild(row);
    } else {
      list.textContent = '';
    }
  }

  /**
   * Follow the conversation - unless the reader has gone somewhere else in it.
   *
   * This was an unconditional jump to the bottom, called on every streamed token. A long answer
   * arriving while someone scrolled up to read the start of it snapped them back down on every
   * token, so reading a reply as it arrived was impossible past the first screenful.
   *
   * force is for the moments where the bottom is the right place whatever the reader was doing:
   * opening a conversation, and sending their own message.
   */
  function scrollToBottom({ force = false } = {}) {
    const scroller = document.getElementById('chatScroll');

    if (!scroller) return;

    const distanceFromBottom =
      scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;

    // 80px of slack: a reply that grows by a line does not count as "the reader left".
    if (!force && distanceFromBottom > 80) return;

    scroller.scrollTop = scroller.scrollHeight;
  }

  function paintWelcome() {
    const line = document.getElementById('welcomeLine');

    if (line) {
      line.textContent = WELCOME_LINES[welcomeIndex % WELCOME_LINES.length];
    }
  }

  function startWelcomeLoop() {
    if (welcomeTimer) {
      return;
    }

    welcomeTimer = setInterval(() => {
      welcomeIndex += 1;
      paintWelcome();
    }, 2000);
  }

  function stopWelcomeLoop() {
    if (welcomeTimer) {
      clearInterval(welcomeTimer);
      welcomeTimer = null;
    }
  }

  // The app's welcome says a flat "Hi! 👋" to everyone. The reply already
  // greets you by name - the profile in users/<uid>/profile carries one - and
  // the greeting below puts it on the empty screen too, with the hour.
  function partOfDay() {
    // The hour in Kolkata, not in whatever zone the browser thinks it is in. A device set
    // elsewhere was greeted with "Good evening" at ten in the morning, which is the same
    // mistake the dates had.
    const hour = Number(
      new Date().toLocaleString('en-GB', { ...IST, hour: '2-digit', hour12: false }).slice(0, 2)
    );

    if (hour < 12) {
      return 'Good morning';
    }

    if (hour < 17) {
      return 'Good afternoon';
    }

    return 'Good evening';
  }

  // Signed in on /signin or /signup: the short address has done its job, so the bar goes back to
  // the chat's own address instead of staying on the sign-in page.
  function leaveAuthAddress() {
    const path = window.location.pathname.replace(/\/+$/, '');

    if (path !== '/signin' && path !== '/signup') {
      return;
    }

    window.__SANKALP_KEEP_PATH = false;
    window.SankalpVibePageState?.set('home');
  }

  async function paintGreeting() {
    leaveAuthAddress();

    const title = document.getElementById('welcomeTitle');

    if (!title) {
      return;
    }

    let name = '';

    try {
      const profile = await window.SankalpVibeUserData?.readProfile?.();
      name = String(profile?.name || '').trim();
    } catch (error) {
      // Not signed in, or the profile is unreachable. The greeting still works.
      name = '';
    }

    // The name Indo Account returned at sign-in, kept on this device for when the backend
    // profile cannot be reached yet.
    if (!name) {
      try {
        name = String(localStorage.getItem('sankalp_indo_full_name') || '').trim();
      } catch (_) {
        name = '';
      }
    }

    // Built with textContent, never innerHTML: the name comes from the account.
    title.textContent = '';

    if (name) {
      const greeting = document.createElement('span');
      greeting.textContent = partOfDay() + ', ';

      const who = document.createElement('span');
      who.className = 'welcome-name';
      who.textContent = name;

      title.append(greeting, who, document.createTextNode(' 👋'));
    } else {
      const greeting = document.createElement('span');
      greeting.textContent = partOfDay() + ' 👋';
      title.appendChild(greeting);
    }
  }

  const IST = { timeZone: 'Asia/Kolkata' };

  function whenLabel(millis) {
    if (!millis) {
      return '';
    }

    const then = new Date(Number(millis));

    // Asia/Kolkata, always - the same zone the app formats in. Using the browser's own zone
    // meant a device set to another part of the world showed a different day for the same
    // message, which reads as the wrong date rather than as a timezone.
    const sameDay =
      then.toLocaleDateString(IST, { day: '2-digit', month: '2-digit', year: 'numeric' }) ===
      new Date().toLocaleDateString(IST, { day: '2-digit', month: '2-digit', year: 'numeric' });

    if (sameDay) {
      return then.toLocaleTimeString(IST, { hour: '2-digit', minute: '2-digit' });
    }

    return then.toLocaleDateString(IST, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  async function openResume(conversationId) {
    try {
      const conversation = await window.SankalpVibeCloudChat?.loadConversation?.(
        conversationId
      );

      if (conversation) {
        window.SankalpVibeChatStore?.setConversationId?.(conversationId);
        window.SankalpVibeChatStore?.replace?.(
          conversation.messages.map(item => ({
            text: item.content,
            mine: item.role === 'user',
            sources: Array.isArray(item.sources) ? item.sources : []
          }))
        );
      }
    } catch (error) {
      console.warn('Sankalp chat could not be opened:', error);
    }

    window.SankalpVibeChatHome?.refresh?.();
  }

  // "Pick up where you left off" - the two most recent conversations, read
  // through the same list Chat History uses (SankalpVibeCloudChat
  // .listConversations, the web counterpart of the app's loadConversations).
  async function loadResume() {
    const wrap = document.getElementById('welcomeResume');
    const list = document.getElementById('welcomeResumeList');

    if (!wrap || !list) {
      return;
    }

    let chats = [];

    try {
      chats = (await window.SankalpVibeCloudChat?.listConversations?.(5)) || [];
    } catch (error) {
      chats = [];
    }

    // The thread already on screen is not something to go back to.
    const currentId = window.SankalpVibeChatStore?.getConversationId?.();
    chats = chats.filter(chat => chat.id !== currentId).slice(0, 2);

    list.textContent = '';

    if (!chats.length) {
      wrap.setAttribute('hidden', '');
      return;
    }

    chats.forEach(chat => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'welcome-resume-row';

      const title = document.createElement('b');
      title.textContent = chat.title;

      const when = document.createElement('span');
      when.textContent = whenLabel(chat.updatedAt);

      row.append(title, when);
      row.addEventListener('click', () => void openResume(chat.id));
      list.appendChild(row);
    });

    wrap.removeAttribute('hidden');
  }

  function paintThread() {
    const list = document.getElementById('chatList');
    const store = window.SankalpVibeChatStore;
    const welcome = document.getElementById('chatWelcome');
    const messages = store ? store.getMessages() : [];

    window.SankalpVibeMessages?.render(list, messages, null);
    welcome?.toggleAttribute('hidden', messages.length > 0);
    // A whole thread painted at once: opening a conversation lands on the newest message.
    scrollToBottom({ force: true });

    if (messages.length) {
      stopWelcomeLoop();
    } else {
      startWelcomeLoop();
    }
  }

  function bindQuickPrompts() {
    document.querySelectorAll('.quick-chip').forEach(chip => {
      if (chip.dataset.promptBound === 'true') {
        return;
      }

      chip.dataset.promptBound = 'true';

      chip.addEventListener('click', () => {
        const input = document.getElementById('chatInput');

        if (input) {
          input.value = chip.dataset.prompt || chip.textContent.trim();
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.focus();
        }
      });
    });
  }

  // The app shows Send only when there is text or an attachment. Vibe used to
  // take that spot when the box was empty; it lives in the navigation now, so
  // the spot simply stays empty.
  function syncComposer() {
    const input = document.getElementById('chatInput');
    const send = document.getElementById('sendBtn');
    const listening = document.getElementById('listeningCard');
    const mic = document.getElementById('voiceBtn');
    const pending = window.SankalpVibeSend?.getPending?.() || [];
    const hasText = Boolean((input?.value || '').trim());
    const showSend = hasText || pending.length > 0;
    // The waveform is inside the message box now and the card below is always hidden, so the state
    // comes from the row - reading the card kept turning the mic's listening class straight back off.
    const isListening = Boolean(
      document.querySelector('.composer-row.listening') ||
      (listening && !listening.hasAttribute('hidden'))
    );

    if (send) {
      send.hidden = !showSend;
      send.disabled = isListening;
    }

    mic?.classList.toggle('listening', isListening);
  }

  function autoGrow(event) {
    const input = event.target;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 225)}px`;

    // Once the box is full, keep the newest line in view. After the height is applied the scroll has
    // to be set again on the next frame, or the browser keeps the old position and the end is cut.
    input.scrollTop = input.scrollHeight;
    requestAnimationFrame(() => {
      input.scrollTop = input.scrollHeight;
    });
  }

  // home/home.js loads first and publishes SankalpVibeHome with its own init, and
  // events.js calls that one. This file's init - the one that loads chat-api,
  // cloud-chat, chat-store and the rest of the chat - was never published and
  // never called, so none of those modules ever loaded. Nothing could send, and
  // nothing reached the history. It runs itself now.
  // A turn that was open when the tab was refreshed or closed comes back to the
  // composer. The text is not re-sent automatically: the lost request may have been a
  // GitHub write, and repeating it without being asked would repeat the side effect.
  //
  // Nothing is added to the thread. An assistant bubble would be a lie - the model never
  // answered - and a system bubble has no styling of its own, so the honest signal is
  // the text back in the box where the user left it.
  function restoreInflightTurn() {
    const record = window.SankalpVibeInflight?.pending?.();

    if (!record) {
      return;
    }

    window.SankalpVibeInflight?.finish?.();

    const input = document.getElementById('chatInput');

    if (input && !input.value.trim()) {
      input.value = record.text;
      // The composer grows with its content, and the send button enables on input.
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // The text comes back; a File does not, because the browser gives no handle to it
    // once the document is gone. Saying so is the difference between a restore and a
    // silently incomplete message.
    if (record.hadAttachments) {
      window.toast?.('Message restored - please re-attach your file');
    }

    console.warn('Sankalp: an unfinished message was restored to the composer.');
  }

  async function init() {
    const page = document.getElementById('homeContent');

    if (!page || page.dataset.ready === 'true') {
      return;
    }

    page.dataset.ready = 'true';

    try {
      await loadModules();
    } catch (error) {
      console.error('Sankalp chat home could not load:', error);
      // Even then the composer must be in the right state: no account "+" left
      // on screen.
      syncComposer();
      return;
    }

    window.SankalpVibeChatScroll = { toBottom: scrollToBottom };
    window.SankalpVibePlusSheet?.init(document.getElementById('plusSheet'));
    window.SankalpVibeVibe?.init();

    bindQuickPrompts();
    paintWelcome();
    void paintGreeting();
    void loadResume();
    restoreInflightTurn();
    startWelcomeLoop();

    document
      .getElementById('plusBtn')
      ?.addEventListener('click', () => {
        const sheet = window.SankalpVibePlusSheet;

        if (sheet?.isOpen?.()) {
          sheet.close();
        } else {
          sheet?.open?.();
        }
      });

    document
      .getElementById('voiceBtn')
      ?.addEventListener('click', () => window.SankalpVibeVoice?.toggle?.());

    document
      .getElementById('sendBtn')
      ?.addEventListener('click', () => window.SankalpVibeSend?.send?.());

    const input = document.getElementById('chatInput');

    input?.addEventListener('input', event => {
      autoGrow(event);
      syncComposer();
    });

    input?.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        void window.SankalpVibeSend?.send?.();
      }
    });

    // The app shows a spinner while it reads the saved conversation.
    showHistorySpinner(true);

    try {
      await window.SankalpVibeChatStore?.load?.();
    } finally {
      showHistorySpinner(false);
    }

    paintThread();
    syncComposer();
  }

  function refresh() {
    paintThread();
    syncComposer();
  }

  window.SankalpVibeChatHome = { init, refresh, syncComposer, scrollToBottom };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { void init(); }, { once: true });
  } else {
    void init();
  }
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpChatScroll = window.SankalpVibeChatScroll;
window.SankalpChatHome = window.SankalpVibeChatHome;
