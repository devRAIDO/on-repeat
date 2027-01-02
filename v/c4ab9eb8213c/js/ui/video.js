// The window of a YouTube song: small next to the controls, big in the player, or the whole screen.
// It never covers the songs and can be closed. Closed means paused: YouTube does not allow a hidden video to play. Play brings it back.
// The frame is never moved in the page, only its place changes: a moved frame would start from the beginning.
import {esc, icon} from '../core/draw.js';
export function createVideo({box, dock, words, changed = () => {}}) {
  let mode = '', turn = null, rested = false; const bar = box.lastElementChild;
  const show = m => { if (m === mode) return; mode = m; const on = m === 'small' || m === 'wide'; box.hidden = !on; dock.classList.toggle('tv', on); box.classList.toggle('wide', m === 'wide'); changed(); };
  return {
    get on() { return mode === 'small' || mode === 'wide'; }, get wide() { return mode === 'wide'; },
    // Follows the player. Between two videos the window stays where it is.
    sync(s, song) {
      if (s.error || s.kind !== 'youtube' && !(s.loading && !s.kind && mode)) { turn = null; return show(''); }
      if (s.kind !== 'youtube') return; if (song) bar.innerHTML = `<span><b>${esc(song.title)}</b>${esc(song.artist)}</span><button class="ico" type="button" data-a="narrow" aria-label="${esc(words.t('close'))}">${icon('x')}</button>`;
      if (s.turn !== turn) { turn = s.turn; return show(mode === 'wide' ? 'wide' : 'small'); }
      if (mode !== 'shut') return; if (!s.playing) rested = true; else if (rested) show('small');
    },
    close(playing) { rested = !playing; show('shut'); }, widen: () => show('wide'), narrow: () => { if (mode === 'wide') show('small'); },
  };
}
