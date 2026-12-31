// One short message, with an optional action such as Undo.
import {el} from '../core/dom.js';
export function createToast(ms = 6000) {
  const box = el('div', {className: 'toast', role: 'status', hidden: true}); let timer; document.body.append(box);
  const hide = () => { box.hidden = true; box.replaceChildren(); };
  return (text, action, f, stay) => { clearTimeout(timer); if (!text) return hide(); box.replaceChildren(el('span', {textContent: text}), action ? el('button', {type: 'button', textContent: action, onclick: () => { hide(); f(); }}) : ''); box.hidden = false; if (!stay) timer = setTimeout(hide, ms); };
}
