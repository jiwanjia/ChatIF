/* Music browsing and local playlists; playback remains alive outside this page. */
(() => {
  const esc = value => window.IFMessagesView.escapeText(value);
  const store = () => window.IFMusicStore;
  const player = () => window.IFMusicPlayer;
  let root, binding, request, results = [], listId = '', offset = 0, lyricIndex = -2;
  let statusTimer;
  const viewKey = 'if.music.view.v1';
  function savedList() { try { return JSON.parse(localStorage.getItem(viewKey) || '{}').listId || ''; } catch { return ''; } }
  function saveList(id) { try { localStorage.setItem(viewKey, JSON.stringify({listId:id})); } catch {} }
  const playbackIcons = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.6 5.1c0-.9 1-1.4 1.7-1L20 11.1c.7.4.7 1.4 0 1.8L10.3 19.9c-.7.4-1.7-.1-1.7-1V5.1Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.6" y="4.4" width="4" height="15.2" rx="1.8"/><rect x="13.4" y="4.4" width="4" height="15.2" rx="1.8"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="6.5" width="11" height="11" rx="2.6"/></svg>'
  };
  function playbackLabel(state) { return state.loading ? 'Stop loading' : state.playing ? 'Pause' : 'Play'; }
  function updatePlayMode() {
    if (!root) return;
    const mode = player().snapshot().mode || 'list';
    for (const input of root.querySelectorAll('[name=musicPlayMode]')) input.checked = input.value === mode;
  }
  function status(text, duration = 0) {
    clearTimeout(statusTimer);
    if (!root) return;
    const notice = root.querySelector('.music-page-status');
    notice.textContent = text;
    if (duration) statusTimer = setTimeout(() => { notice.textContent = ''; },duration);
  }
  function time(seconds) { return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2,'0')}`; }
  function now() {
    if (!root) return;
    const state = player().snapshot();
    const box = root.querySelector('.music-now');
    box.classList.toggle('is-playing',state.playing);
    box.querySelector('h3').textContent = state.current?.title || 'A little music.';
    box.querySelector('.music-now-artist').textContent = state.current ? `${state.current.artist} · ${state.current.provider}` : 'Choose a song below.';
    const image = box.querySelector('img');
    const cover = state.current?.cover || '';
    if (image.getAttribute('src') !== cover) { image.hidden = !cover; if (cover) image.src = cover; else image.removeAttribute('src'); }
    const toggle = box.querySelector('[data-music-toggle]');
    const label = playbackLabel(state);
    toggle.innerHTML = playbackIcons[state.loading ? 'stop' : state.playing ? 'pause' : 'play'];
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.disabled = !state.current;
    box.querySelector('.music-play-status').textContent = state.message;
    updatePlayMode();
    const lyrics = root.querySelector('.music-lyrics');
    const source = state.lyrics.source ? ` · ${state.lyrics.source}` : '';
    lyrics.dataset.kind = state.lyrics.kind;
    lyrics.innerHTML = state.lyrics.kind === 'synced' ? `<small>Synced lyrics${esc(source)}</small>${state.lyrics.lines.map((line,index) => `<button type="button" data-lyric-line="${index}">${esc(line.text || '♪')}</button>`).join('')}`
      : state.lyrics.kind === 'plain' ? `<small>Plain lyrics · timing unavailable${esc(source)}</small><p>${esc(state.lyrics.text)}</p>`
      : `<p>${state.lyrics.kind === 'instrumental' ? 'Instrumental · no lyrics' : state.lyrics.notice || 'No lyrics available yet.'}</p>`;
    lyricIndex = -2;
    tick();
  }
  function tick() {
    if (!root) return;
    const state = player().snapshot();
    const seek = root.querySelector('[data-music-seek]');
    seek.max = String(Math.max(1,state.duration));
    seek.disabled = !state.current || state.loading;
    if (document.activeElement !== seek) seek.value = String(state.position);
    root.querySelector('.music-time').textContent = `${time(state.position)} / ${time(state.duration)}`;
    const index = window.IFMusicLyrics.indexAt(state.lyrics,state.position);
    for (const line of root.querySelectorAll('[data-lyric-line]')) line.classList.toggle('is-current',Number(line.dataset.lyricLine) === index);
    if (index !== lyricIndex) {
      const line = root.querySelector(`[data-lyric-line="${index}"]`);
      const lyrics = root.querySelector('.music-lyrics');
      if (line) lyrics.scrollTop += line.getBoundingClientRect().top - lyrics.getBoundingClientRect().top - lyrics.clientHeight / 2 + line.clientHeight / 2;
      lyricIndex = index;
    }
  }
  function renderExternal() {
    if (!root || !window.IFMusicExternal?.available()) return;
    const section = root.querySelector('.music-external');
    const own = player().snapshot();
    const ownActive = Boolean(own.current) && (own.playing || own.loading);
    const external = window.IFMusicExternal.state();
    section.hidden = !external.granted || ownActive || !external.available || !external.title;
    if (section.hidden) return;
    section.querySelector('.music-external-meta strong').textContent = external.title || '';
    section.querySelector('.music-external-meta small').textContent = [external.artist,external.album].filter(Boolean).join(' · ');
    const image = section.querySelector('.music-external-art img');
    const note = section.querySelector('.music-external-note');
    if (external.cover) { image.hidden = false; image.src = external.cover; note.hidden = true; }
    else { image.hidden = true; image.removeAttribute('src'); note.hidden = false; }
    const toggle = section.querySelector('[data-external-toggle]');
    toggle.innerHTML = playbackIcons[external.playing ? 'pause' : 'play'];
    toggle.setAttribute('aria-label', external.playing ? 'Pause' : 'Play');
    section.querySelector('[data-external-step="-1"]').disabled = external.canPrev === false;
    section.querySelector('[data-external-step="1"]').disabled = external.canNext === false;
    const seek = section.querySelector('[data-external-seek]');
    seek.max = String(Math.max(1, Math.round((Number(external.duration) || 0) / 1000)));
    if (document.activeElement !== seek) seek.value = String(Math.round(Number(external.position) || 0));
    section.querySelector('.music-external-status').textContent = external.playing ? 'Playing' : 'Paused';
  }
  function refreshLists() {
    const lists = store().read().playlists;
    if (!lists.some(list => list.id === listId)) listId = lists[0]?.id || '';
    const selected = lists.find(list => list.id === listId);
    root.querySelector('.music-playlists').innerHTML = window.IFMusicView.playlists(lists,listId);
    root.querySelector('.music-list-title').textContent = selected?.name || 'Your songs';
    root.querySelector('.music-list-count').textContent = selected ? `${selected.tracks.length} songs` : '';
    for (const button of root.querySelectorAll('.music-playlist-tools > button')) button.disabled = !selected;
    const deletion = root.querySelector('[data-music-delete]');
    deletion.dataset.confirm = '';
    deletion.setAttribute('aria-label','Delete playlist');
    deletion.title = 'Delete playlist';
    saveList(listId);
    renderTracks('playlist',selected?.tracks || []);
  }
  function renderTracks(kind, songs) {
    root.querySelector(`[data-music-${kind}]`).innerHTML = songs.map((song,index) => `<article class="music-track"><button type="button" data-music-play="${index}" data-track-kind="${kind}" ${song.playable ? '' : 'disabled'}><span class="music-track-art">${song.cover ? `<img src="${esc(song.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '♪'}</span><span><strong>${esc(song.title)}</strong><small>${esc(song.artist)} · ${song.provider}${song.playable ? '' : ' · unavailable'}</small></span></button><button type="button" data-music-${kind === 'playlist' ? 'remove' : 'add'}="${index}" aria-label="${kind === 'playlist' ? 'Remove song' : 'Add to playlist'}">${kind === 'playlist' ? '−' : '+'}</button></article>`).join('') || `<p class="music-empty">${kind === 'playlist' ? 'Your songs will stay here.' : 'Search for a song to begin.'}</p>`;
  }
  async function search(more = false) {
    request?.abort();
    const controller = new AbortController(); request = controller;
    const page = root;
    const query = page.querySelector('[name=musicQuery]').value.trim();
    if (!query) { status('Enter a song or artist.'); return; }
    const provider = page.querySelector('[name=musicProvider]:checked').value;
    if (!more) offset = 0;
    const button = page.querySelector('[data-music-more]');
    button.disabled = true;
    status('Searching…');
    try {
      const songs = await window.IFMusicProviders.search(provider,query,controller.signal,offset);
      if (controller.signal.aborted || root !== page) return;
      results = more ? results.concat(songs) : songs;
      offset += 20;
      renderTracks('results',results);
      button.hidden = songs.length < 20 || results.length >= 200;
      status(`${results.length} results · ${provider === 'audius' ? 'Audius' : 'NetEase Cloud Music'}`,3000);
    } catch (error) { if (!controller.signal.aborted && root === page) status(error.message); }
    finally { if (root === page && request === controller) button.disabled = false; }
  }
  function songsFor(kind) { return kind === 'results' ? results : store().read().playlists.find(list => list.id === listId)?.tracks || []; }
  function exportList() {
    const json = JSON.stringify(store().exportPlaylist(listId),null,2);
    if (window.IFAndroidFiles?.exportMusicPlaylist) { window.IFAndroidFiles.exportMusicPlaylist(json); return; }
    const url = URL.createObjectURL(new Blob([json],{type:'application/json'}));
    const link = document.createElement('a'); link.href = url; link.download = 'if-music-playlist.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  function click(event) {
    const button = event.target.closest('button');
    if (!button) return;
    try {
      if (button.hasAttribute('data-music-connections')) {
        const panel = root.querySelector('#music-connections-panel');
        panel.hidden = !panel.hidden;
        panel.querySelector('.music-connections').open = true;
        button.setAttribute('aria-expanded',String(!panel.hidden));
      }
      if (button.hasAttribute('data-music-create-toggle')) {
        const form = root.querySelector('.music-create');
        form.hidden = !form.hidden;
        button.setAttribute('aria-expanded',String(!form.hidden));
        if (!form.hidden) form.elements.playlistName.focus();
      }
      if (button.hasAttribute('data-music-list')) { listId = button.dataset.musicList; refreshLists(); }
      if (button.hasAttribute('data-music-toggle')) player().toggle();
      if (button.hasAttribute('data-music-rename')) {
        const form = root.querySelector('.music-rename');
        const list = store().read().playlists.find(list => list.id === listId);
        form.hidden = false;
        form.elements.playlistRename.value = list?.name || '';
        form.elements.playlistRename.focus();
      }
      if (button.hasAttribute('data-music-rename-cancel')) {
        const form = root.querySelector('.music-rename');
        form.hidden = true; form.reset();
      }
      if (button.hasAttribute('data-music-delete')) {
        if (button.dataset.confirm !== 'yes') {
          button.dataset.confirm = 'yes';
          button.setAttribute('aria-label','Confirm delete playlist');
          button.title = 'Confirm delete playlist';
          status('Delete this playlist? Tap Delete again to confirm.');
          return;
        }
        store().destroy(listId);
        refreshLists(); status('Playlist deleted.');
      }
      if (button.hasAttribute('data-music-step')) player().step(Number(button.dataset.musicStep));
      if (button.hasAttribute('data-external-toggle')) { window.IFMusicExternal?.control('toggle'); renderExternal(); }
      if (button.hasAttribute('data-external-step')) { window.IFMusicExternal?.control(Number(button.dataset.externalStep) > 0 ? 'next' : 'prev'); renderExternal(); }
      if (button.hasAttribute('data-music-more')) search(true);
      if (button.hasAttribute('data-music-play')) {
        const songs = songsFor(button.dataset.trackKind);
        player().select(songs[Number(button.dataset.musicPlay)],songs);
      }
      if (button.hasAttribute('data-music-add')) { store().add(listId,[results[Number(button.dataset.musicAdd)]]); refreshLists(); status('Added to your playlist.'); }
      if (button.hasAttribute('data-music-remove')) { store().remove(listId,songsFor('playlist')[Number(button.dataset.musicRemove)]); refreshLists(); status('Removed from this playlist.'); }
      if (button.hasAttribute('data-music-export')) exportList();
      if (button.hasAttribute('data-lyric-line')) player().seek(player().snapshot().lyrics.lines[Number(button.dataset.lyricLine)].time);
    } catch (error) { status(error.message); }
  }
  function unmount() { clearTimeout(statusTimer); window.IFMusicExternal?.unmountPrompt(); window.IFMusicExternal?.stop(); request?.abort(); binding?.abort(); window.IFMusicConnections.unmount(); root = undefined; results = []; }
  function mount(container) {
    unmount(); root = container; binding = new AbortController();
    const signal = binding.signal;
    if (!listId) listId = savedList();
    try {
      root.innerHTML = window.IFMusicView.page(playbackIcons.play);
      window.IFMusicConnections.bind(root);
      root.addEventListener('click',click,{signal});
      root.querySelector('.music-now img').addEventListener('error', event => { event.target.hidden = true; },{signal});
      root.querySelector('.music-search').addEventListener('submit', event => { event.preventDefault(); search(); },{signal});
      for (const input of root.querySelectorAll('[name=musicProvider],[name=musicQuery]')) input.addEventListener('input', () => { request?.abort(); offset=0; results=[]; root.querySelector('[data-music-more]').hidden=true; renderTracks('results',[]); },{signal});
      root.querySelector('.music-create').addEventListener('submit', event => {
        event.preventDefault();
        try { listId = store().create(event.target.elements.playlistName.value); event.target.reset(); refreshLists(); status('Playlist created.'); }
        catch (error) { status(error.message); }
      },{signal});
      root.querySelector('.music-playmode').addEventListener('change', event => {
        if (event.target.name === 'musicPlayMode') { player().setMode(event.target.value); updatePlayMode(); }
      },{signal});
      root.querySelector('.music-rename').addEventListener('submit', event => {
        event.preventDefault();
        try { store().rename(listId, event.target.elements.playlistRename.value); event.target.reset(); event.target.hidden = true; refreshLists(); status('Playlist renamed.'); }
        catch (error) { status(error.message); }
      },{signal});
      root.querySelector('[data-music-seek]').addEventListener('input', event => player().seek(event.target.value),{signal});
      root.querySelector('[data-external-seek]')?.addEventListener('change', event => { window.IFMusicExternal?.control('seek', event.target.value); renderExternal(); },{signal});
      root.querySelector('[name=playlistImport]').addEventListener('change', async event => {
        const file=event.target.files[0];
        if (!file) return;
        const page=root;
        try {
          if (file.size > 2 * 1024 * 1024) throw Error('Choose a playlist JSON under 2 MB.');
          const value=JSON.parse(await file.text());
          if (signal.aborted || root !== page) return;
          listId=store().importPlaylist(value); refreshLists(); status('Playlist imported.');
        } catch (error) { if (!signal.aborted) status(error.message); }
        finally { event.target.value=''; }
      },{signal});
      window.addEventListener('if-music-change',now,{signal});
      window.addEventListener('if-music-time',tick,{signal});
      refreshLists(); renderTracks('results',[]); now();
      window.IFMusicExternal?.start(renderExternal);
      window.IFMusicExternal?.mountPrompt(root);
    } catch (error) { root.innerHTML = `<p class="music-page-status" role="status">${esc(error.message)}</p>`; }
  }
  window.IFMusicApp = {mount, unmount};
})();
