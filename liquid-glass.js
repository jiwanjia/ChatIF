/* Adapt HOME's lgProfile/lgDispMap edge-refraction recipe (frontend/index.html).
   Only visible liquid surfaces receive bounded, cached SVG displacement maps. */
/* Upstream recipe: https://github.com/archisvaze/liquid-glass
   MIT License — Copyright (c) 2026 Archis Vaze

   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights
   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:

   The above copyright notice and this permission notice shall be included in all
   copies or substantial portions of the Software.

   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   SOFTWARE. */
(() => {
  if (!/Chrome|Chromium|Edg\//.test(navigator.userAgent) || !CSS.supports('backdrop-filter', 'url(#if-glass)')) return;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  const defs = document.createElementNS(ns, 'defs');
  svg.append(defs);
  document.body.append(svg);
  const cache = new Map();
  const selected = new Set();
  let timer;
  let signature = '';
  function profile(bezel) {
    const samples = new Float64Array(128);
    const eta = 1 / 3;
    const height = x => Math.pow(1 - Math.pow(1 - x, 4), .25);
    for (let index = 0; index < samples.length; index++) {
      const x = index / samples.length;
      const y = height(x);
      const slope = (height(x + .0001) - y) / .0001;
      const magnitude = Math.sqrt(slope * slope + 1);
      const nx = -slope / magnitude;
      const ny = -1 / magnitude;
      const factor = eta * ny + Math.sqrt(1 - eta * eta * (1 - ny * ny));
      const rx = -factor * nx;
      const ry = eta - factor * ny;
      samples[index] = rx * ((y * bezel + 80) / ry);
    }
    return samples;
  }
  function makeFilter(id, width, height, radius) {
    const bezel = Math.max(1, Math.min(radius - 1, 16));
    const samples = profile(bezel);
    const maximum = Math.max(...Array.from(samples).map(Math.abs)) || 1;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    const pixels = context.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = x < radius ? x - radius : x >= width - radius ? x - width + radius : 0;
        const dy = y < radius ? y - radius : y >= height - radius ? y - height + radius : 0;
        const distance = Math.hypot(dx, dy);
        const inset = radius - distance;
        const offset = (y * width + x) * 4;
        const sample = inset >= 0 && inset <= bezel && distance > 0
          ? samples[Math.min(127, Math.floor(inset / bezel * 128))] / maximum : 0;
        pixels.data[offset] = 128 - (distance ? dx / distance * sample * 127 : 0);
        pixels.data[offset + 1] = 128 - (distance ? dy / distance * sample * 127 : 0);
        pixels.data[offset + 2] = 0;
        pixels.data[offset + 3] = 255;
      }
    }
    context.putImageData(pixels, 0, 0);
    const filter = document.createElementNS(ns, 'filter');
    for (const [name, value] of Object.entries({id, x: '0%', y: '0%', width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB'})) filter.setAttribute(name, value);
    const map = document.createElementNS(ns, 'feImage');
    for (const [name, value] of Object.entries({href: canvas.toDataURL(), width, height, result: 'edge-map'})) map.setAttribute(name, value);
    const displacement = document.createElementNS(ns, 'feDisplacementMap');
    for (const [name, value] of Object.entries({in: 'SourceGraphic', in2: 'edge-map', scale: Math.min(24, maximum * .35), xChannelSelector: 'R', yChannelSelector: 'G'})) displacement.setAttribute(name, value);
    filter.append(map, displacement);
    return filter;
  }
  function rebuild() {
    const active = new Set();
    const visible = new Set();
    let pixels = 0;
    const selector = '[data-shared-glass=true] :is(.dock,.conversation-row), [data-material=liquid] :is(.chat-bubble,.chat-preview-bubble)';
    for (const element of document.querySelectorAll(selector)) {
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (!bounds.width || bounds.bottom <= 0 || bounds.top >= innerHeight || style.visibility === 'hidden') continue;
      const thread = element.closest('[data-mine]');
      const mine = !!element.closest('.chat-message-mine') || element.closest('.chat-preview-message')?.matches(':last-child');
      if (element.matches('.chat-bubble,.chat-preview-bubble') && ((thread?.dataset[mine ? 'mine' : 'theirs'] === 'false') || Number(style.getPropertyValue('--bubble-opacity')) === 0)) continue;
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      const radius = Math.min(Math.max(parseFloat(style.borderTopLeftRadius), parseFloat(style.borderTopRightRadius)), width / 2, height / 2);
      const id = `if-glass-${width}-${height}-${Math.round(radius)}`;
      if (!active.has(id) && (active.size >= 10 || pixels + width * height > 600000)) continue;
      if (!active.has(id)) pixels += width * height;
      active.add(id);
      visible.add(element);
      if (!cache.has(id)) cache.set(id, makeFilter(id, width, height, Math.round(radius)));
      element.style.setProperty('--if-refraction', `url(#${id})`);
      observer.observe(element);
    }
    for (const element of selected) {
      if (visible.has(element)) continue;
      element.style.removeProperty('--if-refraction');
      observer.unobserve(element);
    }
    selected.clear();
    for (const element of visible) selected.add(element);
    const next = [...active].join('|');
    if (signature !== next) {
      defs.replaceChildren(...[...active].map(id => cache.get(id)));
      signature = next;
    }
    for (const id of cache.keys()) if (!active.has(id)) cache.delete(id);
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 100);
  }
  const observer = new ResizeObserver(schedule);
  const root = document.querySelector('.little-room');
  new MutationObserver(schedule).observe(root, {childList: true, subtree: true, attributes: true,
    attributeFilter: ['data-material', 'data-shared-glass', 'data-phase', 'data-mine', 'data-theirs']});
  document.addEventListener('scroll', schedule, true);
  document.addEventListener('input', schedule);
  window.addEventListener('resize', schedule);
  schedule();
})();
