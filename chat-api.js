/* Direct API adapters. Credentials and transient tool conversations stay in memory. */
(() => {
  const keys = {
    get: id => window.IFConnections ? window.IFConnections.key('chat', id) : window.IFCredentials?.get('chat', id) || '',
    has: id => !!(window.IFConnections ? window.IFConnections.key('chat', id) : window.IFCredentials?.get('chat', id)),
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

  function requestFor(profile, history, prompt, key, maxTokens, imageInput) {
    history = window.IFChatContext.resolve(history);
    if (!key.trim()) throw Error('Add a key in Settings → API connections, then choose the connection in Contacts.');
    if (!profile.model?.trim()) throw Error('Enter a model ID in Contacts.');
    let url;
    try { url = new URL(profile.baseUrl); }
    catch { throw Error('Enter a valid API base URL in Contacts.'); }
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) {
      throw Error('Use an HTTPS base URL without credentials, query parameters or a fragment.');
    }
    const messageText = (item, index) => [window.IFChatContext.text(item),
      ...(item.files || []).map(file => `[File: ${file.name}; ID: ${file.id}; ${file.type}. Use chat_files to read text or collect an image; ${imageInput?.index === index && file.type.startsWith('image/') ? 'current photo pixels are attached below' : 'image pixels are not included'}.]`)].filter(Boolean).join('\n');
    const messages = [];
    history.forEach((item, index) => {
      if (!['me', 'them'].includes(item.from) || !(window.IFChatContext.text(item).trim() || item.files?.length || imageInput?.index === index)
          || (item.from === 'them' && item.text === legacyPreview)) return;
      const content = messageText(item,index);
      if (imageInput?.index === index) {
        imageInput.position = messages.length;
        imageInput.text = content;
      }
      messages.push({role: item.from === 'me' ? 'user' : 'assistant', content});
    });
    if (!messages.length) throw Error('Write a message first.');
    const base = url.href.replace(/\/+$/, '');
    const model = profile.model.trim();
    const headers = { 'Content-Type': 'application/json' };
    if (profile.provider === 'compatible') {
      if (imageInput && prompt) imageInput.position++;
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
    profile = window.IFConnections?.resolve(profile, 'chat') || profile;
    // Keep the URL and its credential from one account snapshot across image preparation.
    const requestKey = options.key ?? keys.get(profile.id) ?? '';
    const turn = options.toolTurn;
    const imageInput = await window.IFChatImages?.prepare(history, options.currentMessageId);
    const componentEnabled = turn?.tools.some(tool => tool.function?.name === 'create_component');
    const request = requestFor(profile, history, prompt, requestKey, options.maxTokens ?? (componentEnabled ? 6144 : 2048), imageInput);
    const controller = new AbortController();
    let timedOut = false;
    const cancel = () => controller.abort();
    if (options.signal?.aborted) cancel();
    options.signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 60000);
    const parts = [];
    const thoughts = [];
    const usage = [];
    let partialText = '';
    try {
      window.IFChatImages?.apply(request, profile.provider, imageInput);
      if (options.onUpdate) window.IFChatStream.configure(request, profile.provider);
      turn?.setSignal?.(controller.signal);
      if (turn?.tools.length) window.IFChatToolProtocol.configure(request.body, profile.provider, turn.tools);
      let imageFallback = false;
      for (let round = 0; round < 5; round++) {
        if (controller.signal.aborted) throw Error('Stopped.');
        let response = await fetch(request.url, {
          method: 'POST', headers: request.headers, body: JSON.stringify(request.body),
          signal: controller.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'
        });
        if (!response.ok && imageInput?.images.length && !imageFallback && await window.IFChatImages.rejected(response)) {
          imageFallback = true;
          window.IFChatImages.apply(request, profile.provider, imageInput, true);
          if (controller.signal.aborted) throw Error('Stopped.');
          response = await fetch(request.url, {
            method: 'POST', headers: request.headers, body: JSON.stringify(request.body),
            signal: controller.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'
          });
        }
        if (!response.ok) {
          const reason = response.status === 401 || response.status === 403 ? 'Check the key and model access.'
            : response.status === 429 ? 'Rate or balance limit reached. Retry when ready.'
            : turn?.group ? 'Group replies require a model with tool calling so members can choose silence.'
            : turn ? 'Check tool-calling support, or turn off Companion stickers in the sticker panel.' : 'Check the API type, base URL and model.';
          throw Error(`API request failed (HTTP ${response.status}). ${reason}`);
        }
        if (options.currentMessageId) window.IFWorldbookRuntime?.sent(profile.id);
        let data;
        data = window.IFChatStream ? await window.IFChatStream.read(response, profile.provider, update => {
          guardText(update.text);
          partialText = update.text;
          options.onUpdate?.({text: [...parts, update.text].filter(Boolean).join('\n\n'),
            thinking: [...thoughts, update.thinking].filter(Boolean).join('\n\n'),toolTrace:turn?.trace?.slice() || [],toolOffsets:turn?.toolOffsets?.slice() || []});
        }, controller.signal) : await response.json();
        if (controller.signal.aborted) throw Error('Stopped.');
        const reportedUsage = window.IFChatStream?.usage(profile.provider, data) || null;
        usage.push(reportedUsage);
        window.IFContactUsage?.record(profile.id, reportedUsage);
        const calls = turn ? window.IFChatToolProtocol.calls(profile.provider, data) : [];
        let reply;
        try { reply = responseText(profile.provider, data); }
        catch (error) {
          if (!calls.length && !turn?.stickers.length && !turn?.files?.length && !turn?.questions) throw error;
          reply = {text: '', truncated: false};
        }
        if (reply.text) parts.push(guardText(reply.text));
        partialText = '';
        if (reply.truncated && calls.some(call => !call.args)) {
          throw Error('HTML generation reached the output limit before the file was complete. Ask for a smaller component or a more concise version.');
        }
        const thinking = window.IFChatStream?.texts(profile.provider, data).thinking;
        if (thinking) thoughts.push(thinking);
        if (!calls.length) return {...reply, text: parts.join('\n\n'), thinking: thoughts.join('\n\n'), usage: window.IFChatStream?.sumUsage(usage) || null,
          ...(turn ? {stickers: turn.stickers.slice(), files: turn.files?.slice() || [], trace: turn.trace?.slice() || [],toolOffsets:turn.toolOffsets?.slice() || []} : {})};
        if (round === 4) throw Error('Tool round limit reached. No reply was saved. Completed tool actions remain; check Tools before retrying.');
        const results = [];
        for (const call of calls) {
          if (controller.signal.aborted) throw Error('Stopped.');
          const result = await turn.execute(call.name, call.args);
          if (controller.signal.aborted) throw Error('Stopped.');
          results.push(result);
          if (!turn.toolOffsets) turn.toolOffsets = [];
          turn.toolOffsets.push(parts.join('\n\n').length);
          options.onUpdate?.({text:parts.join('\n\n'),thinking:thoughts.join('\n\n'),toolTrace:turn.trace?.slice() || [],toolOffsets:turn.toolOffsets?.slice() || []});
          if (turn.silent) return {text: '', stickers: [], silent: true, truncated: false};
        }
        if (turn.questions) return {text:parts.join('\n\n'),thinking:thoughts.join('\n\n'),truncated:false,
          usage:window.IFChatStream?.sumUsage(usage) || null,questions:turn.questions,
          stickers:turn.stickers.slice(),files:turn.files?.slice() || [],trace:turn.trace?.slice() || [],toolOffsets:turn.toolOffsets?.slice() || []};
        window.IFChatToolProtocol.continueWith(request.body, profile.provider, data, calls, results);
      }
    } catch (error) {
      if (turn?.files?.some(file => file.type === 'text/html')) {
        return {text: [...parts, partialText].filter(Boolean).join('\n\n'), thinking: thoughts.join('\n\n'), usage: window.IFChatStream?.sumUsage(usage) || null,
          stickers:turn.stickers.slice(), files:turn.files.slice(), trace:turn.trace.slice(),toolOffsets:turn.toolOffsets?.slice() || [], incomplete:true,
          warning: timedOut ? 'The component was saved, but the follow-up reply timed out.' : controller.signal.aborted
            ? 'The component was saved before the reply stopped.' : `The component was saved, but the follow-up reply ended early. ${error.message}`};
      }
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
