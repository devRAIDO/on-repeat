// Gestures on a list. Left: opens the row's actions. Right: one quick action. Hold and drag: own order.
// Everything here is also in the ⋯ card, so nobody has to know the gestures.
import {el, sure} from '../core/dom.js';
const EDGE = 24, START = 10, FULL = 72, HOLD = 380; // the screen edge belongs to Android's own back gesture
export function createSwipe(root, {actions, right, canMove, move, tick = () => {}, idle = () => {}}) {
  let g = null, open = null, quiet = 0;
  const slide = li => li.querySelector('.slide'), put = (li, x) => { slide(li).style.transform = x ? `translateX(${x}px)` : ''; };
  function close() { if (!open) return; const li = open; open = null; li.classList.remove('swiped'); put(li, 0); li.querySelector('.behind')?.remove(); if (!g?.mode) idle(); }
  function behind(li, side) {
    li.querySelector('.behind')?.remove(); const id = li.dataset.id;
    const kids = side === 'left' ? actions(id).map(a => a.sure ? sure(a.text, a.sure, () => { close(); a.do(); }, 'act danger') : el('button', {className: 'act', type: 'button', textContent: a.text, onclick: () => { close(); a.do(); }})) : [el('span', {className: 'act', textContent: right.text(id)})];
    const b = el('div', {className: 'behind ' + side}, kids); li.prepend(b); return side === 'left' ? b.lastChild.getBoundingClientRect().right - b.firstChild.getBoundingClientRect().left : 0;
  }
  function stopDrag(done) {
    cancelAnimationFrame(g.frame); place(); const {li, rows, from, to} = g; for (const r of rows) r.style.transform = ''; li.classList.remove('drag'); root.classList.remove('sorting');
    if (done && to !== from) { const rest = rows.filter(r => r !== li); move(li.dataset.id, to ? rest[to - 1].dataset.id : null); }
  }
  function startDrag() { close(); const rows = [...root.children], from = rows.indexOf(g.li); Object.assign(g, {mode: 'drag', rows, from, to: from, h: g.li.offsetHeight, top: scrollY}); g.li.classList.add('drag'); root.classList.add('sorting'); tick(); follow(); }
  function follow() {
    if (g?.mode !== 'drag') return; const edge = 90; if (g.cy < edge) scrollBy(0, -9); else if (g.cy > innerHeight - edge) scrollBy(0, 9);
    place(); g.frame = requestAnimationFrame(follow);
  }
  // Where the row is under the finger right now; also asked once more on release, so a quick drop is exact.
  function place() {
    const dy = g.cy - g.y + scrollY - g.top, to = Math.max(0, Math.min(g.rows.length - 1, g.from + Math.round(dy / g.h))); g.li.style.transform = `translateY(${dy}px)`;
    if (to !== g.to) { tick(); g.to = to; g.rows.forEach((r, i) => { if (r !== g.li) r.style.transform = i > g.from && i <= to ? `translateY(${-g.h}px)` : i < g.from && i >= to ? `translateY(${g.h}px)` : ''; }); }
  }
  root.addEventListener('pointerdown', e => {
    const li = e.target.closest('li'); if (!li || g || (e.pointerType === 'mouse' && e.button) || e.target.closest('.behind')) return; if (open && open !== li) close();
    g = {li, id: e.pointerId, x: e.clientX, y: e.clientY, cy: e.clientY, at: open === li ? -li.w : 0, mode: '', edge: e.clientX < EDGE || e.clientX > innerWidth - EDGE}; if (canMove()) g.timer = setTimeout(() => { if (g && !g.mode) startDrag(); }, HOLD);
  });
  addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g.cy = e.clientY; if (g.mode === 'drag') return;
    if (!g.mode) { if (Math.hypot(dx, dy) < START) return; clearTimeout(g.timer); if (g.edge || Math.abs(dx) < Math.abs(dy) * 1.3) { g = null; return; } g.mode = 'swipe'; g.li.classList.add('swiping'); try { root.setPointerCapture(g.id); } catch {} }
    const x = g.at + dx, side = x < 0 ? 'left' : 'right'; if (side !== g.side) { g.side = side; g.li.w = behind(g.li, side) || g.li.w; }
    g.moved = side === 'left' ? Math.max(x, -g.li.w - 24) : Math.min(x, FULL * 1.6); const ready = Math.abs(g.moved) > FULL; if (ready !== g.ready) { g.ready = ready; if (ready) tick(); } g.li.classList.toggle('ready', ready); put(g.li, g.moved);
  });
  const end = ok => e => {
    if (!g || e.pointerId !== g.id) return; clearTimeout(g.timer); const {li, mode, moved, side, at} = g; if (mode) quiet = Date.now() + 350;
    if (mode === 'drag') stopDrag(ok);
    if (mode === 'swipe') { li.classList.remove('swiping', 'ready'); if (ok && side === 'left' && moved < (at ? -li.w * .7 : -FULL * .7)) { open = li; li.classList.add('swiped'); put(li, -li.w); } else { open = li; close(); if (ok && side === 'right' && moved > FULL) right.do(li.dataset.id); } }
    g = null; if (!open) idle();
  };
  addEventListener('pointerup', end(true)); addEventListener('pointercancel', end(false));
  root.addEventListener('click', e => { if (e.target.closest('.behind')) return; if (Date.now() < quiet || open) { e.preventDefault(); e.stopPropagation(); if (Date.now() >= quiet) close(); } }, true);
  root.addEventListener('touchmove', e => { if (g?.mode && e.cancelable) e.preventDefault(); }, {passive: false}); root.addEventListener('contextmenu', e => { if (g) e.preventDefault(); });
  return {close, // While a finger works on a row, the list must not be redrawn: `idle` tells when it may.
    get busy() { return !!g?.mode || !!open; }};
}
