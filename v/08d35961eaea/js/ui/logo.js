// The logo: the channel's record. Three separate layers, so the browser only turns ready pictures and never redraws them.
import {el} from '../core/dom.js';
const NS = 'http://www.w3.org/2000/svg';
const arc = (r, from, to) => { const p = a => [50 + r * Math.cos(a * Math.PI / 180), 50 + r * Math.sin(a * Math.PI / 180)].map(x => x.toFixed(2)).join(' '); return `M${p(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}`; };
export const RINGS = [{c: 'r1', d: arc(44, -60, 235), w: 4.4}, {c: 'r2', d: arc(32, 110, 400), w: 2.6}, {c: 'r3', d: arc(21, -20, 250), w: 2.6}];
export function logo(mode = '') {
  return el('span', {className: 'logo ' + mode, 'aria-hidden': 'true'}, RINGS.map(({c, d, w}) => {
    const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', c); p.setAttribute('d', d); p.setAttribute('stroke-width', w); s.append(p); return s;
  }), el('i'));
}
