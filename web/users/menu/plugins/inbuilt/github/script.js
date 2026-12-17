// GitHub, as an inbuilt connector.
//
// The connection state comes from the backend at the path the Plugins screen already asks for. It is
// a GET with the user as a query parameter - not a POST - because that is the shape the other two
// connectors answer, and a mismatch here is what made a connected account read as unconnected.
window.initMenuGitHub = function () {
  const statusNode = document.getElementById('githubStatus');
  const actionNode = document.getElementById('githubAction');

  function setStatus(text, kind) {
    if (!statusNode) return;
    statusNode.textContent = text;
    statusNode.className = 'github-status' + (kind ? ' is-' + kind : '');
  }

  async function load() {
    setStatus('Checking…');

    try {
      const user = window.SankalpVibeFirebase?.auth?.currentUser;
      if (!user) {
        setStatus('Sign in to see this connection.', 'warn');
        return;
      }

      const base = String(window.SANKALP_BACKEND || '').replace(/\/$/, '');
      const token = await user.getIdToken();

      const response = await fetch(
        base + '/api/integrations/github/status?user_id=' + encodeURIComponent(user.uid),
        { headers: { Authorization: 'Bearer ' + token } }
      );

      if (!response.ok) {
        // A failure to ask is not the same as not connected, and saying so is the difference
        // between a person retrying and a person giving up.
        setStatus('Could not check the connection just now.', 'warn');
        return;
      }

      const body = await response.json();
      const connected = body.connected === true;

      setStatus(connected ? '● Connected' : 'Not connected', connected ? 'ok' : '');
      if (actionNode) {
        actionNode.disabled = false;
        actionNode.textContent = connected ? 'Disconnect' : 'Connect GitHub';
      }
    } catch (error) {
      setStatus('Could not check the connection just now.', 'warn');
    }
  }

  void load();
  return true;
};
