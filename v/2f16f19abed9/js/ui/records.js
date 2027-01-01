// The person's own records: a carousel under the thumb, and the songs of the one in the middle. The name stays while songs scroll.
import {tint} from '../core/mood.js';
import {blank, disc, esc, icon} from '../core/draw.js';
export function createRecords({main, rack, touch, words, all, songs, row, changed}) {
  let cur = '', mode = ''; const {t, count} = words, e = s => esc(t(s)), list = () => [{id: '', name: t('all'), rgb: '140 134 130'}, ...all()];
  function shelf() {
    const r = all().find(x => x.id === cur); if (!r) { cur = ''; if (mode === 'edit') mode = ''; } const ids = mode === 'new' ? [] : songs(cur);
    const head = mode ? `<form class="head edit" data-form="${mode === 'new' ? 'create' : 'rename'}"><input class="bare" name="name" maxlength="40" autocomplete="off" placeholder="${e('name')}" aria-label="${e('name')}" value="${mode === 'edit' ? esc(r.name) : ''}"><div><button class="btn go">${e('done')}</button><button class="btn" type="button" data-a="calmdown">${e('cancel')}</button>${mode === 'edit' ? `<button class="ico bin" type="button" data-a="delrec" aria-label="${e('del')}">${icon('bin')}</button>` : ''}</div></form>`
      : `<div class="head"><h2>${esc(r ? r.name : t('all'))}<small>${count(ids.length)}</small></h2>${r ? `<button class="pill" type="button" data-a="fill">${icon('plus')}${e('add')}</button><button class="ico" type="button" data-a="editrec" aria-label="${e('edit')}">${icon('pen')}</button>` : ids.length ? `<button class="pill" type="button" data-a="select">${icon('check')}${e('select')}</button>` : ''}</div>`;
    return head + (mode === 'new' ? '' : ids.map(row).join('') || `<p class="none">${e(r ? 'emptyrec' : 'empty')}</p>`);
  }
  const mark = jump => { const bs = [...rack.children], k = Math.max(0, bs.findIndex(b => b.dataset.i === (mode === 'new' ? '+' : cur))); if (jump && bs.length) rack.scrollLeft = k * bs[0].offsetWidth; bs.forEach((b, i) => b.classList.toggle('cur', i === k)); };
  const draw = top => { main.innerHTML = `<div id="shelf">${shelf()}</div>`; if (top) main.scrollTop = 0; rack.innerHTML = list().map(r => `<button type="button" data-a="record" data-i="${esc(r.id)}">${disc(r.rgb || tint(r.g), 0)}<b>${esc(r.name)}</b></button>`).join('') + `<button type="button" data-a="newrec" data-i="+">${blank()}<b>${e('new')}</b></button>`; mark(true); };
  rack.addEventListener('scroll', () => { const b = rack.children[Math.round(rack.scrollLeft / (rack.children[0]?.offsetWidth || 1))]; if (!b || b.classList.contains('cur')) return; touch.tick(); if (b.dataset.i === '+') mode = 'new'; else { mode = ''; cur = b.dataset.i; } mark(); main.innerHTML = `<div id="shelf">${shelf()}</div>`; main.scrollTop = 0; changed(); }, {passive: true});
  return {draw, get current() { return cur; }, go(id) { cur = id; mode = ''; draw(true); changed(); }, edit() { mode = 'edit'; draw(); main.querySelector('input').focus(); }, fresh() { mode = 'new'; draw(true); main.querySelector('input').focus({preventScroll: true}); }, calm() { mode = ''; draw(); changed(); }, leave() { mode = ''; }};
}
