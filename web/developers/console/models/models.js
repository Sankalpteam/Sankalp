/* The models screen: what is actually for sale, from the gateway.
 *
 * The table was written by hand before any alias existed, and listed five - three of which no
 * row backs. A developer who picked one got "unknown model". This asks the gateway what it can
 * actually serve, and draws that.
 */
(function () {
  'use strict';

  var API = window.SankalpConsole;
  if (!API) return;

  function rupees(paise) {
    return '₹' + (Number(paise || 0) / 100).toFixed(2);
  }

  function context(tokens) {
    var n = Number(tokens || 0);
    if (n >= 1000) return Math.round(n / 1000) + 'K';
    return String(n);
  }

  function draw(models) {
    var body = document.getElementById('mdRows');
    if (!body) return;

    body.innerHTML = '';

    if (!models.length) {
      var empty = document.createElement('tr');
      var cell = document.createElement('td');
      cell.colSpan = 6;
      cell.className = 'mini';
      cell.textContent = 'No models are on sale yet.';
      empty.appendChild(cell);
      body.appendChild(empty);
      return;
    }

    models.forEach(function (model) {
      var tr = document.createElement('tr');

      [
        { text: model.id, cls: 'key mono' },
        { text: '', cls: '' },
        { text: context(model.context_tokens), cls: 'mini' },
        { text: rupees(model.input_paise_per_million), cls: 'right mono' },
        { text: rupees(model.output_paise_per_million), cls: 'right mono' },
      ].forEach(function (item) {
        var td = document.createElement('td');
        td.className = item.cls;
        td.textContent = item.text;
        tr.appendChild(td);
      });

      var status = document.createElement('td');
      status.className = 'right';
      var pill = document.createElement('span');
      pill.className = 'pill ok';
      pill.textContent = 'available';
      status.appendChild(pill);
      tr.appendChild(status);

      body.appendChild(tr);
    });
  }

  API.onSignedIn(function (user) {
    if (!user) return;

    API.get('/v1/models')
      .then(function (body) { draw(body.data || []); })
      .catch(function (error) {
        draw([]);

        // An empty list and a session that has run out look the same in a table. The note says
        // which one it is.
        var cell = document.querySelector('#mdRows td');
        if (cell) cell.textContent = error.message;
      });
  });
})();
