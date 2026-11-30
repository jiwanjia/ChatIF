/* Music page and playlist cards; actions remain in music-app.js. */
(() => {
  const esc = value => window.IFMessagesView.escapeText(value);
  const deleteIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.8 7.2h14.4M9.6 7.2V5.4c0-.8.6-1.4 1.4-1.4h2c.8 0 1.4.6 1.4 1.4v1.8M6.6 7.2l.8 11.1c.06.8.7 1.4 1.5 1.4h6.2c.8 0 1.44-.6 1.5-1.4l.8-11.1M10.2 11v5.4M13.8 11v5.4"/></svg>';

  function choices(name, label, options) {
    return `<div class="music-option-row"><span>${label}</span><div class="music-segments" role="radiogroup" aria-label="${label}">${options.map(([value,text],index) =>
      `<label><input type="radio" name="${name}" value="${value}" ${index === 0 ? 'checked' : ''}><span>${text}</span></label>`).join('')}</div></div>`;
  }

  function playlists(lists, selected) {
    return lists.map(list => {
      const cover = list.tracks.find(song => song.cover)?.cover;
      const art = cover ? `<img src="${esc(cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span aria-hidden="true">♪</span>';
      return `<button type="button" class="music-playlist-card" data-music-list="${esc(list.id)}" aria-pressed="${list.id === selected}" title="${esc(list.name)}">
        <span class="music-playlist-cover">${art}</span><strong>${esc(list.name)}</strong><small>${list.tracks.length} songs</small></button>`;
    }).join('') || '<p class="music-empty">Create your first playlist.</p>';
  }

  function page(playIcon) {
    return `<section class="music-page">
      <header class="music-heading"><h2>Music<span>.</span></h2><div class="music-heading-actions"><button type="button" class="music-phone-access" data-music-phone-access aria-label="Control other music apps" title="Control other music apps" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M10 5h4M11 18.5h2M10.5 9v5l4-2.5z"/></svg></button><button type="button" data-music-connections aria-expanded="false" aria-controls="music-connections-panel">Connections</button></div></header>
      <div id="music-connections-panel" hidden>${window.IFMusicConnections.markup()}</div>
      <section class="music-now">
        <div class="music-now-disc cd-disc"><img alt="Current song cover" referrerpolicy="no-referrer" hidden><span class="cd-hole"></span></div>
        <h3></h3><p class="music-now-artist"></p>
        <div class="music-actions"><button type="button" data-music-step="-1" aria-label="Previous song">‹</button><button type="button" data-music-toggle aria-label="Play" title="Play">${playIcon}</button><button type="button" data-music-step="1" aria-label="Next song">›</button></div>
        <input type="range" data-music-seek min="0" max="1" value="0" step="0.1" aria-label="Playback position"><p class="music-time"></p><p class="music-play-status" role="status"></p>
      </section>
      <section class="music-external" hidden>
        <header class="music-external-heading"><h3>Playing on this phone</h3><small>From another music app</small></header>
        <div class="music-external-body">
          <span class="music-external-art"><img alt="" referrerpolicy="no-referrer" hidden><span class="music-external-note" aria-hidden="true">♪</span></span>
          <div class="music-external-meta"><strong></strong><small></small></div>
        </div>
        <div class="music-actions"><button type="button" data-external-step="-1" aria-label="Previous song">‹</button><button type="button" data-external-toggle aria-label="Play">${playIcon}</button><button type="button" data-external-step="1" aria-label="Next song">›</button></div>
        <input type="range" data-external-seek min="0" max="1" value="0" step="1" aria-label="Position in the other app"><p class="music-external-status" role="status"></p>
      </section>
      <section class="music-lyrics" aria-label="Song lyrics"></section>
      <div class="music-playmode">${choices('musicPlayMode','Playback',[['list','List loop'],['one','Repeat one'],['shuffle','Shuffle']])}</div>
      <form class="music-search">
        ${choices('musicProvider','Source',[['netease','NetEase'],['audius','Audius']])}
        <div class="music-query"><button type="submit" aria-label="Search" title="Search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5"/></svg></button><label><span class="music-sr-only">Song or artist</span><input name="musicQuery" type="search" maxlength="200" required placeholder="Search songs or artists"></label></div>
      </form>
      <div data-music-results></div><button type="button" data-music-more hidden>More songs</button>
      <section class="music-library">
        <div class="music-library-heading"><h3>Your playlists</h3><button type="button" data-music-create-toggle aria-label="New playlist" aria-expanded="false">＋</button></div>
        <form class="music-create" hidden><input name="playlistName" required maxlength="80" placeholder="Name a new playlist" aria-label="New playlist name"><button>Create</button></form>
        <div class="music-playlists" aria-label="Your playlists"></div>
        <div class="music-playlist-tools" role="group" aria-label="Playlist actions">
          <button type="button" data-music-rename aria-label="Rename playlist" title="Rename playlist">${window.IFActionIcons.render('pencil')}</button>
          <button type="button" data-music-delete aria-label="Delete playlist" title="Delete playlist">${deleteIcon}</button>
          <button type="button" data-music-export aria-label="Export playlist" title="Export JSON">${window.IFActionIcons.render('export')}</button>
          <label class="music-import" title="Import JSON" aria-label="Import JSON">${window.IFActionIcons.render('import')}<input name="playlistImport" type="file" accept="application/json,.json" aria-label="Import playlist JSON"></label>
        </div>
        <form class="music-rename" hidden><input name="playlistRename" required maxlength="80" placeholder="New playlist name" aria-label="New playlist name"><button type="submit">Save</button><button type="button" data-music-rename-cancel>Cancel</button></form>
        <div class="music-list-heading"><h3 class="music-list-title"></h3><small class="music-list-count"></small></div>
        <div data-music-playlist></div>
        <p class="music-storage-note">Playlists stay on this device. JSON contains song information, without keys or audio. Platform playlist synchronization is not included yet.</p>
      </section>
      <p class="music-page-status" role="status"></p>
    </section>`;
  }
  window.IFMusicView = {page, playlists};
})();
