// The webhooks screen.
//
// The endpoint and the event switches post to the gateway when it exists; today the test button
// confirms on screen so the flow can be walked through without pretending anything was stored.
(function () {
  var test = document.getElementById('whTest');
  var url = document.getElementById('whUrl');

  if (!test) {
    return;
  }

  test.addEventListener('click', function () {
    var value = (url && url.value || '').trim();
    var ok = /^https:\/\/.+/.test(value);

    // "Test sent" was said and nothing was sent. A webhook that was never called looks exactly
    // like one that was called and failed, and the difference is the whole reason to test.
    test.textContent = ok
      ? 'Webhooks are not available yet'
      : 'Enter an https address first';

    setTimeout(function () { test.textContent = 'Send a test delivery'; }, 2600);
  });

  // Rotate had no handler at all, so a secret that had leaked could not be rotated - and the
  // button gave no sign of that.
  var rotate = document.querySelector('.main .btn');

  if (rotate && /rotate/i.test(rotate.textContent || '')) {
    rotate.disabled = true;
    rotate.textContent = 'Rotate is not available yet';
    rotate.title = 'Webhook secrets cannot be rotated until webhooks are built.';
  }

  // A switch that is off has no effect, so the row it belongs to fades with it.
  Array.prototype.forEach.call(document.querySelectorAll('.ev input'), function (box) {
    var row = box.closest('.ev');

    function paint() {
      if (row) {
        row.style.opacity = box.checked ? '1' : '.55';
      }
    }

    box.addEventListener('change', paint);
    paint();
  });
})();
