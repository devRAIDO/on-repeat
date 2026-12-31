// The player at the bottom.
import {el, icon} from '../core/dom.js';
export function createBar(root, {toggle, step, loop, seek, open}) {
  const video = el('div', {className: 'video', hidden: true}), title = el('b'), sub = el('span', {role: 'status'}), pos = el('input', {type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Position'});
  const btn = (name, label, f) => el('button', {className: 'round', type: 'button', 'aria-label': label, onclick: f}, icon(name));
  const lo = btn('loop', 'Repeat this track', () => loop()), pr = btn('prev', 'Previous track', () => step(-1)), pl = btn('play', 'Play', () => toggle()), nx = btn('next', 'Next track', () => step(1)); let held = false, len = 0;
  pos.oninput = () => { held = true; }; pos.onchange = () => { held = false; seek(pos.value / 1000 * len); };
  root.append(video, pos, el('div', {className: 'ctl'}, el('button', {className: 'who', type: 'button', onclick: () => open()}, title, sub), lo, pr, pl, nx));
  return {
    video,
    draw(s, t) {
      root.hidden = !s.id; if (!s.id || !t) return; video.hidden = s.kind !== 'youtube'; pos.hidden = s.kind !== 'audio'; title.textContent = t.title; sub.textContent = s.error || (s.loading ? 'Loading…' : t.artist);
      pl.replaceChildren(icon(s.playing ? 'pause' : 'play')); pl.setAttribute('aria-label', s.playing ? 'Pause' : 'Play'); lo.setAttribute('aria-pressed', s.loop); pr.disabled = !s.prev; nx.disabled = !s.next; this.time(s);
    },
    time(s) { len = s.len; if (!held) pos.value = s.len ? s.pos / s.len * 1000 : 0; },
  };
}
