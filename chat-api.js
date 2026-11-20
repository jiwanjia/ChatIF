/* Direct API adapters. Credentials and transient tool conversations stay in memory. */
(() => {
  const keys = {
    get: id => window.IFCredentials?.get('chat', id) || '',
    has: id => !!window.IFCredentials?.get('chat', id),
    set: (id, value) => window.IFCredentials.set('chat', id, value),
    delete: id => window.IFCredentials.set('chat', id, '')
  };
  const legacyPreview = 'Preview reply · Your message has its own place here. No model is connected yet.';
  function guardText(text) {
    const decoded = String(text || '').replace(/&lt;|&#0*60;|&#x0*3c;/gi, '<');
    if (/<\/?(?:[\w.-]+:)?(?:tool|tool_calls?|tool_use|tool_result|function_calls?|function|invoke|antml|parameter|parameters)(?:\s|>|\/|=|$)/i.test(decoded)
        || /<[|｜](?:tool|function|DSML)[^>]*>/i.test(decoded)) throw Error('Tool protocol text was blocked. No reply was saved. Use a model with native tool calling; tool actions already completed are not undone.');
    return text;
  }

  function requestFor(profile, history, prompt, key, maxTokens) {
    if (!key.trim()) throw Error('Enter an API key in Contacts, then save. Saved keys stay on this device across updates.');
    if (!profile.model?.trim()) throw Error('Enter a model ID in Contacts.');
    let url;
    try { url = new URL(profile.baseUrl); }
    catch { throw Error('Enter a valid API base URL in Contacts.'); }
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) {
      throw Error('Use an HTTPS base URL without credentials, query parameters or a fragment.');
    }
    const messageText = item => [String(item.text || ''), ...(item.stickers || []).map(sticker => `[Attached sticker metadata (not message text): ${JSON.stringify({id: sticker.id, name: sticker.name, description: sticker.description})}]`),
      ...(item.files || []).map(file => `[File: ${file.name}; ID: ${file.id}; ${file.type}. Use chat_files to read text or collect an image; image pixels are not included.]`)].filter(Boolean).join('\n');
    const messages = history.filter(item => ['me', 'them'].includes(item.from) && (item.text || item.stickers?.length || item.files?.length) && !(item.from === 'them' && item.text === legacyPreview))
      .map(item => ({ role: item.from === 'me' ? 'user' : 'assistant', content: messageText(item) }));
    if (!messages.length) throw Error('Write a message first.');
    const base = url.href.replace(/\/+$/, '');
    const model = profile.model.trim();
    const headers = { 'Content-Type': 'application/json' };
    if (profile.provider === 'compatible') {
      headers.Authorization = `Bearer ${key.trim()}`;
      return { url: `${base}/chat/completions`, headers, body: {
        model, messages: [...(prompt ? [{ role: 'system', content: prompt }] : []), ...messages], stream: false, max_tokens: maxTokens
      } };
    }
    if (profile.provider === 'anthropic') {
      headers['x-api-key'] = key.trim();
      headers['anthropic-version'] = '2023-06-01';
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
      return { url: `${base}/messages`, headers, body: { model, messages, ...(prompt ? { system: prompt } : {}), max_tokens: maxTokens } };
    }
    if (profile.provider === 'gemini') {
      headers['x-goog-api-key'] = key.trim();
      return { url: `${base}/models/${encodeURIComponent(model.replace(/^models\//, ''))}:generateContent`, headers, body: {
        contents: messages.map(item => ({ role: item.role === 'assistant' ? 'model' : 'user', parts: [{ text: item.content }] })),
        ...(prompt ? { systemInstruction: { parts: [{ text: prompt }] } } : {}), generationConfig: { maxOutputTokens: maxTokens }
      } };
    }
    throw Error('Choose a supported API type in Contacts.');
  }

  function responseText(provider, data) {
    let text, truncated;
    if (provider === 'compatible') {
      const choice = data.choices?.[0];
      const content = choice?.message?.content;
      text = typeof content === 'string' ? content : content?.filter(item => item.type === 'text').map(item => item.text).join('');
      truncated = choice?.finish_reason === 'length';
    } else if (provider === 'anthropic') {
      text = data.content?.filter(item => item.type === 'text').map(item => item.text).join('');
      truncated = data.stop_reason === 'max_tokens';
    } else {
      const candidate = data.candidates?.[0];
      text = candidate?.content?.parts?.filter(item => !item.thought && typeof item.text === 'string').map(item => item.text).join('');
      truncated = candidate?.finishReason === 'MAX_TOKENS';
    }
    if (!text?.trim()) throw Error('The API returned no text reply. Check the model and its response settings.');
    return { text, truncated: !!truncated };
  }

  async function send(profile, history, prompt = '', options = {}) {
    const turn = options.toolTurn;
    const stickerTool = turn?.tools.some(tool => tool.function?.name === 'stickers');
    const submissionPrompt = turn?.canSubmit ? 'Submit your final reply with send_message. Put your complete natural wording in text; it is shown verbatim, not rewritten. Set sticker_ids to actual catalog IDs, or [] for text only. Finish other tools before calling send_message alone. Success ends this turn without a further model request.' : '';
    const stickerPrompt = stickerTool ? 'Sticker attachments in history are metadata, not text to imitate. When a sticker fits, use the native stickers tool to list the catalog and choose available IDs. Only a successful send attaches the image. Do not substitute [sticker:name] or a written sticker description for an attachment. If no suitable sticker is available, reply naturally in text.' : '';
    const requestPrompt = [prompt, submissionPrompt, stickerPrompt].filter(Boolean).join('\n\n');
    const request = requestFor(profile, history, requestPrompt, options.key ?? keys.get(profile.id) ?? '', options.maxTokens ?? 2048);
    const controller = new AbortController();
    let timedOut = false;
    const cancel = () => controller.abort();
    if (options.signal?.aborted) cancel();
    options.signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 60000);
    try {
      turn?.setSignal?.(controller.signal);
      if (turn?.tools.length) window.IFChatToolProtocol.configure(request.body, profile.provider, turn.tools);
      const parts = [];
      for (let round = 0; round < 5; round++) {
        if (controller.signal.aborted) throw Error('Stopped.');
        const response = await fetch(request.url, {
          method: 'POST', headers: request.headers, body: JSON.stringify(request.body),
          signal: controller.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'
        });
        if (!response.ok) {
          const reason = response.status === 401 || response.status === 403 ? 'Check the key and model access.'
            : response.status === 429 ? 'Rate or balance limit reached. Retry when ready.'
            : turn?.group ? 'Group replies require a model with tool calling so members can choose silence.'
            : turn ? 'Check tool-calling support, or turn off Companion stickers in the sticker panel.' : 'Check the API type, base URL and model.';
          throw Error(`API request failed (HTTP ${response.status}). ${reason}`);
        }
        let data;
        try { data = await response.json(); }
        catch { throw Error('The API returned an unreadable response. Check the API base URL.'); }
        if (controller.signal.aborted) throw Error('Stopped.');
        const calls = turn ? window.IFChatToolProtocol.calls(profile.provider, data) : [];
        if (turn?.canSubmit) window.IFMessageSubmission.checkBatch(calls);
        let reply;
        try { reply = responseText(profile.provider, data); }
        catch (error) {
          if (!calls.length && !turn?.stickers.length && !turn?.files?.length) throw error;
          reply = {text: '', truncated: false};
        }
        if (reply.text) parts.push(guardText(reply.text));
        if (!calls.length) return {...reply, text: parts.join('\n\n'), ...(turn ? {stickers: turn.stickers.slice(), files: turn.files?.slice() || [], trace: turn.trace?.slice() || []} : {})};
        const submitting = turn?.canSubmit && calls[0]?.name === 'send_message';
        if (round === 4 && !submitting) throw Error('Tool round limit reached. No reply was saved. Completed tool actions remain; check Tools before retrying.');
        const results = [];
        for (const call of calls) {
          if (controller.signal.aborted) throw Error('Stopped.');
          const result = await turn.execute(call.name, call.args);
          if (controller.signal.aborted) throw Error('Stopped.');
          results.push(result);
          if (submitting && !result.ok) throw Error(`The final message was not submitted. ${result.error || 'Check its text and sticker IDs.'}`);
          if (turn.finalReply) return {...turn.finalReply, trace: turn.trace.slice()};
          if (turn.silent) return {text: '', stickers: [], silent: true, truncated: false};
        }
        window.IFChatToolProtocol.continueWith(request.body, profile.provider, data, calls, results);
      }
    } catch (error) {
      if (controller.signal.aborted) throw Error(timedOut ? 'The request timed out. You can retry.' : 'Stopped. You can retry when ready.');
      if (error instanceof TypeError) throw Error('Could not reach the API. Check the network and whether the provider permits direct browser requests (CORS).');
      throw error;
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', cancel);
    }
  }

  window.IFChatAPI = {
    guardText,
    send,
    setKey(id, key) { if (key.trim()) keys.set(id, key.trim()); else keys.delete(id); },
    hasKey: id => keys.has(id),
    key: id => keys.get(id) || ''
  };
})();
