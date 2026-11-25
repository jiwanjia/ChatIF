/* Music browsing and local playlists; playback remains alive outside this page. */
(() => {
  const esc = value => window.IFMessagesView.escapeText(value);
  const store = () => window.IFMusicStore;
  const player = () => window.IFMusicPlayer;
  let root, binding, request, results = [], listId = '', offset = 0, lyricIndex = -2;
  const viewKey = 'if.music.view.v1';
  function savedList() { try { return JSON.parse(localStorage.getItem(viewKey) || '{}').listId || ''; } catch { return ''; } }
  function saveList(id) { try { localStorage.setItem(viewKey, JSON.stringify({listId:id})); } catch {} }
  const playbackIcons = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.6 5.1c0-.9 1-1.4 1.7-1L20 11.1c.7.4.7 1.4 0 1.8L10.3 19.9c-.7.4-1.7-.1-1.7-1V5.1Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.6" y="4.4" width="4" height="15.2" rx="1.8"/><rect x="13.4" y="4.4" width="4" height="15.2" rx="1.8"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="6.5" width="11" height="11" rx="2.6"/></svg>'
  };
  function playbackLabel(state) { return state.loading ? 'Stop loading' : state.playing ? 'Pause' : 'Play'; }
  const modeLabels = {list:'List loop', one:'Repeat one', shuffle:'Shuffle'};
  function updatePlayMode() {
    if (!root) return;
    const mode = player().snapshot().mode || 'list';
    const summary = root.querySelector('.music-playmode summary small');
    if (summary) summary.textContent = modeLabels[mode];
    for (const input of root.querySelectorAll('[name=musicPlayMode]')) input.checked = input.value === mode;
  }
  function status(text) { if (root) root.querySelector('.music-page-status').textContent = text; }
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
  function refreshLists() {
    const select = root.querySelector('[name=musicPlaylist]');
    const lists = store().read().playlists;
    if (!lists.some(list => list.id === listId)) listId = lists[0]?.id || '';
    select.innerHTML = lists.map(list => `<option value="${esc(list.id)}">${esc(list.name)} · ${list.tracks.length}</option>`).join('') || '<option value="">Create a playlist first</option>';
    select.value = listId;
    saveList(listId);
    renderTracks('playlist',lists.find(list => list.id === listId)?.tracks || []);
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
    const provider = page.querySelector('[name=musicProvider]').value;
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
      status(`${results.length} results · ${provider === 'audius' ? 'Audius' : 'NetEase Cloud Music'}`);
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
        if (button.dataset.confirm !== 'yes') { button.dataset.confirm = 'yes'; button.textContent = 'Confirm delete?'; return; }
        store().destroy(listId); button.dataset.confirm = ''; button.textContent = 'Delete playlist';
        refreshLists(); status('Playlist deleted.');
      }
      if (button.hasAttribute('data-music-step')) player().step(Number(button.dataset.musicStep));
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
  function unmount() { request?.abort(); binding?.abort(); window.IFMusicConnections.unmount(); root = undefined; results = []; }
  function mount(container) {
    unmount(); root = container; binding = new AbortController();
    const signal = binding.signal;
    if (!listId) listId = savedList();
    try {
      root.innerHTML = `<section class="music-page"><header><small>KEEP A LITTLE SONG</small><h2>Music<span>.</span></h2></header><section class="music-now"><div class="music-now-disc cd-disc"><img alt="Current song cover" referrerpolicy="no-referrer" hidden><span class="cd-hole"></span></div><h3></h3><p class="music-now-artist"></p><div class="music-actions"><button type="button" data-music-step="-1" aria-label="Previous song">‹</button><button type="button" data-music-toggle aria-label="Play" title="Play">${playbackIcons.play}</button><button type="button" data-music-step="1" aria-label="Next song">›</button></div><input type="range" data-music-seek min="0" max="1" value="0" step="0.1" aria-label="Playback position"><p class="music-time"></p><p class="music-play-status" role="status"></p></section><section class="music-lyrics" aria-label="Song lyrics"></section>
      ${window.IFMusicConnections.markup()}<details class="music-connection music-playmode"><summary>Playback mode <small>List loop</small></summary><div class="music-playmode-list"><label><input type="radio" name="musicPlayMode" value="list" checked><span>List loop · play through, then start again</span></label><label><input type="radio" name="musicPlayMode" value="one"><span>Repeat one · keep this song going</span></label><label><input type="radio" name="musicPlayMode" value="shuffle"><span>Shuffle · pick another song at random</span></label></div></details><form class="music-search"><h3>Find a song</h3><label>Source<select name="musicProvider"><option value="netease">NetEase Cloud Music</option><option value="audius">Audius</option></select></label><label>Song or artist<input name="musicQuery" type="search" maxlength="200" required placeholder="What shall we listen to?"></label><button type="submit">Search</button></form><div data-music-results></div><button type="button" data-music-more hidden>More songs</button>
      <section class="music-library"><h3>Your playlists</h3><form class="music-create"><input name="playlistName" required maxlength="80" placeholder="Name a new playlist" aria-label="New playlist name"><button>Create</button></form><label>Playlist<select name="musicPlaylist"></select></label><div class="music-playlist-tools"><button type="button" data-music-rename aria-label="Rename playlist" title="Rename playlist"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 20l4.2-1L18.6 8.6a2.2 2.2 0 0 0-3.1-3.1L5.1 15.9 4 20z"/><path d="M13.7 6.3l3.1 3.1"/></svg></button><button type="button" data-music-delete aria-label="Delete playlist" title="Delete playlist"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.8 7.2h14.4"/><path d="M9.6 7.2V5.4c0-.8.6-1.4 1.4-1.4h2c.8 0 1.4.6 1.4 1.4v1.8"/><path d="M6.6 7.2l.8 11.1c.06.8.7 1.4 1.5 1.4h6.2c.8 0 1.44-.6 1.5-1.4l.8-11.1"/><path d="M10.2 11v5.4"/><path d="M13.8 11v5.4"/></svg></button><button type="button" data-music-export aria-label="Export playlist" title="Export JSON"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v9"/><path d="M8.6 9.8L12 13.2l3.4-3.4"/><path d="M5 15.6v2.2c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2v-2.2"/></svg></button><label class="music-import" title="Import JSON" aria-label="Import JSON"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 13.2V4.2"/><path d="M8.6 7.6L12 4.2l3.4 3.4"/><path d="M5 15.6v2.2c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2v-2.2"/></svg><input name="playlistImport" type="file" accept="application/json,.json"></label></div><form class="music-rename" hidden><input name="playlistRename" required maxlength="80" placeholder="New playlist name" aria-label="New playlist name"><button type="submit">Save</button><button type="button" data-music-rename-cancel>Cancel</button></form><div data-music-playlist></div><p>Playlists stay on this device. JSON contains song information, without keys or audio. Platform playlist synchronization is not included yet.</p></section><p class="music-page-status" role="status"></p></section>`;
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
      root.querySelector('[name=musicPlaylist]').addEventListener('change', event => { listId=event.target.value; refreshLists(); },{signal});
      root.querySelector('[data-music-seek]').addEventListener('input', event => player().seek(event.target.value),{signal});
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
    } catch (error) { root.innerHTML = `<p class="music-page-status" role="status">${esc(error.message)}</p>`; }
  }
  window.IFMusicApp = {mount, unmount};
})();
