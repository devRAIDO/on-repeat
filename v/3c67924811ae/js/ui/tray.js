// Picked songs as a pile above, the person's records below. A tap or a drop files them, then the tray leaves by itself.
import {tint} from '../core/mood.js';
import {blank, calm, disc, esc, icon, record} from '../core/draw.js';
export const hue = i => (i * 100 + 270) % 360;
export function createTray(box, {words, touch, records, holds, track}) {
  let key = '', ids = null, naming = false; const {t, count} = words, pile = () => (ids || []).slice(-3).map(i => record(track(i))).join('') || `<span class="blank"></span>`;
  function draw() {
    box.classList.toggle('up', !!ids); box.inert = !ids; if (!ids) { key = ''; return; } const all = records(), k = JSON.stringify([naming, all.map(r => [r.id, r.name])]);
    if (k !== key) { key = k; box.innerHTML = `<header><span class="pile" data-pile></span><span class="tx"><b></b><span></span></span><button class="ico" type="button" data-a="unpick" aria-label="${esc(t('close'))}">${icon('x')}</button></header>${naming ? `<form class="make" data-form="record"><input class="bare" name="name" maxlength="40" autocomplete="off" placeholder="${esc(t('name'))}" aria-label="${esc(t('name'))}"><button class="btn go">${esc(t('done'))}</button></form>` : `<div class="discs">${all.map(r => `<button type="button" data-a="put" data-i="${esc(r.id)}">${disc(tint(r.g), 0)}<b>${esc(r.name)}</b></button>`).join('')}<button type="button" data-a="fresh">${blank()}<b>${esc(t('new'))}</b></button></div>`}`; }
    box.querySelector('.pile').innerHTML = pile(); box.querySelector('.tx b').textContent = ids.length === 1 ? track(ids[0]).title : ids.length ? count(ids.length) : t('choose'); box.querySelector('.tx span').textContent = t('drop');
    box.querySelectorAll('[data-a=put]').forEach(b => { const on = ids.length > 0 && ids.every(i => holds(b.dataset.i, i)); b.setAttribute('aria-pressed', on); const c = b.querySelector('.cd'); c.querySelector('.yes')?.remove(); if (on) c.insertAdjacentHTML('beforeend', `<span class="yes">${icon('check')}</span>`); });
  }
  return {
    pile, draw, get ids() { return ids; }, get open() { return !!ids; },
    pick(list) { ids = [...new Set([...(ids || []), ...list])]; naming = false; draw(); }, flip(id) { const k = ids.indexOf(id); k < 0 ? ids.push(id) : ids.splice(k, 1); draw(); }, close() { ids = null; naming = false; draw(); },
    fresh() { naming = true; draw(); box.querySelector('input').focus(); },
    // The pile flies onto the record.
    fly(to, h) { return new Promise(done => { const el = box.querySelector(`[data-a=put][data-i="${CSS.escape(to)}"] .cd`), end = () => { h?.remove(); done(); }; if (!el || calm) return end(); const from = box.querySelector('.pile'), a = (h || from).getBoundingClientRect(), z = el.getBoundingClientRect(); if (!h) { h = document.createElement('div'); h.id = 'ghost'; h.className = 'pile'; h.innerHTML = pile(); document.body.append(h); from.innerHTML = ''; }
      h.animate([{transform: `translate(${a.x}px,${a.y}px)`}, {transform: `translate(${z.x + z.width / 2 - 29}px,${z.y + z.height / 2 - 29}px) rotate(200deg) scale(.5)`, opacity: .9}], {duration: 330, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards'}).onfinish = () => { h.remove(); touch.tick(); el.animate([{}, {transform: 'scale(1.18)'}, {}], {duration: 240}); setTimeout(done, 190); }; }); },
  };
}
