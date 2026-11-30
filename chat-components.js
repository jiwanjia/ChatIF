/* Self-contained chat widgets use Files, with no host API exposed to their scripts. */
(() => {
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
  function documentHtml(html) {
    html = html.replace(/<meta\b[^>]*\bname\s*=\s*["']?viewport\b[^>]*>/gi, '');
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>html{color-scheme:light dark}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}body{font:14px/1.5 system-ui;margin:0;display:flow-root;overflow-wrap:anywhere}*{box-sizing:border-box;max-width:100%}</style></head><body>${html}</body></html>`;
  }
  async function create(args, turn) {
    if (turn.files.length >= 8) throw Error('Use up to eight attachments per reply.');
    if (turn.signal?.aborted) throw Error('Stopped.');
    const name = args.name.replace(/[\\/]/g, '-').replace(/\.html?$/i, '') + '.html';
    const file = await window.IFFileStore.add(new File([args.html], name, {type:'text/html'}), {
      conversationId:turn.conversationId, chatName:turn.chatName, senderId:turn.profile.id,
      senderName:turn.profile.name, at:new Date().toISOString()
    });
    if (turn.signal?.aborted) throw Error('Stopped. The HTML file is kept in Files.');
    turn.files.push(window.IFFileStore.snapshot(file));
    return {state:'component_saved', file_id:file.id, name:file.name, message:'Saved in Files and attached for preview.'};
  }
  function mount(container, html, onClose) {
    const source = documentHtml(html);
    if (window.IFAndroidWuxiang?.openComponent) {
      const session = crypto.randomUUID();
      const bridge = window.IFWorldbookInterface;
      const previous = {nativeRequest:bridge.nativeRequest, nativeClosed:bridge.nativeClosed, nativeExport:bridge.nativeExport};
      let active = true;
      const close = () => {
        if (!active) return;
        active = false;
        observer.disconnect();
        window.IFAndroidWuxiang.close(session);
        Object.assign(bridge, previous);
      };
      bridge.nativeRequest = () => {};
      bridge.nativeExport = () => {};
      bridge.nativeClosed = key => {
        if (key !== session) return;
        close();
        onClose?.();
      };
      const observer = new MutationObserver(() => { if (!container.isConnected) close(); });
      observer.observe(document.body, {childList:true, subtree:true});
      container.textContent = 'Preview is open.';
      window.IFAndroidWuxiang.openComponent(session, source);
      return;
    }
    if (window.IFAndroidCredentials || window.IFAndroidFiles) {
      container.textContent = 'This APK needs the isolated preview adapter. Your HTML is saved in Files; browser preview is available.';
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = 'HTML component preview';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.setAttribute('allow', "camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'");
    frame.srcdoc = source;
    container.replaceChildren(frame);
  }
  function inlineSource(html, key, native) {
    const report = function(key, native) {
      let queued = false;
      let lastHeight = -1;
      const measure = () => {
        queued = false;
        const body = document.body;
        if (!body || innerWidth < 2) return;
        const style = getComputedStyle(body);
        let bottom = body.getBoundingClientRect().bottom + (parseFloat(style.marginBottom) || 0);
        for (const child of body.children) {
          if (['SCRIPT','STYLE'].includes(child.tagName) || getComputedStyle(child).position === 'fixed') continue;
          bottom = Math.max(bottom, child.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(child).marginBottom) || 0));
        }
        const height = Math.max(1, Math.min(32000, Math.ceil(bottom)));
        if (height === lastHeight) return;
        lastHeight = height;
        if (native) console.log('IF_HEIGHT:' + height);
        else parent.postMessage({kind:'if-html-size',key,height},'*');
      };
      const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(measure); } };
      new ResizeObserver(schedule).observe(document.body);
      new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
      addEventListener('load',schedule);
      addEventListener('resize',schedule);
      document.fonts?.ready.then(schedule);
      schedule();
    };
    return documentHtml(html) + '<script>(' + report.toString() + ')(' + JSON.stringify(key) + ',' + native + ')<\/script>';
  }
  function inlineMarkup(html) {
    const native = Boolean(window.IFAndroidFiles || window.IFAndroidCredentials);
    const key = crypto.randomUUID();
    const sourceHtml = native && !window.IFAndroidInline ? documentHtml(html) : inlineSource(html,key,!!window.IFAndroidInline);
    const escape = window.IFMessagesView.escapeText;
    if (window.IFAndroidInline) return `<div class="chat-inline-component chat-inline-native" data-native-html="${escape(sourceHtml)}" data-html-size="${key}" role="group" aria-label="Interactive HTML message"></div>`;
    const source = escape(sourceHtml);
    return `<div class="chat-inline-component"><iframe class="chat-inline-html" data-html-size="${key}" title="HTML message" sandbox="${native ? '' : 'allow-scripts'}" referrerpolicy="no-referrer" allow="camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'" srcdoc="${source}"></iframe></div>`;
  }
  function bindInline(container) {
    window.IFInlineLayout?.bind(container);
    container.querySelectorAll('[data-open-inline-component]:not([data-component-bound])').forEach(button => {
      button.dataset.componentBound = '';
      button.addEventListener('click', () => {
      const dialog = document.createElement('section');
      dialog.className = 'file-preview-modal';
      dialog.setAttribute('role','dialog');
      dialog.setAttribute('aria-modal','true');
      dialog.setAttribute('aria-label','HTML preview');
      dialog.innerHTML = '<div class="file-preview-card"><button type="button" data-close-component>Close preview</button><div class="chat-component-preview"></div></div>';
      (container.closest('.app-panel') || container).append(dialog);
      const close = () => { dialog.remove(); if (button.isConnected) button.focus({preventScroll:true}); };
      dialog.querySelector('[data-close-component]').addEventListener('click',close);
      mount(dialog.querySelector('.chat-component-preview'),button.dataset.componentHtml,close);
      });
    });
  }
  window.addEventListener?.('message', event => {
    const data = event.data;
    if (data?.kind !== 'if-html-size' || typeof data.key !== 'string' || !Number.isFinite(data.height)) return;
    const frame = [...document.querySelectorAll('iframe.chat-inline-html')].find(item => item.contentWindow === event.source && item.dataset.htmlSize === data.key);
    if (frame) frame.style.height = `${Math.min(32000, Math.max(1, data.height))}px`;
  });
  async function showInlineFiles(root) {
    bindInline(root);
    await Promise.all([...root.querySelectorAll('[data-inline-html-file]')].map(async container => {
      try {
        const blob = await window.IFFileStore.blob(container.dataset.inlineHtmlFile);
        const html = await blob.text();
        if (container.isConnected) { container.innerHTML = inlineMarkup(html); bindInline(container); }
      } catch {
        if (container.isConnected) container.textContent = 'HTML unavailable on this device. Open the file to retry.';
      }
    }));
  }
  window.IFChatComponents = {create, mount, documentHtml, inlineSource, inlineMarkup, bindInline, showInlineFiles};
})();
