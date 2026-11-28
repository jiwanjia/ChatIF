/* Speech-only transcript disclosure and an amplitude envelope decoded from the saved audio. */
(() => {
  function markup(file) {
    const escape = window.IFMessagesView.escapeText;
    return `<div class="chat-voice-note"><div class="voice-row"><button type="button" class="chat-voice-bar" data-voice-toggle="${file.id}" aria-label="Play voice message"><span class="voice-play-symbol">▷</span><span class="voice-wave" aria-hidden="true">${Array.from({length:32}, () => '<i></i>').join('')}<b class="voice-playhead"></b></span><span class="voice-duration">…</span></button><details class="voice-transcript chat-thinking"><summary aria-label="Voice transcript">▾</summary><div class="chat-thinking-text">${escape(file.transcript || '')}</div></details></div><audio hidden preload="metadata" data-voice-file="${file.id}"></audio><small class="voice-play-status" role="status"></small></div>`;
  }
  async function waveform(blob, note) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    const context = new Context();
    try {
      const buffer = await context.decodeAudioData(await blob.arrayBuffer());
      if (!note.isConnected) return;
      const bars = [...note.querySelectorAll('.voice-wave i')];
      const data = buffer.getChannelData(0);
      const peaks = bars.map((_, index) => {
        const start = Math.floor(index * data.length / bars.length);
        const end = Math.floor((index + 1) * data.length / bars.length);
        let peak = 0;
        for (let sample = start; sample < end; sample++) peak = Math.max(peak, Math.abs(data[sample]));
        return peak;
      });
      const max = Math.max(.01, ...peaks);
      bars.forEach((bar, index) => {bar.style.height = `${Math.max(3, 24 * peaks[index] / max)}px`;});
      note.dataset.waveform = 'decoded';
    } catch { /* Native playback can support codecs unavailable to Web Audio. Keep a neutral envelope. */ }
    finally { await context.close(); }
  }
  window.IFChatVoiceView = {markup, waveform};
})();
