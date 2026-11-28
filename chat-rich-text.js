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
      if (line.startsWith('```')) {
        const code = [];
        while (++index < lines.length && !lines[index].startsWith('```')) code.push(lines[index]);
        result.push(`<pre><code>${escape(code.join('\n'))}</code></pre>`);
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
  window.IFChatRichText = {render};
})();
