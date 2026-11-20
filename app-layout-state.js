/* Explicit home slots keep empty spaces and pages instead of packing apps back. */
(() => {
  function create(ids, saved, legacyOrder, legacyDockCount = 4) {
    const known = new Set(ids);
    const used = new Set();
    function take(id) {
      if (!known.has(id) || used.has(id)) return null;
      used.add(id);
      return id;
    }
    let slots = [];
    let dock = [];
    if (saved?.version === 2 && Array.isArray(saved.slots) && Array.isArray(saved.dock)) {
      slots = saved.slots.slice(0, 160).map(take);
      dock = saved.dock.slice(0, 4).map(take).filter(Boolean);
    } else {
      const order = Array.isArray(legacyOrder) ? legacyOrder : ids;
      const count = Number.isInteger(legacyDockCount) && legacyDockCount >= 1 && legacyDockCount <= 4 ? legacyDockCount : 4;
      const visible = order.filter(id => known.has(id));
      slots = visible.slice(0, Math.max(0, visible.length - count)).map(take);
      dock = visible.slice(-count).map(take).filter(Boolean);
    }
    for (const id of ids) if (!used.has(id)) slots.push(take(id));
    if (!dock.length && ids.length) {
      const index = slots.findLastIndex(Boolean);
      dock.push(slots[index]);
      slots[index] = null;
    }
    function trim() {
      while (slots.length && !slots.at(-1)) slots.pop();
    }
    trim();
    function locate(id) {
      const dockIndex = dock.indexOf(id);
      return dockIndex >= 0 ? {area:'dock', index:dockIndex} : {area:'grid', index:slots.indexOf(id)};
    }
    function move(id, area, index) {
      const source = locate(id);
      if (!known.has(id) || source.index < 0 || !Number.isInteger(index) || index < 0) return false;
      if (area === 'grid') {
        if (index >= 160) return false;
        const displaced = slots[index] || null;
        if (source.area === 'dock' && dock.length === 1 && !displaced) return false;
        if (source.area === 'grid') slots[source.index] = displaced;
        else if (displaced) dock[source.index] = displaced;
        else dock.splice(source.index, 1);
        while (slots.length <= index) slots.push(null);
        slots[index] = id;
      } else if (area === 'dock') {
        if (source.area === 'dock') {
          dock.splice(source.index, 1);
          dock.splice(Math.min(index, dock.length), 0, id);
        } else if (dock.length < 4) {
          slots[source.index] = null;
          dock.splice(Math.min(index, dock.length), 0, id);
        } else {
          const target = Math.min(index, 3);
          slots[source.index] = dock[target];
          dock[target] = id;
        }
      } else return false;
      trim();
      return true;
    }
    return {locate, move, snapshot: () => ({version:2, slots:[...slots], dock:[...dock]})};
  }
  window.IFAppLayoutState = {create};
})();
