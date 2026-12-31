// Elements and icons. Text always goes in as text, never as markup.
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null) continue;
    if (k.startsWith('aria-') || k === 'role') e.setAttribute(k, v); else e[k] = v;
  }
  e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
  return e;
}
// A button for something serious: the first tap asks, the second one does it.
export function sure(text, ask, f, className = 'btn danger') {
  let timer; const b = el('button', {className, type: 'button', textContent: text, onclick: () => { if (b.dataset.sure) { clearTimeout(timer); return f(); } b.dataset.sure = 1; b.textContent = ask; timer = setTimeout(() => { delete b.dataset.sure; b.textContent = text; }, 4000); }}); return b;
}
const PATHS = {
  shuffle: 'M16 4l5 4-5 4V9.200h-1.800c-1.200 0-2 .5-2.700 1.500l-3 4.200C7.400 16.400 6 17.200 4 17.200H3v-2.400h1c1.200 0 1.900-.4 2.600-1.400l3-4.200C10.700 7.600 12.200 6.800 14.200 6.800H16zM3 6.800h1c1.800 0 3.100.6 4.200 1.900L6.800 10.700C6 9.700 5.200 9.200 4 9.200H3zM16 12l5 4-5 4v-2.800h-1.800c-1.700 0-3-.6-4.100-1.900l1.400-2c.8 1 1.600 1.500 2.700 1.500H16z',
  close: 'M6.400 5L12 10.600 17.600 5 19 6.400 13.400 12l5.600 5.600-1.400 1.400L12 13.400 6.400 19 5 17.600 10.600 12 5 6.400z',
  back: 'M15.500 4.500L8 12l7.500 7.500 1.700-1.700L11.400 12l5.800-5.800z', down: 'M6 9l6 6 6-6-1.400-1.400L12 12.200 7.400 7.600z', check: 'M9.500 17.500L4 12l1.600-1.600 3.900 3.900 8.900-8.900L20 7z',
  play: 'M7 4.5v15l12.5-7.500z', pause: 'M6 5h4v14H6zM14 5h4v14h-4z', prev: 'M6 5h2.5v14H6zM20 5v14L9.500 12z', next: 'M15.500 5H18v14h-2.500zM4 5l10.500 7L4 19z',
  more: 'M5 10.200a1.800 1.800 0 100 3.600 1.800 1.800 0 000-3.600zm7 0a1.800 1.800 0 100 3.600 1.800 1.800 0 000-3.600zm7 0a1.800 1.800 0 100 3.600 1.800 1.800 0 000-3.600z',
  loop: 'M12 5V1.500L7 6l5 4.500V7a5 5 0 11-5 5H5a7 7 0 107-7z',
};
export function icon(name) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATHS[name]); s.append(p); return s;
}
export const MOOD = {night: '#5c6eb0', heavy: '#c8483c', drive: '#cc883e', calm: '#608e74', sad: '#88689e'};
// The same record rings as on the channel covers, for tracks without a cover file.
export function cover(t, base) {
  if (t.cover) return el('img', {className: 'cover', src: `${base}covers/${t.cover}.jpg`, alt: '', loading: 'lazy'});
  const c = el('canvas', {className: 'cover', width: 240, height: 240}), g = c.getContext('2d');
  let s = [...t.artist + t.title].reduce((a, x) => (a * 31 + x.codePointAt(0)) >>> 0, 7);
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  g.strokeStyle = g.fillStyle = MOOD[t.tags.find(x => MOOD[x])] || '#96907f'; g.lineWidth = 3;
  for (let r = 28; r < 116; r += 10) { const a = rnd() * 6.28; g.globalAlpha = .3 + rnd() * .7; g.beginPath(); g.arc(120, 120, r, a, a + 2 + rnd() * 3.7); g.stroke(); }
  g.globalAlpha = 1; g.beginPath(); g.arc(120, 120, 6, 0, 7); g.fill(); return c;
}
