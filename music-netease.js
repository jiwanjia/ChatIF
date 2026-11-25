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
    stream:'/openapi/music/basic/song/playurl/get/v2'
  };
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
  function device(input) {
    const parsed = typeof input === 'string' ? JSON.parse(input || '{}') : input;
    const value = {};
    for (const name of ['channel','deviceType','os','brand']) {
      if (!parsed?.[name] || String(parsed[name]).length > 100) throw Error('Enter the device channel, type, OS and brand assigned in your NetEase setup.');
      value[name] = String(parsed[name]);
    }
    for (const [name,fallback] of Object.entries({deviceId:store().deviceId(), appVer:'0.7.19', osVer:'1', model:'IF', clientIp:'127.0.0.1', netStatus:'wifi'})) {
      value[name] = String(parsed[name] || fallback).slice(0,100);
    }
    if (!/^[a-z\d]{1,64}$/i.test(value.deviceId)) throw Error('Device ID must contain up to 64 letters or numbers.');
    return value;
  }
  async function request(method, biz, signal, token, retry = true) {
    const connection = store().read().connections.netease;
    const credentials = store().secret('netease');
    if (!connection?.appId || !credentials.privateKey) throw Error('Save your NetEase App ID and private key first.');
    if (signal?.aborted) throw new DOMException('Stopped.','AbortError');
    const params = {appId:connection.appId, signType:'RSA_SHA256', timestamp:String(Date.now()),
      device:JSON.stringify(connection.device), bizContent:JSON.stringify(biz), accessToken:token ?? credentials.accessToken ?? credentials.anonymousToken ?? ''};
    params.sign = await sign(params, credentials.privateKey);
    const response = await window.IFMusicNetwork.request('https://openapi.music.163.com' + paths[method], {
      signal, body:new URLSearchParams(params).toString(), headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'}
    });
    const latest = store().read().connections.netease;
    const latestSecret = store().secret('netease');
    if (latest?.appId !== connection.appId || latestSecret.privateKey !== credentials.privateKey
        || JSON.stringify(latest.device) !== JSON.stringify(connection.device)
        || method !== 'anonymous' && (latestSecret.accessToken !== credentials.accessToken || latestSecret.refreshToken !== credentials.refreshToken)) {
      throw Error('NetEase connection changed during the request. Try again.');
    }
    if (Number(response.code) === 1406 && retry && credentials.refreshToken && credentials.appSecret && token === undefined) {
      const fresh = await request('refresh', {clientId:connection.appId, clientSecret:credentials.appSecret, refreshToken:credentials.refreshToken}, signal, '', false);
      store().setSecret('netease', {accessToken:fresh.accessToken, refreshToken:fresh.refreshToken});
      return request(method,biz,signal,undefined,false);
    }
    if (Number(response.code) !== 200) {
      if ([1406,1407,1408].includes(Number(response.code))) throw Error('NetEase authorization expired. Open the connection and authorize again.');
      const code = Number.isFinite(Number(response.code)) ? Number(response.code) : 'unknown';
      throw Error(`NetEase returned code ${code}. Check credentials, interface permissions and request quota.`);
    }
    return response.data;
  }
  async function anonymous(signal) {
    const saved = store().secret('netease').anonymousToken;
    if (saved) return saved;
    const result = await request('anonymous', {clientId:store().read().connections.netease.appId}, signal, '');
    if (!result?.accessToken) throw Error('NetEase did not return an anonymous token.');
    store().setSecret('netease', {anonymousToken:result.accessToken});
    return result.accessToken;
  }
  async function check(signal) {
    await anonymous(signal);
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
    const result = await request('poll',{key, clientId:store().read().connections.netease.appId},signal,token);
    if (result.status === 803) {
      const auth = result.accessToken;
      if (!auth?.accessToken || auth.accessToken === 'null') throw Error('Authorization returned no user token.');
      store().setSecret('netease',{accessToken:auth.accessToken, refreshToken:auth.refreshToken});
      store().markConnected('netease',true);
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
    const data = await request('stream',{songId:song.id, bitrate:128},signal);
    const url = store().safeUrl(String(data?.url || '').replace(/^http:/,'https:'));
    if (!url) throw Error('This song cannot be played with the current NetEase account or app permissions.');
    return {url, trial:data.freeTrail || null};
  }
  async function lyrics(song, signal) {
    const result = await request('lyrics',{songId:song.id},signal);
    return {...window.IFMusicLyrics.parse(result?.lyric, result?.txtLyric, result?.pureMusic || result?.noLyric),source:'NetEase Cloud Music'};
  }
  window.IFMusicNetEase = {canonical, sign, device, request, check, beginLogin, pollLogin, search, stream, lyrics};
})();
