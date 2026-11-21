/* Device-only counters, separate from contact profiles and messages. */
(() => {
  const fields = ['input', 'output', 'cache'];
  const warnings = new Map();
  const key = id => `if.usage.v1.${id}`;
  const count = value => Number.isSafeInteger(value) && value >= 0;
  function read(id) {
    const raw = localStorage.getItem(key(id));
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (saved.version !== 1 || !Number.isFinite(Date.parse(saved.since)) || !count(saved.requests)
        || fields.some(field => !saved[field] || !count(saved[field].reported)
          || saved[field].reported > saved.requests || !count(saved[field].tokens))) {
      throw Error('Invalid saved usage');
    }
    return saved;
  }
  function record(id, usage) {
    if (!id || !window.IFContactsStore?.get(id)) return;
    let saved;
    try {
      saved = read(id) || {version: 1, since: new Date().toISOString(), requests: 0,
        ...Object.fromEntries(fields.map(field => [field, {tokens: 0, reported: 0}]))};
    } catch {
      warnings.set(id, 'Saved usage cannot be read. It has been kept unchanged.');
      return;
    }
    saved.requests++;
    for (const field of fields) {
      if (!count(usage?.[field])) continue;
      saved[field].tokens += usage[field];
      saved[field].reported++;
    }
    try {
      if (!count(saved.requests) || fields.some(field => !count(saved[field].tokens))) throw Error('Counter limit');
      localStorage.setItem(key(id), JSON.stringify(saved));
      warnings.delete(id);
    } catch {
      warnings.set(id, 'This request’s usage could not be saved. Saved totals may be incomplete.');
    }
  }
  function markup(id) {
    let saved;
    try { saved = read(id); }
    catch { warnings.set(id, 'Saved usage cannot be read. It has been kept unchanged.'); }
    const labels = {input: 'Input tokens', output: 'Output tokens', cache: 'Cache hit tokens'};
    const rows = fields.map(field => {
      const item = saved?.[field];
      const value = item?.reported ? item.tokens.toLocaleString() + (item.reported < saved.requests ? ' (reported)' : '') : 'Unavailable';
      return `<dt>${labels[field]}</dt><dd>${value}</dd>`;
    }).join('');
    const since = saved ? `Tracked since ${new Date(saved.since).toLocaleDateString()}.` : 'Starts with the next API request.';
    return `<section class="contacts-paper contacts-usage"><span class="contacts-section-label">USAGE · ON THIS DEVICE</span><dl>${rows}</dl>
      <p class="contacts-footnote">${since} Lifetime totals. Cache hits are included in input tokens. Only API-reported counts; unavailable fields are not estimated.</p>
      ${warnings.has(id) ? `<p class="contacts-footnote" role="status">${warnings.get(id)}</p>` : ''}</section>`;
  }
  window.IFContactUsage = {record, markup};
})();
