/* Interface files are independent of prompt-library exports and use a narrow data contract. */
(() => {
  const key = 'if.wuxiang.interface.v1';
  const esc = value => window.IFContactsView.escape(value ?? '');
  let saved = {name:'My interface',html:'',enabled:false}, staged, readFailure = '';
  let notify = () => {};
  try { const raw = localStorage.getItem(key); if (raw) {saved = JSON.parse(raw);if (saved.html || saved.enabled) validate(saved);} }
  catch { saved = {name:'My interface',html:'',enabled:false}; readFailure = 'Saved interface could not be read. Its source is kept; reload before saving.'; }
  function validate(value) {
    if (!value || typeof value.name !== 'string' || !value.name.trim() || value.name.length > 120 || typeof value.html !== 'string'
      || !value.html.trim() || new TextEncoder().encode(value.html).length > 1048576) throw Error('Use a named, self-contained HTML interface under 1 MiB.');
    return {name:value.name,html:value.html,enabled:value.enabled === true};
  }
  function stage(text,filename) {
    const value = filename.toLowerCase().endsWith('.json') ? JSON.parse(text) : {name:filename.replace(/\.html?$/i,''),html:text};
    if (filename.toLowerCase().endsWith('.json') && value.format !== 'if-wuxiang-interface-v1') throw Error('This is not an IF interface file. Use Import settings for prompt books.');
    staged = validate(value);
  }
  function persist(value) {
    if (readFailure) throw Error(readFailure);
    try { localStorage.setItem(key,JSON.stringify(value)); }
    catch { throw Error('Interface was not saved. Its source is kept below; free storage and retry.'); }
    saved = value;
  }
  function capture(root) {
    const html = root?.querySelector('[name=interfaceHtml]');
    if (html) staged = {name:root.querySelector('[name=interfaceName]').value,html:html.value,enabled:false};
  }
  function markup(open) {
    const value = staged || saved;
    return `<section class="worldbook-interface-settings" ${open ? '' : 'hidden'}><h3>Your interface</h3><p>Import your own HTML, CSS and JavaScript for this app — not chat formatting.</p><label class="worldbook-upload">Import interface<input type="file" name="interfaceFile" accept=".html,.htm,.json,text/html,application/json" aria-label="Import custom interface"></label>
      <p class="worldbook-warning">Use trusted interfaces. Enabling one lets its scripts read and edit your prompt library and see companion names / avatars. No API keys, chat history or device tools are provided. Bundle styles, scripts and images inside the file; external dependencies are not loaded.</p>
      <label class="contacts-field"><span>Interface name</span><input name="interfaceName" value="${esc(value.name)}" maxlength="120"></label><label class="contacts-field"><span>HTML / CSS / JavaScript</span><textarea name="interfaceHtml" rows="8" spellcheck="false">${esc(value.html)}</textarea></label>
      <div class="worldbook-actions"><button type="button" data-interface-action="use">Use interface</button><button type="button" data-interface-action="export">Export interface</button><button type="button" data-interface-action="starter">Get starter</button><button type="button" data-interface-action="default">Default interface</button></div><p class="contacts-footnote">IFWuxiang API v1 · IF settings data and interface files are separate. Use your own or appropriately authorized work.</p><p role="status">${esc(readFailure)}</p></section>`;
  }
  function download(text,filename,type) {
    if (type === 'application/json' && filename.includes('interface') && window.IFAndroidFiles?.exportWuxiangInterface) {
      window.IFAndroidFiles.exportWuxiangInterface(text); return;
    }
    if (type === 'application/json' && !filename.includes('interface') && window.IFAndroidFiles?.exportPromptBooks) {
      window.IFAndroidFiles.exportPromptBooks(text); return;
    }
    const url = URL.createObjectURL(new Blob([text],{type}));
    const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  function exportFile(value) {
    const clean = validate(value);
    download(JSON.stringify({format:'if-wuxiang-interface-v1',name:clean.name,html:clean.html},null,2),'if-wuxiang-interface.json','application/json');
  }
  function action(name,root) {
    capture(root);
    if (name === 'use') { persist({...validate(staged || saved),enabled:true}); notify('Interface saved and enabled.'); return true; }
    if (name === 'default') {
      saved = {...saved,enabled:false};
      try { persist(saved); notify('Default interface restored. Your custom source is kept.'); }
      catch (error) { notify(error.message + ' Default restored for this session.'); }
      return true;
    }
    if (name === 'export') { exportFile(staged || saved); notify('Interface download requested.'); }
    if (name === 'starter') {
      fetch('examples/wuxiang-interface.html').then(response => {if (!response.ok) throw Error('Starter could not be read.');return response.text();})
        .then(html => {exportFile({name:'Wuxiang studio',html});notify('Starter download requested. Import it here to try.');}).catch(error => notify(error.message));
    }
    return false;
  }
  function mount(root,status,onChange,exportSettings) {
    notify = status;
    const container = root.querySelector('.worldbook-custom-frame');
    if (!container) return;
    const store = window.IFWorldbooks;
    const dispatch = (method,data) => {
      if (method === 'read') return {version:1,books:store.list(),legacy:store.legacy().filter(book => book.id !== 'legacy-global'),companions:window.IFContactsStore.list().map(profile => ({id:profile.id,name:profile.name,avatar:profile.avatar?.startsWith('data:image/') ? profile.avatar : ''}))};
      if (method === 'saveBook') { const book = store.save(data); onChange(book.id); return book; }
      if (method === 'saveLegacy') {
        if (typeof data?.id !== 'string' || typeof data.text !== 'string' || data.text.length > 20000) throw Error('Invalid existing prompt.');
        store.saveLegacy(data.id,data.text); onChange(data.id); return true;
      }
      if (method === 'importSettings') return store.importBooks(window.IFWorldbookImport.parse(data.value,String(data.filename || 'Imported JSON').slice(0,120)));
      if (method === 'exportSettings') return exportSettings();
      throw Error('This interface method is not available.');
    };
    window.IFWorldbookInterfaceFrame.mount(container,saved.html,dispatch,status,() => {
      action('default',root); root.dispatchEvent(new Event('wuxiang-default'));
    });
  }
  window.IFWorldbookInterface = {validate,stage,capture,markup,action,mount,download,
    active:() => saved.enabled && !!saved.html,unmount:() => window.IFWorldbookInterfaceFrame.unmount()};
})();
