/* Wuxiang form controls keep named values compatible with draft capture. */
(() => {
  const esc = value => window.IFContactsView.escape(value ?? '');
  function dropdown(name,label,options,value) {
    const selected = options.find(option => option[0] === value) || options[0];
    return `<div class="contacts-field"><span>${esc(label)}</span><details class="worldbook-select"><summary aria-haspopup="listbox" aria-label="${esc(label)}"><span>${esc(selected?.[1] || '')}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg></summary><input type="hidden" name="${name}" value="${esc(value)}"><div role="listbox" aria-label="${esc(label)}">${options.map(([id,text]) => `<button type="button" role="option" aria-selected="${id === value}" data-world-choice="${name}" data-value="${esc(id)}">${esc(text)}<span aria-hidden="true">${id === value ? '✓' : ''}</span></button>`).join('')}</div></details></div>`;
  }
  function keywords(name,label,values) {
    return `<div class="contacts-field"><span>${label}</span><div class="worldbook-chip-field"><input type="hidden" name="${name}" value="${esc(values.join('\n'))}"><div class="worldbook-chips">${values.map((key,index) => `<span class="worldbook-chip"><span>${esc(key)}</span><button type="button" data-key-name="${name}" data-key-index="${index}" aria-label="Remove keyword ${esc(key)}">×</button></span>`).join('')}<span class="worldbook-chip-new"><input name="${name}Draft" aria-label="${label} — new keyword" placeholder="New keyword" maxlength="200"><button type="button" data-key-add="${name}" aria-label="Add ${label.toLowerCase()}">${window.IFActionIcons.render('pencil')}</button></span></div></div></div>`;
  }
  function keydown(event) {
    if (event.target.matches('.worldbook-chip-new input') && event.key === 'Enter') {
      event.preventDefault(); event.target.nextElementSibling.click(); return;
    }
    const select = event.target.closest('.worldbook-select');
    if (!select) return;
    const options = [...select.querySelectorAll('[role=option]')];
    const index = options.indexOf(document.activeElement);
    if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
      event.preventDefault(); select.open = true;
      let next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length-1 : index < 0 ? Math.max(0,options.findIndex(option => option.getAttribute('aria-selected') === 'true')) : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options[next]?.focus();
    } else if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();select.open = false;select.querySelector('summary').focus();}
  }
  window.IFWorldbookControls = {dropdown,keywords,keydown};
})();
