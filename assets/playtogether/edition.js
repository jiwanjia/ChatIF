/* Use neutral public identities while retaining the same room interactions. */
if (window.IFEdition.personal) {
  document.querySelectorAll('[data-personal-src]').forEach(image => { image.src = image.dataset.personalSrc; });
} else {
  for (const [id, name] of [['room-yueyue', 'You'], ['room-yan', 'Companion'], ['room-yu', 'Friend']]) {
    const actor = document.getElementById(id);
    actor.querySelector('.room-name').textContent = name;
    actor.setAttribute('aria-label', name);
  }
}
