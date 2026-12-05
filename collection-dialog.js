/* Reusable local collection forms retain their fields when saving fails. */
(() => {
  function open(host, title, fields, submit, onSave) {
    const dialog = document.createElement('dialog');
    dialog.className = 'collection-dialog';
    dialog.innerHTML = `<form><header><h3>${window.IFContactsView.escape(title)}</h3><button type="button" data-close aria-label="Close">×</button></header>${fields}<p role="status"></p><button class="contacts-primary" type="submit">${submit}</button></form>`;
    host.append(dialog);
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove());
    dialog.querySelector('form').onsubmit = async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('[type=submit]');
      button.disabled = true;
      try { await onSave(form); dialog.close(); }
      catch (error) { dialog.querySelector('[role=status]').textContent = error.message; }
      finally { button.disabled = false; }
    };
    dialog.showModal();
    return dialog;
  }
  window.IFCollectionDialog = {open};
})();
