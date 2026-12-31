// A panel from the bottom. It stops above the player, so a playing video is never covered.
// Panels opened from one another keep the way back: `reopen` draws the earlier one again.
import {el, icon} from '../core/dom.js';
export function createSheet({opened = () => () => {}, pull = () => {}} = {}) {
  let release = null, shut = null, from = null, now = null, trail = []; const box = el('div', {className: 'sheet', role: 'dialog', hidden: true, tabIndex: -1}), shade = el('div', {className: 'shade', hidden: true}); document.body.append(shade, box);
  function close() { if (box.hidden) return; box.hidden = shade.hidden = true; box.replaceChildren(); now = null; trail = []; release?.(); release = null; const f = shut; shut = null; f?.(); from?.isConnected && from.focus({preventScroll: true}); }
  function back() { const p = trail.pop(); if (!p) return close(); now = null; p.reopen(); }
  pull(box, close); shade.onclick = close; document.addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
  return {
    close, back, get open() { return !box.hidden; },
    show(label, content, onClose, reopen) {
      const fresh = box.hidden, same = now?.label === label, y = same ? box.scrollTop : 0; if (fresh) { from = document.activeElement; release = opened(back); }
      if (!same && now?.reopen) trail.push(now); now = {label, reopen}; shut = onClose; box.setAttribute('aria-label', label);
      box.replaceChildren(el('button', {className: 'grip', type: 'button', 'aria-label': 'Close', onclick: close}), trail.length ? el('button', {className: 'back', type: 'button', 'aria-label': `Back to ${trail.at(-1).label}`, onclick: back}, icon('back'), 'Back') : '', content);
      box.hidden = shade.hidden = false; box.scrollTop = y; if (fresh) box.focus({preventScroll: true});
    },
  };
}
