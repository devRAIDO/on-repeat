// Songs under the finger. Right saves, left plays next (or takes out). Hold lifts a song: drop it on a record, or let go and pick more.
import {clamp} from '../core/mood.js';
export function createRows({touch, words, off, picked, left, save, lift, leave, pile, drop, fresh}) {
  let g = null; const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#tray .discs button');
  touch.on('pointerdown', e => {
    if (e.button || off()) return; if (e.target.closest('[data-pile]')) { if (picked()?.length) g = {drag: true, x: e.clientX, y: e.clientY}; return; } const r = e.target.closest('#main [data-row]'); if (!r) return;
    const w = g = {r, id: r.dataset.row, x: e.clientX, y: e.clientY, in: r.querySelector('.in')}; w.wait = setTimeout(() => { if (g !== w) return; w.drag = true; touch.hush(); touch.tick(); lift(w.id); }, 340);
  });
  touch.on('pointermove', e => {
    if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (g.drag) { if (!g.h) { if (Math.hypot(dx, dy) < 8) return; g.h = document.createElement('div'); g.h.id = 'ghost'; g.h.className = 'pile'; g.h.innerHTML = pile(); document.body.append(g.h); } touch.hush(); g.h.style.transform = `translate(${e.clientX - 29}px,${e.clientY - 64}px)`; const o = under(e); if (o !== g.o) { g.o?.classList.remove('hit'); o?.classList.add('hit'); g.o = o; if (o) touch.tick(); } return; }
    if (!g.sw) { if (Math.hypot(dx, dy) > 8) clearTimeout(g.wait); if (picked() || Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { if (Math.hypot(dx, dy) > 10) g = null; return; } if (Math.abs(dx) < 12) return; g.sw = true; touch.grab(g.r, e.pointerId); }
    touch.hush(); g.dx = clamp(dx, -130, 130); g.in.style.transform = `translateX(${g.dx}px)`; const go = Math.abs(g.dx) > 72, box = g.r.querySelector('.do'), [a, b] = box.children; if (go !== g.go) { g.go = go; touch.tick(); } box.classList.toggle('go', go); a.textContent = dx > 0 ? words.t('keep') : ''; b.textContent = dx < 0 ? words.t(left()) : '';
  });
  touch.on('pointerup pointercancel', e => {
    const w = g; if (!w) return; g = null; clearTimeout(w.wait); const up = e.type === 'pointerup';
    if (w.drag) { touch.free(); if (!w.h) return; const o = up && under(e); if (o?.dataset.a === 'put') return drop(o.dataset.i, w.h); w.h.remove(); w.o?.classList.remove('hit'); if (o) fresh(); return; }
    if (!w.sw) return; touch.free(); w.in.classList.add('back'); w.in.style.transform = ''; if (w.go && up) w.dx > 0 ? save(w.id) : leave(w.id);
  });
  document.addEventListener('touchmove', e => { if (g?.drag) e.preventDefault(); }, {passive: false});
}
