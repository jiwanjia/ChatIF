/* Shared model choices for Voice connections and companion overrides. */
(() => {
  const defaults = {speech: 'eleven_multilingual_v2', transcription: 'scribe_v2'};
  function markup(esc, names, values = {}, inherit = false) {
    return `<div class="voice-model-choices">${['speech', 'transcription'].map(kind => `<div data-voice-model="${kind}"><label class="contacts-field api-manager-field"><span>${kind === 'speech' ? 'Speech model · their speaking voice' : 'Transcription model · understands your speech'}</span><select data-voice-choice="${kind}" aria-label="${kind === 'speech' ? 'Speech' : 'Transcription'} model"></select></label><label class="contacts-field api-manager-field" data-voice-manual hidden><span>Custom model ID</span><input name="${names[kind]}" value="${esc(values[kind] || '')}" maxlength="150" autocomplete="off"></label></div>`).join('')}
      <p class="contacts-footnote api-manager-hint" data-voice-help></p><button type="button" class="contacts-secondary api-manager-secondary" data-voice-fetch>Refresh voice models</button><p class="contacts-footnote api-manager-hint" data-voice-model-status role="status"></p>
      <span data-voice-inherit ${inherit ? '' : 'hidden'}></span></div>`;
  }
  function bind(container, configuration) {
    const root = container.querySelector('.voice-model-choices');
    if (!root) return () => {};
    const controller = new AbortController();
    let config;
    try { config = configuration(); }
    catch (error) { root.querySelector('[data-voice-model-status]').textContent = error.message; return () => controller.abort(); }
    const provider = config.voiceProvider;
    const inherited = !root.querySelector('[data-voice-inherit]').hidden;
    const button = root.querySelector('[data-voice-fetch]');
    const status = root.querySelector('[data-voice-model-status]');
    const fields = [...root.querySelectorAll('[data-voice-model]')];
    function populate(catalog = {}) {
      for (const field of fields) {
        const kind = field.dataset.voiceModel;
        const input = field.querySelector('input');
        const select = field.querySelector('select');
        const manual = select.value === '__custom';
        const fallback = inherited ? config[kind === 'speech' ? 'voiceModel' : 'voiceAsrModel'] : provider === 'elevenlabs' ? defaults[kind] : '';
        const label = inherited ? `Use connection default${fallback ? ' · ' + fallback : ''}`
          : provider === 'elevenlabs' ? `Automatic · ${defaults[kind]}` : 'Choose a model';
        const suggestions = catalog[kind] || (provider === 'elevenlabs' ? [defaults[kind]] : []);
        const choices = [...new Set([...suggestions, ...(input.value ? [input.value] : [])])];
        select.replaceChildren(new Option(label, ''), ...choices.map(id => new Option(id, id)), new Option('Enter a model ID manually…', '__custom'));
        select.value = manual ? '__custom' : input.value;
        field.querySelector('[data-voice-manual]').hidden = !manual;
        field.hidden = provider === 'deepseek' || !provider;
      }
    }
    populate();
    root.querySelector('[data-voice-help]').textContent = provider === 'elevenlabs'
      ? 'ElevenLabs: the speaking model and transcription model have different jobs. Automatic uses the existing IF defaults. Voice ID chooses the person’s voice.'
      : provider === 'deepseek' ? 'Custom /tools/asr + /tools/tts service. No model IDs are sent. This is not an official DeepSeek speech API.'
      : 'Speech makes their voice. Transcription understands your speech. Choose the matching audio models from your platform; chat models cannot replace them.';
    button.hidden = !provider || provider === 'deepseek';
    root.addEventListener('change', event => {
      const select = event.target.closest('[data-voice-choice]');
      if (!select) return;
      const field = select.closest('[data-voice-model]');
      const input = field.querySelector('input');
      const custom = select.value === '__custom';
      field.querySelector('[data-voice-manual]').hidden = !custom;
      if (custom) input.focus();
      else {
        input.value = select.value;
        input.dispatchEvent(new Event('input', {bubbles: true}));
      }
    }, {signal: controller.signal});
    async function load() {
      if (button.hidden || button.disabled) return;
      const current = configuration();
      if (!current.key?.trim() || !current.baseUrl?.trim()) {
        status.textContent = 'Enter the platform URL and key to load its models. You can also enter an ID manually.';
        return;
      }
      button.disabled = true;
      status.textContent = 'Loading voice models… No audio or text is sent.';
      const request = new AbortController();
      const cancel = () => request.abort();
      controller.signal.addEventListener('abort', cancel, {once: true});
      const timeout = setTimeout(cancel, 20000);
      try {
        let catalog;
        if (provider === 'elevenlabs') {
          const url = new URL(current.baseUrl);
          if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw Error('Use an HTTPS base URL without credentials or query parameters.');
          const response = await fetch(url.href.replace(/\/+$/, '') + '/models', {headers: {'xi-api-key': current.key.trim()},
            signal: request.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'});
          if (!response.ok) throw Error(`Voice model list failed (HTTP ${response.status}).`);
          const rows = await response.json();
          if (!Array.isArray(rows)) throw Error('This platform did not return a voice model list.');
          catalog = {speech: rows.filter(row => row.can_do_text_to_speech && typeof row.model_id === 'string' && row.model_id.length <= 150).map(row => row.model_id), transcription: [defaults.transcription]};
        } else {
          const ids = await window.IFModelPresets.models({provider: 'compatible', baseUrl: current.baseUrl}, current.key, request.signal);
          catalog = {speech: ids, transcription: ids};
        }
        if (controller.signal.aborted || request.signal.aborted || !root.isConnected) return;
        populate(catalog);
        status.textContent = provider === 'elevenlabs' ? 'Speaking models loaded. Transcription uses Scribe v2 or a custom ID.'
          : 'Platform models loaded. The directory does not confirm audio support; check your platform’s speech and transcription model names.';
      } catch (error) {
        if (!controller.signal.aborted && root.isConnected) status.textContent = `${error instanceof TypeError ? 'Could not load models. Check the URL, network and platform CORS support.' : error.message} Your entries are kept; manual IDs remain available.`;
      } finally {
        clearTimeout(timeout);
        controller.signal.removeEventListener('abort', cancel);
        if (!controller.signal.aborted) button.disabled = false;
      }
    }
    button.addEventListener('click', load, {signal: controller.signal});
    load();
    return () => controller.abort();
  }
  window.IFVoiceModels = {markup, bind};
})();
