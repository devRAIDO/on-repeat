// Leads the queue and picks an engine. `source(id)` says where the sound is: {kind, url} or null.
// `ends()` says that nothing may follow this track (the sleep timer).
// `skip(id)` says which tracks cannot play right now, for example a video while the screen is off.
export function createPlayer({engines, queue, source, changed, skip, ends = () => false, wait = 2500}) {
  const s = {id: null, kind: '', playing: false, loading: false, error: '', pos: 0, len: 0, turn: 0};
  let turn = 0, fails = 0, active = null, tapped = true, timer;
  const emit = what => changed({...s, loop: queue.loop, prev: queue.has(-1), next: queue.has(1)}, what);
  function fail(text) {
    Object.assign(s, {playing: false, loading: false, error: text}); emit();
    if (!tapped && ++fails < 3 && queue.has(1)) timer = setTimeout(() => step(1, false), wait); // a list must not stop on one broken track
  }
  async function open(id, at = 0, user = true) {
    const mine = ++turn; clearTimeout(timer); tapped = user; if (user) fails = 0; const last = active; active = null; last?.pause(); // stopped only when the engine changes: the lock screen player stays in place
    Object.assign(s, {id, turn: mine, kind: '', playing: false, loading: true, error: '', pos: at, len: 0}); emit();
    let why = ''; const src = await Promise.resolve(source(id)).catch(e => { why = e?.say || ''; return null; }); if (mine !== turn) { last?.stop(); return; }
    if (last && engines[src?.kind] !== last) last.stop();
    if (!src) return fail(why || 'Nothing to play here');
    s.kind = src.kind; active = engines[src.kind]; emit();
    try { await active.load(src.url, at); } catch (e) { if (mine === turn) fail(e.message); }
  }
  function step(d, user = true) { const id = queue.step(d, skip); if (id) return open(id, 0, user); s.playing = false; emit(); }
  for (const e of Object.values(engines)) e.on = (what, x) => {
    if (e !== active) return;
    if (what === 'play') { fails = 0; Object.assign(s, {playing: true, loading: false, error: ''}); emit(); }
    if (what === 'pause') { Object.assign(s, {playing: false, loading: false}); emit(); }
    if (what === 'time') { Object.assign(s, x); emit('time'); }
    if (what === 'error') fail(x);
    if (what === 'end') if (ends()) { active.pause(); active = null; Object.assign(s, {playing: false, loading: false, pos: 0}); emit('slept'); } else queue.loop ? open(s.id, 0, false) : step(1, false);
  };
  return {
    start(ids, id, at) { queue.set(ids, id); return open(id, at); },
    // Shows a track without starting it: the next tap on play goes on from `at`.
    prepare(id, at = 0, len = 0) { turn++; active?.stop(); active = null; Object.assign(s, {id, kind: '', playing: false, loading: false, error: '', pos: at, len}); emit(); },
    open,
    toggle() { if (!s.id) return; if (s.error || !active) return open(s.id, s.error ? 0 : s.pos); s.playing ? active.pause() : active.play(); },
    step, next(id) { queue.ask(id); emit(); }, drop(id) { queue.drop(id); emit(); }, jump(id) { const x = queue.jump(id); if (x) return open(x); }, volume(v) { active?.volume?.(v); }, seek(sec) { active?.seek(sec); }, loop(v) { queue.loop = v; emit(); }, get state() { return s; },
  };
}
