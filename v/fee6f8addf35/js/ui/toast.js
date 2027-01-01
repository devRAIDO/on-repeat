// One short message with one action. It looks the same everywhere and never covers what the thumb needs.
import {calm, esc, icon} from '../core/draw.js';
export function createToast(box, {place, ms = 4200}) {
  let timer; const hide = () => { clearTimeout(timer); box.hidden = true; };
  return {hide, show(text, {label, mark = 'undo', run} = {}) {
    clearTimeout(timer); Object.assign(box.style, place()); box.innerHTML = `<span>${esc(text)}</span>${run ? `<button type="button">${icon(mark)}${esc(label)}</button>` : ''}`; box.hidden = false;
    if (run) box.lastChild.onclick = () => { hide(); run(); }; if (!calm) box.animate?.([{transform: 'translateY(12px)', opacity: 0}, {}], {duration: 220, easing: 'ease-out'}); timer = setTimeout(hide, ms);
  }};
}
