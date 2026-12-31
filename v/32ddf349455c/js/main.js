// The only file that knows all modules. It connects them and holds what is on screen.
import {createTelegram} from './core/telegram.js';
import * as pick from './core/select.js';
import * as titles from './core/titles.js';
import * as filetags from './core/filetags.js';
import {el, icon, cover, MOOD} from './core/dom.js';
import {createCloud} from './data/cloud.js';
import {createFiles} from './data/files.js';
import {createMine} from './data/mine.js';
import {createAlbums} from './data/albums.js';
import {createStats} from './data/stats.js';
import {pack, unpack, merge} from './data/transfer.js';
import {createQueue} from './play/queue.js';
import {createAudio} from './play/audio.js';
import {createYouTube} from './play/youtube.js';
import {createPlayer} from './play/player.js';
import {createLockScreen} from './play/lockscreen.js';
import {createSheet} from './ui/sheet.js';
import {createToast} from './ui/toast.js';
import {createBar} from './ui/bar.js';
import {drawFilters, allFilters} from './ui/filters.js';
import {createList} from './ui/list.js';
import {createSwipe} from './ui/swipe.js';
import {menu} from './ui/menu.js';
import {drawAlbums, albumHead, albumForm, statsPanel} from './ui/albums.js';
import {logo} from './ui/logo.js';
import {trackCard} from './ui/track.js';
import {addPanel} from './ui/add.js';

const $ = id => document.getElementById(id), BASE = document.baseURI.replace(/[^/]*$/, '');
const tg = createTelegram(), files = createFiles(), cloud = createCloud(tg.cloud); let first; // the storage is read once, three modules share the answer
const shared = {...cloud, all: () => first ||= cloud.all()}, mine = createMine({cloud: shared, files}), albums = createAlbums({cloud: shared}), stats = createStats({cloud: shared});
const SORTS = {channel: ['newest', 'most played', 'artist', 'title'], mine: ['my order', 'newest', 'most played', 'artist', 'title'], albums: ['album order', 'most played', 'artist', 'title']}, NAMES = {youtube: 'YouTube', spotify: 'Spotify', tidal: 'Tidal', bandcamp: 'Bandcamp'};
const prefs = (() => { try { return JSON.parse(localStorage.prefs) || {}; } catch { return {}; } })(), remember = () => { try { localStorage.prefs = JSON.stringify(prefs); } catch {} };
const ui = {status: 'loading', view: 'channel', tags: [], query: '', sheet: null, album: null, sorts: {channel: 'newest', mine: 'my order', albums: 'album order', ...prefs.sorts}};
let data = {channel: '', groups: {}, tracks: []}, blobUrl = '';

// ---------- what is what
const channelTracks = () => data.tracks.filter(t => !mine.isHidden(t.id));
const myTracks = () => mine.all().filter(t => !mine.isHidden(t.id)).map(t => ({...t, ...data.tracks.find(x => x.id === t.id), o: t.o, n: t.o}));
const pool = () => (ui.view === 'mine' ? myTracks() : ui.view === 'channel' ? channelTracks() : ui.album ? inAlbum(ui.album) : []).map(t => ({...t, plays: stats.of(t.id)?.plays || 0}));
const live = id => !!track(id) && !mine.isHidden(id);
const everything = () => [...myTracks(), ...channelTracks().filter(t => !mine.has(t.id))];
// Albums that make themselves. Each appears only when there is something to show.
function smart() {
  const on = stats.repeat(30, live), h = stats.hour(30, live), out = [{id: '~repeat', name: 'On repeat', ids: on, sub: 'your most played lately'}, {id: '~hour', name: `Your ${h.part}`, ids: h.ids, sub: 'what you play at this hour'}, {id: '~forgotten', name: 'Forgotten', ids: stats.forgotten(30, live), sub: 'loved, silent for a month'}];
  return out.filter((a, i) => a.ids.length >= 4 && !(i === 1 && a.ids.length === on.length && a.ids.every(x => on.includes(x))));
}
const archived = () => ({id: '~archive', name: 'Archive', ids: [...new Set([...mine.all(), ...data.tracks].map(t => t.id))].filter(mine.isHidden), sub: 'hidden from the lists'});
const album = id => id === '~archive' ? archived() : id[0] === '~' ? smart().find(a => a.id === id) || {id, name: '', ids: [], sub: ''} : albums.get(id);
const inAlbum = id => (album(id)?.ids || []).map(track).filter(Boolean).map((t, i) => ({...t, o: i, n: -i}));
const ownAlbum = () => ui.view === 'albums' && ui.album && ui.album[0] !== '~' ? ui.album : null;
const shown = () => pick.sort(pick.find(pool(), ui), ui.sorts[ui.view]);
const track = id => data.tracks.find(t => t.id === id) || mine.get(id);
const audioPath = t => /^audio\/[\w.]+$/.test(t.audio || '') ? t.audio : '';
const playable = t => !!(audioPath(t) || t.local || titles.youtubeId(t.youtube));
async function source(id) {
  const t = track(id); if (!t) return null; if (audioPath(t)) return {kind: 'audio', url: BASE + audioPath(t)};
  if (t.local) { const b = await files.blob(id); if (!b) return null; URL.revokeObjectURL(blobUrl); return {kind: 'audio', url: blobUrl = URL.createObjectURL(b)}; }
  const y = titles.youtubeId(t.youtube); return y ? {kind: 'youtube', url: y} : null;
}

// ---------- modules
const toast = createToast(), sheet = createSheet({opened: close => tg.back(close)}), lock = createLockScreen({toggle: () => player.toggle(), step: d => player.step(d), seek: s => player.seek(s)});
const bar = createBar($('player'), {toggle: () => player.toggle(), step: d => player.step(d), seek: s => player.seek(s), open: () => openTrack(player.state.id), loop: () => { prefs.loop = !prefs.loop; remember(); player.loop(prefs.loop); toast(prefs.loop ? 'This track is on repeat ↻' : 'Repeat is off'); }});
const queue = createQueue(); queue.loop = prefs.loop;
const player = createPlayer({queue, source, skip: id => document.hidden && !audioPath(track(id) || {}) && !track(id)?.local, engines: {audio: createAudio(), youtube: createYouTube(bar.video)}, changed(s, what) {
  if (what === 'time') { bar.time(s); lock.time(s); if (s.playing && stats.listen(s)) counted(); return; } if (!s.playing) stats.flush(); const t = track(s.id); bar.draw(s, t); $('logo').firstChild.className = 'logo' + (s.loading ? ' load' : s.playing ? ' spin' : ''); drawTracks(); if (ui.sheet?.id === s.id) openTrack(s.id); if (t) lock.draw(s, t, artwork);
}});
new ResizeObserver(() => document.documentElement.style.setProperty('--player', ($('player').hidden ? 0 : $('player').offsetHeight) + 'px')).observe($('player'));
function artwork(t) {
  if (t.cover) return [{src: `${BASE}covers/${t.cover}.jpg`, sizes: '240x240', type: 'image/jpeg'}]; const c = el('canvas', {width: 240, height: 240}), g = c.getContext('2d'); g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, 240, 240); g.drawImage(cover(t, BASE), 0, 0); return [{src: c.toDataURL(), sizes: '240x240', type: 'image/png'}];
}
addEventListener('pagehide', () => stats.flush()); document.addEventListener('visibilitychange', () => { if (document.hidden) stats.flush(); });

// ---------- actions
const start = (id, at) => { tg.tick(); player.start(shown().filter(playable).map(t => t.id), id, at); };
const play = id => player.state.id === id ? player.toggle() : start(id);
const saved = async (work, done) => { let r; try { r = await work(); } catch (e) { draw(); toast(/quota/i.test(`${e?.name}${e?.message}`) ? 'No space left. Remove something first.' : /^This album/.test(e?.message) ? e.message : 'Not saved. Check the connection and try again.'); return false; } draw(); done?.(r); return true; };
const undo = (text, back) => toast(text, 'Undo', () => saved(back));
const remove = id => { sheet.close(); saved(() => mine.remove(id), back => undo('Removed', back)); };
const archive = id => { sheet.close(); saved(() => mine.hide(id), () => undo('In the archive', () => mine.hide(id, false))); };
const restore = id => { sheet.close(); saved(() => mine.hide(id, false), () => toast('Back in the list')); };
const takeOut = id => { sheet.close(); const a = ownAlbum(); saved(() => albums.take(a, id), back => undo('Taken out of the album', back)); };
// A track in an album is also in My tracks, so it stays even if the post is deleted.
const keepAll = async ids => { for (const id of ids) if (!mine.has(id)) await mine.keep(track(id)); };
const saveAlbum = (name, ids, then) => saved(async () => { await keepAll(ids); return albums.create(name, ids); }, id => { sheet.close(); toast(`Album “${albums.get(id).name}” is ready`, 'Open', () => openAlbum(id)); then?.(id); });
// What a row can do. The swipe and the ⋯ card share it.
function rowActions(id) {
  if (ui.album === '~archive' && ui.view === 'albums') return [{text: 'Restore', do: () => restore(id)}, mine.has(id) && {text: 'Remove', sure: 'Sure?', do: () => remove(id)}].filter(Boolean);
  if (ownAlbum()) return [{text: 'Take out', do: () => takeOut(id)}];
  return [{text: 'Archive', do: () => archive(id)}, ui.view === 'mine' && {text: 'Remove', sure: 'Sure?', do: () => remove(id)}].filter(Boolean);
}
const canMove = () => ui.sorts[ui.view] === (ui.view === 'mine' ? 'my order' : 'album order') && (ui.view === 'mine' || !!ownAlbum());
const move = (id, after, then) => saved(() => ui.view === 'mine' ? mine.move(id, after) : albums.move(ownAlbum(), id, after), then);
let offered = false;
function counted() { if (ui.view === 'albums' && !ui.album) draw(); if (!offered && offer() && !document.hidden && !sheet.open) { offered = true; toast('You have new favourites', 'See', () => go('albums')); } }
function offer() {
  if ((prefs.notNow || 0) > Date.now()) return null; const ids = stats.repeat(12, id => live(id) && stats.of(id).plays >= 3 && !albums.holds(id)); if (ids.length < 5) return null; const list = ids.map(track);
  return {n: ids.length, names: list.slice(0, 3).map(t => t.title).join(', ') + '…', no: () => { prefs.notNow = Date.now() + 30 * 864e5; remember(); draw(); }, yes: () => sheet.show('New album', albumForm({title: 'Your favourites', name: 'My favourites', button: 'Save', tracks: list, chosen: ids, done: (n, x) => saveAlbum(n, x)}))};
}
function guess(artist, raw) {
  const own = filetags.genre(raw), genres = data.groups.genre || [], a = pick.norm(artist); if (own) return [own];
  const kin = a && [...mine.all(), ...data.tracks].find(t => pick.norm(t.artist) === a && t.tags.some(x => genres.includes(x))); return kin ? kin.tags.filter(x => genres.includes(x)) : [];
}
async function addLink(url) {
  const y = titles.youtubeId(url.trim()); if (!y) return 'This is not a link to a YouTube video.'; if (mine.has('y' + y)) return 'This track is already in your list.';
  let artist = '', title = 'YouTube track'; const page = 'https://www.youtube.com/watch?v=' + y;
  try { const d = await (await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(page))).json(); [artist, title] = titles.split(d.title || title); artist ||= (d.author_name || '').replace(/ - Topic$/, ''); } catch {}
  if (await saved(() => mine.keep({id: 'y' + y, artist, title, tags: guess(artist), youtube: page, own: true}))) { sheet.close(); toast(`Added ${title}`); }
}
async function addFiles(list) {
  sheet.close(); navigator.storage?.persist?.().catch(() => {}); const key = (a, t) => pick.norm(`${a}|${t}`), known = new Set(mine.all().map(t => key(t.artist, t.title))); let n = 0, same = 0, loose = 0, bad = 0;
  for (const f of list) {
    toast(`Adding ${n + same + bad + 1} of ${list.length}…`, null, null, true); const [a, b] = titles.fromFile(f.name), m = await filetags.read(f).catch(() => ({})), artist = m.artist || a || 'Unknown artist', title = m.title || b;
    if (known.has(key(artist, title))) { same++; continue; } const tags = guess(artist, m.genre);
    try { await mine.addFile({id: 'f' + Date.now().toString(36) + n.toString(36), artist, title, tags}, f); known.add(key(artist, title)); n++; if (!tags.length) loose++; } catch (e) { if (/quota/i.test(`${e?.name}`)) { draw(); return toast(`Added ${n}. No space left for the rest.`); } bad++; }
  }
  draw(); toast([`Added ${n}`, same && `${same} already here`, bad && `${bad} could not be read`, loose && `${loose} unsorted`].filter(Boolean).join(', '), loose ? 'Sort them' : null, () => { ui.view = 'mine'; ui.tags = [pick.NONE]; ui.query = $('q').value = ''; draw(); });
}

// ---------- screens
function openTrack(id) {
  const t = track(id); if (!t) return; const own = mine.get(id), on = player.state.id === id && player.state.playing, list = canMove() ? shown() : [], i = list.findIndex(x => x.id === id), heard = stats.of(id);
  const links = Object.entries(NAMES).filter(([k]) => titles.web(t[k])).map(([k, text]) => ({text, url: titles.web(t[k]), open: tg.open})); if (t.post) links.unshift({text: 'Post', url: `https://t.me/${data.channel}/${t.post}`, open: tg.open});
  const primary = playable(t) ? [{text: on ? 'Pause' : 'Play', main: true, do: () => play(id)}] : []; if (playable(t) && t.moment) primary.push({text: `Best moment ${t.moment}`, do: () => start(id, titles.seconds(t.moment))});
  if (playable(t) && player.state.id && player.state.id !== id) primary.push({text: 'Play next', do: () => { player.next(id); sheet.close(); toast('Plays next'); }});
  const actions = [{text: '＋ Album', do: () => pickAlbum(id)}, !own && {text: '＋ My tracks', do: () => saved(() => mine.keep(t), () => { openTrack(id); toast('Saved to My tracks'); })}, own && ui.view === 'channel' && {text: '✓ In my tracks', do: () => remove(id)},
    ...(i >= 0 && list.length > 1 ? [{text: '↑', label: 'Move up', off: !i, do: () => move(id, list[i - 2]?.id || null, () => openTrack(id))}, {text: '↓', label: 'Move down', off: i === list.length - 1, do: () => move(id, list[i + 1].id, () => openTrack(id))}] : []), ...rowActions(id)].filter(Boolean);
  ui.sheet = {id}; sheet.show(t.title, trackCard({track: t, base: BASE, primary, links, actions, facts: [t.tags.map(x => '#' + x).join(' '), t.local && 'on this device', heard && `${heard.plays} ${heard.plays === 1 ? 'play' : 'plays'}`, t.date].filter(Boolean).join(' · '), credit: t.credit && {text: t.credit, url: titles.web(t.license)},
    tagGroups: own?.own ? [Object.keys(MOOD), data.groups.genre || []].filter(g => g.length) : null, tag: (x, g) => saved(() => mine.tag(id, own.tags.filter(y => !g.includes(y)).concat(own.tags.includes(x) ? [] : [x])), () => openTrack(id))}), () => { ui.sheet = null; });
}
const groups = () => pick.groups(pool(), data.groups, ui);
const flip = x => { tg.tick(); ui.tags = ui.tags.includes(x) ? ui.tags.filter(y => y !== x) : [...ui.tags, x]; draw(); if (ui.sheet?.filters) openFilters(); };
const clear = () => { ui.tags = []; ui.query = $('q').value = ''; draw(); };
function openFilters() { ui.sheet = {filters: true}; sheet.show('Filters', allFilters({groups: groups(), tap: flip, found: shown().length, close: sheet.close, clear: () => { clear(); openFilters(); }}), () => { ui.sheet = null; }); }
const list = createList($('list'));
let late = false; function drawTracks() { if (swipe.busy) { late = true; return; } late = false; const s = player.state; list({tracks: shown(), base: BASE, playable, now: s.id, playing: s.playing, play, more: openTrack}); }
function empty(total, found) {
  if (ui.status === 'loading') return ['Loading…']; if (ui.status === 'error' && ui.view === 'channel') return ['Could not load the tracks.', 'Try again', load]; if (found) return null;
  if (total) return ['No tracks match.', 'Clear filters', clear]; if (ui.view === 'mine') return ['Your music in one place. Add a link or your own files.', 'Add music', openAdd]; if (ownAlbum()) return ['This album is empty.', 'Choose tracks', fillAlbum]; if (ui.view === 'albums') return ['Nothing here now.'];
  return data.tracks.length ? ['Every track is in the archive.', 'Open the archive', () => openAlbum('~archive')] : ['No tracks yet. The first one is on its way.'];
}
const openAdd = () => sheet.show('Add music', addPanel({link: addLink, files: addFiles}));
const openSort = () => sheet.show('Sort', menu({title: 'Sort', items: SORTS[ui.view].map(x => ({text: x, on: x === ui.sorts[ui.view], sub: /order/.test(x) && (ui.view === 'mine' || ownAlbum()) ? 'hold a track and drag it' : '', do: () => { ui.sorts[ui.view] = x; prefs.sorts = ui.sorts; remember(); sheet.close(); draw(); }}))}));

// ---------- albums
let leave = null;
function openAlbum(id) { sheet.close(); ui.view = 'albums'; ui.album = id; leave?.(); leave = tg.back(() => go('albums')); clear(); scrollTo(0, 0); }
function go(view) { leave?.(); leave = null; ui.view = view; ui.album = null; sheet.close(); clear(); }
const newAlbum = (ids = []) => sheet.show('New album', albumForm({title: 'New album', button: 'Create', tracks: ids.length ? ids.map(track) : pick.sort(everything().map(t => ({...t, plays: stats.of(t.id)?.plays || 0})), 'most played'), chosen: ids, done: (n, x) => saveAlbum(n, x)}));
function pickAlbum(id) {
  const all = albums.all(); if (!all.length) return newAlbum([id]);
  sheet.show('Add to album', menu({title: track(id).title, items: [{text: '＋ New album', do: () => newAlbum([id])}, ...all.map(a => { const on = a.ids.includes(id); return {text: a.name, sub: `${a.ids.length} ${a.ids.length === 1 ? 'track' : 'tracks'}`, on, do: () => saved(async () => { if (on) return albums.take(a.id, id); await keepAll([id]); await albums.add(a.id, [id]); }, () => { sheet.close(); toast(on ? `Taken out of ${a.name}` : `Added to ${a.name}`); })}; })]}));
}
function fillAlbum() { const id = ownAlbum(), a = albums.get(id); sheet.show('Choose tracks', albumForm({title: a.name, name: null, button: 'Add chosen', tracks: everything().filter(t => !a.ids.includes(t.id)), done: (_, x) => saved(async () => { await keepAll(x); await albums.add(id, x); }, sheet.close)})); }
function albumMenu() {
  const id = ownAlbum(), a = albums.get(id); sheet.show('Album options', menu({title: a.name, items: [{text: 'Add tracks', do: fillAlbum}, {text: 'Rename', do: () => sheet.show('Rename', albumForm({title: 'Rename', name: a.name, button: 'Save', done: n => saved(() => albums.rename(id, n), sheet.close)}))},
    {text: 'Delete album', sure: 'Delete? The tracks stay in My tracks', do: () => { go('albums'); saved(() => albums.remove(id), back => undo('Album deleted', back)); }}]}));
}
function openStats() { sheet.show('Your listening', statsPanel({total: stats.total(), top: stats.most(10, id => !!track(id)).map(id => ({...track(id), ...stats.of(id)})), play: id => player.start([id], id), reset: () => saved(() => stats.reset(), () => { sheet.close(); toast('Statistics cleared'); })})); }
function openOutside() {
  const link = async () => { const all = await cloud.all(); let s = await pack(all); if (s.length > 2e5) s = await pack(Object.fromEntries(Object.entries(all).filter(([k]) => k[0] !== 's'))); return `${BASE}#take=${s}`; }, fail = () => toast('That did not work. Try again.');
  sheet.show('Lock screen player', el('div', {className: 'panel'}, el('h2', {textContent: 'Lock screen player'}), el('p', {className: 'note', textContent: 'Telegram does not allow lock screen buttons. Chrome does. Open ON:repeat there, then choose ⋮ → Add to Home screen.'}),
    el('p', {className: 'dim', textContent: 'Your lists, albums and statistics come along. Add your audio files there once more. YouTube videos pause when the screen is off: these are YouTube’s rules.'}),
    el('div', {className: 'acts'}, el('button', {className: 'btn main', type: 'button', textContent: 'Open in Chrome', onclick: () => link().then(tg.chrome).catch(fail)}), el('button', {className: 'btn', type: 'button', textContent: 'Copy link', onclick: () => link().then(x => navigator.clipboard.writeText(x)).then(() => toast('Copied. Open it in Chrome.')).catch(fail)}))));
}
function drawShelves() {
  const card = a => { const ts = a.ids.map(track).filter(Boolean); return {id: a.id, name: a.name, tracks: ts, sub: a.id[0] === '~' ? a.sub : `${ts.length} ${ts.length === 1 ? 'track' : 'tracks'}`}; }, sum = stats.total(), arc = archived().ids.length;
  drawAlbums($('albums'), {base: BASE, offer: offer(), smart: smart().map(card), own: albums.all().map(card), open: openAlbum, make: () => newAlbum(), rows: [{text: 'Your listening', sub: sum.plays ? `${sum.plays} ${sum.plays === 1 ? 'play' : 'plays'}` : 'starts counting with your first track', do: openStats}, ...(arc ? [{text: 'Archive', sub: `${arc} ${arc === 1 ? 'track' : 'tracks'}`, do: () => openAlbum('~archive')}] : []), ...(tg.inside && !lock.supported ? [{text: 'Lock screen player', sub: 'change tracks with the screen off', do: openOutside}] : [])]});
}
function drawHead() { const a = album(ui.album), ts = inAlbum(ui.album), away = ownAlbum() ? a.ids.length - ts.length : 0; $('head').replaceChildren(albumHead({name: a.name, sub: ownAlbum() ? away ? `${away} on another device` : 'your album' : a.sub, tracks: ts, base: BASE, back: () => go('albums'), more: ownAlbum() ? albumMenu : null})); }
function draw() {
  if (ui.album && !album(ui.album)) return go('albums'); const root = ui.view === 'albums' && !ui.album; swipe.close();
  for (const v of ['channel', 'mine', 'albums']) $('tab-' + v).setAttribute('aria-selected', v === ui.view); $('albums').hidden = !root; $('head').hidden = !ui.album; $('list').hidden = root; if (ui.album) drawHead();
  if (ui.tags.includes(pick.NONE) && !pool().some(t => !t.tags.length)) ui.tags = ui.tags.filter(t => t !== pick.NONE);
  const total = pool().length, found = shown(), can = found.filter(playable), hid = ui.view === 'channel' ? data.tracks.length - total : 0, e = root ? null : empty(total, found.length), btn = (text, f, c = 'text') => el('button', {className: c, type: 'button', textContent: text, onclick: f});
  $('add').hidden = ui.view !== 'mine' || !total; $('find').hidden = $('bar').hidden = !total; $('empty').hidden = !e; if (root) drawShelves();
  if (total) drawFilters($('filters'), {groups: groups(), tap: flip, more: openFilters});
  $('count').replaceChildren(`${found.length} ${found.length === 1 ? 'track' : 'tracks'}`, hid ? btn(`${hid} archived`, () => openAlbum('~archive')) : '');
  $('all').disabled = !can.length; $('mix').hidden = can.length < 2; $('sort').replaceChildren(ui.sorts[ui.view], icon('down')); $('sort').setAttribute('aria-label', `Sort: ${ui.sorts[ui.view]}`);
  if (e && !(ui.status === 'loading' && $('empty').querySelector('.load'))) $('empty').replaceChildren(ui.status === 'loading' ? logo('big load') : '', el('p', {textContent: e[0]}), e[1] ? btn(e[1], e[2], 'btn main') : ''); drawTracks();
}
const swipe = createSwipe($('list'), {actions: rowActions, right: {text: () => '＋ Album', do: pickAlbum}, canMove, move, tick: tg.tick, idle: () => { if (late) drawTracks(); }});
$('all').append(icon('play')); $('mix').append(icon('shuffle')); $('sort').onclick = openSort; $('add').onclick = openAdd; $('q').oninput = () => { ui.query = $('q').value; draw(); };
$('logo').onclick = () => { if (player.state.id) return player.toggle(); const t = shown().find(playable) || channelTracks().find(playable); if (t) { if (ui.view === 'albums' && !ui.album) player.start(channelTracks().filter(playable).map(x => x.id), t.id); else start(t.id); } };
$('all').onclick = () => { const t = shown().find(playable); if (t) start(t.id); }; $('mix').onclick = () => { tg.tick(); player.shuffle(shown().filter(playable).map(t => t.id)); };
for (const v of ['channel', 'mine', 'albums']) $('tab-' + v).onclick = () => go(v);

// ---------- arriving from Telegram with lists and albums
async function arrive() {
  const m = location.hash.match(/^#take=([\w-]+)$/); if (!m || tg.inside) return false; history.replaceState(null, '', location.pathname + location.search);
  try {
    const got = await unpack(m[1]), n = k => Object.keys(got).filter(x => x[0] === k).length, tr = n('t'), al = n('a'); if (!Object.keys(got).length) return false;
    sheet.show('Bring your music here', el('div', {className: 'panel'}, el('h2', {textContent: 'Bring your music here?'}), el('p', {className: 'note', textContent: `${tr} ${tr === 1 ? 'track' : 'tracks'} and ${al} ${al === 1 ? 'album' : 'albums'} from Telegram. What is already here stays.`}), el('div', {className: 'acts'}, el('button', {className: 'btn main', type: 'button', textContent: 'Bring', onclick: () => saved(async () => { for (const [k, v] of Object.entries(merge(await cloud.all(), got))) await cloud.set(k, v); }, () => location.reload())}), el('button', {className: 'btn', type: 'button', textContent: 'No, thanks', onclick: sheet.close})))); return true;
  } catch { toast('This link is damaged. Make a new one in Telegram.'); return false; }
}

let asked = false;
async function load() {
  ui.status = 'loading'; draw();
  try { const r = await fetch(BASE + 'tracks.json', {cache: 'no-cache'}); if (!r.ok) throw 0; data = await r.json(); data.tracks.forEach((t, n) => { t.n = n; }); ui.status = 'ready'; } catch { ui.status = 'error'; }
  if (ui.status === 'ready' && !asked) { asked = true; const want = tg.start || new URLSearchParams(location.search).get('open') || ''; if (data.tracks.some(t => t.id === want)) { draw(); return openTrack(want); } const all = new Set(data.tracks.flatMap(t => t.tags)); ui.tags = want.split('-').filter(t => all.has(t)); }
  draw();
}
tg.ready(); draw();
Promise.all([mine.load(), albums.load().catch(() => {}), stats.load().catch(() => {})]).then(async ([p]) => {
  if (p.includes('cloud')) toast('Your saved tracks did not load. Open the app again.'); await load();
  if (!await arrive() && !prefs.hint && shown().length > 2 && !sheet.open && !p.length) { prefs.hint = 1; remember(); toast('Swipe a track: left to put it away, right to add it to an album'); }
});
