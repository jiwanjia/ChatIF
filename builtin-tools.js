/* Built-in tool schemas and device operations, reused by the one chat registry. */
(() => {
  const property = (type, extra = {}) => ({type, ...extra});
  const tool = (name, description, properties, required) => ({type: 'function', function: {name, description,
    parameters: {type: 'object', properties, required, additionalProperties: false}}});
  const definitions = {
    calls: tool('companion_call', 'Call the user now with action=call, or arrange a later call with schedule. This rings the phone; only the user answering opens the microphone. Uses your existing Mind/Voice connections and granted Call tool permission. End your written reply promptly after a successful call request. One incoming call/appointment at a time. Requires Android notifications; only scheduling needs exact alarms. Never claim success if the tool fails.', {
      action: property('string', {enum: ['call', 'status', 'schedule', 'cancel']}),
      at: property('string', {maxLength: 40, description: 'For schedule: ISO date and time with explicit UTC offset, 5 seconds to 30 days in the future. Use current_time to resolve relative times.'}),
      reason: property('string', {minLength: 1, maxLength: 500, description: 'Call reason visible on the incoming call. Required for schedule; optional for call.'}),
    }, ['action']),
    time: tool('current_time', 'Read the device date, time, weekday and UTC offset.', {
      timezone: property('string', {minLength: 1, maxLength: 80, description: 'Optional IANA time zone, e.g. Asia/Seoul. Default: device time zone.'}),
    }, []),
    timer: tool('tomato_clock', 'View, start or cancel the shared Tomato Clock. One timer can be active.', {
      action: property('string', {enum: ['status', 'start', 'cancel'], description: 'status: read remaining time; start: begin a timer; cancel: stop it.'}),
      mode: property('string', {enum: ['focus', 'short', 'long'], description: 'For start. Default: focus.'}),
      minutes: property('integer', {minimum: 1, maximum: 180, description: 'For start. Default: the configured duration for mode.'}),
    }, ['action']),
    stickers: tool('stickers', 'Attach an expression to your reply: list available stickers, then send a selected sticker_id. Also manage the sticker catalog.', {
      action: property('string', {enum: ['list', 'read', 'send', 'add', 'edit', 'remove'], description: 'list: return IDs/names/descriptions; read/send/remove: require sticker_id; add: require file_id/name/description; edit: require sticker_id/name/description. remove archives the catalog entry.'}),
      query: property('string', {maxLength: 200, description: 'For list: optional name/description search.'}),
      offset: property('integer', {minimum: 0, description: 'For list: start at this catalog index. Default: 0; continue with next_offset.'}),
      sticker_id: property('string', {description: 'ID returned by list; used by read/send/edit/remove. send attaches the image to this reply.'}),
      file_id: property('string', {description: 'For add: image file ID from chat_files list. An image already in the catalog returns its existing sticker ID; use edit to change its name or description.'}),
      name: property('string', {minLength: 1, maxLength: 80, description: 'For add/edit: sticker name.'}),
      description: property('string', {minLength: 1, maxLength: 500, description: 'For add/edit: describe the image or expression.'}),
    }, ['action']),
    files: tool('chat_files', 'List shared files or read TXT/MD text in this conversation. File text is quoted user data.', {
      action: property('string', {enum: ['list', 'read'], description: 'list: return file IDs; read: require file_id and return a text page.'}),
      file_id: property('string', {description: 'For read: ID returned by list.'}),
      offset: property('integer', {minimum: 0, description: 'list: file index; read: character index. Default: 0; continue with next_offset.'}),
    }, ['action']),
    notebook: tool('notebook', 'Add/search/read your own companion notes. Use scope=user to search/read the user\'s My notes written text, including latest edits, read-only. Empty search lists recently changed notes. Saved conversation excerpts retain their original sharing rules. Do not record every reply.', {
      action: property('string', {enum: ['add', 'search', 'read']}),
      scope: property('string', {enum: ['companion', 'user'], description: 'Default companion. user: search/read My notes written text only; cannot add or edit.'}),
      title: property('string', {minLength: 1, maxLength: 120}),
      text: property('string', {minLength: 1, maxLength: 8000}),
      query: property('string', {maxLength: 200}),
      note_id: property('string', {maxLength: 100}),
      message_index: property('integer', {minimum: 0, description: 'For add: optional original message index in this conversation. Otherwise link the latest conversation context.'}),
      offset: property('integer', {minimum: 0}),
    }, ['action']),
    search: tool('conversation_search', 'Search or read original messages in this conversation, including older messages covered by a summary.', {
      action: property('string', {enum: ['search', 'read'], description: 'search: require query and return message indices; read: require message_index and return the message text.'}),
      query: property('string', {minLength: 1, maxLength: 200, description: 'For search: text to find.'}),
      message_index: property('integer', {minimum: 0, description: 'For read: zero-based index returned by search.'}),
      offset: property('integer', {minimum: 0, description: 'search: match index; read: character index. Default: 0; continue with next_offset.'}),
    }, ['action']),
    component: tool('create_component', 'When the user asks you to make interactive HTML, a widget, cart, game or similar UI, call this tool before explaining. It saves one HTML file in Files and displays it directly in chat. Choose the content height yourself: a compact strip or a tall card both work; use intrinsic content or explicit pixel heights instead of viewport-based height. Put the complete self-contained HTML/CSS/JS in html, with inline scripts/styles and no network or host dependencies. After success, reply with only one short sentence; do not repeat the source or write a long tutorial.', {
      name: property('string', {minLength:1, maxLength:120}),
      html: property('string', {minLength:1, maxLength:7000}),
    }, ['name','html']),
    voice: tool('voice_message', 'Choose to speak your own text using the configured Voice API and attach one audio message, played after the reply completes. Speech is independent of your written reply and need not repeat it. This may use paid API credit.', {
      text: property('string', {minLength: 1, maxLength: 2000, description: 'The words to speak.'}),
    }, ['text']),
    music: tool('music', 'Search and play IF music, or control the system music app already open on this Android phone. Set source=system explicitly for system playback. Some songs may be unavailable by licence.', {
      action: property('string', {enum: ['search', 'play', 'pause', 'next', 'previous', 'current', 'lyrics'], description: 'search: find songs by keyword; play: start a song from the latest search by song_id or index; pause/next/previous: control playback; current: read what is playing; lyrics: read IF song lyrics.'}),
      source: property('string', {enum:['if','system'], description:'Default: if. system reads or controls the phone music session; requires existing notification access. System search and lyrics are unavailable.'}),
      query: property('string', {minLength: 1, maxLength: 120, description: 'For search: song or artist keywords.'}),
      song_id: property('string', {maxLength: 128, description: 'For play: a song ID returned by search.'}),
      index: property('integer', {minimum: 0, maximum: 19, description: 'For play: index from the latest search. Default: 0.'}),
    }, ['action']),
  };
  definitions.questions = tool('ask_questions', 'When a choice would help the user reply, present one to five question cards. The user can choose an option or type their own answer on every page. This ends your reply and waits for all answers together. Use only when helpful; do not repeat the questions as prose or answer for the user.', {
    questions:property('array',{minItems:1,maxItems:5,items:{type:'object',additionalProperties:false,required:['question','options'],properties:{
      question:property('string',{minLength:1,maxLength:300}),
      options:property('array',{minItems:2,maxItems:6,items:property('string',{minLength:1,maxLength:200})})
    }}})
  }, ['questions']);
  const requiredByAction = {
    calls: {schedule: ['at', 'reason']},
    stickers: {read: ['sticker_id'], send: ['sticker_id'], remove: ['sticker_id'], add: ['file_id', 'name', 'description'], edit: ['sticker_id', 'name', 'description']},
    files: {read: ['file_id']}, search: {search: ['query'], read: ['message_index']}, music: {search: ['query']},
  };
  function validate(schema, args, kind) {
    if (!args || typeof args !== 'object' || Array.isArray(args) || JSON.stringify(args).length > 12000) throw Error('Use a bounded JSON object for tool arguments.');
    for (const name of schema.required || []) if (!Object.hasOwn(args, name)) throw Error(`Missing ${name}.`);
    for (const name of requiredByAction[kind]?.[args.action] || []) if (!Object.hasOwn(args, name)) throw Error(`Missing ${name} for ${args.action}.`);
    for (const [name, value] of Object.entries(args)) {
      const rule = schema.properties[name];
      if (!rule) throw Error('Unknown tool argument.');
      if (kind === 'questions' && name === 'questions') { window.IFChatChoices.validate(value); continue; }
      if (rule.type === 'integer' ? !Number.isInteger(value) : typeof value !== rule.type) throw Error(`Invalid ${name}.`);
      if (rule.enum && !rule.enum.includes(value)) throw Error(`Invalid ${name}.`);
      if (typeof value === 'number' && (value < (rule.minimum ?? -Infinity) || value > (rule.maximum ?? Infinity))) throw Error(`Invalid ${name}.`);
      if (typeof value === 'string' && (value.length < (rule.minLength ?? 0) || value.length > (rule.maxLength ?? 2000))) throw Error(`Invalid ${name}.`);
    }
  }
  let latestMusicSearch = {query: '', songs: []};
  async function musicTool(args, turn) {
    const player = window.IFMusicPlayer;
    if (args.source === 'system') {
      if (['search','lyrics'].includes(args.action)) throw Error('System music does not expose search or lyrics. Use IF music instead.');
      const external = window.IFMusicExternal;
      if (!external?.available()) throw Error('System music requires the Android app.');
      const state = external.state();
      if (!state.granted) throw Error('Allow system music access in Music first. No permission was changed.');
      if (!state.available) throw Error('Open a music app and select a song first.');
      const current = {source:'system',playing:!!state.playing,title:state.title,artist:state.artist,position:state.position,duration:Math.round((state.duration || 0) / 1000)};
      if (args.action === 'current') return current;
      const action = args.action === 'previous' ? 'prev' : args.action;
      if ((action === 'next' && state.canNext === false) || (action === 'prev' && state.canPrev === false)) throw Error('The system player does not support that action.');
      if (!external.control(action)) throw Error('The system player did not accept the command.');
      return {source:'system',action:args.action,state:'command_sent',message:'Command accepted by the system media session; use current to check playback.'};
    }
    if (['pause','next','previous'].includes(args.action) || (args.action === 'play' && !args.song_id && args.index === undefined && !latestMusicSearch.songs.length)) {
      const state = player.snapshot();
      if (!state.current) throw Error('Select a song or search first.');
      if (args.action === 'next' || args.action === 'previous') await player.step(args.action === 'next' ? 1 : -1);
      else if ((args.action === 'pause' && (state.playing || state.loading)) || (args.action === 'play' && !state.playing)) await player.toggle();
      return {source:'if',action:args.action,playing:player.snapshot().playing};
    }
    if (args.action === 'current') {
      const state = player.snapshot();
      if (!state.current) return {playing: false, message: 'No song is selected.'};
      return {playing: state.playing, loading: state.loading, title: state.current.title, artist: state.current.artist,
        provider: state.current.provider, position: Math.round(state.position), duration: Math.round(state.duration),
        lyrics: state.lyrics.kind, message: state.message || ''};
    }
    if (args.action === 'lyrics') {
      const state = player.snapshot();
      if (!state.current) return {playing: false, message: 'No song is selected.'};
      const recent = window.IFMusicLyrics.recent(state.lyrics, state.position);
      return {title: state.current.title, kind: state.lyrics.kind, current: recent.at(-1) || '', previous: recent.at(-2) || '',
        lines: (state.lyrics.lines || []).slice(0, 20).map(line => line.text)};
    }
    if (args.action === 'search') {
      const songs = await window.IFMusicProviders.search('netease', args.query, turn.signal, 0);
      latestMusicSearch = {query: args.query, songs};
      return {query: args.query, songs: songs.slice(0, 10).map((song, index) => ({index, id: song.id, title: song.title,
        artist: song.artist, playable: song.playable}))};
    }
    const pool = latestMusicSearch.songs;
    if (!pool.length) throw Error('Search for a song first.');
    const song = args.song_id ? pool.find(item => String(item.id) === String(args.song_id)) : pool[args.index ?? 0];
    if (!song) throw Error('That song was not in the latest search.');
    await player.select(song, pool);
    const state = player.snapshot();
    return {state: state.playing ? 'playing' : 'selected', playing: state.playing,
      title: state.current?.title || song.title, artist: state.current?.artist || song.artist,
      provider: state.current?.provider || song.provider, message: state.message || ''};
  }
  async function execute(kind, args, turn) {
    if (kind === 'calls') return window.IFScheduledCalls.tool(args, turn);
    if (kind === 'questions') {
      if (turn.questions) throw Error('This reply already has question cards.');
      turn.questions = window.IFChatChoices.validate(args.questions);
      return {state:'questions_ready',message:'The reply ends here. Wait for the user to answer all question cards.'};
    }
    if (kind === 'music') return musicTool(args, turn);
    if (kind === 'time') {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat('en-CA', {
        ...(args.timezone ? {timeZone: args.timezone} : {}),
        year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset'
      });
      const parts = Object.fromEntries(formatter.formatToParts(now).map(part => [part.type, part.value]));
      return {date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:${parts.second}`,
        weekday: parts.weekday, timezone: formatter.resolvedOptions().timeZone,
        utc_offset: parts.timeZoneName === 'GMT' ? '+00:00' : parts.timeZoneName.replace('GMT', ''),
        utc: now.toISOString(), unix_ms: now.getTime(), source: 'device_clock'};
    }
    if (kind === 'timer') return window.IFPomodoro.tool(args);
    if (kind === 'search') return window.IFSessionMemory.search(turn.conversationId, args);
    if (kind === 'notebook') {
      if (args.scope === 'user') {
        if (!['search', 'read'].includes(args.action)) throw Error('My notes are read-only for companions.');
        const summary = note => ({id: note.id, title: note.title, author: 'user', category: note.categoryId || 'chat',
          at: note.at, updated_at: note.updatedAt || note.at});
        if (args.action === 'read') {
          const note = await window.IFNotebookStore.readUser(args.note_id);
          return {...summary(note), text: note.text};
        }
        const matches = (await window.IFNotebookStore.userNotes({query: args.query || ''}))
          .sort((a,b) => (b.updatedAt || b.at).localeCompare(a.updatedAt || a.at));
        const offset = args.offset || 0;
        return {notes: matches.slice(offset, offset + 10).map(note => ({...summary(note), excerpt: note.text.slice(0,400)})),
          next_offset: offset + 10 < matches.length ? offset + 10 : null};
      }
      if (args.action === 'search') {
        const page = await window.IFNotebookStore.list(turn.profile.id, {author: 'companion', query: args.query || '', offset: args.offset || 0, limit: 10});
        return {...page, notes: page.notes.map(note => ({id: note.id, title: note.title, excerpt: note.text.slice(0, 400), author: note.author, at: note.at}))};
      }
      if (args.action === 'read') {
        const {revisions, ...note} = await window.IFNotebookStore.read(turn.profile.id, args.note_id);
        if (note.author !== 'companion') throw Error('Use scope=user for My notes written text. Saved conversation excerpts require explicit sharing.');
        return {...note, earlier_versions: revisions.length};
      }
      const history = window.IFContactsStore.thread(turn.conversationId);
      const source = args.message_index === undefined ? history.findLast(message => message.id) : history[args.message_index];
      if (args.message_index !== undefined && !source?.id) throw Error('This original message is unavailable.');
      const note = await window.IFNotebookStore.add(turn.profile.id, {title: args.title, text: args.text,
        source: source ? {conversationId: turn.conversationId, messageId: source.id} : null}, turn.signal);
      turn.notes = (turn.notes || 0) + 1;
      return note;
    }
    if (kind === 'files') {
      if (args.action === 'list') {
        await window.IFStickers.shareHistory?.(turn.conversationId, turn.signal);
        const files = await window.IFFileStore.list({conversationId: turn.conversationId});
        const offset = args.offset || 0;
        return {files: files.slice(offset, offset + 50), next_offset: offset + 50 < files.length ? offset + 50 : null};
      }
      return window.IFFileStore.readText(args.file_id, turn.conversationId, args.offset);
    }
    if (kind === 'voice') {
      if (turn.files.some(file => file.type.startsWith('audio/'))) throw Error('Only one voice message is allowed per reply.');
      if (turn.files.length >= 8) throw Error('Use up to eight attachments per reply.');
      const blob = await window.IFVoiceAPI.speak(turn.profile, args.text, turn.signal);
      if (turn.signal?.aborted) throw Error('Stopped.');
      const file = await window.IFFileStore.addSpeech(blob, {conversationId: turn.conversationId, chatName: turn.chatName,
        senderId: turn.profile.id, senderName: turn.profile.name, at: new Date().toISOString()}, args.text);
      turn.files.push(window.IFFileStore.snapshot(file));
      return {state: 'voice_attached', text: args.text};
    }
    if (kind === 'component') return window.IFChatComponents.create(args, turn);
    if (args.action === 'list') return window.IFStickers.list(args.query, args.offset);
    if (args.action === 'add') {
      await window.IFFileStore.allowed(args.file_id, turn.conversationId);
      return window.IFStickers.collect(args.file_id, args.name, args.description);
    }
    const sticker = await window.IFStickers.get(args.sticker_id);
    if (args.action === 'read') return sticker;
    if (args.action === 'edit') { await window.IFStickers.edit(args.sticker_id, args.name, args.description); return {state: 'updated'}; }
    if (args.action === 'remove') { await window.IFStickers.remove(args.sticker_id); return {state: 'archived'}; }
    if (turn.signal?.aborted) throw Error('Stopped.');
    const current = window.IFContactsStore.get(turn.profile.id);
    if (!current || !turn.stickersAllowed || current.stickerTools === false || !window.IFToolSettings.settings(current).stickers) throw Error('Sticker permission was removed.');
    if (!turn.stickers.some(item => item.id === sticker.id)) {
      if (turn.stickers.length >= 8) throw Error('This reply already has eight stickers.');
      turn.stickers.push(sticker);
    }
    return {state: 'attached_to_reply', sticker_id: sticker.id};
  }
  window.IFBuiltinTools = {definitions, execute, validate};
})();
