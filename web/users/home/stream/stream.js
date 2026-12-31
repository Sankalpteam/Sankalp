// The live status under a question: what the server is doing right now.
//
// It used to live inside the message renderer, so a change to the status line touched the
// whole chat. One folder now: the labels, the bubble and (in stream.css) its look.
(() => {
  const ACTIVITY_LABELS = {
    received: 'Received',
    thinking: 'Thinking…',
    preparing: 'Preparing your answer…'
  };

  function bubble(state) {
    const row = document.createElement('div');
    row.className = 'chat-row theirs';

    const column = document.createElement('div');
    column.className = 'chat-column';

    const body = document.createElement('div');
    body.className = 'chat-bubble chat-activity';

    const spinner = document.createElement('span');
    spinner.className = 'chat-spinner';

    // A live status from the server: { label, icon }. The icon is the site being read, so the
    // person sees which page the answer is coming from.
    const live = state && typeof state === 'object' ? state : null;

    if (live && live.icon) {
      const icon = document.createElement('img');
      icon.className = 'chat-activity-icon';
      icon.src = live.icon;
      icon.alt = '';
      icon.width = 16;
      icon.height = 16;
      icon.addEventListener('error', () => icon.remove());
      body.appendChild(icon);
    }

    const label = document.createElement('span');
    label.textContent = live
      ? (live.label || ACTIVITY_LABELS.thinking)
      : (ACTIVITY_LABELS[state] || ACTIVITY_LABELS.thinking);

    body.appendChild(spinner);
    body.appendChild(label);
    column.appendChild(body);
    row.appendChild(column);
    return row;
  }

  // A tool's own status line, from its own file under stream/tools/.
  function labelFor(status) {
    const tools = window.SankalpVibeStreamTools || {};
    const stage = String(status?.stage || '');

    if (stage === 'searching') {
      return 'Searching the web…';
    }

    if (stage === 'reading') {
      return `Reading ${status?.site || 'the page'}…`;
    }

    if (stage === 'working') {
      const tool = tools[String(status?.detail || '')];
      return tool?.label || 'Working…';
    }

    return ACTIVITY_LABELS[stage] || ACTIVITY_LABELS.thinking;
  }

  window.SankalpVibeStream = { bubble, labels: ACTIVITY_LABELS, labelFor };
})();
