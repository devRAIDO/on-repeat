// The video of a YouTube song. It lives in the big player, in place of the record, and can take the whole screen.
// Folding the player pauses it: YouTube does not allow a hidden video to play. Play opens the big player again.
// On the whole screen the controls stand beside the picture, never on it, and go dim while it plays.
// The frame is never moved in the page, only its place changes: a moved frame would start from the beginning.
export function createVideo({box, open, changed = () => {}}) {
  let mode = '', turn = null, rested = false, timer, plays = false;
  const stir = () => { clearTimeout(timer); box.classList.remove('idle'); if (mode === 'wide' && plays) timer = setTimeout(() => box.classList.add('idle'), 3500); };
  const show = m => { if (m === mode) return; mode = m; const on = m === 'big' || m === 'wide'; box.hidden = !on; box.classList.toggle('wide', m === 'wide'); if (on) open(); stir(); changed(); };
  return {
    get dim() { return box.classList.contains('idle'); }, get on() { return mode === 'big' || mode === 'wide'; }, get wide() { return mode === 'wide'; },
    // Follows the player. Between two videos the window stays where it is.
    sync(s) {
      if (plays !== s.playing) { plays = s.playing; stir(); }
      if (s.error || s.kind !== 'youtube' && !(s.loading && !s.kind && mode)) { turn = null; return show(''); }
      if (s.kind !== 'youtube') return;
      if (s.turn !== turn) { turn = s.turn; return show(mode === 'wide' ? 'wide' : 'big'); }
      if (mode !== 'shut') return; if (!s.playing) rested = true; else if (rested) show('big');
    },
    stir, fold(playing) { rested = !playing; show('shut'); }, back() { if (mode === 'shut') show('big'); }, widen() { if (mode === 'big') show('wide'); }, narrow() { if (mode === 'wide') show('big'); },
  };
}
