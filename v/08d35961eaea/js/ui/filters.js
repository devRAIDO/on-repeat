// Mood in one row, everything else behind Filters. Chosen tags stay in sight.
import {el, MOOD} from '../core/dom.js';
export function chip({tag, on, count}, tap) {
  const dot = MOOD[tag] && el('i', {className: 'dot'}); if (dot) dot.style.background = MOOD[tag];
  return el('button', {className: 'chip', type: 'button', disabled: count === 0 && !on, 'aria-pressed': on, onclick: () => tap(tag)}, dot, tag, count === undefined ? null : el('small', {textContent: count}));
}
export function drawFilters(root, {groups, tap, more}) {
  const x = root.firstChild?.scrollLeft || 0, first = groups.find(g => g.name === 'mood')?.tags || [], rest = groups.filter(g => g.name !== 'mood'), on = rest.flatMap(g => g.tags).filter(t => t.on), loose = rest.flatMap(g => g.tags).filter(t => t.tag === 'unsorted' && !t.on);
  const row = el('div', {className: 'chips', role: 'group', 'aria-label': 'Filters'}, on.map(t => chip(t, tap)), first.map(t => chip(t, tap)), loose.map(t => chip(t, tap)), rest.length ? el('button', {className: 'chip', type: 'button', textContent: 'Filters', onclick: more}) : null);
  root.replaceChildren(row); row.scrollLeft = x;
}
export const allFilters = ({groups, tap, clear, close, found}) => el('div', {className: 'panel'}, groups.map(g => el('section', {}, el('h3', {textContent: g.name}), el('div', {className: 'wrap'}, g.tags.map(t => chip(t, tap))))),
  el('div', {className: 'acts'}, el('button', {className: 'btn main', type: 'button', textContent: `Show ${found}`, onclick: close}), el('button', {className: 'btn', type: 'button', textContent: 'Clear', onclick: clear})));
