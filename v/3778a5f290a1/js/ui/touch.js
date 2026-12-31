// Three quiet gestures around the lists: pull a panel down, move between tabs, and flick the player.
// Track rows have their own swipes and are never touched here.
const EDGE = 24, START = 10;
function drag(root, {axis, begin, move, end}) {
  let g = null;
  root.addEventListener('touchstart', e => { const t = e.touches[0]; g = e.touches.length === 1 && begin(e, t) ? {x: t.clientX, y: t.clientY, at: Date.now(), on: false} : null; }, {passive: true});
  root.addEventListener('touchmove', e => {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y; if (!g.on) { if (Math.hypot(dx, dy) < START) return; if (!axis(dx, dy, e)) { g = null; return; } g.on = true; }
    if (e.cancelable) e.preventDefault(); g.dx = dx; g.dy = dy; move(dx, dy);
  }, {passive: false});
  const done = ok => () => { const d = g; g = null; if (d?.on) end(ok ? d.dx : 0, ok ? d.dy : 0, Math.max(1, Date.now() - d.at)); };
  root.addEventListener('touchend', done(true)); root.addEventListener('touchcancel', done(false));
}
const far = (d, ms, need) => Math.abs(d) > need || (Math.abs(d) > 30 && Math.abs(d) / ms > .5); // long enough, or short and fast
export function pullDown(box, close) {
  drag(box, {begin: () => box.scrollTop <= 0, axis: (dx, dy) => dy > Math.abs(dx), move: (dx, dy) => { box.style.transition = 'none'; box.style.transform = `translateY(${Math.max(0, dy)}px)`; },
    end: (dx, dy, ms) => { box.style.transition = ''; box.style.transform = ''; if (dy > 0 && far(dy, ms, 110)) close(); }});
}
export function tabs(root, page, {can, go}) {
  drag(root, {begin: (e, t) => t.clientX > EDGE && t.clientX < innerWidth - EDGE && !e.target.closest('#list li,.chips,input,.video,.offer'), axis: (dx, dy) => Math.abs(dx) > Math.abs(dy) * 1.5,
    move: dx => { page.style.transition = 'none'; page.style.transform = `translateX(${can(dx < 0 ? 1 : -1) ? dx * .6 : dx * .15}px)`; },
    end: (dx, dy, ms) => { page.style.transition = ''; page.style.transform = ''; const d = dx < 0 ? 1 : -1; if (dx && far(dx, ms, innerWidth * .25) && can(d)) { go(d); page.classList.remove('from-left', 'from-right'); void page.offsetWidth; page.classList.add(d > 0 ? 'from-right' : 'from-left'); } }});
}
export function flick(root, {open, step}) {
  let quiet = 0; drag(root, {begin: e => !e.target.closest('input,.round,.video'), axis: () => true, move() {}, end: (dx, dy, ms) => { quiet = Date.now() + 350; if (Math.abs(dy) > Math.abs(dx)) { if (dy < 0 && far(dy, ms, 40)) open(); } else if (far(dx, ms, 60)) step(dx < 0 ? 1 : -1); }});
  root.addEventListener('click', e => { if (Date.now() < quiet) { e.preventDefault(); e.stopPropagation(); } }, true);
}
