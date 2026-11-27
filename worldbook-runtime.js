/* Stable instructions first, activated world entries next; dynamic notes are appended by chat. */
(() => {
  const latest = new Map();
  function matches(key, text, entry) {
    if (!key) return false;
    if (!entry.caseSensitive) { key = key.toLocaleLowerCase(); text = text.toLocaleLowerCase(); }
    if (!entry.wholeWords) return text.includes(key);
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}\\p{N}_])${escaped}($|[^\\p{L}\\p{N}_])`, 'u').test(text);
  }
  function content(entry, profile) {
    return entry.content.replaceAll('{{char}}', profile.name).replaceAll('{{user}}', window.IFOurProfiles?.get('yueyue').name || 'You');
  }
  function build(profile, history, {record = true} = {}) {
    const fixed = [window.IFContactsStore.combined(profile)];
    const dynamic = [];
    const report = [];
    const candidates = [];
    for (const book of window.IFWorldbooks.list()) {
      const applies = book.scope === 'global' || book.contactIds.includes(profile.id) || profile.lorebookIds?.includes(book.id);
      if (!applies) continue;
      for (const entry of book.entries) candidates.push({book, entry});
    }
    candidates.sort((a,b) => Number(a.entry.order) - Number(b.entry.order) || a.book.id.localeCompare(b.book.id) || a.entry.id.localeCompare(b.entry.id));
    for (const {book, entry} of candidates) {
      let reason = !book.enabled || !entry.enabled ? 'Disabled' : entry.issues?.length ? 'Unsupported rules' : '';
      if (!reason && entry.mode === 'keywords') {
        const depth = Math.max(0, Math.min(1000, Number(entry.scanDepth ?? 2)));
        const text = depth ? history.slice(-depth).map(item => item.text || '').join('\n') : '';
        const primary = entry.keys.some(key => matches(key, text, entry));
        const secondary = entry.secondary || [];
        const hits = secondary.map(key => matches(key, text, entry));
        const logic = Number(entry.logic || 0);
        const allowed = !secondary.length || (logic === 0 ? hits.some(Boolean) : logic === 1 ? !hits.every(Boolean) : logic === 2 ? !hits.some(Boolean) : hits.every(Boolean));
        if (!primary || !allowed) reason = 'No keyword match';
      }
      if (!reason && !entry.content.trim()) reason = 'Empty entry';
      report.push({bookId:book.id, entryId:entry.id, title:entry.title, state:reason || 'Included'});
      if (!reason) (entry.mode === 'always' ? fixed : dynamic).push(content(entry, profile));
    }
    const result = {text:[...fixed,...dynamic].filter(Boolean).join('\n\n'), entries:report};
    if (record) latest.set(profile.id, {at:new Date().toISOString(), entries:report, status:'Prepared'});
    return result;
  }
  function sent(profileId) {
    const report = latest.get(profileId);
    if (report) report.status = 'Sent';
  }
  window.IFWorldbookRuntime = {build, sent, latest:id => latest.get(id) || null};
})();
