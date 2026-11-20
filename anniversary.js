(() => {
  const storageKey = 'if.anniversaryDate';
  const input = document.querySelector('.anniversary-date');
  const days = document.querySelector('.anniversary-days');
  const unit = document.querySelector('.anniversary-unit');
  const caption = document.querySelector('.anniversary-caption');
  const status = document.querySelector('.anniversary-status');
  if (window.IFEdition.personal) input.value = '2022-03-26';
  const dayMilliseconds = 86400000;

  function calendarDay(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    if (year < 1000) return null;
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return date.getTime();
  }

  function update() {
    const start = calendarDay(input.value);
    if (start === null) {
      days.textContent = '—';
      unit.textContent = 'our days together';
      caption.textContent = 'Set our date';
      return;
    }
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const elapsed = Math.round((today - start) / dayMilliseconds);
    days.textContent = Math.abs(elapsed).toLocaleString('en-US');
    unit.textContent = elapsed < 0 ? 'days to go' : 'days together';
    caption.textContent = `${elapsed < 0 ? 'Until' : 'Since'} ${input.value.replaceAll('-', ' · ')}`;
  }

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null && (saved === '' || calendarDay(saved) !== null)) input.value = saved;
  } catch {
    // The chosen initial date remains usable when browser storage is blocked.
  }
  input.addEventListener('change', () => {
    update();
    try {
      localStorage.setItem(storageKey, input.value);
      status.textContent = 'Date saved on this device.';
    } catch {
      status.textContent = 'Date applied for now. This browser cannot save it.';
    }
  });
  window.IFAnniversary = { update };
  update();
})();
