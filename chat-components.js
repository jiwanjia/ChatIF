/* Self-contained chat widgets use Files, with no host API exposed to their scripts. */
(() => {
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
  function documentHtml(html) {
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>html{color-scheme:light dark}body{font:14px/1.5 system-ui;margin:16px;overflow-wrap:anywhere}*{box-sizing:border-box;max-width:100%}</style></head><body>${html}</body></html>`;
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
  function mount(container, html) {
    const source = documentHtml(html);
    if (window.IFAndroidWuxiang?.openComponent) {
      // Reuse the existing isolated native WebView, but expose no Wuxiang dispatcher.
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
      bridge.nativeRequest = (key) => { if (key !== session) return; };
      bridge.nativeExport = (key) => { if (key !== session) return; };
      bridge.nativeClosed = key => { if (key === session) close(); };
      const observer = new MutationObserver(() => { if (!container.isConnected) close(); });
      observer.observe(document.body, {childList:true, subtree:true});
      container.textContent = 'Preview opened in the isolated view.';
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
  window.IFChatComponents = {create, mount, documentHtml};
})();
