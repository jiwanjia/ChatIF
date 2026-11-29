/* Anonymous DeepSeek share reads; external data enters the normal import preview. */
(() => {
  const pending = new Map();
  let sequence = 0;
  function shareId(value) {
    const text = String(value).trim();
    if (/^[a-zA-Z0-9_-]{6,64}$/.test(text)) return text;
    let url;
    try { url = new URL(text); } catch { throw Error('Paste a DeepSeek share link.'); }
    const match = url.pathname.match(/^\/share\/([a-zA-Z0-9_-]{6,64})\/?$/);
    if (url.origin !== 'https://chat.deepseek.com' || url.username || url.password || !match) throw Error('Use https://chat.deepseek.com/share/…');
    return match[1];
  }
  function normalize(payload, id) {
    const data = payload?.data?.biz_data;
    if (payload?.code !== 0 || payload.data?.biz_code !== 0 || !Array.isArray(data?.messages) || !data.messages.length) {
      throw Error('This share is unavailable or empty. Nothing was imported.');
    }
    let omitted = 0;
    const messages = data.messages.map(message => {
      if (!['USER','ASSISTANT'].includes(message.role) || !Number.isSafeInteger(message.message_id) || !Array.isArray(message.fragments)) throw Error('Unsupported DeepSeek message format.');
      if (message.incomplete_message || message.has_pending_fragment || message.status !== 'FINISHED') throw Error('This share contains an unfinished message. Nothing was imported.');
      const known = ['REQUEST','RESPONSE','THINK'];
      omitted += message.fragments.filter(fragment => !known.includes(fragment.type)).length;
      if (message.fragments.some(fragment => known.includes(fragment.type) && typeof fragment.content !== 'string')) throw Error('Invalid DeepSeek text fragment.');
      const text = message.fragments.filter(fragment => fragment.type === (message.role === 'USER' ? 'REQUEST' : 'RESPONSE')).map(fragment => fragment.content).join('');
      const thinking = message.fragments.filter(fragment => fragment.type === 'THINK').map(fragment => fragment.content).join('\n');
      const date = new Date(Number(message.inserted_at) * 1000);
      const time = Number.isFinite(date.getTime()) ? date.toISOString() : '';
      return {id:`deepseek:${id}:${message.message_id}`,from:message.role === 'USER' ? 'me' : 'them',text,time,
        ...(time ? {createdAt:time} : {}), ...(thinking && message.role === 'ASSISTANT' ? {thinking} : {})};
    });
    const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'DeepSeek conversation';
    const notices = ['DeepSeek share · Message text and available thinking are kept.'];
    if (title.length > 60) notices.push('The companion name is shortened to 60 characters; messages are unchanged.');
    if (omitted) notices.push(`${omitted} search, tool or attachment fragment(s) are not restored. Only conversation text and thinking are imported.`);
    return {data:{format:'if-conversations',version:1,conversations:[{name:title.slice(0,60),messages}]},notices};
  }
  window.IFShareImportResult = (id, encoded) => {
    const request = pending.get(id);
    if (!request) return;
    try {
      const text = new TextDecoder().decode(Uint8Array.from(atob(encoded),character => character.charCodeAt(0)));
      const result = JSON.parse(text);
      if (result.error) throw Error(result.error);
      request.resolve(JSON.parse(result.body));
    } catch (error) { request.reject(error); }
  };
  async function read(value) {
    const id = shareId(value);
    let payload;
    if (window.IFAndroidShareImport) {
      const requestId = String(++sequence);
      let timer;
      try {
        payload = await new Promise((resolve,reject) => {
          pending.set(requestId,{resolve,reject});
          timer = setTimeout(() => reject(Error('Share request timed out. Try again.')),35000);
          window.IFAndroidShareImport.read(requestId,id);
        });
      } finally { clearTimeout(timer); pending.delete(requestId); }
    } else {
      let response;
      try {
        response = await fetch(`https://chat.deepseek.com/api/v0/share/content?share_id=${id}`,{
          credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)
        });
      } catch { throw Error('Browser access to DeepSeek was blocked or unavailable. Use the updated Android app, or import a JSON export.'); }
      if (response.status !== 200) throw Error(`DeepSeek returned HTTP ${response.status}. Nothing was imported.`);
      const size = Number(response.headers.get('content-length'));
      if (size > 8 * 1024 * 1024) throw Error('This share exceeds 8 MB.');
      const text = await response.text();
      if (new Blob([text]).size > 8 * 1024 * 1024) throw Error('This share exceeds 8 MB.');
      try { payload = JSON.parse(text); } catch { throw Error('DeepSeek did not return readable conversation data.'); }
    }
    return normalize(payload,id);
  }
  window.IFShareImport = {shareId,normalize,read};
})();
