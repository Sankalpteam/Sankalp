// Opened by the shell's router, so it is exposed the way every other feature is.
window.initMenuPluginsCustom = function () {
  // A custom MCP server: a name, an https URL and an optional token, stored by the backend.
  //
  // It was kept in localStorage, which meant a server added on one device did not exist on another, and
  // the AI could never be told about it. The backend owns them now, encrypted, and this page is a view
  // of that.
      const list = document.getElementById('customList');
    const status = document.getElementById('customStatus');

    function say(text, kind) {
      if (!status) return;
      status.textContent = text || '';
      status.className = 'custom-status' + (kind ? ' is-' + kind : '');
    }

    function escapeHtml(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    async function auth() {
      const user = window.SankalpVibeFirebase?.auth?.currentUser;
      if (!user) throw new Error('Please sign in to add a server.');
      return { user: user, token: await user.getIdToken() };
    }

    function base() {
      const value = String(window.SANKALP_BACKEND || '').replace(/\/+$/, '');
      return value || 'https://api.sankalp.indoworkspace.in';
    }

    async function api(path, options) {
      const { token } = await auth();
      const response = await fetch(base() + path, {
        ...options,
        headers: {
          Authorization: 'Bearer ' + token,
          ...(options && options.body ? { 'Content-Type': 'application/json' } : {}),
        },
      });

      if (!response.ok) {
        const body = await response.json().catch(function () { return {}; });
        throw new Error(body.message || body.detail || 'The server refused that.');
      }

      return response.json().catch(function () { return {}; });
    }

    async function paint() {
      if (!list) return;

      try {
        const body = await api('/api/mcp/servers');
        const servers = body.servers || [];

        if (!servers.length) {
          list.innerHTML = '<p class="custom-empty">No custom servers yet.</p>';
          return;
        }

        list.innerHTML = servers
          .map(function (server) {
            return (
              '<article class="custom-row">' +
              '<div><strong>' + escapeHtml(server.name) + '</strong>' +
              '<small>' + escapeHtml(server.url) + '</small>' +
              (server.lastError
                ? '<small class="custom-error">' + escapeHtml(server.lastError) + '</small>'
                : '') +
              '</div>' +
              '<button type="button" class="custom-remove" data-remove="' +
              escapeHtml(server.id) +
              '">Remove</button>' +
              '</article>'
            );
          })
          .join('');
      } catch (error) {
        list.innerHTML = '<p class="custom-empty">' + escapeHtml(error.message) + '</p>';
      }
    }

    document.getElementById('customSave')?.addEventListener('click', async function () {
      const name = String(document.getElementById('customName')?.value || '').trim();
      const url = String(document.getElementById('customUrl')?.value || '').trim();
      const token = String(document.getElementById('customToken')?.value || '').trim();

      if (!name) return say('Give the server a name.', 'warn');

      // Checked here as well as on the server, so the answer is instant rather than a round trip.
      if (!url.toLowerCase().startsWith('https://')) {
        return say('The server URL must start with https://', 'warn');
      }

      try {
        say('Adding…');
        await api('/api/mcp/servers', {
          method: 'POST',
          body: JSON.stringify({ name: name, url: url, token: token }),
        });

        document.getElementById('customName').value = '';
        document.getElementById('customUrl').value = '';
        document.getElementById('customToken').value = '';
        say('Added.', 'ok');
        void paint();
      } catch (error) {
        say(error.message, 'warn');
      }
    });

    list?.addEventListener('click', async function (event) {
      const remove = event.target.closest('[data-remove]');
      if (!remove) return;

      try {
        await api('/api/mcp/servers/' + encodeURIComponent(remove.getAttribute('data-remove')) + '/remove', {
          method: 'POST',
        });
        void paint();
      } catch (error) {
        say(error.message, 'warn');
      }
    });

    void paint();
  return true;
};
