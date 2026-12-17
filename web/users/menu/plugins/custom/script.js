// A custom MCP server: a name, an https URL and an optional token, kept on the device until the
// backend can store it. Nothing is listed as connected until the server has actually answered.
(function () {
  const STORE = 'sankalp_mcp_servers';

  const list = document.getElementById('customList');
  const status = document.getElementById('customStatus');

  function read() {
    try {
      const raw = localStorage.getItem(STORE);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function write(servers) {
    try {
      localStorage.setItem(STORE, JSON.stringify(servers));
    } catch (error) {}
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function say(text, kind) {
    if (!status) return;
    status.textContent = text || '';
    status.className = 'custom-status' + (kind ? ' is-' + kind : '');
  }

  function paint() {
    if (!list) return;
    const servers = read();

    if (!servers.length) {
      list.innerHTML = '<p class="custom-empty">No custom servers yet.</p>';
      return;
    }

    list.innerHTML = servers
      .map(function (server, index) {
        return (
          '<article class="custom-row">' +
          '<div><strong>' + escapeHtml(server.name) + '</strong>' +
          '<small>' + escapeHtml(server.url) + '</small></div>' +
          '<button type="button" class="custom-remove" data-remove="' + index + '">Remove</button>' +
          '</article>'
        );
      })
      .join('');
  }

  document.getElementById('customSave')?.addEventListener('click', function () {
    const name = String(document.getElementById('customName')?.value || '').trim();
    const url = String(document.getElementById('customUrl')?.value || '').trim();
    const token = String(document.getElementById('customToken')?.value || '').trim();

    if (!name) return say('Give the server a name.', 'warn');

    let parsed = null;
    try {
      parsed = new URL(url);
    } catch (error) {
      return say('That is not a valid URL.', 'warn');
    }

    // https only: over http the token travels in clear text, and the token is the whole reason the
    // field exists.
    if (parsed.protocol !== 'https:') {
      return say('The server URL must start with https://', 'warn');
    }

    const servers = read();
    servers.push({ name: name, url: parsed.toString(), token: token });
    write(servers);

    document.getElementById('customName').value = '';
    document.getElementById('customUrl').value = '';
    document.getElementById('customToken').value = '';
    say('Added. It will be listed as connected once the server answers.', 'ok');
    paint();
  });

  list?.addEventListener('click', function (event) {
    const remove = event.target.closest('[data-remove]');
    if (!remove) return;
    const servers = read();
    servers.splice(Number(remove.getAttribute('data-remove')), 1);
    write(servers);
    paint();
  });

  paint();
})();
