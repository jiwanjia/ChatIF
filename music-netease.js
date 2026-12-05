/* NetEase official OpenAPI: RSA-SHA256, anonymous and user authorization. */
(() => {
  const store = () => window.IFMusicStore;
  const paths = {
    anonymous:'/openapi/music/basic/oauth2/login/anonymous',
    login:'/openapi/music/basic/user/oauth2/qrcodekey/get/v2',
    poll:'/openapi/music/basic/oauth2/device/login/qrcode/get',
    refresh:'/openapi/music/basic/user/oauth2/token/refresh/v2',
    profile:'/openapi/music/basic/user/profile/get/v2',
    search:'/openapi/music/basic/search/song/get/v3',
    lyrics:'/openapi/music/basic/song/lyric/get/v2',
    detail:'/openapi/music/basic/song/detail/get/v2',
    stream:'/openapi/music/basic/song/playurl/get/v2'
  };
  const operations = {anonymous:'guest authorization', login:'account authorization', poll:'authorization check',
    refresh:'token renewal', profile:'profile check', search:'song search', lyrics:'lyrics lookup', stream:'playback URL'};
  function responseError(response, method, access, credentials, params) {
    const code = Number.isFinite(Number(response.code)) ? Number(response.code) : 'unknown';
    let detail = [response.message, response.msg, response.errorMsg, response.debugInfo].find(value => typeof value === 'string' && value.trim()) || '';
    const secrets = [access.privateKey, access.appSecret, ...Object.values(credentials), params.sign];
    if (access.privateKey) secrets.push(access.privateKey.replace(/-----[^-]+-----/g, '').replace(/\s/g, ''));
    for (const value of secrets.filter(value => typeof value === 'string' && value)) {
      const variants = [value, encodeURIComponent(value), new URLSearchParams({value}).toString().slice(6), JSON.stringify(value).slice(1,-1)];
      for (const variant of variants) detail = detail.split(variant).join('[redacted]');
    }
    detail = detail.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);
    const expired = [1406,1407,1408].includes(Number(response.code));
    const fallback = code === 1402 ? 'Confirm this App ID uses the public key matching your saved private key.'
      : expired ? 'Authorization expired. Open the connection and authorize again.'
      : 'The service supplied no error details. Saved credentials are kept.';
    const reason = code === 1402 ? 'Request signature rejected. ' : '';
    return Error(`NetEase ${operations[method]} failed (code ${code}). ${reason}${detail || fallback}`);
  }
  function canonical(params) {
    return Object.keys(params).filter(key => key !== 'sign' && params[key] !== '').sort().map(key => `${key}=${params[key]}`).join('&');
  }
  async function sign(params, privateKey) {
    if (!crypto.subtle) throw Error('Music signing needs HTTPS or localhost.');
    if (privateKey.includes('BEGIN RSA PRIVATE KEY')) throw Error('Use the PKCS#8 private key (BEGIN PRIVATE KEY) from your NetEase setup.');
    try {
      const text = privateKey.replace(/-----[^-]+-----/g,'').replace(/\s/g,'');
      const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(text), c => c.charCodeAt(0)),
        {name:'RSASSA-PKCS1-v1_5', hash:'SHA-256'}, false, ['sign']);
      const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(canonical(params)));
      return btoa(String.fromCharCode(...new Uint8Array(signature)));
    } catch { throw Error('Could not sign. Check your NetEase PKCS#8 private key.'); }
  }
  const deviceFields = ['deviceType','os','appVer','netStatus','channel','model','brand','osVer','clientIp'];
  // Verified against the live guest-authorization endpoint for a CLI app: openapi client + ncmcli brand.
  const publicDevice = {deviceType:'openapi', os:'ncmcli', appVer:'0.0.0', netStatus:'4g',
    channel:'ncmcli', model:'browser', brand:'ncmcli', osVer:'8.1.0', clientIp:'192.168.0.1'};
  function versionNumber(value) {
    const parts = String(value || '').split('.').slice(0, 4).map(part => {
      const number = parseInt(part, 10);
      return String(Number.isFinite(number) ? number : 0);
    });
    while (parts.length < 3) parts.push('0');
    return parts.join('.');
  }
  function automaticDevice() {
    let native = {};
    if (window.IFAndroidMusic?.device) {
      try {
        const value = JSON.parse(window.IFAndroidMusic.device());
        if (value && typeof value === 'object' && !Array.isArray(value)) native = value;
      } catch { /* The documented public values below do not depend on the bridge. */ }
    }
    return {...publicDevice, appVer:versionNumber(native.appVer),
      model:String(native.model || 'browser').trim().slice(0, 100) || 'browser'};
  }
  function device(saved) {
    const automatic = automaticDevice();
    const value = {};
    for (const name of deviceFields) {
      const field = String(automatic[name] || '').trim();
      if (!field || field.length > 100) throw Error('IF could not create valid NetEase device information.');
      value[name] = field;
    }
    value.deviceId = String(saved?.deviceId || store().deviceId());
    if (!/^[a-z\d]{1,64}$/i.test(value.deviceId)) throw Error('IF could not create a valid NetEase device ID.');
    return value;
  }
  async function request(method, biz, signal, token, retry = true) {
    const access = store().neteaseAccess();
    const credentials = store().secret('netease');
    if (!access.appId || !access.privateKey) throw Error('Save your NetEase App ID and private key first.');
    if (signal?.aborted) throw new DOMException('Stopped.','AbortError');
    const requestDevice = device(access.device);
    const params = {appId:access.appId, signType:'RSA_SHA256', timestamp:String(Date.now()),
      device:JSON.stringify(requestDevice), bizContent:JSON.stringify(biz)};
    const accessToken = token ?? credentials.accessToken ?? credentials.anonymousToken;
    if (accessToken) params.accessToken = accessToken;
    params.sign = await sign(params, access.privateKey);
    const response = await window.IFMusicNetwork.request('https://openapi.music.163.com' + paths[method], {
      signal, body:new URLSearchParams(params).toString(), headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'}
    });
    const latestAccess = store().neteaseAccess();
    const latestSecret = store().secret('netease');
    if (latestAccess.appId !== access.appId || latestAccess.privateKey !== access.privateKey
        || JSON.stringify(device(latestAccess.device)) !== JSON.stringify(requestDevice)
        || method !== 'anonymous' && (latestSecret.accessToken !== credentials.accessToken || latestSecret.refreshToken !== credentials.refreshToken)) {
      throw Error('NetEase connection changed during the request. Try again.');
    }
    if (Number(response.code) === 1406 && retry && credentials.refreshToken && access.appSecret && token === undefined) {
      const fresh = await request('refresh', {clientId:access.appId, clientSecret:access.appSecret, refreshToken:credentials.refreshToken}, signal, '', false);
      store().setSecret('netease', {accessToken:fresh.accessToken, refreshToken:fresh.refreshToken});
      return request(method,biz,signal,undefined,false);
    }
    if (Number(response.code) !== 200) {
      throw responseError(response, method, access, credentials, params);
    }
    return response.data;
  }
  async function anonymous(signal) {
    const saved = store().secret('netease').anonymousToken;
    if (saved) return saved;
    const result = await request('anonymous', {clientId:store().neteaseAccess().appId}, signal, '');
    if (!result?.accessToken) throw Error('NetEase did not return an anonymous token.');
    store().setSecret('netease', {anonymousToken:result.accessToken});
    return result.accessToken;
  }
  async function check(signal) {
    await anonymous(signal);
    if (!store().secret('netease').accessToken) return 'Connected · Guest access';
    const profile = await request('profile',{},signal);
    return profile?.nickname ? `Connected · ${profile.nickname}` : 'Connected · Guest access';
  }
  async function beginLogin(signal) {
    const token = await anonymous(signal);
    const result = await request('login',{type:2, expiredKey:'300'},signal,token);
    const url = new URL(result?.qrCodeUrl);
    if (url.protocol !== 'https:' || !['163cn.tv','music.163.com'].includes(url.hostname) || !result.uniKey) throw Error('NetEase returned an invalid authorization link.');
    return {url:url.href, key:result.uniKey};
  }
  async function pollLogin(key, signal) {
    const token = await anonymous(signal);
    const result = await request('poll',{key, clientId:store().neteaseAccess().appId},signal,token);
    if (result.status === 803) {
      const auth = result.accessToken;
      if (!auth?.accessToken || auth.accessToken === 'null') throw Error('Authorization returned no user token.');
      store().setSecret('netease',{accessToken:auth.accessToken, refreshToken:auth.refreshToken});
      store().updateNeteaseConnection('openapi', {select:true, connected:true});
      return 'Authorized. You can search and listen.';
    }
    if (result.status === 801) return 'Waiting for you to open the authorization link.';
    if (result.status === 802) return 'Confirm authorization in NetEase Cloud Music, then check again.';
    throw Error('Authorization link expired. Start authorization again.');
  }
  async function search(query, signal, offset = 0) {
    await anonymous(signal);
    const data = await request('search',{keyword:query, limit:20, offset, qualityFlag:false},signal);
    return (data?.records || []).map(song => store().track({provider:'netease', id:song.id, title:song.name,
      artist:(song.artists?.length ? song.artists : song.fullArtists || []).map(artist => artist.name).join(', '),
      album:song.album?.name, cover:String(song.coverImgUrl || '').replace(/^http:/,'https:'), duration:song.duration / 1000,
      playable:song.playFlag !== false && song.visible !== false}));
  }
  async function stream(song, signal) {
    await anonymous(signal);
    // The song-detail endpoint carries playUrl and is authorized for this app, unlike playurl (code 300).
    const data = await request('detail',{songId:song.id, withUrl:true},signal);
    const url = store().safeUrl(String(data?.playUrl || data?.url || '').replace(/^http:/,'https:'));
    if (!url) throw Error('This song cannot be played with the current NetEase account or app permissions.');
    return {url, trial:data.freeTrail || null};
  }
  async function lyrics(song, signal) {
    const result = await request('lyrics',{songId:song.id},signal);
    return {...window.IFMusicLyrics.parse(result?.lyric, result?.txtLyric, result?.pureMusic || result?.noLyric),source:'NetEase Cloud Music'};
  }
  window.IFMusicNetEase = {canonical, sign, device, request, check, beginLogin, pollLogin, search, stream, lyrics};
})();
