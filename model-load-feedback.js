/* Shared visible states for Mind and Voice model-directory requests. */
(() => {
  function markup(attribute) {
    return `<button type="button" class="api-manager-secondary model-refresh" ${attribute} data-load-state="idle"><span>Refresh models</span><span class="model-refresh-result" aria-hidden="true"></span></button>`;
  }
  function set(button, state) {
    button.dataset.loadState = state;
    button.disabled = state === 'loading';
    button.setAttribute('aria-busy', String(state === 'loading'));
    const labels = {idle:'Refresh models',loading:'Loading models',success:'Model list loaded',error:'Could not load models'};
    button.setAttribute('aria-label', labels[state]);
    button.title = state === 'success' ? 'Model list loaded; generation was not tested.' : '';
    button.querySelector('.model-refresh-result').textContent = {idle:'',loading:'↻',success:'✓',error:'×'}[state];
  }
  window.IFModelLoadFeedback = {markup,set};
})();
