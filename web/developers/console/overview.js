/* Overview: this account's real figures, or zeros.
 *
 * The page used to open on numbers nobody had earned - 1,284 requests, ₹460.20, "one 429 at
 * 08:55" - because the markup was written before there was anything to read. A dashboard that
 * lies on the first day is read most on the first day.
 *
 * Everything here comes from the gateway, which is the same record the bill is made from. The
 * copy in Realtime Database is for the other screens; a figure that lags is a figure that is
 * wrong exactly when someone is looking at it.
 */
(function () {
  'use strict';

  var API = window.SankalpConsole;
  if (!API) return;

  function set(id, text) {
    var node = document.getElementById(id);
    if (node) node.textContent = text;
  }

  function rupees(paise) {
    return '₹' + (Number(paise || 0) / 100).toFixed(2);
  }

  function short(value) {
    var n = Number(value || 0);
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 2) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'K';
    return String(n);
  }

  function when(at) {
    if (!at) return '—';
    var date = new Date(Number(at) * 1000);
    if (isNaN(date.getTime())) return '—';
    return date.toTimeString().slice(0, 5);
  }

  function drawBars(recent) {
    var bars = document.getElementById('ovBars');
    var note = document.getElementById('ovBarsNote');
    if (!bars) return;

    // Twenty-four hours, counted from the requests the gateway returned.
    var hours = new Array(24).fill(0);
    var now = Math.floor(Date.now() / 1000);

    (recent || []).forEach(function (row) {
      var age = now - Number(row.at || 0);
      if (age < 0 || age >= 24 * 3600) return;
      hours[23 - Math.floor(age / 3600)] += 1;
    });

    var peak = Math.max.apply(null, hours);
    bars.innerHTML = '';

    hours.forEach(function (count) {
      var bar = document.createElement('i');
      // 2px is the floor the stylesheet already uses for an empty hour.
      bar.style.height = peak === 0 ? '2px' : Math.max(2, Math.round((count / peak) * 56)) + 'px';
      bars.appendChild(bar);
    });

    if (note) {
      note.textContent = peak === 0
        ? 'No requests in the last 24 hours.'
        : 'Peak ' + peak + ' in an hour · ' + hours.reduce(function (a, b) { return a + b; }, 0) + ' in the last 24 hours';
    }
  }

  function drawRecent(recent) {
    var body = document.getElementById('ovRecent');
    if (!body) return;

    body.innerHTML = '';

    if (!recent || !recent.length) {
      var empty = document.createElement('tr');
      var cell = document.createElement('td');
      cell.colSpan = 7;
      cell.className = 'mini';
      cell.textContent = 'No requests yet. Your first call will appear here.';
      empty.appendChild(cell);
      body.appendChild(empty);
      return;
    }

    recent.slice(0, 8).forEach(function (row) {
      var tr = document.createElement('tr');

      [
        { text: when(row.at), cls: 'mini' },
        { text: String(row.id || '').slice(0, 10), cls: 'key mono' },
        { text: row.alias || '—', cls: 'mono' },
        { text: (row.inputTokens || 0) + ' / ' + (row.outputTokens || 0), cls: 'right mini' },
        { text: '—', cls: 'right mini' },
        { text: rupees(row.costPaise), cls: 'right mono' },
      ].forEach(function (item) {
        var td = document.createElement('td');
        td.className = item.cls;
        td.textContent = item.text;
        tr.appendChild(td);
      });

      var status = document.createElement('td');
      status.className = 'right';
      var pill = document.createElement('span');
      var ok = row.status === 'ok';
      pill.className = 'pill ' + (ok ? 'ok' : 'warn');
      pill.textContent = ok ? '200' : 'failed';
      status.appendChild(pill);
      tr.appendChild(status);

      body.appendChild(tr);
    });
  }

  function draw(usage, wallet, keys) {
    var calls = Number(usage.calls || 0);
    var tokens = 0;

    (usage.byAlias || []).forEach(function (item) {
      tokens += Number(item.inputTokens || 0) + Number(item.outputTokens || 0);
    });

    set('ovRequests', calls.toLocaleString('en-IN'));
    set('ovRequestsNote', usage.month ? 'in ' + usage.month : 'this month');
    set('ovTokens', short(tokens));
    set('ovSpent', rupees(usage.costPaise));
    set('ovBalance', rupees(wallet.balancePaise));

    var list = (keys && keys.data) || [];
    var live = list.filter(function (key) { return !key.revoked && key.env === 'live'; }).length;
    var test = list.filter(function (key) { return !key.revoked && key.env === 'test'; }).length;

    set('ovKeys', String(list.filter(function (key) { return !key.revoked; }).length));
    set('ovKeysNote', list.length === 0 ? 'none yet' : live + ' live, ' + test + ' test');

    var failed = (usage.recent || []).filter(function (row) { return row.status !== 'ok'; }).length;
    set('ovErrors', String(failed));

    drawBars(usage.recent);
    drawRecent(usage.recent);
  }

  function start() {
    // Every read is separate, so one endpoint being down does not blank the other five.
    function fallback(value) {
      return function (error) {
        // A session that has run out is not an account with nothing in it. Drawing zeros would say
        // "you have never made a request", which is a different and false statement.
        if (error && error.status === 401) throw error;
        return value;
      };
    }

    Promise.all([
      API.get('/v1/usage').catch(fallback({ calls: 0, costPaise: 0, byAlias: [], recent: [] })),
      API.get('/v1/wallet').catch(fallback({ balancePaise: 0 })),
      API.get('/v1/keys').catch(fallback({ data: [] })),
    ]).then(function (results) {
      draw(results[0], results[1], results[2]);
    }).catch(function (error) {
      var note = document.getElementById('ovBarsNote');
      if (note) note.textContent = error.message;
    });
  }

  API.onSignedIn(function (user) {
    if (user) start();
  });
})();
