/* A small escaped Markdown projection; original text remains the API/history source. */
(() => {
  const escape = value => window.IFMessagesView.escapeText(value);
  function inline(text) {
    const code = [];
    return escape(text).replace(/`([^`]+)`/g, (_, value) => `\u0000${code.push(`<code>${value}</code>`) - 1}\u0000`)
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
      .replace(/\u0000(\d+)\u0000/g, (_, index) => code[index]);
  }
  function render(value) {
    const lines = String(value).replace(/\u0000/g, '').split('\n');
    const result = [];
    const cells = line => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      const fence = line.match(/^\s*(`{3,}|~{3,})([^\s]*)\s*$/);
      if (fence) {
        const code = [];
        const closing = new RegExp(`^\\s*${fence[1][0]}{${fence[1].length},}\\s*$`);
        while (++index < lines.length && !closing.test(lines[index])) code.push(lines[index]);
        result.push(`<div class="chat-code-block"><button type="button" data-copy-code aria-label="Copy code" title="Copy code"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg></button><span class="chat-code-status" role="status"></span><pre><code>${escape(code.join('\n'))}</code></pre></div>`);
      } else if (line.includes('|') && lines[index + 1]?.includes('|') && cells(lines[index + 1]).every(cell => /^:?-{3,}:?$/.test(cell))) {
        const header = cells(line);
        const rows = [];
        index++;
        while (index + 1 < lines.length && lines[index + 1].includes('|')) rows.push(cells(lines[++index]));
        result.push(`<div class="chat-table-scroll"><table><thead><tr>${header.map(cell => `<th>${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${header.map((_, i) => `<td>${inline(row[i] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      } else result.push(`<p>${inline(line) || '<br>'}</p>`);
    }
    return result.join('');
  }
  function parts(value) {
    const lines = String(value).split('\n');
    const result = [];
    let markdown = [];
    const flush = () => {
      if (markdown.length) result.push({text:markdown.join('\n')});
      markdown = [];
    };
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      const fence = line.match(/^\s*(`{3,}|~{3,})(\w*)\s*$/);
      if (fence) {
        const end = lines.findIndex((candidate, offset) => offset > index && candidate.trim() === fence[1]);
        if (end < 0) { markdown.push(...lines.slice(index)); break; }
        if (fence[2].toLowerCase() === 'html') {
          flush();
          result.push({html:lines.slice(index + 1, end).join('\n')});
        } else markdown.push(...lines.slice(index, end + 1));
        index = end;
        continue;
      }
      const root = line.match(/^\s*(?:<!doctype html>\s*)?<(html|head|body|style|script|div|section|article|main|details|table|form|button|p|span|ul|ol|h[1-6]|svg)\b/i);
      if (root || /^\s*<!doctype html>\s*$/i.test(line)) {
        const tag = root?.[1] || 'html';
        const remaining = lines.slice(index).join('\n');
        const tags = new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi');
        let depth = 0;
        let end = -1;
        for (const match of remaining.matchAll(tags)) {
          depth += match[0].startsWith('</') ? -1 : 1;
          if (depth === 0) { end = match.index + match[0].length; break; }
        }
        if (end >= 0) {
          flush();
          result.push({html:remaining.slice(0, end)});
          const consumed = remaining.slice(0, end).split('\n').length;
          const rest = lines[index + consumed - 1].slice(remaining.slice(0, end).split('\n').at(-1).length);
          if (rest.trim()) {
            const tail = parts(rest);
            result.push(...tail);
          }
          index += consumed - 1;
          continue;
        }
      }
      markdown.push(line);
    }
    flush();
    const joined = [];
    for (const part of result) {
      const previous = joined.at(-1);
      if (part.html !== undefined && previous?.html !== undefined) previous.html += '\n' + part.html;
      else if (part.text?.trim() || part.html !== undefined) joined.push(part);
    }
    return joined;
  }
  function messageParts(value, chatty) {
    return parts(value).flatMap(part => {
      if (part.html !== undefined || !chatty) return [part];
      const result = [];
      const lines = part.text.split('\n');
      for (let index = 0; index < lines.length; index++) {
        const fence = lines[index].match(/^\s*(`{3,}|~{3,})/);
        if (fence) {
          const code = [lines[index]];
          const closing = new RegExp(`^\\s*${fence[1][0]}{${fence[1].length},}\\s*$`);
          while (++index < lines.length) {
            code.push(lines[index]);
            if (closing.test(lines[index])) break;
          }
          result.push({text:code.join('\n')});
        } else result.push(...window.IFChatAppearance.sentences(lines[index]).map(text => ({text})));
      }
      return result;
    }).filter(part => part.html !== undefined || part.text?.trim());
  }
  function orderedParts(text, chatty, trace, offsets) {
    if (!Array.isArray(offsets) || !Array.isArray(trace) || offsets.length !== trace.length || !offsets.length
        || offsets.some((offset,index) => !Number.isInteger(offset) || offset < 0 || offset > text.length || (index > 0 && offset < offsets[index - 1]))) return messageParts(text,chatty);
    const result = [];
    let start = 0;
    offsets.forEach((offset,index) => {
      result.push(...messageParts(text.slice(start,offset).replace(/^\n+|\n+$/g,''),chatty));
      const previous = result.at(-1);
      if (previous?.tools && start === offset) previous.tools.push(trace[index]);
      else result.push({tools:[trace[index]]});
      start = offset;
    });
    result.push(...messageParts(text.slice(start).replace(/^\n+|\n+$/g,''),chatty));
    return result;
  }
  globalThis.document?.addEventListener('click', async event => {
    const button = event.target.closest('[data-copy-code]');
    if (!button) return;
    const block = button.closest('.chat-code-block');
    const status = block.querySelector('[role=status]');
    try {
      await window.IFMessageActions.copy(block.querySelector('code').textContent);
      status.textContent = 'Copied';
    } catch (error) { status.textContent = error.message; }
  });
  window.IFChatRichText = {render, parts, messageParts, orderedParts};
})();
