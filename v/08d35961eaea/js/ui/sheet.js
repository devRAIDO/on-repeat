// A panel from the bottom. It stops above the player, so a playing video is never covered.
import {el} from '../core/dom.js';
export function createSheet({opened = () => () => {}, pull = () => {}} = {}) {
  let release = null, shut = null; const box = el('div', {className: 'sheet', role: 'dialog', hidden: true, tabIndex: -1}), shade = el('div', {className: 'shade', hidden: true}); document.body.append(shade, box);
  let from = null;
  function close() { if (box.hidden) return; box.hidden = shade.hidden = true; box.replaceChildren(); release?.(); release = null; const f = shut; shut = null; f?.(); from?.isConnected && from.focus({preventScroll: true}); }
  pull(box, close); shade.onclick = close; document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  return {
    close, get open() { return !box.hidden; },
    show(label, content, onClose) {
      const fresh = box.hidden, y = fresh ? 0 : box.scrollTop; if (fresh) { from = document.activeElement; release = opened(close); }
      shut = onClose; box.setAttribute('aria-label', label); box.replaceChildren(el('button', {className: 'grip', type: 'button', 'aria-label': 'Close', onclick: close}), content); box.hidden = shade.hidden = false; box.scrollTop = y; if (fresh) box.focus({preventScroll: true});
    },
  };
}
