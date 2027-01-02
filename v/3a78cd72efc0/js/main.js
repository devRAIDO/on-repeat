// The only file of the app that knows all modules. It connects them and holds what is on screen.
import {createTelegram} from './core/telegram.js';
import {createInstall} from './core/install.js';
import {createWords} from './core/words.js';
import {createTouch} from './core/touch.js';
import {createFolderMemory} from './core/folder.js';
import {createFresh, createSource, outdated} from './core/fresh.js';
import * as titles from './core/titles.js';
import {angle, around, gap, near} from './core/mood.js';
import {esc, grooves, icon, price, row as drawRow, secs} from './core/draw.js';
import {createCloud} from './data/cloud.js';
import {createFiles} from './data/files.js';
import {createSongs} from './data/songs.js';
import {createVault} from './data/vault.js';
import {createMine} from './data/mine.js';
import {createAlbums} from './data/albums.js';
import {createQueue} from './play/queue.js';
import {createAudio} from './play/audio.js';
import {createYouTube} from './play/youtube.js';
import {createPlayer} from './play/player.js';
import {createSleep} from './play/sleep.js';
import {createLockScreen} from './play/lockscreen.js';
import {createToast} from './ui/toast.js';
import {createFeel} from './ui/feel.js';
import {createRows} from './ui/rows.js';
import {createTray} from './ui/tray.js';
import {createRecords} from './ui/records.js';
import {createHands, createPeek, postHtml, rewind} from './ui/posts.js';
import {createPlayerView} from './ui/player.js';
import {createVideo} from './ui/video.js';
import {createFinder} from './ui/finder.js';

const $ = id => document.getElementById(id), BASE = document.baseURI.replace(/[^/]*$/, ''), main = $('main'), root = $('app');
const tg = createTelegram(), words = createWords(tg.lang), {t, count} = words, touch = createTouch(document.body, tg.tick); document.documentElement.lang = words.lang;
const files = createFiles(), folders = createFolderMemory(), songs = createSongs(), cloud = createCloud(tg.cloud); let first; // the storage is read once, two modules share the answer
const shared = {...cloud, all: () => first ||= cloud.all()}, mine = createMine({cloud: shared, files}), albums = createAlbums({cloud: shared}), vault = createVault({cloud: shared});
const prefs = (() => { try { return JSON.parse(localStorage.prefs) || {}; } catch { return {}; } })(), remember = () => { try { localStorage.prefs = JSON.stringify(prefs); } catch {} };
const ui = {tab: 'feel', g: near(Number.isFinite(prefs.g) ? prefs.g : 270).g, q: '', status: 'loading'}; let data = {channel: '', bot: '', tracks: []}, blobUrl = '', player;

// ---------- what is what
const track = id => data.tracks.find(x => x.id === id) || mine.get(id), audioPath = x => vault.on ? vault.path(x) : '', playable = x => !!x && !!(audioPath(x) || x.local || titles.youtubeId(x.youtube));
const all = () => { const seen = new Set(); return [...data.tracks].reverse().filter(x => { const k = norm(x.artist + '\n' + x.title); return playable(x) && !seen.has(k) && seen.add(k); }); }, posts = () => data.tracks.filter(x => x.post && !x.extra).sort((a, b) => b.post - a.post), norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const find = (q, list) => { const w = norm(q).split(/\s+/).filter(Boolean); return list.filter(x => { const s = norm([x.artist, x.title, (x.tags || []).join(' '), x.year || '', t(near(angle(x)).id), near(angle(x)).id].join(' ')); return w.every(k => s.includes(k)); }); };
const keptIds = () => mine.all().slice().sort((a, b) => b.o - a.o).map(x => x.id).filter(track), recordsList = () => albums.all().reverse().map(a => ({id: a.id, name: a.name, g: Math.floor(a.date / 1000) * 137 % 360})), inRecord = id => id ? (albums.get(id)?.ids || []).filter(track) : keptIds();
const row = id => { const x = typeof id === 'string' ? track(id) : id; return drawRow(x, {saved: mine.has(x.id), on: player?.state.id === x.id, ck: tray.ids?.includes(x.id), words}); };
let asked = 0; // a song that came too late must not take the address from the one that plays
async function source(id) {
  const call = ++asked, x = track(id); if (!x) return null; const own = b => { if (call !== asked) return null; URL.revokeObjectURL(blobUrl); return {kind: 'audio', url: blobUrl = URL.createObjectURL(b)}; };
  if (audioPath(x)) try { return own(await vault.open(await songs.get(BASE + audioPath(x)), x)); } catch { if (!titles.youtubeId(x.youtube)) throw Error('no song'); }
  if (x.local) { const b = x.place ? await folders.file(x.place) : await files.blob(id); return b ? own(b) : null; }
  const y = titles.youtubeId(x.youtube); return y ? {kind: 'youtube', url: y} : null;
}
// Really listening, not skipping: this song and the next one go to the cache.
let warmed = ''; function warm(s) { if (warmed === s.id || !s.playing || s.pos < Math.min(10, (s.len || 30) / 3)) return; warmed = s.id; songs.keep([s.id, queue.coming()[0]].map(i => audioPath(track(i))).filter(Boolean).map(p => BASE + p)); }

// ---------- modules
const toast = createToast($('toast'), {place: () => { const over = !$('full').hidden || !$('over').hidden; return over ? {top: (video.on ? $('video').offsetTop + $('video').offsetHeight : 0) + 12 + 'px', bottom: 'auto'} : {top: 'auto', bottom: root.getBoundingClientRect().bottom - main.getBoundingClientRect().bottom + 12 + 'px'}; }});
const queue = createQueue(), sleep = createSleep(), lock = createLockScreen({toggle: () => toggle(), step: d => player.step(d), seek: s => player.seek(s)}); queue.loop = !!prefs.loop;
const tray = createTray($('tray'), {words, touch, track, records: recordsList, holds: (r, id) => !!albums.get(r)?.ids.includes(id)});
const feel = createFeel({main, touch, words, get: () => ui.g, set: g => { ui.g = g; }, changed() { ui.q = ''; ui.every = false; const q = $('q'); if (q) q.value = ''; if (!prefs.swiped) { prefs.swiped = 1; } prefs.g = ui.g; remember(); drawList(); }});
const records = createRecords({main, rack: $('rack'), touch, words, all: recordsList, songs: inRecord, row, changed: marks}), finder = createFinder($('over'), {words, row}), peek = createPeek(main);
let youtube, leave = null; // the way out of Telegram's full screen
const video = createVideo({box: $('video'), open: () => { if (view.big !== 'full') openFull(); }, changed: () => { view.draw(); feel.size(); if (!video.wide) { layer('wide'); leave?.(); leave = null; } }});
$('video').lastElementChild.innerHTML = icon('x'); $('video').lastElementChild.setAttribute('aria-label', t('close'));
const view = createPlayerView({video: () => video.on, mini: $('player'), full: $('full'), bub: $('bub'), touch, words, state: () => player.state, track, saved: id => mine.has(id), seek: s => jump(s), sleep, canOff: x => tg.here && !!data.bot && !!x.tg && vault.on});
player = createPlayer({queue, source, ends: sleep.last, skip: id => document.hidden && !audioPath(track(id)) && !track(id)?.local, engines: {audio: createAudio(), youtube: youtube = createYouTube(() => $('video').firstElementChild)}, changed(s, what) {
  if (what === 'time') { view.time(); lock.time(s); warm(s); if (Math.abs(s.pos - (prefs.place?.pos || 0)) > 10) keepPlace(); if (sleep.mode) { player.volume(sleep.volume(s)); } return; } if (what === 'slept') sleep.set(0);
  const x = track(s.id); video.sync(s);
  if (s.error && s.error !== failed) { const url = s.kind === 'youtube' && titles.web(track(s.id)?.youtube); url ? toast.show(t('onlytube'), {label: t('watch'), run: () => tg.open(url) || window.open(url, '_blank', 'noopener')}) : toast.show(t('broken')); } failed = s.error; keepPlace(); view.draw(); marks(); feel.size(); if (x) lock.draw(s, x, artwork);
}}); let failed = '';
const artwork = x => x.cover ? [{src: `${BASE}covers/${x.cover}.jpg`, sizes: '400x400', type: 'image/jpeg'}] : [{src: document.querySelector('link[rel=apple-touch-icon]').href, sizes: '192x192', type: 'image/png'}];
function keepPlace() { const s = player?.state; if (!s?.id || s.loading || s.error) return; prefs.place = {id: s.id, pos: s.pos, len: s.len, queue: queue.save()}; remember(); }
addEventListener('pagehide', keepPlace); document.addEventListener('visibilitychange', () => { if (document.hidden) keepPlace(); });
// A jump works before the first tap on play too.
function jump(s) { player.state.pos = s; if (player.state.playing || player.state.kind) player.seek(s); else player.open(player.state.id, s); }
// A folded video comes back before it plays.
function toggle() { if (!player.state.playing) video.back(); player.toggle(); }
// Goes to a moment of the song and plays from there, whatever the player was doing.
function playFrom(id, s) { const p = player.state; if (p.id !== id) return start(id, s); if (!p.kind || p.error) return player.open(id, s); video.back(); player.seek(s); if (!p.playing && !p.loading) player.toggle(); }
const start = (id, at = 0, ids) => { const list = (ids || context()).filter(i => playable(track(i))); player.start(list.includes(id) ? list : [id, ...list], id, at); };
const context = () => ui.tab === 'feel' ? feelIds() : ui.tab === 'posts' ? posts().flatMap(p => [p.id, p.v === 'discs' && p.pair].filter(Boolean)) : inRecord(records.current);

// ---------- layers: the back button of the phone closes the newest one
const layers = {}; function layer(name, close) { if (close && !layers[name]) layers[name] = tg.back(close); else if (!close && layers[name]) { layers[name](); delete layers[name]; } }
// The subscription is offered to those who do not have it, and only while the bot sells it. The hint comes once a day, when a video had to stop.
const offers = () => !vault.on && !vault.late && !!data.join && data.price > 0 && /^https:\/\/t\.me\/[\w+/-]+$/.test(data.sub), go = url => tg.ask(url) || window.open(url, '_blank', 'noopener');
// Telegram knows who joined, the app does not. So the access comes from the bot, and a return from the payment window reminds of it.
let asked4 = false; const access = () => { asked4 = false; go(`https://t.me/${data.bot}?start=access`); };
const openOffer = () => { toast.hide(); view.offer(data.price); layer('full', closeFull); };
const openFull = () => { toast.hide(); view.full(); layer('full', closeFull); };
// Folding pauses a video. One that is still loading or shows an ad is taken away, the place in the song is kept.
function foldVideo() { const s = player.state; if (!video.on) return; const day = new Date().toDateString(); if (offers() ? prefs.tv !== day : !prefs.tv) { prefs.tv = day; remember(); setTimeout(() => toast.show(t('videolater'), offers() ? {label: t('ad'), mark: 'play', run: openOffer} : {}), 60); } if (s.loading) return player.prepare(s.id, s.pos, s.len || track(s.id)?.len || 0); const on = s.playing; video.fold(on); if (on) player.toggle(); }
const closeFull = () => { foldVideo(); view.close(); layer('full'); marks(); }, closeTray = () => { tray.close(); layer('tray'); root.classList.remove('sel'); marks(); }, closeFinder = () => { layer('finder'); return finder.close(); };
function pick(ids) { toast.hide(); tray.pick(ids); layer('tray', closeTray); root.classList.add('sel'); marks(); }
const saving = async (work, done) => { let r; try { r = await work(); } catch (e) { redraw(); toast.show(t(/full/.test(e?.message) ? 'full' : 'nosave')); return; } redraw(); done?.(r); };
const undo = (text, back) => toast.show(text, back && {label: t('undo'), run: () => saving(back)});
// A song on a record is always among the saved ones too.
async function unsave(id) { const backs = []; for (const a of albums.all()) if (a.ids.includes(id)) backs.push(await albums.take(a.id, id)); const kept = await mine.remove(id); return async () => { await kept(); for (const b of backs) await b(); }; }
async function putOn(rec, ids) { const fresh = ids.filter(i => !mine.has(i)), added = ids.filter(i => !albums.get(rec).ids.includes(i)); for (const i of fresh) await mine.keep({tags: [], ...track(i)}); await albums.add(rec, ids); return async () => { for (const i of added) await albums.take(rec, i); for (const i of fresh) await mine.remove(i); }; }
const putText = (ids, rec) => `${ids.length > 1 ? count(ids.length) : track(ids[0]).title}, ${albums.get(rec).name}`;
function file(rec, h) { const ids = [...tray.ids]; if (!ids.length) { h?.remove(); return; } tray.fly(rec, h).then(() => { closeTray(); saving(() => putOn(rec, ids), back => undo(putText(ids, rec), back)); }); }

// ---------- drawing
// A mood holds only its own songs: the rest waits behind a button. A song without a mood is never put into one.
const feelList = () => { const l = around(all(), ui.g), own = l.filter(x => !x.nomood && near(angle(x)) === near(ui.g)); return [own.slice(0, 60), ui.every ? l.filter(x => !own.includes(x)) : [], l.length > own.length]; }, feelPlay = () => { const l = feelList().slice(0, 2).flat(); return l.length ? l : around(all(), ui.g); }, feelIds = () => (ui.q.trim() ? find(ui.q, all()) : feelPlay()).map(x => x.id);
function drawList() {
  const box = $('list'), ad = offers() ? `<button class="ad" type="button" data-a="unlock"><b>${esc(t('ad'))}</b><span>${price(t('adPrice'), data.price)}</span></button>` : ''; if (!box) return; const none = (k, more = '') => `<p class="none">${esc(t(k))}</p>${more}`;
  if (ui.status !== 'ok' && !all().length) box.innerHTML = ui.status === 'loading' ? none('wait') : none('failed', `<button class="btn wide" type="button" data-a="retry">${esc(t('retry'))}</button>`);
  else if (ui.q.trim()) box.innerHTML = find(ui.q, all()).map(row).join('') || none('none');
  else { const [a, b, rest] = feelList(); box.innerHTML = !a.length && !rest ? none('notracks') : (prefs.swiped ? '' : `<p class="note hint">${esc(t('hint'))}</p>`) + (a.map(row).join('') || none('nomood')) + ad + (b.length ? `<p class="note">${esc(t('all'))}</p>` + b.map(row).join('') : rest ? `<button class="btn wide" type="button" data-a="every">${esc(t('every'))}</button>` : ''); }
  if (vault.late && data.bot) box.innerHTML += `<button class="btn wide" type="button" data-a="unlock">${esc(t('renew'))}</button>`; marks();
}
function marks() {
  const s = player.state, x = track(s.id), ids = tray.ids; feel.hub(s.playing && !!x && near(angle(x)) === near(ui.g)); document.querySelectorAll('.heart').forEach(b => b.setAttribute('aria-pressed', mine.has(b.dataset.i)));
  main.querySelectorAll('[data-row]').forEach(r => { r.classList.toggle('on', r.dataset.row === s.id); r.classList.toggle('ck', !!ids?.includes(r.dataset.row)); });
  if (ui.tab === 'posts') main.querySelectorAll('.tapb,.half').forEach(b => { const on = b.dataset.i === s.id && s.playing; b.classList.toggle(b.matches('.tapb') ? 'live' : 'on', on); b.querySelectorAll('.disc').forEach(d => { if (!d.closest('.label')) d.classList.toggle('spin', on); }); const g = b.querySelector('.digits'); if (g && !on) g.textContent = g.dataset.at; });
}
function draw(top) {
  if (ui.tab === 'feel') { main.innerHTML = feel.html(ui.q); feel.face(); drawList(); feel.size(); } if (ui.tab === 'posts') { main.innerHTML = posts().map(p => postHtml(p, {track, row, w: words})).join('') || `<p class="none">${esc(t(ui.status === 'ok' ? 'noposts' : ui.status === 'loading' ? 'wait' : 'failed'))}</p>`; grooves(main); peek(); }
  $('rackbox').hidden = ui.tab !== 'saved'; if (ui.tab === 'saved') records.draw(top); if (top) main.scrollTop = 0; $('nav').innerHTML = ['feel', 'posts', 'saved'].map(k => `<button type="button" role="tab" data-a="tab" data-i="${k}" aria-selected="${k === ui.tab}">${icon(k)}<span>${esc(t(k))}</span></button>`).join(''); marks();
}
// After saving: the feed and the mood list only change their hearts, records are drawn anew.
function redraw() { if (ui.tab === 'saved') { const y = main.scrollTop; records.draw(); main.scrollTop = y; } marks(); }

// A post without sound here opens where the author found it.
function elsewhere(x) { const url = ['spotify', 'bandcamp', 'tidal', 'youtube'].map(k => titles.web(x[k])).find(Boolean) || x.post && `https://t.me/${data.channel}/${x.post}`; if (url) tg.open(url) || window.open(url, '_blank', 'noopener'); }

// ---------- actions
const back10 = {0: 15, 15: 30, 30: 45, 45: 'track', track: 0};
touch.actions({
  tab(k) { toast.hide(); if (tray.open) closeTray(); records.leave(); ui.tab = k; prefs.tab = k; remember(); draw(true); }, async retry() { const wait = load(); drawList(); await wait; draw(); }, mood: g => feel.spin(+g), toggle: () => { touch.tick(); toggle(); }, step: d => +d < 0 && player.state.pos > 5 ? jump(0) : player.step(+d),
  widen() { touch.tick(); toast.hide(); video.widen(); leave = tg.whole(); layer('wide', video.narrow); }, narrow: () => video.narrow(),
  // A tap on the picture: pause or play. On the whole screen the picture belongs to YouTube.
  picture() { if (video.wide) return; touch.tick(); toggle(); },
  // The same song in YouTube itself, from the same second. Here it waits.
  tube() { const s = player.state, id = titles.youtubeId(track(s.id)?.youtube || ''); if (!id) return; touch.tick(); if (s.playing) player.toggle(); const url = `https://youtu.be/${id}?t=${Math.floor(s.pos)}`; tg.open(url) || window.open(url, '_blank', 'noopener'); },
  unlock() { touch.tick(); offers() ? openOffer() : go(`https://t.me/${data.bot}?start=access`); }, join() { touch.tick(); go(data.sub); asked4 = true; toast.show(t('adNext'), {label: t('adGet'), mark: 'play', run: access}); }, member: () => access(),
  hub() { const x = track(player.state.id), m = near(ui.g); touch.tick(); if (x && near(angle(x)) === m) return toggle(); const l = feelList()[0]; if (!l.length) { ui.every = true; return drawList(); } start(l[0].id, 0, l.map(y => y.id)); }, every() { ui.every = true; drawList(); },
  play(id, b) { if (finder.open) return finder.flip(id); if (tray.open && b.closest('[data-row]')) { tray.flip(id); return marks(); } touch.tick(); const x = track(id); if (!playable(x)) return elsewhere(x); if (b.dataset.from) { rewind(b, x); return playFrom(id, secs(b.dataset.from)); } if (player.state.id === id && !player.state.error) return toggle(); start(id, secs(b.dataset.from)); },
  heart(id) { touch.tick(); if (mine.has(id)) return saving(() => unsave(id), back => undo(t('gone'), back)); saving(() => mine.keep({tags: [], ...track(id)}), () => toast.show(t('kept'), {label: t('onrec'), mark: 'saved', run: () => pick([id])})); },
  lift: id => pick([id]), unpick: closeTray, select: () => pick([]), fresh: () => tray.fresh(),
  put(rec) { const ids = tray.ids; if (ids.length && ids.every(i => albums.get(rec).ids.includes(i))) { const list = [...ids]; closeTray(); return saving(async () => { const b = []; for (const i of list) b.push(await albums.take(rec, i)); return async () => { for (const f of b) await f(); }; }, back => undo(t('gone'), back)); } file(rec); },
  record: id => records.go(id), newrec: () => records.fresh(), editrec: () => records.edit(), calmdown: () => records.calm(), delrec() { const id = records.current, name = albums.get(id).name; saving(() => albums.remove(id), back => { records.go(''); undo(`${t('deleted')}: ${name}`, back); }); },
  fill() { const id = records.current, a = albums.get(id), g = angle(track(a.ids.at(-1)) || track(player.state.id) || {g: ui.g}), free = () => [...all(), ...mine.all().filter(x => !data.tracks.some(y => y.id === x.id))].filter(x => !a.ids.includes(x.id)); finder.show({title: a.name, ids: [], note: t('tryit'), rec: id, find: q => q.trim() ? find(q, free()).slice(0, 60) : around(free(), g).slice(0, 8)}); layer('finder', closeFinder); },
  found() { const s = closeFinder(); if (s.ids?.length) saving(() => putOn(s.rec, s.ids), back => undo(putText(s.ids, s.rec), back)); },
  full() { video.back(); if (view.big !== 'full') openFull(); }, close() { if (view.big === 'lock') return view.full(); closeFull(); }, loop() { prefs.loop = !prefs.loop; remember(); player.loop(prefs.loop); player.state.loop = prefs.loop; view.marks(); }, sleep() { sleep.set(back10[sleep.mode] ?? 15); if (!sleep.mode) player.volume(1); view.marks(); },
  flip() { ui.g = near((angle(track(player.state.id)) + 180) % 360).g; touch.tick(); ui.every = false; const ids = feelPlay().map(x => x.id).filter(i => i !== player.state.id); if (ids[0]) start(ids[0], 0, ids); if (ui.tab === 'feel') { feel.face(); drawList(); } },
  lock() { view.lock(offline()); }, tochat() { const id = player.state.id; if (player.state.playing) player.toggle(); go(`https://t.me/${data.bot}?start=play_${id}`); },
});
// The same songs the bot will send: real files, the closest to the mood of this one.
const offline = () => { const x = track(player.state.id); return [x, ...around(all().filter(y => y.tg && y.id !== x.id), angle(x))].slice(0, 10); };
createRows({touch, words, off: () => finder.open || ui.tab === 'none', picked: () => tray.ids, pile: tray.pile, drop: file, fresh: () => tray.fresh(), left: () => ui.tab === 'saved' ? 'takeout' : 'next', lift: id => pick([id]),
  save: id => mine.has(id) ? pick([id]) : saving(() => mine.keep({tags: [], ...track(id)}), () => toast.show(t('kept'), {label: t('onrec'), mark: 'saved', run: () => pick([id])})),
  leave(id) { if (ui.tab !== 'saved') { if (player.state.id) { player.next(id); toast.show(t('plays'), {label: t('undo'), run: () => player.drop(id)}); } else start(id); return; } const rec = records.current; saving(() => rec ? albums.take(rec, id) : unsave(id), back => undo(t('gone'), back)); }});
createHands({touch, track, act: {edit: () => null, playing: id => player.state.id === id && player.state.playing, play: (id, b) => player.state.id === id ? toggle() : start(id, secs(b.dataset.from)), playAt: playFrom,
  hour(b, g) { const x = around(all(), g)[0]; if (!x) return; b.dataset.i = x.id; const p = b.closest('.post'), s = p.querySelector('.say'); if (s) s.textContent = t(near(g).id); p.querySelector('.row').outerHTML = row(x); marks(); }}});
touch.pull(x => x.closest('#full') && !x.closest('#jog,.scrub') || x.closest('#video') && !video.wide ? $('full') : x.closest('#tray header') && !x.closest('.pile') ? $('tray') : null, el => el.id === 'tray' ? closeTray() : view.big === 'lock' ? view.full() : closeFull(), el => el.id === 'full' && video.on ? [$('video')] : []);
touch.on('submit', e => { e.preventDefault(); const name = new FormData(e.target).get('name').trim(), kind = e.target.dataset.form; if (kind === 'rename') { const id = records.current; return saving(() => name ? albums.rename(id, name) : null, () => records.calm()); } if (!name) return kind === 'record' ? tray.pick([]) : records.calm(); saving(() => albums.create(name), id => kind === 'create' ? records.go(id) : (tray.pick([]), tray.ids.length && file(id))); });
touch.on('input', e => { if (e.target.id === 'q') { ui.q = e.target.value; drawList(); main.scrollTop = Math.max(main.scrollTop, 1); feel.tuck(); } }); touch.on('focusin', e => { if (e.target.id === 'q') feel.tuck(); }); touch.on('keydown', e => { if (e.key === 'Escape') { if (video.wide) video.narrow(); else if (tray.open) closeTray(); else if (finder.open) closeFinder(); else if (view.big) closeFull(); } if (e.key === 'Enter' && e.target.id === 'q') e.target.blur(); });
addEventListener('resize', () => { feel.size(); if (ui.tab === 'posts') grooves(main); }); document.fonts?.ready.then(() => feel.size());

// ---------- start
// The last list is shown at once, the newest one arrives behind it.
let shown = ''; const take = text => { const d = JSON.parse(text); if (!Array.isArray(d.tracks)) throw 0; data = {bot: '', ...d}; shown = text; ui.status = 'ok'; };
const newest = createSource('tracks.json'); async function load() { if (!shown) ui.status = 'loading'; try { const text = await newest(), same = text === shown; if (!same) { take(text); await vault.match(data.pass); } try { localStorage.list = text; } catch {} songs.only(data.tracks.map(vault.path).filter(Boolean).map(p => BASE + p)); return !same; } catch { if (!shown) ui.status = 'error'; } }
// New posts and songs appear by themselves. What the person is doing now is never interrupted: then the change waits for the next look.
let stale = false; async function renew() {
  const had = posts().map(p => p.id); if (await load()) { stale = true; if (posts().some(p => !had.includes(p.id)) && had.length) news = true; }
  if (tray.open || finder.open || document.activeElement?.matches('input') || !$('full').hidden) return; if (outdated(data.v)) { if (!player.state.playing && !player.state.loading) { keepPlace(); return location.reload(); } sessionStorage.removeItem('asked'); }
  if (!stale) return; stale = false; const y = main.scrollTop, edge = main.getBoundingClientRect().top, read = ui.tab === 'posts' && y > 60 && [...main.querySelectorAll('[data-post]')].find(p => p.getBoundingClientRect().bottom > edge), id = read ? read.dataset.post : '', at = read ? read.getBoundingClientRect().top : 0;
  if (ui.tab === 'saved') redraw(); else draw(); main.scrollTop = y;
  // The post being read stays in place. Heights out of sight are only estimates, so the post itself is the anchor, checked again once they are real.
  const hold = () => { const p = id && main.querySelector(`[data-post="${CSS.escape(id)}"]`); if (p) main.scrollTop += p.getBoundingClientRect().top - at; }; hold(); let n = id ? 5 : 0; const settle = () => { if (n-- > 0) { hold(); requestAnimationFrame(settle); } }; settle();
  if (news && (ui.tab !== 'posts' || y > 60)) toast.show(t('fresh'), {label: t('show'), mark: 'posts', run: () => { ui.tab = 'posts'; draw(true); }}); news = false;
} let news = false;
tg.ready(); tg.roomy(on => { document.documentElement.classList.toggle('roomy', on); feel.size(); }); createInstall().start(BASE); const link = (tg.start || new URLSearchParams(location.search).get('startapp') || '').match(/^[pbx]-?\d+$/)?.[0]; if (!link && ['feel', 'posts', 'saved'].includes(prefs.tab)) ui.tab = prefs.tab; draw(true);
try { take(localStorage.list); } catch {} const full = (tg.start || new URLSearchParams(location.search).get('startapp')) === 'full', known = shown && !full && (!link || (link[0] === 'x' ? track('p' + link.slice(1)) : track(link))); 
const gift = new URLSearchParams(location.search).get('pass'); if (gift) history.replaceState(history.state, '', location.pathname + location.hash); // the pass does not stay in the address
const [, problems] = await Promise.all([known || load(), mine.load(), albums.load().catch(() => {}), vault.load(gift).catch(() => {})]); await vault.match(data.pass); if (problems.length) toast.show(t('nosave')); if (!vault.on && data.tracks.some(x => titles.youtubeId(x.youtube || ''))) setTimeout(youtube.warm, 2500); const at = prefs.place, p = link && (link[0] === 'x' ? track(track('p' + link.slice(1))?.pair) : track(link)); if (p?.post) ui.tab = 'posts'; draw(true);
if (p) { if (p.post) main.querySelector(`[data-post="${CSS.escape(p.id)}"]`)?.scrollIntoView({block: 'start'}); if (playable(p)) start(p.id, ['groove', 'disc', 'digits'].includes(p.v) ? secs(p.at) : 0); }
else if (at && playable(track(at.id))) { try { queue.restore(at.queue); player.prepare(at.id, at.pos, at.len); } catch {} }
if (full) offers() ? openOffer() : vault.late ? toast.show(t('renew'), {label: t('watch'), mark: 'play', run: () => go(`https://t.me/${data.bot}?start=access`)}) : vault.on && toast.show(t('adOn')); // came for the subscription: always an answer, and only from the newest list
const fresh = createFresh(renew); tg.awake(() => { fresh.look(); if (asked4 && !vault.on) toast.show(t('adNext'), {label: t('adGet'), mark: 'play', run: access}); }); if (known) fresh.look(); document.documentElement.dataset.ready = '1';
