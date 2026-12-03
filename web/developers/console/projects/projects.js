// The projects screen.
//
// A project is a name and a pair of keys. Creating one posts to the gateway when it exists; today
// it adds the card so the flow can be walked through.
(function () {
  var name = document.getElementById('pjName');
  var create = document.getElementById('pjCreate');

  if (!create) {
    return;
  }

  /**
   * Open and Rename on every card.
   *
   * Neither had a handler: six buttons that did nothing and said nothing. A project is not built
   * yet, so they say that - and Rename says it in place, on the button that was pressed, rather
   * than somewhere else on the page.
   */
  Array.prototype.forEach.call(document.querySelectorAll('.projcard .btn-sm'), function (button) {
    button.addEventListener('click', function () {
      var label = (button.textContent || '').trim();
      button.textContent = label + ' is not available yet';

      setTimeout(function () { button.textContent = label; }, 2400);
    });
  });

  create.addEventListener('click', function () {
    var value = (name && name.value || '').trim();

    if (!value) {
      create.textContent = 'Give it a name';
      setTimeout(function () { create.textContent = 'Create'; }, 2000);
      return;
    }

    var card = document.createElement('div');
    card.className = 'projcard';

    var top = document.createElement('div');
    top.className = 'top';
    var title = document.createElement('b');
    title.textContent = value;
    var pill = document.createElement('span');
    pill.className = 'pill';
    pill.textContent = 'not saved';
    top.appendChild(title);
    top.appendChild(pill);

    var keys = document.createElement('div');
    keys.className = 'keys';
    ['live', 'test'].forEach(function (kind) {
      var line = document.createElement('span');
      line.textContent = kind + ' key will appear once saved';
      keys.appendChild(line);
    });

    card.appendChild(top);
    card.appendChild(keys);
    document.querySelector('.projcard').parentNode.insertBefore(card, document.querySelector('.newproj'));

    name.value = '';
    create.textContent = 'Created';
    setTimeout(function () { create.textContent = 'Create'; }, 2000);
  });
})();
