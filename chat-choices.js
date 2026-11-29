/* Structured questions, page drafts and the native chat answer dialog. */
(() => {
  const drafts = new Map();
  let dispose;
  const esc = value => window.IFMessagesView.escapeText(value);
  function validate(value) {
    if (!Array.isArray(value) || value.length < 1 || value.length > 5) throw Error('Use one to five questions.');
    return value.map(item => {
      if (!item || typeof item !== 'object' || Object.keys(item).some(key => !['question','options'].includes(key))
          || typeof item.question !== 'string' || !item.question.trim() || item.question.length > 300
          || !Array.isArray(item.options) || item.options.length < 2 || item.options.length > 6
          || item.options.some(option => typeof option !== 'string' || !option.trim() || option.length > 200)) throw Error('Use a question and two to six short options.');
      const options = item.options.map(option => option.trim());
      if (new Set(options).size !== options.length) throw Error('Use distinct options.');
      return {question:item.question.trim(),options};
    });
  }
  function answerText(questions, answers) {
    const checked = validate(questions);
    if (!Array.isArray(answers) || answers.length !== checked.length || answers.some(value => typeof value !== 'string' || !value.trim() || value.length > 400)) throw Error('Answer every question.');
    return checked.map((item,index) => `${item.question}\n${answers[index].trim()}`).join('\n\n');
  }
  function markup(message,index) {
    if (!message.questions?.length) return '';
    return `<button class="chat-question-reference" type="button" data-open-questions="${index}"><span>${esc(message.questions[0].question)}</span><small>${message.questions.length} question(s) · Open choices ↗</small></button>`;
  }
  function close() { dispose?.(); dispose = undefined; }
  function bind(root, {id,history,busy,send}) {
    const entries = history.map((message,index) => ({message,index})).filter(entry => entry.message.questions?.length);
    const stateFor = entry => {
      const key = `${id}:${entry.message.id || entry.index}`;
      if (!drafts.has(key)) drafts.set(key,{page:0,answers:[],custom:[],dismissed:false,sending:false,submitted:false});
      return drafts.get(key);
    };
    function open(entry) {
      close();
      const questions = validate(entry.message.questions);
      const state = stateFor(entry);
      const answered = state.submitted || history.slice(entry.index + 1).some(message => message.from === 'me');
      const focus = document.activeElement;
      const dialog = document.createElement('section');
      dialog.className = 'chat-choice-overlay';
      dialog.setAttribute('role','dialog');
      dialog.setAttribute('aria-modal','true');
      dialog.setAttribute('aria-label','Choose your answer');
      const theme = getComputedStyle(root.querySelector('.chat-thread'));
      for (const property of ['--chat-surface','--chat-surface-ink']) dialog.style.setProperty(property,theme.getPropertyValue(property));
      (root.closest('.app-panel') || root).append(dialog);
      dispose = () => {
        dialog.remove();
        if (focus?.isConnected) focus.focus({preventScroll:true});
      };
      const dismiss = () => { if (!state.sending) { state.dismissed = true; close(); } };
      dialog.addEventListener('click',event => { if (event.target === dialog) dismiss(); });
      dialog.addEventListener('keydown',event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismiss(); }
        if (event.key !== 'Tab') return;
        const elements = [...dialog.querySelectorAll('button:not(:disabled),textarea:not(:disabled)')];
        const index = elements.indexOf(document.activeElement);
        event.preventDefault(); elements[(index + (event.shiftKey ? elements.length - 1 : 1)) % elements.length]?.focus();
      });
      async function answer(value) {
        if (state.sending || answered) return;
        state.answers[state.page] = value;
        if (state.page < questions.length - 1) { state.page++; draw(); return; }
        if (busy()) { status('Wait for the current reply to finish.'); return; }
        state.sending = true;
        dialog.querySelectorAll('button,textarea').forEach(element => {element.disabled = true;});
        try {
          const current = window.IFContactsStore.thread(id)[entry.index];
          if (JSON.stringify(current) !== JSON.stringify(entry.message)) throw Error('These questions changed. Reopen them from chat.');
          const sent = await send(answerText(questions,state.answers));
          if (!sent) throw Error(window.IFContactsStore.notice() || 'Could not send. Your answers are kept.');
          state.submitted = true;
          state.dismissed = true;
          if (dialog.isConnected) close();
        } catch (error) {
          state.sending = false;
          if (dialog.isConnected) { draw(false); status(error.message); }
        } finally { state.sending = false; }
      }
      function status(text) { dialog.querySelector('[role=status]').textContent = text; }
      function draw(focusInput = false) {
        const item = questions[state.page];
        dialog.innerHTML = `<div class="chat-choice-card"><header><small>${state.page + 1} / ${questions.length}</small><button type="button" data-choice-close aria-label="Close questions">×</button></header><h3>${esc(item.question)}</h3><div class="chat-choice-options">${item.options.map((option,index) => `<button type="button" data-choice-option="${index}" aria-pressed="${state.answers[state.page] === option}" ${answered ? 'disabled' : ''}><span>${index + 1}</span><strong>${esc(option)}</strong></button>`).join('')}</div><form class="chat-choice-custom"><textarea rows="2" maxlength="400" aria-label="Your own answer" placeholder="Type your own answer…" ${answered ? 'disabled' : ''}>${esc(state.custom[state.page] || '')}</textarea><button type="submit" aria-label="${state.page + 1 === questions.length ? 'Send answers' : 'Next question'}" ${answered ? 'disabled' : ''}>↑</button></form><footer><button type="button" data-choice-back ${state.page === 0 ? 'disabled' : ''}>Back</button>${answered && state.page < questions.length - 1 ? '<button type="button" data-choice-next>Next</button>' : ''}<p role="status">${answered ? 'Answered in chat.' : 'Choose an option or write your own answer.'}</p></footer></div>`;
        dialog.querySelector('[data-choice-close]').onclick = dismiss;
        dialog.querySelector('[data-choice-back]').onclick = () => {state.page--;draw();};
        const next = dialog.querySelector('[data-choice-next]');
        if (next) next.onclick = () => {state.page++;draw();};
        dialog.querySelectorAll('[data-choice-option]').forEach(button => {button.onclick = () => answer(item.options[Number(button.dataset.choiceOption)]);});
        const input = dialog.querySelector('textarea');
        input.oninput = () => {state.custom[state.page] = input.value;};
        dialog.querySelector('form').onsubmit = event => {
          event.preventDefault();
          if (input.value.trim()) answer(input.value.trim());
          else { status('Write an answer or choose an option.'); input.focus(); }
        };
        (focusInput ? input : dialog.querySelector('[data-choice-close]')).focus({preventScroll:true});
      }
      draw();
    }
    root.querySelectorAll('[data-open-questions]').forEach(button => button.addEventListener('click',() => {
      const entry = entries.find(item => item.index === Number(button.dataset.openQuestions));
      if (entry) open(entry);
    }));
    const latest = entries.at(-1);
    if (latest && !history.slice(latest.index + 1).some(message => message.from === 'me') && !busy() && !stateFor(latest).dismissed) open(latest);
  }
  window.IFChatChoices = {validate,answerText,markup,bind,close};
})();
