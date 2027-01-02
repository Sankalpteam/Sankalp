// Voice input: the mic records and the backend transcribes.
//
// It used to call the browser's SpeechRecognition, which only Chrome has and which never sends the
// audio anywhere - so the phone's browser and Firefox/Safari did nothing. The recording is now a
// MediaRecorder clip posted to /voice/transcribe, which works in every browser that has a mic.
(() => {
  let recorder = null;
  let stream = null;
  let chunks = [];
  let audioContext = null;
  let analyser = null;
  let meterFrame = 0;
  let listening = false;
  let discard = false;
  let base = '';

  function card() {
    return document.getElementById('listeningCard');
  }

  function errorNode() {
    return document.getElementById('voiceError');
  }

  function setError(text) {
    const node = errorNode();
    if (!node) return;
    node.textContent = text || '';
    node.hidden = !text;
  }

  function paint() {
    // The waveform lives inside the message box now, so the card below stays hidden: it pushed the
    // conversation up.
    const node = card();
    if (node) node.hidden = true;
    const row = document.querySelector('.composer-row');
    const bars = document.getElementById('composerBars');
    const mic = document.getElementById('voiceBtn');
    const cancel = document.getElementById('voiceCancelBtn');
    if (row) row.classList.toggle('listening', listening);
    if (bars) bars.hidden = !listening;
    if (mic) mic.classList.toggle('listening', listening);
    if (cancel) cancel.hidden = !listening;

    window.SankalpVibeChatHome?.syncComposer?.();
  }

  // The bars follow the microphone's own level: louder speech is a taller bar, silence a short one.
  function startMeter() {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
    } catch (error) {
      analyser = null;
      return;
    }

    // Enough bars to fill the box: one every ~7px, so they sit close together across the whole width
    // instead of nine bars with wide gaps.
    const holder = document.getElementById('composerBars');
    if (!holder) return;

    const width = holder.clientWidth || 300;
    const count = Math.max(24, Math.floor(width / 7));
    holder.innerHTML = '';
    for (let i = 0; i < count; i += 1) holder.appendChild(document.createElement('i'));

    const bars = Array.from(holder.querySelectorAll('i'));
    if (!bars.length) return;

    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      analyser.getByteFrequencyData(data);
      const level = data.reduce((sum, value) => sum + value, 0) / data.length;

      bars.forEach((bar, index) => {
        const slice = data[Math.floor((index / bars.length) * data.length)] || 0;

        // The middle of the row is the tallest and the two ends are short, so it reads as a hill
        // rather than a flat row of equal bars.
        const distance = Math.abs(index - (bars.length - 1) / 2) / ((bars.length - 1) / 2);
        const shape = 1 - distance * 0.65;

        const height = 4 + Math.round((slice / 255) * 26 * shape);
        bar.style.animation = 'none';
        bar.style.height = `${height}px`;
      });

      if (level < 1 && bars[0]) bars[0].style.height = '4px';

      meterFrame = requestAnimationFrame(tick);
    };

    meterFrame = requestAnimationFrame(tick);
  }

  function stopMeter() {
    if (meterFrame) cancelAnimationFrame(meterFrame);
    meterFrame = 0;
    analyser = null;
    try {
      audioContext?.close?.();
    } catch (error) {
      /* nothing to do */
    }
    audioContext = null;
  }

  function setStatus(transcribing) {
    const node = card();
    const text = document.getElementById('listeningText');
    const row = document.querySelector('.composer-row');
    const mic = document.getElementById('voiceBtn');
    if (node) node.classList.toggle('transcribing', Boolean(transcribing));
    if (row) row.classList.toggle('transcribing', Boolean(transcribing));
    if (mic) mic.classList.toggle('transcribing', Boolean(transcribing));
    if (text) text.textContent = transcribing ? 'Transcribing…' : 'Listening…';
  }

  function backendBase() {
    const meta = document.querySelector('meta[name="sankalp-backend"]');
    const configured = meta?.content || window.SANKALP_BACKEND || '';
    return configured.replace(/\/$/, '');
  }

  function toBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        resolve(result.slice(result.indexOf(',') + 1));
      };
      reader.onerror = () => reject(new Error('Could not read the recording.'));
      reader.readAsDataURL(blob);
    });
  }

  async function transcribe(blob) {
    // This route takes JSON with the audio as base64, not a multipart upload - a multipart body was
    // answered with 422 Unprocessable Entity.
    const audioBase64 = await toBase64(blob);

    let token = '';
    try {
      token = (await window.firebase?.auth?.().currentUser?.getIdToken(false)) || '';
    } catch (error) {
      token = '';
    }

    // Without a Firebase user, the signed backend session token authenticates the request.
    if (!token) {
      for (const storage of [localStorage, sessionStorage]) {
        try {
          token = String(storage.getItem('sankalp_session_token') || '').trim();
        } catch (error) {
          token = '';
        }
        if (token) break;
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);

    let response;
    try {
      response = await fetch(`${backendBase()}/api/voice/transcribe`, {
        method: 'POST',
        headers: Object.assign(
          { 'Content-Type': 'application/json' },
          token ? { Authorization: `Bearer ${token}` } : {}
        ),
        body: JSON.stringify({
          audio_base64: audioBase64,
          mime_type: blob.type || 'audio/webm',
          // The browser's language is not the language spoken: it was forcing English letters
          // on a Kannada sentence. The server reads the language from the audio.
          language: ''
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      let detail = '';
      try {
        const body = await response.json();
        detail = String(body.detail || body.message || '');
      } catch (error) {
        detail = '';
      }
      throw new Error(detail || `transcribe failed: ${response.status}`);
    }

    const data = await response.json();
    const payload = data.result || data;
    return String(payload.text || payload.transcript || '').trim();
  }

  function place(text) {
    const input = document.getElementById('chatInput');
    if (!input || !text) return;
    input.value = base ? `${base} ${text}`.trim() : text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  async function start() {
    setError('');

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Voice input is not available on this device.');
      return;
    }

    const input = document.getElementById('chatInput');
    base = input?.value || '';

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      setError('Microphone permission is required.');
      return;
    }

    chunks = [];
    recorder = new MediaRecorder(stream);

    recorder.ondataavailable = event => {
      if (event.data?.size) chunks.push(event.data);
    };

    recorder.onstop = async () => {
      stopMeter();
      stream?.getTracks().forEach(track => track.stop());
      stream = null;
      listening = false;
      paint();

      const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' });
      chunks = [];

      if (discard) {
        discard = false;
        return;
      }
      if (!blob.size) {
        setError('I could not record anything. Try again.');
        return;
      }

      // The card stays while the clip becomes text, and says so.
      listening = true;
      setStatus(true);
      paint();

      try {
        const text = await transcribe(blob);
        if (text) place(text);
        else setError('I could not hear that clearly. Try again.');
      } catch (error) {
        const reason = error?.name === 'AbortError'
          ? 'The transcription took too long. Try again.'
          : (error?.message || 'Voice input failed. Please try again.');
        setError(reason);
      } finally {
        listening = false;
        setStatus(false);
        paint();
      }
    };

    listening = true;
    paint();
    // A timeslice, so audio arrives while recording rather than only at the stop: a short clip
    // produced no chunk at all and the clip was dropped without a word.
    recorder.start(250);
    startMeter();
  }

  function stop() {
    if (!recorder) return;

    try {
      if (recorder.state !== 'inactive') recorder.stop();
      else finishSilently();
    } catch (error) {
      // A recorder that refuses to stop must not leave the Listening card up for ever.
      finishSilently();
    }
  }

  function finishSilently() {
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    listening = false;
    paint();
  }

  function toggle() {
    if (listening) {
      stop();
      return;
    }
    start();
  }

  // The cancel button throws the clip away instead of transcribing it.
  document.getElementById('voiceCancelBtn')?.addEventListener('click', () => {
    discard = true;
    stop();
  });

  window.SankalpVibeVoice = {
    start,
    stop,
    toggle,
    available: Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpVoice = window.SankalpVibeVoice;
