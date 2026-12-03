/* The playground's model list, from the gateway.
 *
 * It used to be five options written by hand, three of which no alias row backs - so the first
 * thing anyone tried in the playground answered "unknown model".
 */
(function () {
  'use strict';

  var API = window.SankalpConsole;
  if (!API) return;

  function context(tokens) {
    var n = Number(tokens || 0);
    return n >= 1000 ? Math.round(n / 1000) + 'K' : String(n);
  }

  function fill(models) {
    var select = document.getElementById('pgModel');
    if (!select) return;

    select.innerHTML = '';

    if (!models.length) {
      var none = document.createElement('option');
      none.value = '';
      none.textContent = 'No models are on sale yet';
      select.appendChild(none);
      return;
    }

    models.forEach(function (model, index) {
      var option = document.createElement('option');
      option.value = model.id;
      option.textContent = model.id + ' · ' + context(model.context_tokens);
      // The first real model is the one selected: the markup's old default was one that did
      // not exist.
      if (index === 0) option.selected = true;
      select.appendChild(option);
    });
  }

  API.onSignedIn(function (user) {
    if (!user) return;

    API.get('/v1/models')
      .then(function (body) { fill(body.data || []); })
      .catch(function (error) {
        var select = document.getElementById('pgModel');
        fill([]);

        if (select) {
          select.innerHTML = '';
          var option = document.createElement('option');
          option.value = '';
          option.textContent = error.message;
          select.appendChild(option);
        }
      });
  });
})();
