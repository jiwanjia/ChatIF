/* Phone view state contains no credentials; starting a call snapshots the chosen saved profile. */
(() => {
  let current = {contactId: '', running: false, pending: false, savePending: false, text: '', error: ''};
  function receive(value) {
    if (!value || typeof value !== 'object' || typeof value.contactId !== 'string') return;
    current = {...value};
    document.dispatchEvent(new Event('if-call-changed'));
  }
  function begin(id, invitationId = '') {
    if (!window.IFAndroidCall) throw Error('Live calls need the updated Android app. This browser is a preview.');
    if (current.running || current.pending || current.savePending) throw Error('End this call or retry saving before starting another.');
    const {profile, voice, key} = configuration(id);
    if (window.IFMessages?.isReplying(id)) throw Error('Finish or stop this companion’s chat reply before calling.');
    window.IFChatVoice?.close();
    receive({contactId: id, name: profile.name, status: 'Starting call', running: false, pending: true, savePending: false, error: '', text: ''});
    window.IFAndroidCall.begin(JSON.stringify({contactId: id, name: profile.name, invitationId,
      provider: voice.voiceProvider, base: voice.voiceBaseUrl, key, voice: voice.voiceId,
      speechModel: voice.voiceModel || '', transcriptionModel: voice.voiceAsrModel || ''}));
  }
  function configuration(id) {
    const profile = window.IFContactsStore.get(id);
    if (!profile) throw Error('Save this companion in Contacts and configure its Mind and Voice connections first.');
    const mind = window.IFConnections?.resolve(profile, 'chat') || profile;
    const voice = window.IFConnections?.resolve(profile, 'voice') || profile;
    if (!mind.model?.trim() || !mind.baseUrl || !window.IFChatAPI.key(id)) throw Error('Configure this companion’s Mind connection first.');
    const key = window.IFVoiceAPI.key(id);
    if (!key || !voice.voiceId?.trim() || !voice.voiceBaseUrl) throw Error('Configure this companion’s Voice connection and Voice ID first.');
    return {profile, voice, key};
  }
  function owns(id) { return current.contactId === id && (current.running || current.pending || current.savePending); }
  function sync() {
    try { if (window.IFAndroidCall) receive(JSON.parse(window.IFAndroidCall.state())); }
    catch { /* Keep the last visible call state if the native bridge is temporarily unavailable. */ }
  }
  window.IFCallClient = {begin, receive, owns, sync, check: id => { configuration(id); }, state: () => ({...current}),
    end: () => window.IFAndroidCall?.end(), retry: () => window.IFAndroidCall?.retry(),
    volume: value => window.IFAndroidCall?.volume(value)};
  sync();
})();
