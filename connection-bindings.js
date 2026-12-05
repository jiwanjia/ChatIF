/* Resolve shared accounts at request time; personality, models and usage stay per companion. */
(() => {
  const presets = () => window.IFModelPresets;
  function account(profile, kind) {
    const id = profile?.[kind === 'chat' ? 'chatConnectionId' : 'voiceConnectionId'];
    if (!id) return null;
    if (!presets().list().some(item => item.id === id)) {
      throw Error('This connection was deleted. Choose another in Contacts.');
    }
    const saved = presets().get(id);
    if (kind === 'chat' ? saved.chatEnabled === false : !saved.voiceProvider) {
      throw Error(`This connection no longer supports ${kind}. Choose another in Contacts.`);
    }
    return saved;
  }
  function resolve(profile, kind) {
    const saved = account(profile, kind);
    if (!saved) return profile;
    if (kind === 'chat') return {...profile, provider: saved.provider, baseUrl: saved.baseUrl, model: profile.model || saved.model};
    return {...profile, voiceProvider: saved.voiceProvider, voiceBaseUrl: saved.baseUrl,
      voiceModel: profile.voiceModel || saved.voiceModel, voiceAsrModel: profile.voiceAsrModel || saved.voiceAsrModel,
      voiceFormat: saved.voiceFormat || 'mp3'};
  }
  function key(kind, id) {
    const profile = window.IFContactsStore?.get(id);
    return account(profile, kind)?.key ?? window.IFCredentials.get(kind, id);
  }
  function migrate(contact) {
    const store = window.IFContactsStore;
    const warnings = [];
    for (const original of contact ? [contact] : store.list()) {
      const profile = {...original};
      let changed = false;
      for (const kind of ['chat', 'voice']) {
        const field = kind === 'chat' ? 'chatConnectionId' : 'voiceConnectionId';
        if (profile[field]) continue;
        const legacyKey = window.IFCredentials.get(kind, profile.id);
        const baseUrl = (kind === 'chat' ? profile.baseUrl : profile.voiceBaseUrl)?.trim().replace(/\/+$/, '');
        if (!legacyKey || !baseUrl || (kind === 'chat' ? !profile.model : !profile.voiceProvider)) continue;
        try {
          const matches = presets().list().filter(item => {
            if (item.baseUrl !== baseUrl || window.IFCredentials.get('model', item.id) !== legacyKey) return false;
            return kind === 'chat' ? item.chatEnabled !== false && item.provider === profile.provider
              : (!item.voiceProvider || item.voiceProvider === profile.voiceProvider);
          });
          const existing = matches[0];
          const defaultName = `${profile.name.slice(0, 54)} · API`;
          const connection = existing || {name: defaultName, provider: profile.provider || 'compatible',
            baseUrl, model: kind === 'chat' ? profile.model : '', chatEnabled: kind === 'chat'};
          const named = {...connection, name: connection.name || defaultName};
          const updated = kind === 'voice' ? {...named, voiceProvider: profile.voiceProvider,
            voiceModel: connection.voiceModel || profile.voiceModel, voiceAsrModel: connection.voiceAsrModel || profile.voiceAsrModel} : named;
          const saved = presets().saveConnection(updated, legacyKey);
          profile[field] = saved.id;
          changed = true;
        } catch { warnings.push(`${profile.name}: existing ${kind} settings kept; could not add the shared connection.`); }
      }
      if (changed) {
        store.save(profile);
        if (store.notice()) warnings.push(`${profile.name}: shared selection could not be saved. Existing credentials are kept.`);
      }
    }
    return warnings.join(' ');
  }
  window.IFConnections = {resolve, key, migrate};
})();
