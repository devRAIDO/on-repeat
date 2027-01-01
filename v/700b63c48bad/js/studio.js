// Studio: the owner makes a post on the post itself. In Ukrainian. Connects its own modules, like main.js does for the app.
import {createTelegram} from './core/telegram.js';
import {createWords} from './core/words.js';
import {createTouch} from './core/touch.js';
import {createFresh, outdated} from './core/fresh.js';
import * as titles from './core/titles.js';
import {MOODS, angle, near, tint} from './core/mood.js';
import {art, blank, calm, disc, esc, grooves, icon, record, secs} from './core/draw.js';
import {createToast} from './ui/toast.js';
import {createFinder} from './ui/finder.js';
import {createHands} from './ui/posts.js';

const LOOKS = [['sleeve', 'Конверт', 'Де ти це чуєш? Одна деталь'], ['groove', 'Борозна', 'Що стається в цю секунду?'], ['clock', 'Година', 'Для якої години ця пісня?'], ['discs', 'Пара', 'Між чим вибір?'], ['label', 'Етикетка', 'Про що пісня питає тебе?'], ['disc', 'Диск', 'Що стається в цю секунду?'], ['digits', 'Цифри', 'Що стається в цю секунду?'], ['text', 'Слова', 'Де ти це чуєш? Одна деталь'], ['quiet', 'Тиша', '']];
const RIGHTS = [['own', 'Моя музика'], ['artist', 'Артист дозволив'], ['cc0', 'CC0'], ['', 'Не додавати файл']];
const $ = id => document.getElementById(id), main = $('main'), tg = createTelegram(), words = createWords('uk'), touch = createTouch(document.body, tg.tick); document.documentElement.lang = 'uk'; document.body.classList.add('studio');
const toast = createToast($('toast'), {place: () => ({top: '12px', bottom: 'auto'})}), finder = createFinder($('over'), {words, row: (x, _, s) => `<div class="row"><div class="in"><button class="main" type="button" data-a="chosen" data-i="${esc(x.id)}"><b>${esc(x.title)}</b><span>${esc(x.artist || (x.id === 'new' ? 'новий трек, виконавця впишеш на картці' : ''))}</span></button>${s.bin && /^[pb]-?\d+$/.test(x.id) ? `<button class="ico" type="button" data-a="erase" data-i="${esc(x.id)}" aria-label="Видалити: ${esc(x.title)}">${icon('bin')}</button>` : ''}</div></div>`});
const store = (() => { try { return JSON.parse(localStorage.studio) || {}; } catch { return {}; } })(), keep = () => { try { const d = draft(); if (d) store[d.key] = d; localStorage.studio = JSON.stringify(Object.fromEntries(Object.entries(store).slice(-20))); } catch {} };
let tracks = [], list = [], cur = 0, side = 'a', live = null; const draft = () => list[cur], half = () => draft()?.v === 'discs' && side === 'b' && draft().b || draft(), look = () => Math.max(0, LOOKS.findIndex(x => x[0] === draft().v));
const fresh = (key, x) => ({key, artist: '', title: '', youtube: '', tags: [], g: 270, v: 'sleeve', at: '1:00', say: '', tr: '', auto: '', b: null, to: ['repeat'], right: '', file: false, attach: false, ...x, ...store[key]});
function inbox() { try { const raw = atob(new URLSearchParams(location.search).get('studio').replace(/-/g, '+').replace(/_/g, '/')), l = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0)))); return (Array.isArray(l) ? l : []).map(d => fresh(String(d.i), {artist: String(d.a || ''), title: String(d.t || ''), youtube: String(d.y || ''), own: true, len: +d.l || 0, year: d.Y || 0, file: !!d.f, right: d.r || '', say: String(d.s || ''), g: Number.isFinite(d.g) ? d.g : 270})); } catch { return []; } }

// ---------- the card is the editor
const pills = (a, l, on) => l.map(([k, n]) => `<button type="button" data-a="${a}" data-i="${k}" aria-pressed="${!!on(k)}">${esc(n)}</button>`).join('');
const names = (o, s) => `<input class="plain b" data-f="title" data-s="${s}" maxlength="120" aria-label="Назва" placeholder="Назва" value="${esc(o.title)}"><input class="plain a" data-f="artist" data-s="${s}" maxlength="120" aria-label="Виконавець" placeholder="Виконавець" value="${esc(o.artist)}">`;
function card() {
  const d = draft(), q = LOOKS[look()][2], s = d.v === 'quiet' ? '' : `<textarea id="say" class="say" rows="1" maxlength="70" placeholder="${q}" aria-label="${q}">${esc(d.say)}</textarea>`, tr = s && `<input id="tr" class="plain tr" maxlength="110" placeholder="Переклад з’явиться сам" aria-label="Переклад" value="${esc(d.tr)}">`;
  if (d.v === 'discs') return `<article class="post">${s}${tr}<div class="pair">${['a', 'b'].map(k => { const o = k === 'a' ? d : d.b; return `<div class="half" data-k="${k}">${o ? `<span role="button" tabindex="0" aria-label="Слухати" data-a="hear" data-i="${k}">${record(o)}</span>${names(o, k)}<button class="lnk" type="button" data-a="other" data-i="${k}">${icon('swap')}Інший</button>` : `<button class="wide" type="button" data-a="other" data-i="b">${blank()}<span class="dim">Другий трек</span></button>`}</div>`; }).join('')}${d.b ? `<button class="swap" type="button" data-a="swap" aria-label="Поміняти місцями">${icon('swap')}</button>` : ''}</div></article>`;
  return `<article class="post"><div class="tapb" data-k="a" ${d.v === 'text' ? '' : 'data-a="hear" data-i="a"'}>${art(d, d, s, d.say)}</div>${tr}${names(d, 'a')}</article>`;
}
const why = d => !d.to.length ? 'Вибери канал' : !d.title.trim() || !d.artist.trim() ? 'Впиши назву й виконавця' : d.v === 'discs' && !d.b ? 'Вибери другий трек' : d.v !== 'quiet' && !d.say.trim() ? 'Напиши фразу' : '';
function bar() { const d = draft(), b = $('bar'); b.hidden = !d; if (!d) return; const w = why(d); b.innerHTML = `<div class="opts">${pills('to', [['repeat', 'ON:repeat'], ['quality', 'quality:REPEAT']], k => d.to.includes(k))}${d.file && d.to.includes('repeat') && !d.to.includes('quality') ? pills('attach', [['1', 'Файл під постом']], () => d.attach) : ''}</div><button class="btn go wide" id="pub" type="button" data-a="pub" ${w ? 'disabled' : ''}>${w || `${icon('send')}Опублікувати`}</button>`; }
const grow = () => { const s = $('say'); if (s) { s.style.height = 'auto'; s.style.height = s.scrollHeight + 'px'; const c = s.closest('.sleeve'); if (c) { c.classList.toggle('sm', s.value.length > 30 && s.value.length <= 50); c.classList.toggle('xs', s.value.length > 50); } } };
function draw() {
  const d = draft(); main.innerHTML = `<div class="strip"><div class="opts">${list.map((x, i) => `<button type="button" data-a="draft" data-i="${i}" aria-pressed="${i === cur}">${esc(x.title || 'Без назви')}</button>`).join('')}</div><button class="pill" type="button" data-a="more">${icon('plus')}Трек</button></div>` + (d ? `<div class="opts" id="styles">${pills('look', LOOKS.map((x, i) => [i, x[1]]), i => i === look())}</div><div id="card">${card()}</div><div id="moods">${MOODS.map(m => `<button type="button" data-a="tone" data-i="${m.g}" aria-pressed="${near(angle(half())) === m}">${disc(tint(m.g), 0)}${esc(words.t(m.id))}</button>`).join('')}</div>` : '<p class="none">Тут з’являться треки, які ти надішлеш боту.<br>Або додай трек зараз.</p><button class="btn go wide" type="button" data-a="more">Додати трек</button>');
  bar(); grooves(main); grow(); const s = main.querySelector('#styles [aria-pressed=true]'); if (s) s.parentNode.scrollLeft = s.offsetLeft - s.parentNode.clientWidth / 2 + s.offsetWidth / 2; spin(); keep();
}
const spin = () => main.querySelectorAll('[data-a=hear]').forEach(b => b.querySelectorAll('.disc').forEach(x => x.classList.toggle('spin', live === b.dataset.i)));

// ---------- listening: only files that are already on the site
const audio = new Audio(); audio.addEventListener('ended', () => { live = null; spin(); });
function hear(k) { side = k; main.querySelectorAll('#moods button').forEach(b => b.setAttribute('aria-pressed', near(angle(half())).g === +b.dataset.i)); if (live === k) { audio.pause(); live = null; return spin(); } const o = k === 'b' ? draft().b : draft(), x = tracks.find(y => y.id === o.id) || tracks.find(y => same(y, o)); if (!/^audio\/[\w.-]+$/.test(x?.audio || '')) return o.youtube ? tg.open(o.youtube) || window.open(o.youtube, '_blank', 'noopener') : toast.show('Послухати можна, коли файл з’явиться на сайті'); audio.src = x.audio; audio.currentTime = ['groove', 'disc', 'digits'].includes(draft().v) ? secs(draft().at) : 0; audio.play().catch(() => {}); live = k; spin(); }
const low = s => String(s).toLowerCase().trim(), same = (a, b) => low(a.artist) === low(b.artist) && low(a.title) === low(b.title);

// ---------- a track: from the app, by a YouTube link, or just "Artist - Title"
const made = new Map(); let asked = '';
// A file cannot go through the app: Telegram lets it send the bot only text. So the way to the chat is the first thing to see.
const link = q => /^https:\/\/\S+$/.test(q.trim()) && !titles.youtubeId(q.trim());
const ways = q => link(q) ? `<button class="way" type="button" data-a="give">${icon('send')}<span><b>Передати посилання боту</b><small>Він впише назву, і трек чекатиме тут</small></span></button>` : q ? '' : `<button class="way" type="button" data-a="tofile">${icon('file')}<span><b>Надіслати файл</b><small>Studio закриється. Додай пісню скріпкою в чаті з ботом</small></span></button>`;
function choose(title, done, bin = false) {
  finder.show({title, hint: 'Посилання або Виконавець - Назва', note: tracks.length ? 'Уже в застосунку' : '', empty: 'У застосунку ще немає пісень', extra: ways, bin, done, find(q) {
    const y = titles.youtubeId(q.trim()); if (y) { const key = 'y' + y; if (made.has(key)) return [made.get(key)]; if (asked !== y) { asked = y; tube(y).then(x => { made.set(key, x); if (finder.open) finder.draw(); }); } return []; }
    if (link(q)) return []; const w = low(q).split(/\s+/), l = tracks.filter(x => w.every(k => low(`${x.artist} ${x.title}`).includes(k))).slice(0, 40), [a, b] = titles.split(q.trim()); if (a && b && !l.some(x => same(x, {artist: a, title: b}))) { const x = {id: 'new', artist: a, title: b, g: 270}; made.set('new', x); return [x, ...l]; } if (q.trim() && !(a && b)) { const x = {id: 'new', artist: '', title: q.trim().slice(0, 120), g: 270}; made.set('new', x); return [...l, x]; } return l; }});
}
async function tube(id) { const url = 'https://www.youtube.com/watch?v=' + id; let artist = '', title = 'YouTube'; try { const d = await (await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url))).json(); [artist, title] = titles.split(d.title || title); artist ||= String(d.author_name || '').replace(/ - Topic$/, ''); } catch {} return {id: 'y' + id, artist, title, youtube: url, g: 270}; }
// `own`: the track that came with this draft. Its file belongs to it, also after the two change places.
const onSite = x => ({own: false, file: !!x.audio, right: x.audio ? 'site' : ''}), kept = x => ({...brief(x), own: !!x.own, file: !!x.file, right: x.right || ''}), brief = x => ({id: x.id, artist: x.artist, title: x.title, youtube: x.youtube || '', g: angle(x), len: x.len || 0});

// ---------- translation: a free service suggests, the author decides
let turn = 0; async function translate() { const d = draft(), text = d.say.trim(), mine = ++turn; if (!text || d.tr && d.tr !== d.auto) return; const pair = /[а-яіїєґ]/i.test(text) ? 'uk|en' : 'en|uk'; try { const r = await (await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(pair)}`)).json(), s = String(r.responseData?.translatedText || '').slice(0, 110); if (mine !== turn || r.responseStatus !== 200 || !s) return; d.tr = d.auto = s; const i = $('tr'); if (i && draft() === d) i.value = s; keep(); } catch {} }

// ---------- actions
function turnTo(i, way) { i = (i + LOOKS.length) % LOOKS.length; const d = draft(), hours = /^\d\d:/.test(d.at); d.v = LOOKS[i][0]; if (d.v === 'clock' && !hours) { d.sec = d.at; d.at = '23:00'; } if (d.v !== 'clock' && hours) d.at = d.sec || '1:00'; side = 'a'; if (live) { audio.pause(); live = null; } draw(); if (!calm) $('card').animate([{transform: `translateX(${way * 70}px)`, opacity: 0}, {}], {duration: 260, easing: 'ease-out'}); }
const closeAsk = () => { $('tray').classList.remove('up'); $('tray').inert = true; };
function ask() { $('tray').inert = false; $('tray').innerHTML = `<header><span class="tx"><b>Чому файл можна поширювати?</b><span>Його зможе завантажити кожен читач каналу</span></span><button class="ico" type="button" data-a="unask" aria-label="Закрити">${icon('x')}</button></header><div class="answers">${RIGHTS.map(([k, n]) => `<button class="btn" type="button" data-a="right" data-i="${k}">${n}</button>`).join('')}</div>`; $('tray').classList.add('up'); }
const post = x => { const out = JSON.stringify(x); if (tg.canSend) return tg.send(out); globalThis.lastPost = out; toast.show('Відкрий Studio кнопкою внизу чату з ботом'); };
function send() {
  const d = draft(), part = o => ({...(o.id && !/^(new|y)/.test(o.id) && {id: o.id}), a: o.artist.trim(), t: o.title.trim(), y: o.youtube || '', g: Math.round(angle(o)), l: Math.round(o.len || 0)});
  const out = JSON.stringify({op: 'post', i: d.key, k: !!d.own, ...part(d), v: d.v, at: d.at, s: d.v === 'quiet' ? '' : d.say.trim(), r: d.v === 'quiet' ? '' : d.tr.trim(), to: d.to, right: d.right, f: d.file && (d.attach || d.to.includes('quality')) && !!d.right, ...(d.v === 'discs' && {b: part(d.b)})});
  if (!tg.canSend) { globalThis.lastPost = out; return toast.show('Щоб опублікувати, відкрий Studio кнопкою внизу чату з ботом'); } delete store[d.key]; try { localStorage.studio = JSON.stringify(store); } catch {} tg.send(out);
}
touch.actions({
  draft(i) { keep(); cur = +i; side = 'a'; draw(); }, look: i => turnTo(+i, +i > look() ? 1 : -1), tone(g) { half().g = +g; draw(); }, hear, unask: closeAsk, to(k) { const l = draft().to; l.includes(k) ? l.splice(l.indexOf(k), 1) : l.push(k); bar(); keep(); }, attach() { draft().attach = !draft().attach; bar(); keep(); },
  more: () => choose('Додати трек', x => { const key = x.id === 'new' ? 'n' + Date.now().toString(36) : 't' + x.id, old = list.findIndex(d => d.key === key); if (old >= 0) cur = old; else { list.unshift(fresh(key, {...brief(x), ...onSite(x)})); cur = 0; } side = 'a'; draw(); }, true),
  tofile() { if (!tg.close()) toast.show('Надішли пісню файлом у чат із ботом'); }, give: () => post({op: 'link', text: finder.state.q.trim().slice(0, 500)}), erase: id => post({op: 'del', id}),
  other: k => choose(k === 'b' ? 'Другий трек' : 'Перший трек', x => { const d = draft(); if (k === 'b') d.b = {...brief(x), ...onSite(x)}; else Object.assign(d, brief(x), onSite(x)); side = k; draw(); }),
  chosen(id) { const x = made.get(id) || tracks.find(y => y.id === id), {done} = finder.close(); if (x) done(x); }, found: () => finder.close(),
  swap() { const d = draft(), a = kept(d); Object.assign(d, {id: undefined}, kept(d.b)); d.b = a; if (live) { audio.pause(); live = null; } draw(); },
  right(r) { const d = draft(); closeAsk(); if (r) d.right = r; else d.file = d.attach = false; send(); }, pub() { const d = draft(); if (why(d)) return; if (d.file && !d.right && (d.attach || d.to.includes('quality'))) return ask(); send(); },
});
createHands({touch, track: () => null, act: {edit: draft, turn: way => turnTo(look() + way, way), edited() { keep(); }}});
touch.pull(x => x.closest('#tray header') ? $('tray') : null, closeAsk);
touch.on('input', e => { const d = draft(), el = e.target; if (el.id === 'say') { d.say = el.value.replace(/\n/g, ' '); grow(); } else if (el.id === 'tr') d.tr = el.value; else if (el.dataset.f) { const o = el.dataset.s === 'b' ? d.b : d; o[el.dataset.f] = el.value; const on = main.querySelector(el.dataset.f === 'title' ? '.paper b' : '.paper>span,.cover small'); if (on) on.textContent = el.value; if (on?.matches('.paper b')) { const n = el.value.length; on.className = n > 42 ? 'xxs' : n > 26 ? 'xs' : n > 12 ? 'sm' : ''; } } else return; bar(); keep(); });
touch.on('focusin', e => { const h = e.target.closest('.pair .half'); if (h) side = h.dataset.k; }); touch.on('focusout', e => { if (e.target.id === 'say') translate(); }); touch.on('keydown', e => { if (e.key === 'Enter' && e.target.id === 'say') { e.preventDefault(); e.target.blur(); } if (e.key === 'Escape') finder.open ? finder.close() : closeAsk(); });
addEventListener('resize', () => { grooves(main); grow(); }); document.fonts?.ready.then(grow);

tg.ready(); list = inbox(); draw(); const load = async () => { const d = await (await fetch('tracks.json', {cache: 'no-cache'})).json(); tracks = d.tracks || []; if (finder.open) finder.draw(); else if (outdated(d.v) && !live && !document.activeElement?.matches('input,textarea') && !$('tray').classList.contains('up')) { keep(); location.reload(); } }; try { await load(); } catch {} createFresh(load); document.documentElement.dataset.ready = '1';
