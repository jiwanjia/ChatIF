window.LivingRoomStorage = (function () {
  "use strict";
  const key = "if-playtogether-living-room-v1";
  let store, error = "", blocked = false;
  try { store = location.search.includes("preview") ? sessionStorage : localStorage; }
  catch (_) { error = "Positions cannot be saved right now. You can still play."; }
  function load() {
    if (!store) return null;
    try {
      const raw = store.getItem(key);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (saved.version !== 1 || !saved.actors || typeof saved.actors !== "object") throw new Error("Invalid save");
      return saved.actors;
    } catch (_) { blocked = true; error = "Saved positions could not be read. The original save is kept."; return null; }
  }
  function save(actors) {
    if (!store || blocked) return;
    try {
      const records = Object.fromEntries(Object.entries(actors).map(([id, actor]) => [id,
        { u: actor.u, v: actor.v, seat: actor.path.length ? null : actor.seat }]));
      store.setItem(key, JSON.stringify({ version: 1, actors: records }));
      error = "";
    } catch (_) { error = "Positions could not be saved. You can still play."; }
  }
  return { load, save, message: () => error || "Positions stay on this device. Following always needs your consent." };
})();
