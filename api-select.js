/* In-page menus preserve the existing API form's values and change events. */
(() => {
  const selector = '.api-settings-page select, .voice-model-choices select, .notes-shell select, .album-shell select, .collection-dialog select';
  const controls = new WeakMap();
  let nextId = 0;
  let opened;

  function close(focus = false) {
    if (!opened) return;
    opened.menu.hidden = true;
    opened.button.setAttribute('aria-expanded', 'false');
    if (focus) opened.button.focus();
    opened = undefined;
  }

  function enhance(select) {
    if (!select.matches(selector)) return;
    let control = controls.get(select);
    if (!control) {
      const shell = document.createElement('span');
      shell.className = 'api-select';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'api-select-trigger';
      button.setAttribute('aria-haspopup', 'listbox');
      button.setAttribute('aria-expanded', 'false');
      const menu = document.createElement('span');
      menu.className = 'api-select-menu';
      menu.id = 'api-select-' + ++nextId;
      menu.setAttribute('role', 'listbox');
      menu.hidden = true;
      button.setAttribute('aria-controls', menu.id);
      shell.append(button, menu);
      select.after(shell);
      select.hidden = true;
      control = {select, shell, button, menu};
      controls.set(select, control);
      button.addEventListener('click', event => {
        event.preventDefault();
        if (opened === control) { close(); return; }
        close();
        enhance(select);
        opened = control;
        menu.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        (menu.querySelector('[aria-selected=true]:not(:disabled)') || menu.querySelector('button:not(:disabled)'))?.focus();
      });
      select.addEventListener('change', () => enhance(select));
      select.addEventListener('invalid', event => {
        event.preventDefault();
        button.focus();
        button.setAttribute('aria-invalid', 'true');
        const status = select.closest('form')?.querySelector('.api-manager-status');
        if (status) status.textContent = button.getAttribute('aria-label') + ': ' + select.validationMessage;
      });
      shell.addEventListener('keydown', event => {
        if (event.key === 'Escape' && opened === control) {
          event.preventDefault(); event.stopPropagation(); close(true);
        } else if (event.key === 'Tab') close();
        else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          if (opened !== control) button.click();
          const options = [...menu.querySelectorAll('button:not(:disabled)')];
          const index = options.indexOf(document.activeElement);
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
          options[next]?.focus();
        }
      });
    }
    const label = select.getAttribute('aria-label') || select.closest('label')?.querySelector('span')?.textContent || 'Choose an option';
    control.button.textContent = select.selectedOptions[0]?.textContent || 'Choose an option';
    control.button.setAttribute('aria-label', label + ': ' + control.button.textContent);
    control.button.disabled = select.disabled;
    control.button.removeAttribute('aria-invalid');
    control.menu.setAttribute('aria-label', label);
    control.menu.replaceChildren(...[...select.options].filter(option => !option.hidden).map(option => {
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(option.selected));
      item.disabled = option.disabled;
      item.textContent = option.textContent;
      item.addEventListener('click', event => {
        event.preventDefault();
        select.value = option.value;
        close(true);
        select.dispatchEvent(new Event('input', {bubbles: true}));
        select.dispatchEvent(new Event('change', {bubbles: true}));
        enhance(select);
      });
      return item;
    }));
  }

  document.addEventListener('pointerdown', event => {
    if (opened && !opened.shell.contains(event.target)) close();
  });
  document.addEventListener('input', event => {
    if (event.target.matches(selector)) enhance(event.target);
  });
  const observer = new MutationObserver(records => {
    const selects = new Set();
    for (const record of records) {
      const select = record.target.closest?.('select');
      if (select) selects.add(select);
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(selector)) selects.add(node);
        node.querySelectorAll(selector).forEach(item => selects.add(item));
      }
    }
    selects.forEach(select => { if (select.isConnected) enhance(select); });
    if (opened && !opened.select.isConnected) close();
  });
  observer.observe(document.body, {subtree: true, childList: true, attributes: true,
    attributeFilter: ['disabled', 'hidden', 'label', 'selected', 'value']});
  document.querySelectorAll(selector).forEach(enhance);
})();
