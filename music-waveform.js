/* Decode only the selected song into a small, static whole-song amplitude envelope. */
(() => {
  const bars = 48;
  const maximumBytes = 32 * 1024 * 1024;
  let request;
  let state = {status:'empty', levels:null};
  const emit = () => window.dispatchEvent(new CustomEvent('if-music-waveform'));

  function levelsFromAudio(buffer) {
    const channels = Array.from({length:buffer.numberOfChannels}, (_, index) => buffer.getChannelData(index));
    const levels = [];
    for (let bar = 0; bar < bars; bar++) {
      const start = Math.floor(bar * buffer.length / bars);
      const end = Math.floor((bar + 1) * buffer.length / bars);
      const stride = Math.max(1, Math.floor((end - start) / 2048));
      let energy = 0;
      let samples = 0;
      for (const channel of channels) {
        for (let index = start; index < end; index += stride) {
          energy += channel[index] * channel[index];
          samples++;
        }
      }
      levels.push(samples ? Math.sqrt(energy / samples) : 0);
    }
    const peak = Math.max(...levels);
    return Object.freeze(levels.map(level => peak > 0.00001 ? level / peak : 0));
  }

  async function readAudio(response, signal) {
    if (!response.ok || response.type === 'opaque' || Number(response.headers.get('content-length')) > maximumBytes) {
      await response.body?.cancel().catch(() => {});
      throw Error('Waveform unavailable.');
    }
    const reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    try {
      while (true) {
        const chunk = await reader.read();
        if (signal.aborted) throw new DOMException('Stopped.', 'AbortError');
        if (chunk.done) break;
        length += chunk.value.length;
        if (length > maximumBytes) throw Error('Waveform unavailable.');
        chunks.push(chunk.value);
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return bytes.buffer;
  }

  function clear() {
    request?.abort();
    request = undefined;
    state = {status:'empty', levels:null};
    emit();
  }

  async function load(url, {signal, duration = 0} = {}) {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const stop = () => controller.abort();
    signal?.addEventListener('abort', stop, {once:true});
    if (signal?.aborted) stop();
    state = {status:'loading', levels:null};
    emit();
    const timeout = setTimeout(stop, 20000);
    try {
      const Decoder = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!Decoder || duration > 900 || controller.signal.aborted) throw Error('Waveform unavailable.');
      // This independent CORS read never reroutes or delays the playing Audio element.
      const response = await fetch(url, {mode:'cors', credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal});
      const bytes = await readAudio(response, controller.signal);
      if (controller.signal.aborted) throw Error('Waveform unavailable.');
      const decoder = new Decoder(1, 1, 22050);
      const audio = await decoder.decodeAudioData(bytes);
      if (request !== controller) return;
      if (controller.signal.aborted) throw Error('Waveform unavailable.');
      if (audio.duration > 900) throw Error('Waveform unavailable.');
      state = {status:'ready', levels:levelsFromAudio(audio)};
      emit();
    } catch {
      if (request === controller) {
        state = {status:'unavailable', levels:null};
        emit();
      }
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', stop);
    }
  }
  window.IFMusicWaveform = {load, clear, levelsFromAudio, snapshot:() => state};
})();
