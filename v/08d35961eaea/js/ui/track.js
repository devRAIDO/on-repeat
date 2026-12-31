// The card of one track.
import {el, cover, sure} from '../core/dom.js';
import {chip} from './filters.js';
export function trackCard({track: t, base, facts, credit, links, primary, actions, tagGroups, tag}) {
  const go = l => el('a', {className: 'btn', href: l.url, target: '_blank', rel: 'noopener', textContent: l.text, onclick: e => { if (l.open(l.url)) e.preventDefault(); }});
  const b = a => a.sure ? sure(a.text, a.sure, a.do) : el('button', {className: 'btn' + (a.main ? ' main' : ''), type: 'button', textContent: a.text, disabled: !!a.off, 'aria-label': a.label, onclick: a.do});
  return el('div', {className: 'panel'},
    el('div', {className: 'top'}, cover(t, base), el('div', {}, el('h2', {textContent: t.title}), el('p', {textContent: t.artist}))),
    primary.length ? el('div', {className: 'acts'}, primary.map(b)) : null, t.note ? el('p', {className: 'note', textContent: t.note}) : null,
    facts ? el('p', {className: 'dim', textContent: facts}) : null,
    credit ? el('p', {className: 'dim'}, `${t.artist}, `, credit.url ? el('a', {href: credit.url, target: '_blank', rel: 'noopener', textContent: credit.text}) : credit.text) : null,
    links.length ? el('div', {className: 'acts'}, links.map(go)) : null,
    tagGroups ? el('section', {}, el('h3', {textContent: 'Sort it'}), tagGroups.map(g => el('div', {className: 'wrap'}, g.map(x => chip({tag: x, on: t.tags.includes(x)}, y => tag(y, g)))))) : null,
    el('div', {className: 'acts'}, actions.map(b)));
}
