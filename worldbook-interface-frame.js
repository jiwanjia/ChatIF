/* Isolated custom-page transport. Only the Wuxiang request dispatcher crosses this boundary. */
(() => {
  let cleanup;
  function client() {
    let port, sequence = 0;
    const pending = new Map(), queued = [];
    function receive(result) {
      const item = pending.get(result.id);
      if (!item) return;
      pending.delete(result.id); clearTimeout(item.timer);
      result.error ? item.reject(Error(result.error)) : item.resolve(result.value);
    }
    function request(method,data) {
      return new Promise((resolve,reject) => {
        const id = ++sequence;
        const timer = setTimeout(() => {pending.delete(id);reject(Error('Wuxiang did not respond. Return to the default interface to retry.'));},10000);
        pending.set(id,{resolve,reject,timer});
        const value = {id,method,data};
        if (window.IFWuxiangPage) window.IFWuxiangPage.request(JSON.stringify(value));
        else if (port) port.postMessage(value);
        else queued.push(value);
      });
    }
    window.__ifWuxiangReply = receive;
    window.IFWuxiang = Object.freeze({
      read:() => request('read'), saveBook:book => request('saveBook',book),
      saveLegacy:(id,text) => request('saveLegacy',{id,text}),
      importSettings:(value,filename) => request('importSettings',{value,filename}),
      exportSettings:() => request('exportSettings')
    });
    if (window.IFWuxiangPage) return;
    addEventListener('message',event => {
      if (event.source !== parent || event.data?.type !== 'if-wuxiang-connect' || !event.ports[0] || port) return;
      port = event.ports[0]; port.onmessage = event => receive(event.data);
      queued.splice(0).forEach(value => port.postMessage(value));
    });
    parent.postMessage({type:'if-wuxiang-ready'},'*');
  }
  function documentHtml(html) {
    const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${policy}"><script>(${client.toString()})();<\/script></head><body>${html}</body></html>`;
  }
  function unmount() { cleanup?.(); cleanup = undefined; }
  function mount(container,html,dispatch,status,onDefault) {
    unmount();
    const session = crypto.randomUUID();
    let live = true;
    const reply = async request => {
      try {
        if (!request || !Number.isSafeInteger(request.id) || JSON.stringify(request).length > 2200000) throw Error('Invalid interface request.');
        return {id:request.id,value:await dispatch(request.method,request.data)};
      } catch (error) { return {id:request?.id,error:error.message}; }
    };
    if (window.IFAndroidWuxiang?.open) {
      window.IFWorldbookInterface.nativeRequest = async (key,json) => {
        if (!live || key !== session) return;
        try {
          const result = await reply(JSON.parse(json));
          if (live) window.IFAndroidWuxiang.reply(session,JSON.stringify(result));
        } catch { status('The interface sent an invalid request.'); }
      };
      window.IFWorldbookInterface.nativeClosed = key => { if (live && key === session) onDefault(); };
      window.IFWorldbookInterface.nativeExport = key => {
        if (live && key === session) Promise.resolve(dispatch('exportSettings')).then(json => {
          window.IFWorldbookInterface.download(json,'if-prompt-library.json','application/json');
        }).catch(error => status(error.message));
      };
      window.IFAndroidWuxiang.open(session,documentHtml(html));
      container.textContent = 'Custom interface is open. Use Default interface to return.';
      cleanup = () => {live = false;window.IFAndroidWuxiang.close(session);};
      return;
    }
    // Older APKs inject privileged Java objects into every frame. Never run custom HTML there.
    if (window.IFAndroidCredentials || window.IFAndroidFiles) {
      container.textContent = 'This APK does not include the isolated custom-interface view yet. Return to Default interface; browser source preview is available.';
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = 'Custom Wuxiang interface'; frame.setAttribute('sandbox','allow-scripts allow-forms');
    frame.setAttribute('referrerpolicy','no-referrer');
    frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'");
    let port;
    const listener = event => {
      if (!live || event.source !== frame.contentWindow || event.data?.type !== 'if-wuxiang-ready' || port) return;
      const channel = new MessageChannel(); port = channel.port1;
      port.onmessage = async event => {const result = await reply(event.data);if (live) port.postMessage(result);};
      frame.contentWindow.postMessage({type:'if-wuxiang-connect'},'*',[channel.port2]);
    };
    window.addEventListener('message',listener);
    frame.srcdoc = documentHtml(html); container.replaceChildren(frame);
    cleanup = () => {live = false;window.removeEventListener('message',listener);port?.close();frame.remove();};
  }
  window.IFWorldbookInterfaceFrame = {mount,unmount,documentHtml};
})();
