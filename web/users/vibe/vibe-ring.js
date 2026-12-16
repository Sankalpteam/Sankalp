// The ringing tone while Sankalp Vibe connects.
//
// A silent "Connecting" looks like nothing is happening. A phone rings while it is connecting, and
// that is the sound people already understand: something is being reached for. This is that ring -
// two short tones, a pause, again - generated rather than loaded, so there is no audio file to
// ship, cache or fail to load.
(function () {
  let context = null;
  let timer = null;

  function audio() {
    if (context) return context;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      context = new Ctor();
    } catch (error) {
      context = null;
    }
    return context;
  }

  function beep(at, lengthMs, frequency) {
    const ctx = audio();
    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;

    // Quiet and soft-edged. A ring that clips is a ring people turn off.
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.09, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + lengthMs / 1000);

    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + lengthMs / 1000 + 0.02);
  }

  function once() {
    const ctx = audio();
    if (!ctx) return;

    // Two tones then a pause - the rhythm of a ringing phone, not a notification.
    const now = ctx.currentTime;
    beep(now, 380, 440);
    beep(now + 0.5, 380, 480);
  }

  // A ring that outlives its screen is a sound with no source.
  //
  // setState stops it on every other state, but leaving the page never calls setState - so the
  // interval kept running after the tab was gone, and on a slow unload the ring carried on into
  // whatever came next.
  function stopOnLeave() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  window.addEventListener('pagehide', stopOnLeave);
  window.addEventListener('beforeunload', stopOnLeave);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopOnLeave();
  });

  window.SankalpVibeRing = {
    start: function () {
      if (timer) return;
      const ctx = audio();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});

      once();
      timer = setInterval(once, 2400);
    },

    stop: function () {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
})();
