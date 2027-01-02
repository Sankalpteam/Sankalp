// Status line for the web_fetch_page tool. One file per tool: adding a tool is adding this file.
(() => {
  (window.SankalpVibeStreamTools = window.SankalpVibeStreamTools || {})['web_fetch_page'] = {
    label: status => `Reading ${status?.site || 'the page'}…`
  };
})();
