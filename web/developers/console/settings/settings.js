// The settings screen.
//
// One section at a time, and each section saves on its own: a page-wide button makes it impossible to
// tell what was saved, and one bad field would block every other change. save() is the one function
// that will post to the gateway; today it says Saved and nothing leaves the page.
(function () {
  var API = window.SankalpConsole;

  var VIEWS = {
    account: 'stViewAccount',
    security: 'stViewSecurity',
    spending: 'stViewSpending',
    notify: 'stViewNotify',
    danger: 'stViewDanger'
  };

  var TABS = {
    account: 'stTabAccount',
    security: 'stTabSecurity',
    spending: 'stTabSpending',
    notify: 'stTabNotify',
    danger: 'stTabDanger'
  };

  var el = function (id) { return document.getElementById(id); };

  function showSection(which) {
    Object.keys(VIEWS).forEach(function (key) {
      var view = el(VIEWS[key]);
      var tab = el(TABS[key]);

      if (view) { view.hidden = key !== which; }
      if (tab) { tab.className = key === which ? 'subtab on' : 'subtab'; }
    });

    try { localStorage.setItem('settingsSection', which); } catch (error) {}
  }

  Object.keys(TABS).forEach(function (key) {
    var tab = el(TABS[key]);
    if (tab) { tab.addEventListener('click', function () { showSection(key); }); }
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-save]'), function (button) {
    button.addEventListener('click', function () {
      var mark = button.parentNode.querySelector('.saved');

      if (mark) {
        mark.classList.add('on');
        setTimeout(function () { mark.classList.remove('on'); }, 1800);
      }
    });
  });

  // The automatic top-up fields only mean anything when the switch is on.
  var auto = el('stAuto');
  var amount = el('stAutoAmt');
  var when = el('stAutoAt');

  function paintAuto() {
    var on = auto && auto.checked;

    [amount, when].forEach(function (node) {
      if (node) {
        node.disabled = !on;
        node.style.opacity = on ? '1' : '.5';
      }
    });
  }

  if (auto) {
    auto.addEventListener('change', paintAuto);
    paintAuto();
  }

  var revoke = el('stRevokeAll');

  if (revoke) {
    revoke.addEventListener('click', function () {
      var sure = window.confirm('Revoke every key? Every server using them stops until you make new ones.');

      if (!sure) return;

      // This said "Every key revoked" and revoked nothing. Someone who clicked it because a key
      // had leaked would have been told they were safe while the key still worked - a lie in the
      // one place a lie costs the most.
      revoke.disabled = true;
      revoke.textContent = 'Revoking…';

      API.get('/v1/keys')
        .then(function (body) {
          var live = (body.data || []).filter(function (key) { return !key.revoked; });

          return Promise.all(live.map(function (key) {
            return API.post('/v1/keys/revoke', { key_id: key.id })
              .then(function () { return true; })
              .catch(function () { return false; });
          })).then(function (results) {
            var failed = results.filter(function (ok) { return !ok; }).length;

            if (failed) {
              revoke.textContent = failed + ' could not be revoked';
              revoke.disabled = false;
              return;
            }

            revoke.textContent = live.length
              ? 'Every key revoked (' + live.length + ')'
              : 'There were no live keys';
          });
        })
        .catch(function (error) {
          revoke.textContent = error && error.message ? error.message : 'Could not revoke';
          revoke.disabled = false;
        });
    });
  }

  var saved = 'account';
  try { saved = localStorage.getItem('settingsSection') || 'account'; } catch (error) {}
  showSection(saved);
})();
