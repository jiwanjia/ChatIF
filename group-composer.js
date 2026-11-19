/* Select real saved contacts without duplicating Contacts management. */
(() => {
  let panel;
  function close() { panel?.remove(); panel = null; }
  function mount(container, onCreated) {
    close();
    const esc = window.IFMessagesView.escapeText;
    const contacts = window.IFContactsStore.list();
    panel = document.createElement('section');
    panel.className = 'chat-group-composer';
    panel.setAttribute('aria-label', 'Create group');
    panel.innerHTML = `<header><h3>Create group</h3><button type="button" data-group-cancel aria-label="Cancel group">×</button></header>
      <form><label>Group name<input name="groupName" maxlength="60" required></label>
      <fieldset><legend>Choose 2–8 companions</legend>${contacts.length ? contacts.map(contact => `<label class="chat-group-member"><input type="checkbox" name="members" value="${esc(contact.id)}"><span>${esc(contact.name)}</span></label>`).join('') : '<p>Add companions in Contacts first.</p>'}</fieldset>
      <p role="status"></p><button type="submit" ${contacts.length < 2 ? 'disabled' : ''}>Create group</button></form>`;
    container.querySelector('.chat-page-scroll').prepend(panel);
    panel.querySelector('[data-group-cancel]').addEventListener('click', close);
    panel.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      const members = [...form.querySelectorAll('[name=members]:checked')].map(input => input.value);
      try {
        const group = window.IFContactsStore.saveGroup(form.elements.groupName.value, members);
        close();
        onCreated(group);
      } catch (error) { panel.querySelector('[role=status]').textContent = error.message; }
    });
    panel.querySelector('[name=groupName]').focus();
  }
  window.IFGroupComposer = {mount, close};
})();
