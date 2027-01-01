// A search over everything: to fill a record, or to choose one song in Studio.
import {esc} from '../core/draw.js';
export function createFinder(box, {words, row}) {
  let s = null; const draw = () => { const l = s.find(s.q); box.querySelector('#picks').innerHTML = (s.extra?.(s.q) || '') + (s.q || !s.note ? '' : `<p class="dim note">${esc(s.note)}</p>`) + (l.map(x => row(x, s.ids?.includes(x.id), s)).join('') || (s.extra && s.q ? '' : `<p class="none">${esc(s.empty || words.t('none'))}</p>`)); const b = box.querySelector('[data-a=found]'); b.textContent = s.ids?.length ? `${words.t('add')} ${s.ids.length}` : s.ids ? words.t('done') : words.t('close'); };
  box.addEventListener('input', e => { if (s && e.target.type === 'search') { s.q = e.target.value; draw(); } });
  return {get open() { return !!s; }, get state() { return s; }, draw,
    show(opts) { s = {q: '', ...opts}; box.hidden = false; box.className = 'over new'; box.innerHTML = `<div class="head"><h2>${esc(s.title)}</h2><button class="btn${s.ids ? ' go' : ''}" type="button" data-a="found"></button></div><div class="find"><input class="bare" type="search" autocomplete="off" placeholder="${esc(s.hint || words.t('search'))}" aria-label="${esc(words.t('search'))}"></div><div class="body${s.ids ? ' sel' : ''}" id="picks"></div>`; draw(); },
    flip(id) { const k = s.ids.indexOf(id); k < 0 ? s.ids.push(id) : s.ids.splice(k, 1); box.querySelectorAll('[data-row]').forEach(r => r.classList.toggle('ck', s.ids.includes(r.dataset.row))); const b = box.querySelector('[data-a=found]'); b.textContent = s.ids.length ? `${words.t('add')} ${s.ids.length}` : words.t('done'); },
    close() { const r = s; s = null; box.hidden = true; box.innerHTML = ''; return r; }};
}
