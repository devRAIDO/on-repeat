// One place for touch. A gesture that moved swallows the click after it. `data-a` names an action, `data-i` its subject.
export function createTouch(root, tick = () => {}) {
  let mute = false, until = 0; const on = (names, f, o) => names.split(' ').forEach(n => document.addEventListener(n, f, o));
  const t = {
    on, tick, hush() { mute = true; until = performance.now() + 900; }, free() { setTimeout(() => { mute = false; }, 30); },
    grab(el, id) { try { el.setPointerCapture(id); } catch {} },
    actions(map) { on('click', e => { if (mute && performance.now() < until) { mute = false; return; } mute = false; if (e.target.closest('input,textarea')) return; const b = e.target.closest('[data-a]'); if (b && root.contains(b) && !b.disabled && map[b.dataset.a]) map[b.dataset.a](b.dataset.i, b); }); },
    // Pulling `find(target)` down closes it.
    pull(find, close, mates = () => []) { let p = null; const move = (q, k, v) => [q.el, ...mates(q.el)].forEach(x => { x.style[k] = v; }); on('pointerdown', e => { const el = find(e.target); if (el) p = {y: e.clientY, el, d: 0}; }); on('pointermove', e => { if (!p) return; p.d = Math.max(0, e.clientY - p.y); if (p.d > 10) { t.hush(); move(p, 'transition', 'none'); move(p, 'transform', `translateY(${p.d}px)`); } });
      on('pointerup pointercancel', e => { const q = p; p = null; if (!q || q.d <= 10) return; t.free(); move(q, 'transition', ''); move(q, 'transform', ''); if (q.d > 70 && e.type === 'pointerup') close(q.el); }); },
  };
  on('contextmenu', e => { if (e.target.closest('[data-row],[data-fx],#deck,#jog,.pile')) e.preventDefault(); });
  return t;
}
