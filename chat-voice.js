/* Microphone capture stays local until the user explicitly requests transcription. */
(() => {
  let panel;
  let recordingUrl;
  let playbackUrl;
  let audio;
  let request;
  let generation = 0;
  const messageUrls = new Map();
  function close() {
    generation++;
    request?.abort();
    request = undefined;
    window.IFVoiceRecorder.cancel();
    panel?.remove();
    panel = undefined;
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl = undefined;
    audio?.pause();
    audio = undefined;
    if (playbackUrl) URL.revokeObjectURL(playbackUrl);
    playbackUrl = undefined;
    document.querySelectorAll('audio[data-voice-file]').forEach(element => element.pause());
    for (const url of messageUrls.values()) URL.revokeObjectURL(url);
    messageUrls.clear();
  }
  function mount(container, contact, onReady) {
    close();
    const current = generation;
    const element = document.createElement('section');
    panel = element;
    element.className = 'attachment-panel voice-panel';
    const profiles = contact.savedGroup ? contact.members.map(id => IFContactsStore.get(id)).filter(Boolean) : [contact];
    const esc = IFMessagesView.escapeText;
    element.innerHTML = `<header><h3>Voice message</h3><button type="button" data-voice-cancel>Cancel</button></header>
      <label>Voice service<select name="voiceProfile">${profiles.map(profile => `<option value="${esc(profile.id)}">${esc(profile.name)}</option>`).join('')}</select></label>
      <p>Record up to 60 seconds. Review first, then transcribe with this companion’s Voice API. A service charge may apply. Send the transcript and audio when ready.</p>
      <button type="button" data-voice-record>Record</button><button type="button" data-voice-stop hidden>Stop recording</button>
      <audio controls hidden></audio><button type="button" data-voice-transcribe hidden>Transcribe · API</button><p class="voice-status" role="status"></p>`;
    container.append(element);
    let blob;
    let busy = false;
    const status = element.querySelector('.voice-status');
    const record = element.querySelector('[data-voice-record]');
    const stop = element.querySelector('[data-voice-stop]');
    const transcribe = element.querySelector('[data-voice-transcribe]');
    const select = element.querySelector('select');
    async function finish() {
      if (busy) return;
      busy = true;
      stop.disabled = true;
      try {
        blob = await IFVoiceRecorder.stop();
        if (current !== generation) return;
        recordingUrl = URL.createObjectURL(blob);
        const preview = element.querySelector('audio');
        preview.src = recordingUrl;
        preview.hidden = false;
        stop.hidden = true;
        transcribe.hidden = false;
        status.textContent = 'Review your recording, or cancel to discard it.';
      } catch (error) { if (current === generation) status.textContent = error.message; }
      finally { if (current === generation) { busy = false; stop.disabled = false; record.disabled = false; select.disabled = false; } }
    }
    record.onclick = async () => {
      if (busy) return;
      blob = undefined;
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      recordingUrl = undefined;
      const preview = element.querySelector('audio');
      preview.pause();
      preview.removeAttribute('src');
      preview.hidden = true;
      record.disabled = true;
      select.disabled = true;
      status.textContent = 'Waiting for microphone permission…';
      try {
        await IFVoiceRecorder.start(finish);
        if (current !== generation) return;
        stop.hidden = false;
        transcribe.hidden = true;
        status.textContent = 'Recording · microphone on · maximum 60 seconds';
      } catch (error) {
        if (current === generation) { status.textContent = error.name === 'NotAllowedError' ? 'Microphone permission was not granted.' : error.message; record.disabled = false; select.disabled = false; }
      }
    };
    stop.onclick = finish;
    element.querySelector('[data-voice-cancel]').onclick = close;
    transcribe.onclick = async () => {
      if (busy || !blob) return;
      busy = true;
      transcribe.disabled = record.disabled = select.disabled = true;
      request = new AbortController();
      status.textContent = 'Transcribing with your selected Voice API…';
      try {
        const profile = profiles.find(item => item.id === select.value);
        const transcript = await IFVoiceAPI.transcribe(profile, blob, request.signal);
        if (current !== generation) return;
        const file = await IFFileStore.addVoice(blob, {conversationId: contact.id, chatName: contact.name,
          senderId: 'user', senderName: IFOurProfiles.get('yueyue').name, at: new Date().toISOString()});
        if (current !== generation) return;
        onReady(transcript, file);
        close();
      } catch (error) { if (current === generation) status.textContent = error.message; }
      finally { if (current === generation) { busy = false; transcribe.disabled = record.disabled = select.disabled = false; } }
    };
  }
  async function speak(profile, text, status) {
    close();
    const current = generation;
    request = new AbortController();
    status.textContent = 'Generating voice with this companion’s API… Click again to stop.';
    try {
      const blob = await IFVoiceAPI.speak(profile, text, request.signal);
      if (current !== generation || !status.isConnected) return;
      playbackUrl = URL.createObjectURL(blob);
      audio = new Audio(playbackUrl);
      audio.onended = () => { if (current === generation) { status.textContent = 'Voice finished.'; close(); } };
      await audio.play();
      if (current === generation) status.textContent = 'Playing voice · click again to stop';
    } catch (error) { if (current === generation && status.isConnected) status.textContent = error.message; }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) close(); });
  async function showMessages(container, autoIds = []) {
    const current = generation;
    const queue = [];
    for (const element of container.querySelectorAll('audio[data-voice-file]')) {
      const id = element.dataset.voiceFile;
      const note = element.closest('.chat-voice-note');
      const button = note.querySelector('[data-voice-toggle]');
      const status = note.querySelector('.voice-play-status');
      const symbol = button.querySelector('.voice-play-symbol');
      const duration = button.querySelector('.voice-duration');
      const stopped = () => { symbol.textContent = '▷'; button.setAttribute('aria-label', 'Play voice message'); button.setAttribute('aria-pressed', 'false'); };
      const play = async () => {
        for (const other of container.querySelectorAll('audio[data-voice-file]')) if (other !== element) other.pause();
        try {
          await element.play();
          if (current !== generation || !element.isConnected) return;
          status.textContent = '';
        } catch { if (element.isConnected) { stopped(); status.textContent = 'Tap to play voice.'; } }
      };
      element.onplay = () => { symbol.textContent = 'Ⅱ'; button.setAttribute('aria-label', 'Pause voice message'); button.setAttribute('aria-pressed', 'true'); };
      element.onpause = stopped;
      const update = () => {
        const seconds = Math.ceil(Number.isFinite(element.duration) ? element.duration : 0);
        duration.textContent = seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : '…';
        const progress = seconds ? Math.min(1, element.currentTime / element.duration) : 0;
        note.querySelector('.voice-wave').style.setProperty('--voice-progress', progress);
      };
      element.onloadedmetadata = element.ontimeupdate = update;
      button.onclick = () => {
        queue.length = 0;
        if (!element.paused) element.pause();
        else { if (element.ended) element.currentTime = 0; play(); }
      };
      element.onended = () => { stopped(); update(); queue.shift()?.(); };
      element.onerror = () => { stopped(); status.textContent = 'This voice file could not be played.'; queue.shift()?.(); };
      try {
        const blob = await window.IFFileStore.blob(id);
        if (current !== generation || !element.isConnected) return;
        const file = await window.IFFileStore.get(id);
        if (current !== generation || !element.isConnected) return;
        const transcript = note.querySelector('.voice-transcript .chat-thinking-text');
        transcript.textContent = file.transcript || transcript.textContent || file.description || 'No transcript was saved for this recording.';
        window.IFChatVoiceView.waveform(blob, note);
        if (!messageUrls.has(id)) messageUrls.set(id, URL.createObjectURL(blob));
        element.src = messageUrls.get(id);
        if (autoIds.includes(id) && !document.hidden) queue.push(play);
      } catch { if (element.isConnected) { button.disabled = true; status.textContent = 'Voice file unavailable on this device.'; } }
    }
    if (current === generation) queue.shift()?.();
  }
  window.IFChatVoice = {mount, speak, close, showMessages};
})();
