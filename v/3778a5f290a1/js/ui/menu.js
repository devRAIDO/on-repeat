// One look for every choice: a list of rows in the bottom panel.
import {el, icon, sure} from '../core/dom.js';
export const menu = ({title, items}) => el('div', {className: 'panel'}, title ? el('h2', {textContent: title}) : null, el('div', {className: 'menu'}, items.filter(Boolean).map(i => i.sure ? sure(i.text, i.sure, i.do, 'item danger') :
  el('button', {className: 'item', type: 'button', 'aria-pressed': i.on, disabled: !!i.off, onclick: i.do}, el('span', {}, el('b', {textContent: i.text}), i.sub ? el('small', {textContent: i.sub}) : null), i.on ? icon('check') : null))));
