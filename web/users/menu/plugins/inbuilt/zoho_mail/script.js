// Zoho Mail, as an inbuilt connector.
//
// This used to be three lines: a toast saying settings were managed from the Plugins list, which is a
// page telling you it is not the page. It reads its own connection state now, from the path the
// Plugins list already asks for.
window.initMenuPluginZohoMail = function () {
  const statusNode = document.getElementById('zohoStatus');
  const actionNode = document.getElementById('zohoAction');

  function setStatus(text, kind) {
    if (!statusNode) return;
    statusNode.textContent = text;
    statusNode.className = 'zoho-status' + (kind ? ' is-' + kind : '');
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

      // The hyphen matters: this router is mounted at /integrations/zoho-mail.
      const response = await fetch(
        base + '/api/integrations/zoho-mail/connection?user_id=' + encodeURIComponent(user.uid),
        { headers: { Authorization: 'Bearer ' + token } }
      );

      if (!response.ok) {
        setStatus('Could not check the connection just now.', 'warn');
        return;
      }

      const body = await response.json();
      const connected = body.connected === true;

      setStatus(connected ? '● Connected' : 'Not connected', connected ? 'ok' : '');
      if (actionNode) {
        actionNode.disabled = false;
        actionNode.textContent = connected ? 'Disconnect' : 'Connect Zoho Mail';
      }
    } catch (error) {
      setStatus('Could not check the connection just now.', 'warn');
    }
  }

  void load();
  return true;
};
