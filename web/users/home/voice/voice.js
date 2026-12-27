// Voice input: the mic records and the backend transcribes.
//
// It used to call the browser's SpeechRecognition, which only Chrome has and which never sends the
// audio anywhere - so the phone's browser and Firefox/Safari did nothing. The recording is now a
// MediaRecorder clip posted to /voice/transcribe, which works in every browser that has a mic.
(() => {
  let recorder = null;
  let stream = null;
  let chunks = [];
  let listening = false;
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
    const node = card();
    if (node) node.hidden = !listening;
    window.SankalpVibeChatHome?.syncComposer?.();
  }

  function backendBase() {
    const meta = document.querySelector('meta[name="sankalp-backend"]');
    const configured = meta?.content || window.SANKALP_BACKEND || '';
    return configured.replace(/\/$/, '');
  }

  async function transcribe(blob) {
    const form = new FormData();
    form.append('audio', blob, 'voice.webm');
    form.append('language', navigator.language || 'en-IN');
    form.append('mime_type', blob.type || 'audio/webm');

    // The endpoint is authenticated like every other spending endpoint: a Firebase ID token as a
    // bearer, the same one the chat API sends.
    let token = '';
    try {
      token = (await window.firebase?.auth?.().currentUser?.getIdToken(false)) || '';
    } catch (error) {
      token = '';
    }

    // A request that never answers leaves the card up and no text: bounded, so a silent hang becomes a
    // message a person can read.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);

    let response;
    try {
      response = await fetch(`${backendBase()}/api/voice/transcribe`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      // The server's own sentence is what tells a person what to do; a generic line hides it.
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
    return String(data.text || data.transcript || '').trim();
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
      stream?.getTracks().forEach(track => track.stop());
      stream = null;
      listening = false;
      paint();

      const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' });
      chunks = [];
      if (!blob.size) {
        setError('I could not record anything. Try again.');
        return;
      }

      try {
        const text = await transcribe(blob);
        if (text) place(text);
        else setError('I could not hear that clearly. Try again.');
      } catch (error) {
        const reason = error?.name === 'AbortError'
          ? 'The transcription took too long. Try again.'
          : (error?.message || 'Voice input failed. Please try again.');
        setError(reason);
      }
    };

    listening = true;
    paint();
    // A timeslice, so audio arrives while recording rather than only at the stop: a short clip
    // produced no chunk at all and the clip was dropped without a word.
    recorder.start(250);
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
