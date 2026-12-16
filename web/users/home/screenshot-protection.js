(() => {
  function isHomeAccountsVisible() {
    const content = document.getElementById('content');
    const subPage = document.getElementById('homeSubPage');
    const homeNav = document.getElementById('homeNav');

    return (
      !!content &&
      !content.hidden &&
      !!homeNav?.classList.contains('active') &&
      !!subPage?.hidden
    );
  }

  function setNative(enabled) {
    try {
      window.SankalpVibeNative?.setSecureScreen?.(!!enabled);
    } catch (error) {
      console.warn(
        'Sankalp screenshot protection native bridge unavailable:',
        error
      );
    }
  }

  function sync() {
    setNative(isHomeAccountsVisible());
  }

  function observeNavigation() {
    const observer = new MutationObserver(sync);

    [
      'homeNav',
      'lobbyNav',
      'settingsNav'
    ].forEach(id => {
      const node = document.getElementById(id);

      if (node) {
        observer.observe(node, {
          attributes: true,
          attributeFilter: ['class']
        });
      }
    });

    const content = document.getElementById('content');

    if (content) {
      observer.observe(content, {
        attributes: true,
        attributeFilter: ['hidden']
      });
    }

    const subPage = document.getElementById('homeSubPage');

    if (subPage) {
      observer.observe(subPage, {
        attributes: true,
        attributeFilter: ['hidden']
      });
    }
  }

  function init() {
    observeNavigation();
    sync();
  }

  window.SankalpVibeHomeScreenshot = {
    sync
  };

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      init,
      { once: true }
    );
  } else {
    init();
  }
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpHomeScreenshot = window.SankalpVibeHomeScreenshot;
