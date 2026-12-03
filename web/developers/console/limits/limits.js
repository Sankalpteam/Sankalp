/* The limits screen: what each tier allows, from the gateway that enforces it.
 *
 * The numbers here come from the same module the proxy refuses on, so the screen cannot promise
 * a limit the gateway does not keep. The page used to be static, which meant it could drift from
 * the code in either direction and nobody would notice until a client was refused.
 */
(function () {
  'use strict';

  var API = window.SankalpConsole;
  if (!API) return;

  function draw(body) {
    var tiers = body.tiers || [];
    var perMonth = Number(body.testKeyRequestsPerMonth || 0);
    var window = Number(body.windowSeconds || 60);

    // The four figures at the top: the three tiers' allowances, and this month's count.
    var byName = {};

    tiers.forEach(function (tier) {
      byName[tier.alias] = tier;

      var target = {
        'sankalp-free': 'lmFree',
        'sankalp-lite': 'lmLite',
        'sankalp-pro': 'lmPro',
      }[tier.alias];

      if (target) {
        var node = document.getElementById(target);
        if (node) node.textContent = String(tier.requestsPerMinute);
      }
    });

    var table = document.getElementById('lmTiers');
    if (table) {
      table.innerHTML = '';

      tiers.forEach(function (tier) {
        var tr = document.createElement('tr');

        [
          { text: tier.alias, cls: 'key mono' },
          { text: tier.requestsPerMinute + ' / min', cls: '' },
          { text: tier.testKeyAllowed ? 'yes' : 'no', cls: '' },
        ].forEach(function (item) {
          var td = document.createElement('td');
          td.className = item.cls;
          td.textContent = item.text;
          tr.appendChild(td);
        });

        table.appendChild(tr);
      });
    }

    var note = document.getElementById('lmNote');
    if (note) {
      note.textContent = 'Limits apply per key over ' + window + ' seconds. '
        + 'A test key is capped at ' + perMonth.toLocaleString('en-IN') + ' requests a month, '
        + 'and may only use the free tier.';
    }

    var used = document.getElementById('lmUsed');
    if (used) {
      used.textContent = String(Number(body.usedThisMonth || 0).toLocaleString('en-IN'));
    }

    var month = document.getElementById('lmMonth');
    if (month) month.textContent = body.month || '—';
  }

  API.onSignedIn(function (user) {
    if (!user) return;

    API.get('/v1/limits')
      .then(draw)
      .catch(function (error) {
        // Nothing to draw, and nothing invented: the note says why.
        var note = document.getElementById('lmNote');
        if (note) note.textContent = error && error.message ? error.message : 'Limits could not be read just now.';
      });
  });
})();
