/* Safe, small templates for the Contacts notebook. */
(() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const glyph = name => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${{
    plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="m14 5-7 7 7 7"/>',
    tune: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="currentColor"/><circle cx="16" cy="17" r="3" fill="currentColor"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/>',
    message: '<path d="M4 4h16v13H9l-5 4z"/>', search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>'
  }[name]}</svg>`;
  const button = (action, label, icon, extra = '') => `<button type="button" class="contacts-icon-button" data-contact-action="${action}" aria-label="${label}" ${extra}>${glyph(icon)}</button>`;
  function avatar(contact, className = '') {
    return `<span class="contacts-avatar ${className}" aria-hidden="true">${contact.avatar ? `<img src="${escape(contact.avatar)}" alt="">` : contact.name ? escape(Array.from(contact.name)[0]) : glyph('person')}</span>`;
  }
  function list(contacts) {
    return `<section class="contacts-shell"><header class="contacts-heading"><div><p class="contacts-kicker">YOUR LITTLE CIRCLE</p><h2>Contacts<span>.</span></h2></div><div class="contacts-tools">${button('global', 'Global prompt', 'tune')}${button('new', 'New contact', 'plus')}</div></header>
      <div class="contacts-scroll"><p class="contacts-intro">A familiar name.<br><i>A world of their own.</i></p>
      <label class="contacts-search">${glyph('search')}<input type="search" placeholder="Find someone" aria-label="Search your contacts"></label>
      ${window.IFConversationFiles.markup()}
      <div class="contacts-section-label"><span>YOUR CONTACTS</span><span>${String(contacts.length).padStart(2, '0')}</span></div>
      <div class="contacts-list">${contacts.map(contact => `<button type="button" class="contacts-row" data-contact-id="${contact.id}">${avatar(contact)}<span><strong>${escape(contact.name)}</strong><small>${escape(contact.caption || 'A little world, ready to begin.')}</small></span><b aria-hidden="true">›</b></button>`).join('')}</div>
      <div class="contacts-empty" ${contacts.length ? 'hidden' : ''}><span class="contacts-empty-art">${glyph('person')}</span><h3>Make room for someone.</h3><p>A name, a face, a little personality.<br>Their own conversation starts here.</p><button type="button" class="contacts-primary" data-contact-action="new">Create a contact ${glyph('plus')}</button></div>
      <p class="contacts-no-match" hidden>No contacts found.</p><p class="contacts-footnote">Contacts and conversations stay on this device.</p></div><p class="contacts-status" role="status"></p></section>`;
  }
  function detail(contact) {
    contact = window.IFConnections?.resolve(contact, 'chat') || contact;
    return `<section class="contacts-shell"><div class="contacts-toolbar">${button('list', 'Back to contacts', 'back')}<span>CONTACT CARD</span><button type="button" class="contacts-text-button" data-contact-action="edit">Edit</button></div><div class="contacts-scroll">
      <div class="contacts-profile">${avatar(contact, 'contacts-avatar-large')}<h2>${escape(contact.name)}</h2><p>${escape(contact.caption || 'A little world of their own.')}</p><button type="button" class="contacts-primary" data-contact-action="message">${glyph('message')} Message</button></div>
      <div class="contacts-paper"><span class="contacts-section-label">CONNECTION</span><dl><dt>Provider</dt><dd>${escape(contact.provider === 'compatible' ? 'Compatible API' : contact.provider)}</dd><dt>Model</dt><dd>${escape(contact.model || 'Not set')}</dd><dt>Status</dt><dd>${window.IFChatAPI.hasKey(contact.id) ? 'Key saved on this device' : 'API key needed'}</dd></dl></div>
      ${window.IFContactUsage.markup(contact.id)}
      <div class="contacts-paper"><span class="contacts-section-label">INSTRUCTIONS</span><p>Personality and assigned prompt books</p><button type="button" class="contacts-text-button" data-contact-action="preview">Preview instructions <span aria-hidden="true">↗</span></button></div>
      ${window.IFConversationFiles.markup(contact)}
      <button type="button" class="contacts-text-button contacts-delete" data-contact-action="delete">Delete profile</button>
      <p class="contacts-footnote">Only this contact’s history is used in their window.</p></div><p class="contacts-status" role="status"></p></section>`;
  }
  function field(label, name, value, placeholder = '', options = '') {
    return `<label class="contacts-field"><span>${label}</span><input name="${name}" value="${escape(value)}" placeholder="${placeholder}" ${options}></label>`;
  }
  function editor(contact) {
    return `<form class="contacts-shell contacts-form"><div class="contacts-toolbar"><button type="button" class="contacts-text-button" data-contact-action="cancel">Cancel</button><span>${contact.id ? 'EDIT CONTACT' : 'NEW CONTACT'}</span><button class="contacts-text-button" type="submit">Save</button></div><div class="contacts-scroll">
      <div class="contacts-avatar-editor"><label class="contacts-upload">${avatar(contact, 'contacts-avatar-large')}<span>Choose photo</span><input name="avatarFile" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose contact photo"></label></div>
      <section class="contacts-paper">${field('Name', 'name', contact.name, 'A name to remember', 'required maxlength="60" autocomplete="off"')}${field('About', 'caption', contact.caption, 'A little introduction', 'maxlength="180"')}</section>
      <details class="contacts-paper" open><summary>Contacts prompt <span>01</span></summary><label class="contacts-switch"><span>Use existing global prompt</span><input name="useGlobal" type="checkbox" ${contact.useGlobal !== false ? 'checked' : ''}></label><label class="contacts-field"><span>Personal instructions · optional</span><textarea name="prompt" rows="7" maxlength="20000" placeholder="Write directly here, select presets below, or leave everything empty…">${escape(contact.prompt || '')}</textarea></label><p class="contacts-footnote">Your text stays here. World and Character presets below add to it without replacing it.</p></details>
      ${window.IFWorldbooks?.selectionMarkup(contact, escape) || ''}
      <details class="contacts-paper"><summary>Mind connection <span>02</span></summary>${window.IFModelPresets.markup(escape, contact.chatConnectionId || contact.apiPreset || '')}<div data-manual-connection hidden><label class="contacts-field"><span>API type</span><select name="provider"><option value="compatible" ${contact.provider === 'compatible' ? 'selected' : ''}>Compatible API</option><option value="anthropic" ${contact.provider === 'anthropic' ? 'selected' : ''}>Anthropic</option><option value="gemini" ${contact.provider === 'gemini' ? 'selected' : ''}>Gemini</option></select></label>
      ${field('Base URL', 'baseUrl', contact.baseUrl, 'https://api.example.com/v1', 'type="url" maxlength="500"')}${field('API Key · saved on this device', 'apiKey', '', 'Stored locally; excluded from exports', 'type="password" autocomplete="off"')}
      <button type="button" class="contacts-secondary" data-contact-action="models">Fetch models</button><label class="contacts-field" hidden data-model-results><span>Available models</span><select name="availableModel"></select></label><p class="contacts-model-status" role="status">Fetches the model directory from this URL using your key. You can also enter a Model ID manually.</p>
      <p class="contacts-footnote">Base URL: include /v1 for Anthropic or /v1beta for Gemini. Compatible APIs usually use /v1.</p><button type="button" class="contacts-secondary" data-contact-action="test">Check connection</button><p class="contacts-test-status" role="status">Sends one short test request using this key and model; a small API charge may apply. No conversation or personality is sent.</p></div>${field('Model ID', 'model', contact.model, 'Enter a model ID', 'maxlength="150"')}</details>
      <details class="contacts-paper"><summary>Voice API <span>03</span></summary>${window.IFModelPresets.markup(escape, contact.voiceConnectionId || '', 'voice')}<div hidden>
      <label class="contacts-field"><span>Voice provider</span><select name="voiceProvider"><option value="">Not configured</option><option value="compatible" ${contact.voiceProvider === 'compatible' ? 'selected' : ''}>Compatible audio</option><option value="elevenlabs" ${contact.voiceProvider === 'elevenlabs' ? 'selected' : ''}>ElevenLabs</option><option value="deepseek" ${contact.voiceProvider === 'deepseek' ? 'selected' : ''}>DeepSeek</option></select></label>
      ${field('Voice Base URL', 'voiceBaseUrl', contact.voiceBaseUrl || '', 'https://api.elevenlabs.io/v1', 'type="url" maxlength="500"')}
      </div>${field('Voice ID', 'voiceId', contact.voiceId || '', 'Voice ID supported by your selected platform', 'maxlength="150"')}
      ${field('Speech model · leave empty for connection default', 'voiceModel', contact.voiceModel || '', 'Optional model override', 'maxlength="150"')}
      ${field('Transcription model · leave empty for connection default', 'voiceAsrModel', contact.voiceAsrModel || '', 'Optional model override', 'maxlength="150"')}
      <div hidden>${field('Voice API Key · saved on this device', 'voiceApiKey', '', 'Separate from the chat API key', 'type="password" autocomplete="off"')}</div>
      <p class="contacts-footnote">Choose a shared connection from Settings, then this companion’s voice and model IDs. DeepSeek uses /v1, tide or stella; its speech APIs do not take model IDs. Recording transcription and reply playback send audio or text to this provider and may incur charges. Live calls are not connected in this version.</p></details>
      ${window.IFProfileTools.markup(contact)}<p class="contacts-footnote">Your edits stay here until you save or cancel.</p></div><p class="contacts-status" role="status"></p></form>`;
  }
  function global(prompt) {
    return `<form class="contacts-shell contacts-global"><div class="contacts-toolbar"><button type="button" class="contacts-text-button" data-contact-action="cancel">Cancel</button><span>GLOBAL PROMPT</span><button type="submit" class="contacts-text-button">Save</button></div><div class="contacts-scroll"><div class="contacts-editor-title"><p class="contacts-kicker">A COMMON THREAD</p><h2>In your words.</h2><p>The things you want your contacts to know.<br>Each contact can choose to use this prompt.</p></div><label class="contacts-field"><span>Global prompt</span><textarea name="globalPrompt" rows="12" maxlength="20000" placeholder="Write your shared instructions here…">${escape(prompt)}</textarea></label><p class="contacts-footnote">Shared instructions. Separate conversations.<br>Changes apply to future messages.</p></div><p class="contacts-status" role="status"></p></form>`;
  }
  function preview(contact, global) {
    if (window.IFWorldbookRuntime) {
      const result = window.IFWorldbookRuntime.build(contact, window.IFContactsStore.thread(contact.id), {record:false});
      return `<section class="contacts-shell"><div class="contacts-toolbar">${button('detail', 'Back to contact', 'back')}<span>INSTRUCTION PREVIEW</span><span></span></div><div class="contacts-scroll"><div class="contacts-editor-title"><h2>What they’ll read.</h2><p>${escape(contact.name)} · Current instructions in order</p></div><section class="contacts-paper"><pre>${escape(result.text || 'No prompt text yet.')}</pre></section>${result.entries.map(entry => `<p class="contacts-footnote">${escape(entry.title)} · ${escape(entry.state)}</p>`).join('')}<p class="contacts-footnote">Based on the current conversation. No request is sent and latest-use records are unchanged.</p></div></section>`;
    }
    return `<section class="contacts-shell"><div class="contacts-toolbar">${button('detail', 'Back to contact', 'back')}<span>INSTRUCTION PREVIEW</span><span></span></div><div class="contacts-scroll"><div class="contacts-editor-title"><h2>What they’ll read.</h2><p>${escape(contact.name)} · Instructions in order</p></div>${contact.useGlobal ? `<section class="contacts-paper"><span class="contacts-section-label">01 · GLOBAL PROMPT</span><pre>${escape(global || 'No global prompt yet.')}</pre></section>` : ''}<section class="contacts-paper"><span class="contacts-section-label">${contact.useGlobal ? '02' : '01'} · CONTACT PROMPT</span><pre>${escape(contact.prompt || 'No contact prompt yet.')}</pre></section><p class="contacts-footnote">Only this contact’s messages would follow.<br>Nothing is sent in this preview.</p></div></section>`;
  }
  window.IFContactsView = { list, detail, editor, global, preview, avatar, escape };
})();
