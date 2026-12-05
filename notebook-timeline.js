/* Local calendar navigation and compact private-note timelines. */
(() => {
  const esc = value => window.IFContactsView.escape(value);
  function dayKey(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  function weekStart(value = new Date()) {
    const date = new Date(value);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (date.getDay() + 6) % 7);
    return dayKey(date);
  }
  function moveWeek(start, direction) {
    const date = new Date(start + 'T12:00:00');
    date.setDate(date.getDate() + direction * 7);
    return dayKey(date);
  }
  function calendar(start, selectedDay, notes, compact = false) {
    const days = Array.from({length: 7}, (_, index) => {
      const date = new Date(start + 'T12:00:00');
      date.setDate(date.getDate() + index);
      const key = dayKey(date);
      const count = notes.filter(note => dayKey(note.at) === key).length;
      return `<button type="button" data-note-day="${key}" aria-pressed="${selectedDay === key}" aria-label="${key}${count ? ` · ${count} notes` : ''}"><small>${date.toLocaleDateString('en-US', {weekday: 'short'})}</small><span>${date.getDate()}</span><i ${count ? '' : 'hidden'}></i></button>`;
    }).join('');
    const first = new Date(start + 'T12:00:00');
    const last = new Date(first);
    last.setDate(last.getDate() + 6);
    const month = `${first.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})} – ${last.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})} · ${last.getFullYear()}`;
    return `<div class="notes-calendar" aria-label="${month}">${compact ? '' : `<div class="notes-week-heading"><button type="button" data-notes-week="-1" aria-label="Previous week">‹</button><span>${month}</span><button type="button" data-notes-week="1" aria-label="Next week">›</button><button type="button" data-notes-all aria-pressed="${!selectedDay}">All</button></div>`}<div class="notes-week-days" aria-label="Week dates">${days}</div></div>`;
  }
  function weekControls(start, selectedDay) {
    const date = new Date((selectedDay || start) + 'T12:00:00');
    if (!selectedDay) date.setDate(date.getDate() + 6);
    const month = date.toLocaleDateString('en-US', {month: 'short', year: 'numeric'});
    return `<div class="notes-week-inline"><button type="button" data-notes-week="-1" aria-label="Previous week">‹</button><button type="button" data-notes-all aria-label="${month} · Show all dates">${month}</button><button type="button" data-notes-week="1" aria-label="Next week">›</button></div>`;
  }
  function matches(notes, selectedDay) {
    return selectedDay ? notes.filter(note => dayKey(note.at) === selectedDay) : notes;
  }
  function markup(notes, card) {
    const today = new Date();
    let previous = dayKey(today);
    const todayLabel = today.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'});
    return `<div class="notes-timeline"><h3 class="notes-day-heading">${esc(todayLabel)}</h3><div class="notes-timeline-row notes-compose-row"><time>now</time><button type="button" data-notes-new aria-label="Write a new note"><svg viewBox="0 0 130 40" aria-hidden="true"><path d="m9 23 16-17c2-2 7 3 5 5L14 28l-7 2 2-7Zm13-14 6 6M7 31l7-3M36 27c10-12 15 12 25 0s15 12 25 0 15 12 25 0"/></svg></button></div>${notes.map(note => {
      const date = new Date(note.at);
      const key = dayKey(date);
      const heading = key === previous ? '' : `<h3 class="notes-day-heading">${esc(key ? date.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'}) : 'Date unknown')}</h3>`;
      previous = key;
      const time = key ? date.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', hour12: false}) : '—';
      return `${heading}<div class="notes-timeline-row"><time>${esc(time)}</time>${card(note)}</div>`;
    }).join('') || '<p class="contacts-footnote">No notes for this selection.</p>'}</div>`;
  }
  function background(note) {
    return note.backgroundFileId ? `<img class="notes-card-background" data-note-background="${esc(note.backgroundFileId)}" alt="">` : '';
  }
  async function backgrounds(host) {
    const urls = [];
    await Promise.all([...host.querySelectorAll('[data-note-background]')].map(async image => {
      try {
        const blob = await window.IFFileStore.blob(image.dataset.noteBackground);
        if (!image.isConnected) return;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        image.src = url;
      } catch { image.alt = 'Background unavailable'; }
    }));
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }
  async function appearance(host, note, refresh) {
    let uploaded;
    let currentName = '';
    if (note.backgroundFileId) {
      try { currentName = (await window.IFFileStore.get(note.backgroundFileId)).name; }
      catch { currentName = 'Background unavailable'; }
    }
    if (!host.isConnected) return;
    const dialog = window.IFCollectionDialog.open(host, 'Note background', `${background(note)}<p>${esc(currentName || 'Default card')}</p><label>Upload background<input type="file" name="background" accept="image/png,image/jpeg,image/webp,image/gif"></label><label>Text color<select name="backgroundInk"><option value="dark" ${note.backgroundInk !== 'light' ? 'selected' : ''}>Dark</option><option value="light" ${note.backgroundInk === 'light' ? 'selected' : ''}>Light</option></select></label><label><input type="checkbox" name="resetBackground">Use default card</label>`, 'Save background', async form => {
      let fileId = note.backgroundFileId || '';
      if (form.elements.resetBackground.checked) fileId = '';
      else if (form.elements.background.files[0]) {
        if (!uploaded) uploaded = await window.IFFileStore.add(form.elements.background.files[0]);
        fileId = uploaded.id;
      }
      await window.IFNotebookStore.appearance(note.id, fileId, form.elements.backgroundInk.value);
      await refresh();
    });
    dialog.querySelector('[name=background]').onchange = () => { uploaded = undefined; };
    const release = await backgrounds(dialog);
    if (dialog.isConnected) dialog.addEventListener('close', release, {once: true}); else release();
  }
  window.IFNotebookTimeline = {dayKey, weekStart, moveWeek, calendar, weekControls, matches, markup, background, backgrounds, appearance};
})();
