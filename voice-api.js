/* Voice credentials are separate from chat credentials and never persisted. */
(() => {
  const keys = {
    get: id => window.IFConnections ? window.IFConnections.key('voice', id) : window.IFCredentials?.get('voice', id) || '',
    has: id => !!window.IFCredentials?.get('voice', id),
    set: (id, value) => window.IFCredentials.set('voice', id, value),
    delete: id => window.IFCredentials.set('voice', id, '')
  };
  function configuration(profile) {
    const key = keys.get(profile.id);
    if (!key) throw Error('Add a key in Settings → API connections, then choose a Voice connection in Contacts.');
    const provider = profile.voiceProvider;
    if (!['compatible', 'elevenlabs', 'deepseek'].includes(provider)) throw Error('Choose a Voice API in this companion’s profile.');
    let url;
    try { url = new URL(profile.voiceBaseUrl); } catch { throw Error('Enter a valid Voice API base URL.'); }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw Error('Use an HTTPS Voice API URL without credentials or query parameters.');
    return {provider, base: url.href.replace(/\/+$/, ''), headers: provider === 'elevenlabs' ? {'xi-api-key': key} : {Authorization: `Bearer ${key}`}};
  }
  async function perform(url, options, signal) {
    const controller = new AbortController();
    let timedOut = false;
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel, {once: true});
    const timeout = setTimeout(() => { timedOut = true; cancel(); }, 60000);
    try {
      const response = await fetch(url, {...options, signal: controller.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'});
      if (!response.ok) throw Error(`Voice API failed (HTTP ${response.status}). Check this companion’s voice settings and balance.`);
      // Read bodies while the abort/timeout scope is still active.
      const result = options.audio ? await response.blob() : await response.json();
      if (controller.signal.aborted) throw Error('Stopped.');
      return result;
    } catch (error) {
      if (controller.signal.aborted) throw Error(timedOut ? 'Voice request timed out.' : 'Voice request stopped.');
      if (error instanceof TypeError) throw Error('Could not reach the Voice API. Check the network and direct-browser CORS support.');
      throw error;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
    }
  }
  async function transcribe(profile, blob, signal) {
    profile = window.IFConnections?.resolve(profile, 'voice') || profile;
    if (!blob?.size || blob.size > 8 * 1024 * 1024) throw Error('Record a voice message under 60 seconds.');
    const config = configuration(profile);
    const body = new FormData();
    body.append('file', blob, 'voice-message.wav');
    if (config.provider === 'elevenlabs') body.append('model_id', profile.voiceAsrModel || 'scribe_v2');
    if (config.provider === 'compatible') {
      if (!profile.voiceAsrModel?.trim()) throw Error('Choose a transcription model in Contacts or Settings.');
      body.append('model', profile.voiceAsrModel.trim());
    }
    const path = config.provider === 'elevenlabs' ? '/speech-to-text' : config.provider === 'compatible' ? '/audio/transcriptions' : '/tools/asr';
    const result = await perform(config.base + path, {method: 'POST', headers: config.headers, body}, signal);
    if (typeof result.text !== 'string' || !result.text.trim() || result.text.length > 4000) throw Error('No transcript, or transcript exceeds the 4,000-character message limit. Try a shorter recording.');
    return result.text.trim();
  }
  async function speak(profile, text, signal) {
    profile = window.IFConnections?.resolve(profile, 'voice') || profile;
    if (typeof text !== 'string' || !text.trim() || text.length > 10000) throw Error('Choose a reply from 1 to 10,000 characters.');
    const config = configuration(profile);
    const voice = profile.voiceId?.trim();
    if (!voice) throw Error('Enter this companion’s Voice ID in Contacts.');
    if (config.provider === 'compatible' && !profile.voiceModel?.trim()) throw Error('Choose a speech model in Contacts or Settings.');
    const path = config.provider === 'elevenlabs' ? `/text-to-speech/${encodeURIComponent(voice)}` : config.provider === 'compatible' ? '/audio/speech' : '/tools/tts';
    const body = config.provider === 'elevenlabs' ? {text, model_id: profile.voiceModel || 'eleven_multilingual_v2'}
      : config.provider === 'compatible' ? {input: text, model: profile.voiceModel.trim(), voice, response_format: profile.voiceFormat || 'mp3'}
      : {text, voice_id: voice, format: 'wav', filter_markdown: true};
    const result = await perform(config.base + path, {method: 'POST', headers: {...config.headers, 'Content-Type': 'application/json'}, body: JSON.stringify(body), audio: true}, signal);
    if (!result.size || !result.type.startsWith('audio/')) throw Error('The Voice API returned no playable audio.');
    return result;
  }
  window.IFVoiceAPI = {transcribe, speak, key: id => keys.get(id) || '',
    setKey(id, key) { if (key?.trim()) keys.set(id, key.trim()); else keys.delete(id); }};
})();
