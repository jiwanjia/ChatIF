/* Assemble complete provider envelopes while exposing only text/thinking deltas. */
(() => {
  function compatible(state, chunk) {
    if (chunk.usage) state.data.usage = chunk.usage;
    const choice = chunk.choices?.find(item => (item.index ?? 0) === 0);
    if (!choice) return;
    const delta = choice.delta || {};
    const message = state.data.choices[0].message;
    if (typeof delta.content === 'string') message.content += delta.content;
    const thinking = delta.reasoning_content ?? delta.reasoning;
    if (typeof thinking === 'string') message.reasoning_content = (message.reasoning_content || '') + thinking;
    for (const call of delta.tool_calls || []) {
      if (!Number.isInteger(call.index) || call.index < 0 || call.index > 7) throw Error('Invalid streamed tool index.');
      message.tool_calls ||= [];
      const saved = message.tool_calls[call.index] ||= {id: '', type: 'function', function: {name: '', arguments: ''}};
      if (call.id) saved.id += call.id;
      if (call.function?.name) saved.function.name += call.function.name;
      if (call.function?.arguments) saved.function.arguments += call.function.arguments;
    }
    if (choice.finish_reason) {
      state.data.choices[0].finish_reason = choice.finish_reason;
      state.complete = true;
    }
  }
  function anthropic(state, chunk) {
    if (chunk.type === 'message_start') state.data = {...chunk.message, content: []};
    if (chunk.type === 'content_block_start') {
      if (!Number.isInteger(chunk.index) || chunk.index < 0 || chunk.index > 63) throw Error('Invalid streamed block index.');
      state.data.content[chunk.index] = {...chunk.content_block};
    }
    if (chunk.type === 'content_block_delta') {
      const block = state.data.content[chunk.index];
      if (!block) throw Error('Missing streamed content block.');
      const delta = chunk.delta;
      if (delta.type === 'text_delta') block.text = (block.text || '') + delta.text;
      if (delta.type === 'thinking_delta') block.thinking = (block.thinking || '') + delta.thinking;
      if (delta.type === 'signature_delta') block.signature = (block.signature || '') + delta.signature;
      if (delta.type === 'input_json_delta') state.arguments[chunk.index] = (state.arguments[chunk.index] || '') + delta.partial_json;
    }
    if (chunk.type === 'content_block_stop' && state.arguments[chunk.index] !== undefined) {
      state.data.content[chunk.index].input = JSON.parse(state.arguments[chunk.index]);
    }
    if (chunk.type === 'message_delta') {
      Object.assign(state.data, chunk.delta);
      if (chunk.usage) state.data.usage = {...state.data.usage, ...chunk.usage};
    }
    if (chunk.type === 'message_stop') state.complete = true;
  }
  function gemini(state, chunk) {
    if (chunk.usageMetadata) state.data.usageMetadata = chunk.usageMetadata;
    const candidate = chunk.candidates?.find(item => (item.index ?? 0) === 0);
    if (!candidate) return;
    const saved = state.data.candidates[0];
    saved.content.parts.push(...(candidate.content?.parts || []));
    if (candidate.finishReason) {
      saved.finishReason = candidate.finishReason;
      state.complete = true;
    }
  }
  function texts(provider, data) {
    if (provider === 'compatible') {
      const message = data.choices?.[0]?.message || {};
      const text = typeof message.content === 'string' ? message.content : (message.content || []).filter(part => part.type === 'text').map(part => part.text).join('');
      return {text, thinking: message.reasoning_content || (typeof message.reasoning === 'string' ? message.reasoning : '') || ''};
    }
    if (provider === 'anthropic') return {
      text: (data.content || []).filter(part => part.type === 'text').map(part => part.text).join(''),
      thinking: (data.content || []).filter(part => part.type === 'thinking').map(part => part.thinking).join('\n')
    };
    const parts = data.candidates?.[0]?.content?.parts || [];
    return {text: parts.filter(part => !part.thought).map(part => part.text || '').join(''),
      thinking: parts.filter(part => part.thought).map(part => part.text || '').join('')};
  }
  async function read(response, provider, onUpdate = () => {}, signal) {
    if (!response.headers?.get('content-type')?.includes('text/event-stream')) {
      const data = await response.json();
      if (signal?.aborted) throw Error('Stopped.');
      onUpdate(texts(provider, data));
      return data;
    }
    const state = {complete: false, arguments: {}, data: provider === 'compatible'
      ? {choices: [{message: {role: 'assistant', content: ''}}]}
      : provider === 'anthropic' ? {content: []} : {candidates: [{content: {role: 'model', parts: []}}]}};
    const accumulate = {compatible, anthropic, gemini}[provider];
    const decoder = new TextDecoder();
    const reader = response.body.getReader();
    let buffer = '', size = 0;
    const cancel = () => { void reader.cancel().catch(() => {}); };
    signal?.addEventListener('abort', cancel, {once: true});
    function event(block) {
      const payload = block.split(/\r?\n/).filter(line => line.startsWith('data:'))
        .map(line => line.slice(5).replace(/^ /, '')).join('\n');
      if (!payload || payload === '[DONE]') return;
      const chunk = JSON.parse(payload);
      if (chunk.error || chunk.type === 'error') throw Error('The API interrupted the reply. Retry when ready.');
      accumulate(state, chunk);
      onUpdate(texts(provider, state.data));
    }
    try {
      while (true) {
        if (signal?.aborted) throw Error('Stopped.');
        const {value, done} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 4 * 1024 * 1024) throw Error('The streamed reply exceeded 4 MiB.');
        buffer += decoder.decode(value, {stream: true});
        let boundary;
        while ((boundary = /\r?\n\r?\n/.exec(buffer))) {
          event(buffer.slice(0, boundary.index));
          buffer = buffer.slice(boundary.index + boundary[0].length);
        }
      }
      buffer += decoder.decode();
      if (buffer.trim()) event(buffer);
      if (signal?.aborted) throw Error('Stopped.');
      if (!state.complete) throw Error('The reply stream ended early. No partial reply was saved.');
      return state.data;
    } finally {
      signal?.removeEventListener('abort', cancel);
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  }
  function configure(request, provider) {
    if (provider === 'gemini') request.url = request.url.replace(/:generateContent$/, ':streamGenerateContent?alt=sse');
    else request.body.stream = true;
    if (provider === 'compatible') request.body.stream_options = {include_usage: true};
  }
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
  function usage(provider, data) {
    const raw = provider === 'gemini' ? data.usageMetadata : data.usage;
    if (!raw) return null;
    let input, output, total, cache;
    if (provider === 'compatible') {
      input = count(raw.prompt_tokens);
      output = count(raw.completion_tokens);
      total = count(raw.total_tokens);
      cache = count(raw.prompt_cache_hit_tokens) ?? count(raw.prompt_tokens_details?.cached_tokens);
    } else if (provider === 'anthropic') {
      input = count(raw.input_tokens);
      if (input !== null) input += (count(raw.cache_read_input_tokens) || 0) + (count(raw.cache_creation_input_tokens) || 0);
      output = count(raw.output_tokens);
      cache = count(raw.cache_read_input_tokens);
    } else {
      input = count(raw.promptTokenCount);
      if (input !== null) input += count(raw.toolUsePromptTokenCount) || 0;
      output = count(raw.candidatesTokenCount);
      if (output !== null) output += count(raw.thoughtsTokenCount) || 0;
      total = count(raw.totalTokenCount);
      cache = count(raw.cachedContentTokenCount);
    }
    total ??= input !== null && output !== null ? input + output : null;
    return [input, output, total, cache].every(value => value == null) ? null : {input, output, total, cache};
  }
  function sumUsage(entries) {
    if (!entries.length || entries.some(entry => !entry || count(entry.total) === null)) return null;
    const sum = key => entries.every(entry => count(entry[key]) !== null) ? entries.reduce((total, entry) => total + entry[key], 0) : null;
    return {input: sum('input'), output: sum('output'), total: sum('total'), cache: sum('cache')};
  }
  window.IFChatStream = {read, configure, texts, usage, sumUsage};
})();
