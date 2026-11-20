/* Wall-clock deadlines survive navigation, throttling and reloads. */
(() => {
  const key = 'if.pomodoro.v1';
  const names = {focus: 'Focus', short: 'Short break', long: 'Long break'};
  let state = {mode: 'focus', durations: {focus: 25, short: 5, long: 15}, remaining: 25 * 60000,
    status: 'ready', deadline: null, completed: 0};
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
        save();
        const message = `${names[state.mode]} complete. ${state.mode === 'focus' ? 'Time for a break.' : 'Ready when you are.'}`;
        if (window.IFHomeLayoutNotice) window.IFHomeLayoutNotice(message, true);
        if (!document.hidden) navigator.vibrate?.([120, 80, 120]);
      }
    }
    update();
  }
  function update() {
    if (!root) return;
    const seconds = Math.ceil(state.remaining / 1000);
    root.querySelector('.timer-face time').textContent = `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
    root.querySelector('.timer-toggle').textContent = state.status === 'running' ? 'Pause' : state.status === 'paused' ? 'Resume' : 'Start';
    root.querySelector('.timer-state').textContent = notice || (state.status === 'finished' ? `${names[state.mode]} complete.` : `${names[state.mode]} · ${state.status}`);
    root.querySelector('.timer-completed').textContent = `${state.completed} focus session(s) completed`;
    root.querySelectorAll('[data-timer-mode]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.timerMode === state.mode));
      button.disabled = state.status === 'running' || state.status === 'paused';
    });
    root.querySelectorAll('input').forEach(input => { input.disabled = state.status === 'running' || state.status === 'paused'; });
  }
  function reset() {
    state.status = 'ready';
    state.deadline = null;
    state.remaining = state.durations[state.mode] * 60000;
    save();
    update();
  }
  function mount(container) {
    root = container;
    root.innerHTML = `<section class="pomodoro-shell"><p class="eyebrow">ONE THING AT A TIME</p><h2>Tomato Clock</h2><p class="panel-subtitle">A little time, just for this.</p>
      <div class="timer-modes">${Object.entries(names).map(([mode, label]) => `<button type="button" data-timer-mode="${mode}">${label}</button>`).join('')}</div>
      <div class="timer-face"><time>25:00</time></div><p class="timer-state" role="status"></p>
      <div class="timer-actions"><button type="button" class="timer-toggle">Start</button><button type="button" class="timer-reset">Reset</button></div>
      <details class="timer-settings"><summary>Session lengths</summary>${Object.entries(names).map(([mode, label]) => `<label>${label}<input type="number" name="${mode}" min="1" max="180" step="1" value="${state.durations[mode]}"><span>min</span></label>`).join('')}</details>
      <p class="timer-completed"></p><p class="panel-note">Keeps time when you switch IF apps. If the phone suspends IF, the result appears when you return; this is not a background alarm.</p></section>`;
    root.querySelector('.timer-toggle').addEventListener('click', () => {
      tick();
      if (state.status === 'running') { state.status = 'paused'; state.deadline = null; }
      else {
        if (state.status === 'finished') state.remaining = state.durations[state.mode] * 60000;
        state.status = 'running';
        state.deadline = Date.now() + state.remaining;
      }
      save();
      update();
    });
    root.querySelector('.timer-reset').addEventListener('click', reset);
    root.querySelectorAll('[data-timer-mode]').forEach(button => button.addEventListener('click', () => {
      if (state.status === 'running' || state.status === 'paused') return;
      state.mode = button.dataset.timerMode;
      reset();
    }));
    root.querySelectorAll('input').forEach(input => input.addEventListener('change', () => {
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
      state.deadline = Date.now() + state.remaining;
      state.status = 'running';
      save();
      update();
    } else if (args.action === 'cancel') { reset(); }
    else if (args.action !== 'status') throw Error('Choose status, start or cancel.');
    return {mode: state.mode, status: state.status, remaining_seconds: Math.ceil(state.remaining / 1000), completed: state.completed,
      persistence: notice || 'saved', background_alarm: false};
  }
  window.IFPomodoro = {mount, unmount() { root = undefined; }, tick, tool};
})();
