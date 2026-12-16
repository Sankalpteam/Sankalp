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

  // A ring, not a beep.
  //
  // What I wrote first was two sine tones a second apart - a doorbell. A phone ring is a warble: two
  // close frequencies alternating about twenty times a second, which the ear hears as a trill rather
  // than two notes. Then the cadence of a ringback: two seconds of that, four seconds of silence.
  function warble(at, lengthSeconds) {
    const ctx = audio();
    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = 440;

    // The trill: a slow oscillator swinging the pitch between roughly 440 and 480 Hz.
    lfo.type = 'sine';
    lfo.frequency.value = 20;
    lfoDepth.gain.value = 20;
    lfo.connect(lfoDepth);
    lfoDepth.connect(oscillator.frequency);

    // Soft edges and a modest level. A ring that clips is a ring people turn off.
    const peak = 0.16;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.06);
    gain.gain.setValueAtTime(peak, at + lengthSeconds - 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + lengthSeconds);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start(at);
    lfo.start(at);
    oscillator.stop(at + lengthSeconds + 0.02);
    lfo.stop(at + lengthSeconds + 0.02);
  }

  // "trr trr trr trr", not one long trrrrrr.
  //
  // A continuous warble reads as a machine holding a note. A ring is pulses: a short burst, a gap,
  // again - which is what the ear hears as trr trr trr rather than trrrrrr.
  function once() {
    const ctx = audio();
    if (!ctx) return;

    const start = ctx.currentTime;
    const burst = 0.32;
    const gap = 0.18;

    for (let index = 0; index < 4; index += 1) {
      warble(start + index * (burst + gap), burst);
    }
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

      // Four pulses, then quiet, then again - the rhythm of a ringback tone.
      once();
      timer = setInterval(once, 4200);
    },

    stop: function () {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
})();
