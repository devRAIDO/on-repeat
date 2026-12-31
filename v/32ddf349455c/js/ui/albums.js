// The Albums tab, the album form and the statistics.
import {el, icon, cover, sure} from '../core/dom.js';
const pile = (tracks, base) => { const four = tracks.length >= 4 ? tracks.slice(0, 4) : tracks.slice(0, 1); return el('span', {className: 'pile' + (four.length > 1 ? ' four' : '')}, four.map(t => cover(t, base))); };
export function drawAlbums(root, {base, offer, smart, own, rows, open, make}) {
  const card = a => el('button', {className: 'album', type: 'button', onclick: () => open(a.id)}, pile(a.tracks, base), el('b', {textContent: a.name}), el('small', {textContent: a.sub}));
  const shelf = (name, list, extra) => list.length || extra ? el('section', {}, el('h3', {textContent: name}), el('div', {className: 'grid'}, list.map(card), extra)) : null;
  root.replaceChildren(...[offer ? el('div', {className: 'offer'}, el('b', {textContent: `You keep coming back to these ${offer.n} tracks`}), el('p', {className: 'dim', textContent: offer.names}), el('div', {className: 'acts'}, el('button', {className: 'btn main', type: 'button', textContent: 'Make an album', onclick: offer.yes}), el('button', {className: 'btn', type: 'button', textContent: 'Not now', onclick: offer.no}))) : null,
    shelf('Made from your listening', smart), shelf('Your albums', own, el('button', {className: 'album new', type: 'button', onclick: make}, el('span', {className: 'pile', textContent: '＋'}), el('b', {textContent: 'New album'}), el('small', {textContent: 'any tracks, any order'}))),
    el('div', {className: 'menu'}, rows.map(r => el('button', {className: 'item', type: 'button', onclick: r.do}, el('span', {}, el('b', {textContent: r.text}), el('small', {textContent: r.sub})))))].filter(Boolean));
}
export const albumHead = ({name, sub, tracks, base, back, more}) => el('div', {className: 'head'}, el('button', {className: 'round', type: 'button', 'aria-label': 'Back to albums', onclick: back}, icon('back')), pile(tracks, base), el('div', {}, el('h2', {textContent: name}), el('p', {className: 'dim', textContent: sub})), more ? el('button', {className: 'round', type: 'button', 'aria-label': 'Album options', onclick: more}, icon('more')) : null);
// A name, and optionally tracks to pick from.
export function albumForm({title, name = '', button, tracks = [], chosen = [], done}) {
  const on = new Set(chosen), input = el('input', {id: 'album-name', placeholder: 'Album name', maxLength: 60, value: name, autocomplete: 'off', 'aria-label': 'Album name'});
  const item = t => { const b = el('button', {className: 'item', type: 'button', 'aria-pressed': on.has(t.id), onclick: () => { on.has(t.id) ? on.delete(t.id) : on.add(t.id); b.setAttribute('aria-pressed', on.has(t.id)); }}, el('span', {}, el('b', {textContent: t.title}), el('small', {textContent: t.artist})), icon('check')); return b; };
  return el('form', {className: 'panel', onsubmit: e => { e.preventDefault(); done(input.value, tracks.map(t => t.id).filter(x => on.has(x))); }}, el('h2', {textContent: title}), el('div', {className: 'line'}, name === null ? null : input, el('button', {className: 'btn main', textContent: button})), tracks.length ? el('div', {className: 'menu pick'}, tracks.map(item)) : null);
}
const long = s => s >= 3600 ? `${Math.floor(s / 3600)} h` + (s % 3600 >= 60 ? ` ${Math.floor(s % 3600 / 60)} min` : '') : s >= 60 ? `${Math.floor(s / 60)} min` : 'under a minute';
export const statsPanel = ({total, top, play, reset}) => el('div', {className: 'panel'}, el('h2', {textContent: 'Your listening'}), el('p', {className: 'big', textContent: total.plays ? long(total.seconds) : 'Nothing yet'}),
  el('p', {className: 'dim', textContent: `${total.plays} ${total.plays === 1 ? 'play' : 'plays'}. A play counts after 30 seconds, or half of a short track. Only you can see this.`}),
  el('div', {className: 'menu'}, top.map((t, i) => el('button', {className: 'item', type: 'button', onclick: () => play(t.id)}, el('span', {}, el('b', {textContent: `${i + 1}. ${t.title}`}), el('small', {textContent: `${t.artist} · ${t.plays} ${t.plays === 1 ? 'play' : 'plays'}, ${long(t.seconds)}`}))))), total.plays ? el('div', {className: 'acts'}, sure('Clear statistics', 'Clear for good?', reset)) : null);
