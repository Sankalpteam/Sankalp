// The plus sheet. Native uses a Compose bottom sheet with three options; this
// is the same three, and it hands the chosen option to the matching folder.
(() => {
  let host = null;
  let outsideHandler = null;

  function onOutside(event) {
    if (!host || !isOpen()) return;
    const card = host.querySelector('.plus-sheet-card');
    if (card && card.contains(event.target)) return;
    if (event.target && event.target.closest && event.target.closest('#plusBtn')) return;
    close();
  }

  function stopOutside() {
    if (outsideHandler) {
      document.removeEventListener('pointerdown', outsideHandler, true);
      outsideHandler = null;
    }
  }

  function close() {
    host?.setAttribute('hidden', '');
    stopOutside();
  }

  function open() {
    host?.removeAttribute('hidden');
    if (!outsideHandler) {
      outsideHandler = onOutside;
      document.addEventListener('pointerdown', outsideHandler, true);
    }
  }

  function isOpen() {
    return host ? !host.hasAttribute('hidden') : false;
  }

  function init(element) {
    host = element;

    host.querySelectorAll('[data-plus]').forEach(button => {
      button.addEventListener('click', () => {
        const kind = button.dataset.plus;
        close();

        if (kind === 'camera') {
          window.SankalpVibePlusCamera?.pick?.();
        } else if (kind === 'photos') {
          window.SankalpVibePlusPhotos?.pick?.();
        } else if (kind === 'files') {
          window.SankalpVibePlusFiles?.pick?.();
        }
      });
    });

    host.addEventListener('click', event => {
      if (event.target === host) {
        close();
      }
    });
  }

  window.SankalpVibePlusSheet = { init, open, close, isOpen };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpPlusSheet = window.SankalpVibePlusSheet;
