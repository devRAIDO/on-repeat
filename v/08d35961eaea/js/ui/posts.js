// The channel's posts, to read, hear and watch without leaving the app. A card is rebuilt only when its content changes: a playing video must not restart.
import {el, cover} from '../core/dom.js';
export function createPosts(root, {base, act}) {
  let old = new Map(), looking = null; const day = d => { const x = new Date(d + 'T12:00'); return isNaN(x) ? '' : x.toLocaleDateString('en', {day: 'numeric', month: 'long', year: 'numeric'}); };
  const eye = globalThis.IntersectionObserver && new IntersectionObserver(es => { for (const e of es) if (e.target === looking && e.intersectionRatio < .5) act.away(); }, {threshold: [0, .5], rootMargin: '0px 0px -40px 0px'});
  function build(p) {
    const {t} = p, video = el('div', {className: 'video', hidden: true}), main = el('button', {className: 'btn main', type: 'button', onclick: () => act.play(t.id)}), save = el('button', {className: 'btn', type: 'button', onclick: () => act.save(t.id)});
    const link = l => el('a', {className: 'btn', href: l.url, target: '_blank', rel: 'noopener', textContent: l.text, onclick: e => { if (act.open(l.url)) e.preventDefault(); }}), out = p.video ? link({text: 'Open on YouTube', url: p.video}) : null; if (out) out.hidden = true;
    const card = el('article', {className: 'post', tabIndex: -1}, el('div', {className: 'top'}, cover(t, base), el('div', {}, el('h2', {textContent: t.title}), el('p', {textContent: t.artist}), el('p', {className: 'dim', textContent: day(t.date)}))), video,
      t.note ? el('p', {className: 'note', textContent: t.note}) : null, t.moment ? el('p', {className: 'dim', textContent: `Best moment ${t.moment}`}) : null, t.tags.length ? el('p', {className: 'dim', textContent: t.tags.map(x => '#' + x).join(' ')}) : null,
      el('div', {className: 'acts'}, p.can ? main : null, out, p.can ? save : null, p.links.map(link))); card.dataset.id = t.id;
    return {card, video, main, save, out, p};
  }
  const show = (x, s) => { const on = s.id === x.p.t.id; x.main.textContent = on && s.playing ? 'Pause' : x.p.video && !x.p.t.audio ? 'Watch here' : 'Play'; x.save.textContent = act.saved(x.p.t.id) ? '✓ Saved' : '＋ Save'; if (x.out) x.out.hidden = !(on && s.error); x.card.classList.toggle('on', on); x.video.hidden = s.inline !== x.p.t.id; };
  return {
    draw(list, state) {
      const next = new Map(); for (const p of list) { const key = JSON.stringify(p), was = old.get(p.t.id); next.set(p.t.id, was?.key === key ? was : {key, ...build(p)}); }
      const want = [...next.values()].map(x => x.card); if (want.length !== root.children.length || want.some((c, i) => root.children[i] !== c)) root.replaceChildren(...want); old = next; for (const x of next.values()) show(x, state);
    },
    update(state) { for (const x of old.values()) show(x, state); },
    box(id) { const x = old.get(id); if (!x) return null; if (looking) eye?.unobserve(looking); looking = x.video; x.video.hidden = false; eye?.observe(looking); return x.video; },
    seen(id) { const r = old.get(id)?.video.getBoundingClientRect(); return !!r && r.height > 0 && r.top > -r.height / 2 && r.top < innerHeight - r.height / 2; },
    reveal(id) { const c = old.get(id)?.card; if (!c) return false; c.scrollIntoView({block: 'start'}); c.focus({preventScroll: true}); return true; },
  };
}
