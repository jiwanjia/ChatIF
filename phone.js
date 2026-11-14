const { initializeIconTheme, iconThemeSettingsMarkup, bindIconThemeSettings } = window.IFIconTheme;

const room = document.querySelector('.little-room');
const phoneHome = document.querySelector('.phone-home');
const entranceGesture = document.querySelector('.entrance-gesture');
const leaveButton = document.querySelector('.leave-room');
const appPanel = document.querySelector('.app-panel');
const panelContent = document.querySelector('.panel-content');
const backButton = document.querySelector('.back-home');
let entranceTimeout;
let activeAppButton;

initializeIconTheme(room);
window.IFAppearance.initialize(room);
window.IFCalls.initialize({
  minimize: closeApp,
  restore: () => openApp(document.querySelector('.app[data-app="phone"]'))
});

function updateRoomTime() {
  window.IFAnniversary.update();
  window.IFMessages.updateGreeting();
  const now = new Date();
  const hour = now.getHours();
  const period = hour < 5 || hour >= 20 ? 'night' : hour < 8 ? 'dawn' : hour < 17 ? 'day' : 'dusk';
  const clock = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const date = now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
  room.dataset.time = period;
  const sky = document.querySelector('.window-sky');
  const skyPath = `assets/sky-${period}.jpg`;
  if (sky.getAttribute('src') !== skyPath) sky.src = skyPath;
  document.querySelectorAll('.status-time, .large-time, .lock-time').forEach(element => {
    element.textContent = clock;
    element.dateTime = now.toISOString();
  });
  document.querySelector('.home-date').textContent = date;
  document.querySelector('.entrance-date').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function openRoom() {
  if (room.dataset.phase !== 'closed') return;
  room.dataset.phase = 'opening';
  entranceGesture.inert = true;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  entranceTimeout = setTimeout(() => {
    room.dataset.phase = 'open';
    phoneHome.inert = false;
    leaveButton.focus({ preventScroll: true });
  }, reducedMotion ? 0 : 850);
}

function closeRoom() {
  clearTimeout(entranceTimeout);
  closeApp();
  window.IFCalls.end();
  phoneHome.inert = true;
  room.dataset.phase = 'closed';
  entranceGesture.inert = false;
  entranceGesture.focus({ preventScroll: true });
}

const previews = {
  settings: iconThemeSettingsMarkup(),
  phone: '',
  messages: '',
  photo: '',
  contacts: '',
  playtogether: '<iframe class="together-frame" title="PlayTogether · Our little home" src="assets/playtogether/index.html#home"></iframe>',
  tomatoclock: '<p class="eyebrow">ONE THING AT A TIME</p><h2>番茄钟</h2><p class="panel-subtitle">一小段时间，只做一件事。</p><div class="timer-face"><time>25:00</time></div><p class="timer-state" aria-live="polite">准备好，就开始。</p><div class="timer-presets" aria-label="专注时长"><button data-minutes="15" aria-pressed="false">15 分钟</button><button data-minutes="25" aria-pressed="true">25 分钟</button><button data-minutes="45" aria-pressed="false">45 分钟</button></div><div class="timer-actions"><button class="timer-toggle">开始专注</button><button class="timer-reset">复位</button></div><p class="panel-note">交互预览 · 暂不实际计时或控制设备</p>'
};

function openApp(button) {
  window.IFAppearance.leave();
  window.IFContacts.unmount();
  window.IFMessages.unmount();
  window.IFAlbum.unmount();
  window.IFCalls.unmount();
  phoneHome.classList.add("is-app-open");
  activeAppButton = button;
  panelContent.innerHTML = previews[button.dataset.app];
  appPanel.hidden = false;
  appPanel.dataset.app = button.dataset.app;
  const titles = { settings: 'Settings', messages: 'Messages', phone: 'Phone', photo: 'Photo', contacts: 'Contacts', playtogether: 'PlayTogether' };
  backButton.textContent = titles[button.dataset.app] ? '‹ Home' : '‹ 主屏';
  appPanel.querySelector('.panel-header > span').textContent = titles[button.dataset.app] || '界面预览';
  [...phoneHome.children].forEach(element => { if (element !== appPanel) element.inert = true; });
  backButton.focus({ preventScroll: true });
  if (button.dataset.app === 'tomatoclock') bindTimerPreview();
  if (button.dataset.app === 'settings') bindIconThemeSettings(panelContent, room);
  if (button.dataset.app === 'messages') window.IFMessages.mount(panelContent);
  if (button.dataset.app === 'phone') window.IFCalls.mount(panelContent);
  if (button.dataset.app === 'photo') window.IFAlbum.mount(panelContent);
  if (button.dataset.app === 'contacts') window.IFContacts.mount(panelContent, id => {
    openApp(document.querySelector('[data-app="messages"]'));
    window.IFMessages.mount(panelContent, id);
  });
}

function closeApp() {
  window.IFAppearance.leave();
  window.IFContacts.unmount();
  window.IFMessages.unmount();
  window.IFAlbum.unmount();
  window.IFCalls.unmount();
  appPanel.hidden = true;
  panelContent.querySelector('.together-frame')?.remove();
  phoneHome.classList.remove("is-app-open");
  [...phoneHome.children].forEach(element => { element.inert = false; });
  activeAppButton?.focus({ preventScroll: true });
}

function bindTimerPreview() {
  let state = 'ready';
  const toggle = panelContent.querySelector('.timer-toggle');
  const status = panelContent.querySelector('.timer-state');
  const presets = [...panelContent.querySelectorAll('[data-minutes]')];
  toggle.addEventListener('click', () => {
    state = state === 'running' ? 'paused' : 'running';
    toggle.textContent = state === 'running' ? '暂停' : '继续专注';
    status.textContent = state === 'running' ? '专注中 · 界面演示' : '已暂停 · 界面演示';
    presets.forEach(button => { button.disabled = state === 'running'; });
  });
  const reset = () => {
    state = 'ready';
    toggle.textContent = '开始专注';
    status.textContent = '准备好，就开始。';
    presets.forEach(button => { button.disabled = false; });
  };
  panelContent.querySelector('.timer-reset').addEventListener('click', reset);
  presets.forEach(button => button.addEventListener('click', () => {
    presets.forEach(preset => preset.setAttribute('aria-pressed', String(preset === button)));
    panelContent.querySelector('.timer-face time').textContent = `${button.dataset.minutes}:00`;
    reset();
  }));
}

let gestureStart;
let previousTap;
entranceGesture.addEventListener('dblclick', openRoom);
entranceGesture.addEventListener('pointerdown', event => {
  gestureStart = { x: event.clientX, y: event.clientY, time: performance.now() };
  entranceGesture.setPointerCapture(event.pointerId);
});
entranceGesture.addEventListener('pointerup', event => {
  if (!gestureStart) return;
  const rise = gestureStart.y - event.clientY;
  const drift = Math.abs(gestureStart.x - event.clientX);
  const now = performance.now();
  if (rise > 55 && rise > drift * 1.5 && now - gestureStart.time < 1400) {
    previousTap = undefined;
    openRoom();
  } else if (event.pointerType !== 'mouse' && Math.abs(rise) < 12 && drift < 12) {
    const nearPrevious = previousTap && Math.hypot(previousTap.x - event.clientX, previousTap.y - event.clientY) < 24;
    if (nearPrevious && now - previousTap.time < 350) {
      previousTap = undefined;
      openRoom();
    } else previousTap = { x: event.clientX, y: event.clientY, time: now };
  }
  gestureStart = undefined;
});
entranceGesture.addEventListener('pointercancel', () => { gestureStart = undefined; });
entranceGesture.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  openRoom();
});
document.querySelector('.music-toggle').addEventListener('click', event => {
  const button = event.currentTarget;
  const playing = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(playing));
  button.setAttribute('aria-label', playing ? 'Pause preview' : 'Play preview');
  button.textContent = playing ? 'Ⅱ' : '▷';
  document.querySelector('.music-widget').classList.toggle('is-playing', playing);
  document.querySelector('.music-state').textContent = playing ? 'Playing preview · No track loaded' : 'No track loaded · Preview';
});
leaveButton.addEventListener('click', closeRoom);
backButton.addEventListener('click', closeApp);
document.querySelectorAll('[data-app]').forEach(button => button.addEventListener('click', () => openApp(button)));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || room.dataset.phase !== 'open') return;
  if (!appPanel.hidden && appPanel.dataset.app === 'contacts' && window.IFContacts.back()) return;
  if (!appPanel.hidden && appPanel.dataset.app === 'messages' && window.IFMessages.back()) return;
  if (!appPanel.hidden) closeApp();
  else closeRoom();
});
updateRoomTime();
setInterval(updateRoomTime, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateRoomTime(); });
