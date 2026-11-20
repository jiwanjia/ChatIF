/* Provider envelopes around the same local Hub-style tools. */
(() => {
  function configure(body, provider, tools) {
    if (provider === 'compatible') body.tools = tools;
    else if (provider === 'anthropic') body.tools = tools.map(({function: tool}) => ({name: tool.name, description: tool.description, input_schema: tool.parameters}));
    else body.tools = [{functionDeclarations: tools.map(item => item.function)}];
  }
  function calls(provider, data) {
    let result;
    if (provider === 'compatible') {
      result = (data.choices?.[0]?.message?.tool_calls || []).map(call => {
        let args;
        try {
          const limit = call.function?.name === 'send_message' ? 64000 : 10000;
          if (typeof call.function?.arguments !== 'string' || call.function.arguments.length > limit) throw Error();
          args = JSON.parse(call.function.arguments);
        } catch { args = null; }
        return {id: call.id, name: call.function?.name, args};
      });
    } else if (provider === 'anthropic') {
      result = (data.content || []).filter(item => item.type === 'tool_use').map(item => ({id: item.id, name: item.name, args: item.input}));
    } else {
      result = (data.candidates?.[0]?.content?.parts || []).filter(item => item.functionCall).map(item => ({
        id: item.functionCall.id, name: item.functionCall.name, args: item.functionCall.args,
      }));
    }
    if (result.length > 8 || result.some(call => typeof call.name !== 'string'
        || (provider !== 'gemini' && (typeof call.id !== 'string' || !call.id)))) throw Error('The API returned invalid or too many tool calls.');
    return result;
  }
  function continueWith(body, provider, data, calls, results) {
    if (provider === 'compatible') {
      body.messages.push(data.choices[0].message);
      calls.forEach((call, index) => body.messages.push({role: 'tool', tool_call_id: call.id, content: JSON.stringify(results[index])}));
    } else if (provider === 'anthropic') {
      body.messages.push({role: 'assistant', content: data.content});
      body.messages.push({role: 'user', content: calls.map((call, index) => ({
        type: 'tool_result', tool_use_id: call.id, content: JSON.stringify(results[index]), is_error: !results[index].ok,
      }))});
    } else {
      body.contents.push(data.candidates[0].content);
      body.contents.push({role: 'user', parts: calls.map((call, index) => ({functionResponse: {
        name: call.name, ...(call.id ? {id: call.id} : {}), response: results[index],
      }}))});
    }
  }
  window.IFChatToolProtocol = {configure, calls, continueWith};
})();
