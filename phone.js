const { initializeIconTheme, iconThemeSettingsMarkup, bindIconThemeSettings } = window.IFIconTheme;

const room = document.querySelector('.little-room');
const phoneHome = document.querySelector('.phone-home');
const entranceGesture = document.querySelector('.entrance-gesture');
const leaveButton = document.querySelector('.leave-room');
const appPanel = document.querySelector('.app-panel');
const panelContent = document.querySelector('.panel-content');
const appHomeButton = document.querySelector('.app-home');
let entranceTimeout;
let activeAppButton;

initializeIconTheme(room);
room.dataset.edition = window.IFEdition.personal ? 'personal' : 'public';
room.dataset.nativeApp = String(typeof window.IFAndroidFiles !== 'undefined');
if (window.IFEdition.personal) {
  document.querySelector('.room-art').src = 'assets/mint-room-soft-v6.png';
  room.style.setProperty('--if-chat-cover', 'url("assets/profile/forest-mist.jpg")');
  room.style.setProperty('--if-chat-cover-detail', 'url("assets/profile/rose-light.jpg")');
}
window.IFAppearance.initialize(room);
window.IFOurProfiles.initialize(room);
window.IFCalls.initialize({
  minimize: closeApp,
  restore: () => openApp(document.querySelector('.app[data-app="phone"]')),
  openProfile(id) {
    openApp(document.querySelector('.app[data-app="contacts"]'));
    window.IFContacts.openProfile(id);
  }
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
    if (window.IFScheduledCalls?.state().status === 'ringing') openApp(document.querySelector('[data-app="phone"]'));
  }, reducedMotion ? 0 : 850);
}

function closeRoom() {
  clearTimeout(entranceTimeout);
  closeApp();
  phoneHome.inert = true;
  room.dataset.phase = 'closed';
  entranceGesture.inert = false;
  entranceGesture.focus({ preventScroll: true });
}

document.addEventListener('if-call-invitation', () => {
  if (window.IFScheduledCalls.state().status !== 'ringing') return;
  if (room.dataset.phase === 'closed') openRoom();
  else if (room.dataset.phase === 'open' && (appPanel.hidden || appPanel.dataset.app !== 'phone')) {
    openApp(document.querySelector('[data-app="phone"]'));
  }
});

const previews = {
  settings: iconThemeSettingsMarkup(),
  phone: '',
  messages: '',
  photo: '',
  contacts: '',
  playtogether: '<iframe class="together-frame" title="PlayTogether · Our little home" src="assets/playtogether/index.html#home"></iframe>',
  files: '',
  tools: '',
  notes: '',
  music: '',
  worldbook: '',
  tomatoclock: ''
};

function openApp(button) {
  window.IFWorldbookApp.unmount();
  window.IFMusicApp.unmount();
  window.IFAPISettings.unmount();
  window.IFOurProfiles.leave();
  window.IFAppearance.leave();
  window.IFContacts.unmount();
  window.IFMessages.unmount();
  window.IFAlbum.unmount();
  window.IFFiles.unmount();
  window.IFPomodoro.unmount();
  window.IFToolsApp.unmount();
  window.IFNotebook.unmount();
  window.IFCalls.unmount();
  phoneHome.classList.add("is-app-open");
  activeAppButton = button;
  panelContent.innerHTML = previews[button.dataset.app];
  appPanel.hidden = false;
  appPanel.dataset.app = button.dataset.app;
  const titles = { settings: 'Settings', messages: 'Messages', phone: 'Phone', photo: 'Photo', contacts: 'Contacts', playtogether: 'PlayTogether', files: 'Files', tomatoclock: 'Tomato Clock', tools: 'Tools', notes: 'Notes', music:'Music', worldbook:'無相' };
  appPanel.setAttribute('aria-label', titles[button.dataset.app] || 'App');
  [...phoneHome.children].forEach(element => { if (element !== appPanel) element.inert = true; });
  appHomeButton.focus({ preventScroll: true });
  if (button.dataset.app === 'tomatoclock') window.IFPomodoro.mount(panelContent);
  if (button.dataset.app === 'files') window.IFFiles.mount(panelContent);
  if (button.dataset.app === 'tools') window.IFToolsApp.mount(panelContent);
  if (button.dataset.app === 'music') window.IFMusicApp.mount(panelContent);
  if (button.dataset.app === 'worldbook') window.IFWorldbookApp.mount(panelContent);
  if (button.dataset.app === 'notes') window.IFNotebook.mount(panelContent, source => {
    openApp(document.querySelector('[data-app=messages]'));
    window.IFMessages.mount(panelContent, source.conversationId, {messageId: source.messageId, openContacts: () => openApp(document.querySelector('[data-app=contacts]'))});
  });
  if (button.dataset.app === 'settings') bindIconThemeSettings(panelContent, room);
  if (button.dataset.app === 'messages') window.IFMessages.mount(panelContent, undefined, {openContacts: () => openApp(document.querySelector('[data-app=contacts]'))});
  if (button.dataset.app === 'phone') window.IFCalls.mount(panelContent);
  if (button.dataset.app === 'photo') window.IFAlbum.mount(panelContent);
  if (button.dataset.app === 'contacts') window.IFContacts.mount(panelContent, id => {
    openApp(document.querySelector('[data-app="messages"]'));
    window.IFMessages.mount(panelContent, id, {openContacts: () => openApp(document.querySelector('[data-app=contacts]'))});
  });
}

function closeApp() {
  window.IFWorldbookApp.unmount();
  window.IFMusicApp.unmount();
  window.IFAPISettings.unmount();
  window.IFNotebook.unmount();
  window.IFOurProfiles.leave();
  window.IFAppearance.leave();
  window.IFContacts.unmount();
  window.IFMessages.unmount();
  window.IFAlbum.unmount();
  window.IFFiles.unmount();
  window.IFPomodoro.unmount();
  window.IFToolsApp.unmount();
  window.IFCalls.unmount();
  appPanel.hidden = true;
  panelContent.querySelector('.together-frame')?.remove();
  phoneHome.classList.remove("is-app-open");
  [...phoneHome.children].forEach(element => { element.inert = false; });
  activeAppButton?.focus({ preventScroll: true });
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
leaveButton.addEventListener('click', closeRoom);
appHomeButton.addEventListener('click', closeApp);
document.querySelector('[data-open-music]').addEventListener('click', () => openApp(document.querySelector('[data-app=music]')));
document.querySelectorAll('[data-app]').forEach(button => button.addEventListener('click', () => openApp(button)));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || room.dataset.phase !== 'open') return;
  if (!appPanel.hidden && appPanel.dataset.app === 'settings' && window.IFAPISettings.back()) return;
  if (!appPanel.hidden && appPanel.dataset.app === 'contacts' && window.IFContacts.back()) return;
  if (!appPanel.hidden && appPanel.dataset.app === 'phone' && window.IFCalls.back()) return;
  if (!appPanel.hidden && appPanel.dataset.app === 'messages' && window.IFMessages.back()) return;
  if (!appPanel.hidden) closeApp();
  else closeRoom();
});
updateRoomTime();
setInterval(updateRoomTime, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateRoomTime(); });
try { window.IFScheduledCalls?.sync(); }
catch { /* Phone shows the saved appointment error when opened. */ }
