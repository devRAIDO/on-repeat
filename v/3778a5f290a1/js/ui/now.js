// What plays now: the sleep timer and what comes next.
import {el, icon, cover} from '../core/dom.js';
const SHOW = 30;
export function nowPanel({track: t, base, coming, asked, sleep, setSleep, jump, drop, details}) {
  const chip = (m, text) => el('button', {className: 'chip', type: 'button', 'aria-pressed': sleep.mode === m, textContent: text, onclick: () => setSleep(m)});
  const row = x => el('div', {className: 'pair'}, el('button', {className: 'item', type: 'button', onclick: () => jump(x.id)}, el('span', {}, el('b', {textContent: x.title}), el('small', {textContent: x.artist + (asked(x.id) ? ' · you asked for it' : '')}))), el('button', {className: 'round', type: 'button', 'aria-label': `Take ${x.title} out of the queue`, onclick: () => drop(x.id)}, icon('close')));
  return el('div', {className: 'panel'}, el('div', {className: 'hero'}, cover(t, base), el('h2', {textContent: t.title}), el('p', {textContent: t.artist})), el('div', {className: 'acts'}, el('button', {className: 'btn', type: 'button', textContent: 'About this track', onclick: details})),
    el('section', {}, el('h3', {textContent: 'Sleep timer'}), el('div', {className: 'wrap'}, chip(0, 'off'), chip('track', 'after this track'), [15, 30, 60].map(m => chip(m, `${m} min`))), sleep.mode ? el('p', {className: 'dim', textContent: sleep.last() ? 'Stops when this track ends.' : `${sleep.left()} min left, then the track plays to its end.`}) : null),
    el('section', {}, el('h3', {textContent: 'Up next'}), coming.length ? el('div', {className: 'menu'}, coming.slice(0, SHOW).map(row)) : el('p', {className: 'dim', textContent: 'Nothing after this one.'}), coming.length > SHOW ? el('p', {className: 'dim after', textContent: `and ${coming.length - SHOW} more`}) : null));
}
