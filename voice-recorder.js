/* Explicit start/stop with deterministic microphone cleanup and PCM16 WAV output. */
(() => {
  let active;
  let generation = 0;
  function wav(chunks, sampleRate) {
    const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const buffer = new ArrayBuffer(44 + length * 2);
    const view = new DataView(buffer);
    const label = (offset, text) => [...text].forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
    label(0, 'RIFF'); view.setUint32(4, 36 + length * 2, true); label(8, 'WAVE'); label(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true); label(36, 'data'); view.setUint32(40, length * 2, true);
    let offset = 44;
    for (const chunk of chunks) for (const sample of chunk) {
      const value = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, value < 0 ? value * 32768 : value * 32767, true);
      offset += 2;
    }
    return new Blob([buffer], {type: 'audio/wav'});
  }
  function cancel() {
    generation++;
    const recording = active;
    active = undefined;
    if (!recording) return;
    clearTimeout(recording.timer);
    recording.stream?.getTracks().forEach(track => track.stop());
    recording.node?.disconnect();
    recording.source?.disconnect();
    recording.context?.close().catch(() => {});
    recording.resolveFlush?.();
  }
  async function start(onLimit) {
    cancel();
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext || !window.AudioWorkletNode) throw Error('Voice recording needs a supported browser or the updated IF app.');
    const current = generation;
    const stream = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true}});
    if (current !== generation) { stream.getTracks().forEach(track => track.stop()); throw Error('Recording cancelled.'); }
    const context = new AudioContext({sampleRate: 48000});
    const recording = {stream, context, chunks: [], samples: 0};
    active = recording;
    try {
      await context.audioWorklet.addModule('voice-recorder-worklet.js');
      if (current !== generation) throw Error('Recording cancelled.');
      recording.source = context.createMediaStreamSource(stream);
      recording.node = new AudioWorkletNode(context, 'if-voice-capture');
      recording.node.port.onmessage = event => {
        if (event.data === 'flushed') { recording.resolveFlush?.(); return; }
        if (recording.samples + event.data.length <= context.sampleRate * 60) {
          recording.chunks.push(event.data);
          recording.samples += event.data.length;
        }
      };
      recording.source.connect(recording.node);
      recording.node.connect(context.destination);
      await context.resume();
      recording.timer = setTimeout(onLimit, 60000);
    } catch (error) { if (active === recording) cancel(); throw error; }
  }
  async function stop() {
    const recording = active;
    if (!recording?.node) throw Error('Start recording first.');
    recording.source.disconnect();
    recording.stream.getTracks().forEach(track => track.stop());
    await Promise.race([new Promise(resolve => {
      recording.resolveFlush = resolve;
      recording.node.port.postMessage('flush');
    }), new Promise(resolve => setTimeout(resolve, 500))]);
    const result = wav(recording.chunks, recording.context.sampleRate);
    if (active === recording) cancel();
    if (result.size <= 44) throw Error('No microphone audio was captured. Try recording again.');
    return result;
  }
  window.IFVoiceRecorder = {start, stop, cancel};
})();
