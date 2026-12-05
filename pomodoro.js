/* Wall-clock deadlines survive navigation, throttling and reloads. */
(() => {
  const key = 'if.pomodoro.v1';
  const names = {focus: 'Focus', short: 'Short break', long: 'Long break'};
  let state = {mode: 'focus', durations: {focus: 25, short: 5, long: 15}, remaining: 25 * 60000,
    status: 'ready', deadline: null, completed: 0};
  const isActive = () => state.status === 'running' || state.status === 'paused';
  let root;
  let notice = '';
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved && Object.hasOwn(names, saved.mode) && ['ready', 'running', 'paused', 'finished'].includes(saved.status)
        && Object.keys(names).every(mode => Number.isInteger(saved.durations?.[mode]) && saved.durations[mode] >= 1 && saved.durations[mode] <= 180)
        && Number.isFinite(saved.remaining) && saved.remaining >= 0 && saved.remaining <= 180 * 60000
        && (saved.status !== 'running' || Number.isFinite(saved.deadline))
        && Number.isInteger(saved.completed) && saved.completed >= 0) state = saved;
  } catch { notice = 'Saved timer could not be read. Ready for a new session.'; }
  state.title = typeof state.title === 'string' ? state.title.slice(0, 120) : '';
  state.tasks = Array.isArray(state.tasks) ? state.tasks.filter(task => typeof task.text === 'string' && typeof task.done === 'boolean').slice(0, 30).map((task,index) => ({...task, id:typeof task.id === 'string' ? task.id : `task-${index}`})) : [];
  state.total = Number.isFinite(state.total) && state.total > 0 ? state.total : state.durations[state.mode] * 60000;
  const esc = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
  let reminder;
  function scheduleReminder() {
    if (state.status === 'running') window.IFAndroidReminder?.schedule(state.deadline, state.mode);
    else window.IFAndroidReminder?.cancel();
  }
  function dismissReminder() {
    state.breakReminder = false;
    reminder?.remove(); reminder = undefined;
    window.IFAndroidReminder?.cancel();
    save();
  }
  function showReminder() {
    if (!state.breakReminder || document.hidden || reminder) return;
    reminder = document.createElement('dialog');
    reminder.className = 'timer-reminder';
    reminder.innerHTML = `<p class="eyebrow">A FRESH START</p><h2>Your break is over.</h2><p>Come back to IF for a little focus time, or lock your screen and put your phone down.</p><button type="button" data-return-focus>Return to focus</button><button type="button" data-return-lock>IF lock screen</button><button type="button" data-dismiss-reminder>Later</button>`;
    document.body.append(reminder);
    reminder.querySelector('[data-return-focus]').onclick = () => {
      dismissReminder(); state.mode = 'focus'; reset();
      document.querySelector('[data-app=tomatoclock]').click();
    };
    reminder.querySelector('[data-return-lock]').onclick = () => {
      dismissReminder(); document.querySelector('.leave-room').click();
    };
    reminder.querySelector('[data-dismiss-reminder]').onclick = dismissReminder;
    reminder.addEventListener('cancel', event => { event.preventDefault(); dismissReminder(); });
    reminder.showModal();
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { notice = 'Timer works now, but could not be saved for reopening.'; }
  }
  function tick() {
    if (state.status === 'running') {
      state.remaining = Math.max(0, state.deadline - Date.now());
      if (!state.remaining) {
        state.status = 'finished';
        state.deadline = null;
        if (state.mode === 'focus') state.completed++;
        if (state.mode !== 'focus') state.breakReminder = true;
        save();
        const message = `${names[state.mode]} complete. ${state.mode === 'focus' ? 'Time for a break.' : 'Return to IF to focus, or lock your screen.'}`;
        if (window.IFHomeLayoutNotice) window.IFHomeLayoutNotice(message, true);
        if (!document.hidden) navigator.vibrate?.([120, 80, 120]);
      }
    }
    showReminder();
    update();
  }
  function update() {
    if (!root) return;
    const seconds = Math.ceil(state.remaining / 1000);
    root.querySelector('.timer-face time').textContent = `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
    root.querySelector('.timer-face').style.setProperty('--timer-progress', `${Math.min(1, Math.max(0, 1 - state.remaining / state.total)) * 360}deg`);
    root.querySelector('.timer-face').setAttribute('aria-label', `${Math.round((1 - state.remaining / state.total) * 100)} percent complete`);
    root.querySelector('.timer-toggle').textContent = state.status === 'running' ? 'Pause' : state.status === 'paused' ? 'Resume' : 'Start';
    root.querySelector('.timer-state').textContent = notice || (state.status === 'finished' ? `${names[state.mode]} complete.` : `${names[state.mode]} · ${state.status}`);
    root.querySelector('.timer-completed').textContent = `${state.completed} focus session(s) completed`;
    const activeTimer = isActive();
    root.querySelector('.timer-title').textContent = state.title || 'Choose a task in A little plan.';
    root.querySelectorAll('.timer-plans input, .timer-plans button').forEach(control => { control.disabled = activeTimer; });
    root.querySelectorAll('[data-timer-mode]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.timerMode === state.mode));
      button.disabled = state.status === 'running' || state.status === 'paused';
    });
    root.querySelectorAll('[data-focus-task]').forEach(button => {
      const task = state.tasks[Number(button.dataset.focusTask)];
      const active = task.id === state.activeTaskId && state.mode === 'focus';
      button.disabled = activeTimer || task.done;
      button.setAttribute('aria-pressed', String(active));
      button.querySelector('small').textContent = task.done ? 'Completed' : active && state.status === 'running' ? 'Focusing' : active && state.status === 'paused' ? 'Paused' : 'Tap to focus';
    });
    root.querySelectorAll('.timer-settings input').forEach(input => { input.disabled = state.status === 'running' || state.status === 'paused'; });
  }
  function reset() {
    state.status = 'ready';
    state.deadline = null;
    state.remaining = state.durations[state.mode] * 60000;
    state.total = state.remaining;
    scheduleReminder();
    save();
    update();
  }
  function focusTask(index) {
    tick();
    const task = state.tasks[index];
    if (!task || task.done) throw Error('Choose an unfinished task.');
    if (isActive()) throw Error('Reset the current timer before choosing a task. Use Pause or Resume for this session.');
    dismissReminder();
    notice = '';
    state.mode = 'focus';
    state.remaining = state.durations.focus * 60000;
    state.total = state.remaining;
    state.title = task.text;
    state.activeTaskId = task.id;
    state.status = 'running';
    state.deadline = Date.now() + state.remaining;
    scheduleReminder();
    save();
    update();
    return {title:state.title, status:state.status, remaining_seconds:Math.ceil(state.remaining / 1000)};
  }
  function mount(container) {
    root = container;
    root.innerHTML = `<section class="pomodoro-shell"><p class="eyebrow">ONE THING AT A TIME</p><h2>Tomato Clock</h2><p class="panel-subtitle">A little time, just for this.</p>
      <p class="timer-title" aria-label="Current task">${esc(state.title)}</p>
      <div class="timer-modes">${Object.entries(names).map(([mode, label]) => `<button type="button" data-timer-mode="${mode}">${label}</button>`).join('')}</div>
      <div class="timer-face"><div><span>MAKE A LITTLE SPACE</span><time>25:00</time><small>one moment at a time</small></div></div><p class="timer-state" role="status"></p>
      <div class="timer-actions"><button type="button" class="timer-toggle">Start</button><button type="button" class="timer-reset">Reset</button></div>
      <section class="timer-plans"><header><h3>A little plan</h3><span>ONE STEP AT A TIME</span></header><ul class="timer-task-list"></ul><form class="timer-task-add"><input name="task" maxlength="120" placeholder="Something you want to do" aria-label="New task" required><button aria-label="Add task">＋</button></form><p class="timer-task-status" role="status"></p></section>
      <details class="timer-settings"><summary>Session lengths</summary>${Object.entries(names).map(([mode, label]) => `<label>${label}<input type="number" name="${mode}" min="1" max="180" step="1" value="${state.durations[mode]}"><span>min</span></label>`).join('')}</details>
      <p class="timer-completed"></p><p class="panel-note">Focus and break reminders can notify you outside IF when Android notifications are allowed. System sleep may delay reminders.</p></section>`;
    function renderTasks() {
      root.querySelector('.timer-task-list').innerHTML = state.tasks.map((task, index) => `<li><input type="checkbox" data-task="${index}" aria-label="Complete task: ${esc(task.text)}" ${task.done ? 'checked' : ''}><button type="button" class="timer-task-start" data-focus-task="${index}"><span>${esc(task.text)}</span><small>Tap to focus</small></button><button type="button" data-remove-task="${index}" aria-label="Remove task">×</button></li>`).join('');
    }
    renderTasks();
    root.querySelector('.timer-task-add').addEventListener('submit', event => {
      event.preventDefault();
      if (isActive()) return;
      const input = event.target.elements.task;
      if (!input.value.trim()) return;
      if (state.tasks.length >= 30) { root.querySelector('.timer-task-status').textContent = 'Keep up to 30 tasks here.'; return; }
      state.tasks.push({id:crypto.randomUUID(), text: input.value.trim().slice(0, 120), done: false});
      input.value = ''; save(); renderTasks(); update();
    });
    root.querySelector('.timer-task-list').addEventListener('change', event => {
      if (!event.target.matches('[data-task]')) return;
      if (isActive()) { event.target.checked = state.tasks[Number(event.target.dataset.task)].done; return; }
      state.tasks[Number(event.target.dataset.task)].done = event.target.checked; save(); update();
    });
    root.querySelector('.timer-task-list').addEventListener('click', event => {
      if (isActive()) return;
      const start = event.target.closest('[data-focus-task]');
      if (start) {
        try {
          focusTask(Number(start.dataset.focusTask));
          root.querySelector('.timer-task-status').textContent = '';
          root.querySelector('.timer-title').scrollIntoView({block:'start', behavior:'smooth'});
        } catch (error) { root.querySelector('.timer-task-status').textContent = error.message; }
      }
      const button = event.target.closest('[data-remove-task]');
      if (button) {
        const index = Number(button.dataset.removeTask);
        if (state.tasks[index].id === state.activeTaskId) { state.activeTaskId = null; state.title = ''; }
        state.tasks.splice(index, 1);
        save(); renderTasks(); update();
      }
    });
    root.querySelector('.timer-toggle').addEventListener('click', () => {
      tick();
      if (state.status === 'running') { state.status = 'paused'; state.deadline = null; }
      else {
        if (state.status === 'finished') { state.remaining = state.durations[state.mode] * 60000; state.total = state.remaining; }
        state.status = 'running';
        state.deadline = Date.now() + state.remaining;
      }
      scheduleReminder();
      save();
      update();
    });
    root.querySelector('.timer-reset').addEventListener('click', reset);
    root.querySelectorAll('[data-timer-mode]').forEach(button => button.addEventListener('click', () => {
      if (state.status === 'running' || state.status === 'paused') return;
      state.mode = button.dataset.timerMode;
      reset();
    }));
    root.querySelectorAll('.timer-settings input').forEach(input => input.addEventListener('change', () => {
      if (isActive()) { input.value = state.durations[input.name]; return; }
      const value = Number(input.value);
      if (!Number.isInteger(value) || value < 1 || value > 180) {
        input.value = state.durations[input.name];
        notice = 'Use a whole number from 1 to 180 minutes.';
      } else {
        notice = '';
        state.durations[input.name] = value;
        if (input.name === state.mode) reset();
        save();
      }
      update();
    }));
    tick();
  }
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  function tool(args) {
    tick();
    if (args.action === 'start') {
      if (['running', 'paused'].includes(state.status)) throw Error('A timer is already active. Cancel it explicitly before starting another.');
      const mode = args.mode || 'focus';
      const minutes = args.minutes ?? state.durations[mode];
      if (!Object.hasOwn(names, mode) || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) throw Error('Choose focus/short/long and 1–180 whole minutes.');
      state.mode = mode;
      state.remaining = minutes * 60000;
      state.total = state.remaining;
      state.deadline = Date.now() + state.remaining;
      state.status = 'running';
      scheduleReminder();
      save();
      update();
    } else if (args.action === 'cancel') { reset(); }
    else if (args.action !== 'status') throw Error('Choose status, start or cancel.');
    return {mode: state.mode, status: state.status, remaining_seconds: Math.ceil(state.remaining / 1000), completed: state.completed,
      title: state.title, tasks: state.tasks, persistence: notice || 'saved', background_alarm: Boolean(window.IFAndroidReminder)};
  }
  function startNote(note) {
    if (note?.author !== 'user' || typeof note.title !== 'string' || !note.title.trim()) throw Error('Save a titled private note first.');
    tick();
    if (isActive()) throw Error('Reset the current timer before starting a note.');
    dismissReminder();
    const previousTitle = state.title;
    const previousTask = state.activeTaskId;
    state.title = note.title.trim().slice(0, 120);
    state.activeTaskId = null;
    try { return tool({action: 'start', mode: 'focus'}); }
    catch (error) { state.title = previousTitle; state.activeTaskId = previousTask; throw error; }
  }
  window.IFPomodoro = {startNote, mount, unmount() { root = undefined; }, tick, tool, focusTask};
})();
