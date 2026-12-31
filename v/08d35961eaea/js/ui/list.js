// The list. A tap on a track plays it, ⋯ opens its card. Rows that did not change are kept, so long lists stay fast.
import {el, icon, cover} from '../core/dom.js';
export function createList(root) {
  let old = new Map(), act = {};
  function row(t, can, on, playing, base) {
    const main = el('button', {className: 'row', type: 'button', 'aria-label': `${can ? on && playing ? 'Pause' : 'Play' : 'Open'} ${t.title}, ${t.artist}`, onclick: () => can ? act.play(t.id) : act.more(t.id)},
      el('span', {className: 'art'}, cover(t, base), can && on ? icon(playing ? 'pause' : 'play') : null), el('span', {className: 'who'}, el('b', {textContent: t.title}), el('span', {textContent: t.artist + (can ? '' : ' · not playable here')})));
    const li = el('li', {className: on ? 'on' : ''}, el('div', {className: 'slide'}, main, el('button', {className: 'round', type: 'button', 'aria-label': `More about ${t.title}`, onclick: () => act.more(t.id)}, icon('more')))); li.dataset.id = t.id; return li;
  }
  return ({tracks, base, playable, now, playing, play, more}) => {
    act = {play, more}; const next = new Map();
    for (const t of tracks) { const on = now === t.id, can = playable(t), key = JSON.stringify([t.title, t.artist, t.cover, t.tags, can, on, on && playing]), was = old.get(t.id); next.set(t.id, was?.key === key ? was : {key, li: row(t, can, on, playing, base)}); }
    const want = [...next.values()].map(x => x.li), have = root.children;
    // swapping one by one is only safe when no row just changes its place
    if (want.length === have.length && want.every((li, i) => have[i] === li || li.parentNode !== root)) want.forEach((li, i) => { if (have[i] !== li) have[i].replaceWith(li); }); else root.replaceChildren(...want);
    old = next;
  };
}
