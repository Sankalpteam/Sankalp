// The console's sidebar, built once.
//
// Every console page carries an empty <div class="nav" data-console-nav></div>, and nothing filled
// it: no script anywhere read that attribute. So the console had eleven working screens and no way
// to reach any of them except by typing the URL - the pages existed and were invisible.
(function () {
  const PAGES = [
    ['', 'Overview'],
    ['keys', 'API keys'],
    ['usage', 'Usage'],
    ['wallet', 'Wallet'],
    ['models', 'Models'],
    ['playground', 'Playground'],
    ['limits', 'Rate limits'],
    ['logs', 'Logs'],
    ['webhooks', 'Webhooks'],
    ['projects', 'Projects'],
    ['team', 'Team'],
    ['settings', 'Settings'],
  ];

  // Where this page sits under console/, as the folder name, or '' for the overview.
  const here = (function () {
    const parts = window.location.pathname.split('/').filter(Boolean);
    const index = parts.lastIndexOf('console');
    return index === -1 ? '' : (parts[index + 1] || '');
  })();

  function render() {
    const hosts = document.querySelectorAll('[data-console-nav]');
    if (!hosts.length) return;

    hosts.forEach(function (host) {
      host.innerHTML = '';

      PAGES.forEach(function (entry) {
        const folder = entry[0];
        const label = entry[1];

        const link = document.createElement('a');
        link.className = 'navlink' + (folder === here ? ' on' : '');
        link.href = folder ? folder + '/' : './';
        link.textContent = label;

        if (folder === here) link.setAttribute('aria-current', 'page');

        host.appendChild(link);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
