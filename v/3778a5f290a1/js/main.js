// The only file that knows all modules. It connects them and holds what is on screen.
import {createTelegram} from './core/telegram.js';
import * as pick from './core/select.js';
import * as titles from './core/titles.js';
import * as filetags from './core/filetags.js';
import {el, icon, cover, MOOD} from './core/dom.js';
import {createInstall} from './core/install.js';
import {canFolder, walk, pickFolder, isMusic, isSong, createFolderMemory} from './core/folder.js';
import {createCloud} from './data/cloud.js';
import {createFiles} from './data/files.js';
import {createSongs} from './data/songs.js';
import {createMine} from './data/mine.js';
import {createAlbums} from './data/albums.js';
import {createStats} from './data/stats.js';
import {pack, unpack, merge} from './data/transfer.js';
import {createQueue} from './play/queue.js';
import {createAudio} from './play/audio.js';
import {createYouTube} from './play/youtube.js';
import {createPlayer} from './play/player.js';
import {shuffle} from './play/shuffle.js';
import {createSleep} from './play/sleep.js';
import {createLockScreen} from './play/lockscreen.js';
import {createSheet} from './ui/sheet.js';
import {createToast} from './ui/toast.js';
import {createBar} from './ui/bar.js';
import {drawFilters, allFilters} from './ui/filters.js';
import {createList} from './ui/list.js';
import {tabs as tabSwipes, flick, pullDown} from './ui/touch.js';
import {createPosts} from './ui/posts.js';
import {createSwipe} from './ui/swipe.js';
import {menu} from './ui/menu.js';
import {drawAlbums, albumHead, albumForm, statsPanel} from './ui/albums.js';
import {logo} from './ui/logo.js';
import {trackCard} from './ui/track.js';
import {nowPanel} from './ui/now.js';
import {addPanel, folderInput} from './ui/add.js';
import {guidePanel} from './ui/guide.js';

const $ = id => document.getElementById(id), BASE = document.baseURI.replace(/[^/]*$/, '');
const tg = createTelegram(), files = createFiles(), songs = createSongs(), cloud = createCloud(tg.cloud); let first; // the storage is read once, three modules share the answer
const shared = {...cloud, all: () => first ||= cloud.all()}, mine = createMine({cloud: shared, files}), albums = createAlbums({cloud: shared}), stats = createStats({cloud: shared});
const VIEWS = ['posts', 'channel', 'mine', 'albums'], SORTS = {posts: ['newest'], channel: ['newest', 'most played', 'artist', 'title'], mine: ['my order', 'newest', 'most played', 'artist', 'title'], albums: ['album order', 'most played', 'artist', 'title']}, NAMES = {youtube: 'YouTube', spotify: 'Spotify', tidal: 'Tidal', bandcamp: 'Bandcamp'};
const prefs = (() => { try { return JSON.parse(localStorage.prefs) || {}; } catch { return {}; } })(), remember = () => { try { localStorage.prefs = JSON.stringify(prefs); } catch {} };
const ui = {status: 'loading', view: 'posts', tags: [], query: '', sheet: null, album: null, sorts: {posts: 'newest', channel: 'newest', mine: 'my order', albums: 'album order', ...prefs.sorts}};
let data = {channel: '', groups: {}, tracks: []}, blobUrl = '';

// ---------- what is what
// Three kinds: posts to read, tracks that are real audio, and YouTube videos, which never mix into the track lists.
const postList = () => data.tracks.filter(t => t.post);
const channelTracks = () => data.tracks.filter(t => audioPath(t) && !mine.isHidden(t.id));
const myTracks = () => mine.all().filter(t => !mine.isHidden(t.id) && !isVideo(track(t.id))).map(t => ({...t, ...data.tracks.find(x => x.id === t.id), o: t.o, n: t.o}));
const pool = () => (ui.view === 'mine' ? myTracks() : ui.view === 'channel' ? channelTracks() : ui.view === 'posts' ? postList() : ui.album ? inAlbum(ui.album) : []).map(t => ({...t, plays: stats.of(t.id)?.plays || 0}));
const live = id => !!track(id) && !mine.isHidden(id) && !isVideo(track(id));
const videos = () => ({id: '~videos', name: 'YouTube', ids: mine.all().filter(t => !mine.isHidden(t.id) && isVideo(track(t.id))).sort((a, b) => b.o - a.o).map(t => t.id), sub: 'your saved videos'});
const everything = () => [...myTracks(), ...channelTracks().filter(t => !mine.has(t.id))];
// Albums that make themselves. Each appears only when there is something to show.
function smart() {
  const on = stats.repeat(30, live), h = stats.hour(30, live), out = [{id: '~repeat', name: 'On repeat', ids: on, sub: 'your most played lately'}, {id: '~hour', name: `Your ${h.part}`, ids: h.ids, sub: 'what you play at this hour'}, {id: '~forgotten', name: 'Forgotten', ids: stats.forgotten(30, live), sub: 'loved, silent for a month'}];
  return out.filter((a, i) => a.ids.length >= 4 && !(i === 1 && a.ids.length === on.length && a.ids.every(x => on.includes(x))));
}
const archived = () => ({id: '~archive', name: 'Archive', ids: [...new Set([...mine.all(), ...data.tracks].map(t => t.id))].filter(mine.isHidden), sub: 'hidden from the lists'});
const album = id => id === '~archive' ? archived() : id === '~videos' ? videos() : id[0] === '~' ? smart().find(a => a.id === id) || {id, name: '', ids: [], sub: ''} : albums.get(id);
const inAlbum = id => (album(id)?.ids || []).map(track).filter(Boolean).map((t, i) => ({...t, o: i, n: -i}));
const ownAlbum = () => ui.view === 'albums' && ui.album && ui.album[0] !== '~' ? ui.album : null;
const shown = () => pick.sort(pick.find(pool(), ui), ui.sorts[ui.view]);
const track = id => data.tracks.find(t => t.id === id) || mine.get(id);
const audioPath = t => /^audio\/[\w.]+$/.test(t.audio || '') ? t.audio : '';
const playable = t => !!(audioPath(t) || t.local || titles.youtubeId(t.youtube));
const isVideo = t => !!t && !audioPath(t) && !t.local && !!titles.youtubeId(t.youtube);
// Really listening, not skipping through: this song and the next one go to the cache.
let warmed = '';
function warm(s) { if (warmed === s.id || !s.playing || s.pos < Math.min(10, (s.len || 30) / 3)) return; warmed = s.id; songs.keep([s.id, queue.coming()[0]].map(id => audioPath(track(id) || {})).filter(Boolean).map(p => BASE + p)); }
async function source(id) {
  const t = track(id); if (!t) return null; const own = b => { URL.revokeObjectURL(blobUrl); return {kind: 'audio', url: blobUrl = URL.createObjectURL(b)}; };
  if (audioPath(t)) { const b = await songs.blob(BASE + audioPath(t)).catch(() => null); return b ? own(b) : {kind: 'audio', url: BASE + audioPath(t)}; }
  if (t.local) { const b = t.place ? await folders.file(t.place) : await files.blob(id); return b ? own(b) : null; }
  const y = titles.youtubeId(t.youtube); return y ? {kind: 'youtube', url: y} : null;
}

// ---------- modules
const app = createInstall({changed: done => { if (done) { prefs.noInstall = 1; remember(); toast('Installed. Find ON:repeat on your home screen.'); } draw(); }});
const toast = createToast(), sheet = createSheet({opened: close => tg.back(close), pull: pullDown}), lock = createLockScreen({toggle: () => toggle(), step: d => player.step(d), seek: s => player.seek(s)});
const panel = (label, content, reopen) => { ui.sheet = null; sheet.show(label, content, null, reopen); };
const bar = createBar($('player'), {toggle: () => toggle(), step: d => player.step(d), seek: s => player.seek(s), open: () => openNow(), base: BASE, loop: () => { prefs.loop = !prefs.loop; remember(); player.loop(prefs.loop); toast(prefs.loop ? 'This track is on repeat ↻' : 'Repeat is off'); }});
const queue = createQueue(), sleep = createSleep(); queue.loop = prefs.loop;
// A video started in a post plays inside that post. It pauses when the post is scrolled away, and play brings the post back.
let inline = null, player;
const posts = createPosts($('posts'), {base: BASE, act: {play: id => playPost(id), open: tg.open, saved: id => mine.has(id), away: () => { if (inline && player.state.playing) player.toggle(); },
  save: id => mine.has(id) ? saved(() => mine.remove(id), back => undo('Removed from your music', back)) : saved(() => mine.keep(track(id)), () => toast(isVideo(track(id)) ? 'Saved. Find it in Albums, YouTube' : 'Saved to My tracks'))}});
function playPost(id) {
  if (player.state.id === id && !player.state.error) return toggle(); tg.tick(); const t = track(id); inline = isVideo(t) ? id : null;
  player.start(inline ? [id] : pick.sort(postList().filter(x => audioPath(x)), 'newest').map(x => x.id), id);
}
function toPost(id) { if (ui.view !== 'posts') go('posts'); if (!postList().some(t => t.id === id)) return false; if (!posts.reveal(id)) { clear(); posts.reveal(id); } return true; }
function toggle() { if (inline && !player.state.playing && !posts.seen(inline)) toPost(inline); player.toggle(); }
player = createPlayer({queue, source, ends: sleep.last, skip: id => document.hidden && !audioPath(track(id) || {}) && !track(id)?.local, engines: {audio: createAudio(), youtube: createYouTube(() => inline && posts.box(inline) || bar.video)}, changed(s, what) { if (inline && s.id !== inline) inline = null; s.inline = inline;
  if (what === 'time') { bar.time(s); lock.time(s); warm(s); if (Math.abs(s.pos - (prefs.place?.pos || 0)) > 10) keepPlace(); if (sleep.mode) player.volume(sleep.volume(s)); if (s.playing && stats.listen(s)) counted(); return; } if (what === 'slept') sleep.set(0); if (!s.playing) stats.flush(); if (s.playing && prefs.recent?.at(-1) !== s.id) prefs.recent = [...(prefs.recent || []).filter(x => x !== s.id), s.id].slice(-200); keepPlace(); const t = track(s.id); bar.draw(s, t); $('logo').firstChild.className = 'logo' + (s.loading ? ' load' : s.playing ? ' spin' : ''); drawTracks(); posts.update(s); if (ui.sheet?.id === s.id) openTrack(s.id); if (ui.sheet?.now) openNow(); document.body.classList.toggle('dock', !!s.id); if (t) lock.draw(s, t, artwork);
}});
new ResizeObserver(() => document.documentElement.style.setProperty('--player', ($('player').hidden ? 0 : $('player').offsetHeight) + 'px')).observe($('player'));
function artwork(t) {
  if (t.cover) return [{src: `${BASE}covers/${t.cover}.jpg`, sizes: '240x240', type: 'image/jpeg'}]; const c = el('canvas', {width: 240, height: 240}), g = c.getContext('2d'); g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, 240, 240); g.drawImage(cover(t, BASE), 0, 0); return [{src: c.toDataURL(), sizes: '240x240', type: 'image/png'}];
}
// The place is kept, so the next visit goes on from the same second.
function keepPlace() { const s = player?.state; if (!s?.id || s.loading || s.error) return; prefs.place = {id: s.id, pos: s.pos, len: s.len, queue: queue.save()}; remember(); }
function backToPlace(p, play) { try { queue.restore(p.queue); play ? player.open(p.id, p.pos) : player.prepare(p.id, p.pos, p.len); } catch {} }
const leaving = () => { stats.flush(); keepPlace(); }; addEventListener('pagehide', leaving); document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); });

// ---------- actions
function start(id, at) {
  tg.tick(); const s = player.state, was = s.playing && s.id !== id && s.pos > 20 ? {id: s.id, pos: s.pos, queue: queue.save()} : null; player.start(shown().filter(playable).map(t => t.id), id, at);
  if (was) toast('Tapped by accident?', 'Back to the last one', () => backToPlace(was, true)); // a wrong tap must not cost a queue
}
function mix(list) { const recent = new Set((prefs.recent || []).slice(-Math.floor(list.length / 2))), ids = shuffle(list.map(t => t.id), {artist: id => pick.norm(track(id)?.artist), lately: id => recent.has(id)}); if (ids.length) player.start(ids, ids[0]); }
const play = id => player.state.id === id ? toggle() : start(id);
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
  return {n: ids.length, names: list.slice(0, 3).map(t => t.title).join(', ') + '…', no: () => { prefs.notNow = Date.now() + 30 * 864e5; remember(); draw(); }, yes: () => panel('New album', albumForm({title: 'Your favourites', name: 'My favourites', button: 'Save', tracks: list, chosen: ids, done: (n, x) => saveAlbum(n, x)}))};
}
function guess(artist, raw) {
  const own = filetags.genre(raw), genres = data.groups.genre || [], a = pick.norm(artist); if (own) return [own];
  const kin = a && [...mine.all(), ...data.tracks].find(t => pick.norm(t.artist) === a && t.tags.some(x => genres.includes(x))); return kin ? kin.tags.filter(x => genres.includes(x)) : [];
}
async function addLink(url) {
  const y = titles.youtubeId(url.trim()); if (!y) return 'This is not a link to a YouTube video.'; if (mine.has('y' + y)) return 'This video is already saved. Find it in Albums, YouTube.';
  let artist = '', title = 'YouTube track'; const page = 'https://www.youtube.com/watch?v=' + y;
  try { const d = await (await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(page))).json(); [artist, title] = titles.split(d.title || title); artist ||= (d.author_name || '').replace(/ - Topic$/, ''); } catch {}
  if (await saved(() => mine.keep({id: 'y' + y, artist, title, tags: guess(artist), youtube: page, own: true}))) { sheet.close(); openAlbum('~videos'); toast(`Added ${title}`); }
}
const folders = createFolderMemory(); let adding = false;
// Takes files or folder entries, three at a time. The list fills while it works.
async function addFiles(list, {folder = false, seen = null, from = '', root = null} = {}) {
  if (adding) return toast('Still adding the previous ones.'); adding = true; if (!from) sheet.close(); navigator.storage?.persist?.().catch(() => {});
  const key = (a, t) => pick.norm(`${a}|${t}`), known = new Set(mine.all().map(t => key(t.artist, t.title))), stamp = Date.now().toString(36); let i = 0, n = 0, same = 0, loose = 0, bad = 0, noise = 0, full = false, shownAt = 0;
  async function worker() {
    while (i < list.length && !full) {
      const k = i++, now = Date.now(); if (!from && now - shownAt > 200) { shownAt = now; toast(`Adding ${k + 1} of ${list.length}…`, null, null, true); if (n && ui.view === 'mine') draw(); }
      try {
        const f = list[k].getFile ? await list[k].getFile() : list[k]; const path = list[k].path || f.webkitRelativePath || f.name, mark = `${path}|${f.size}`; if (seen?.has(mark)) continue; if (!isMusic(f)) { noise++; continue; } const [a, b] = titles.fromFile(f.name), m = await filetags.read(f).catch(() => ({})), artist = m.artist || a || 'Unknown artist', title = m.title || b, id = key(artist, title); if (folder && !isSong({path, size: f.size, titled: !!m.title})) { noise++; seen?.add(mark); continue; }
        if (known.has(id)) { same++; seen?.add(mark); continue; } known.add(id); const tags = guess(artist, m.genre); await mine.addFile({id: 'f' + stamp + k.toString(36), artist, title, tags, ...(root && {place: {folder: root, path}})}, f); n++; seen?.add(mark); if (!tags.length) loose++;
      } catch (e) { if (/quota/i.test(`${e?.name}`)) full = true; else bad++; }
    }
  }
  await Promise.all([worker(), worker(), worker()]); adding = false; draw();
  if (from) return n && toast(`${n} new ${n === 1 ? 'song' : 'songs'} from “${from}”`, 'Show', () => { go('mine'); ui.sorts.mine = 'newest'; draw(); });
  toast([`Added ${n}`, same && `${same} already here`, noise && `${noise} not songs`, bad && `${bad} could not be read`, full && 'no space left for the rest', loose && `${loose} unsorted`].filter(Boolean).join(', '), loose ? 'Sort them' : null, () => { go('mine'); ui.tags = [pick.NONE]; draw(); });
}
async function addFolder() {
  let dir; try { dir = await pickFolder(); } catch (e) { if (e?.name !== 'AbortError') toast('This folder cannot be opened. Choose another one.'); return; }
  readFolder(dir, new Set());
}
// The folder looks after itself: checked whenever the app comes to the screen. If the browser wants to be asked first, one button in My tracks does it.
let looked = 0, asks = null;
async function peek() {
  if (adding || document.hidden || !canFolder() || Date.now() - looked < 6e4) return; looked = Date.now(); const last = await folders.recall(); if (!last?.dir) return;
  try {
    if (await last.dir.queryPermission({mode: 'read'}) !== 'granted') { asks = last; return draw(); }
    const seen = new Set(last.seen), paths = new Set(last.seen.map(x => x.slice(0, x.lastIndexOf('|')))), fresh = (await walk(last.dir)).filter(x => !paths.has(x.path)); if (!fresh.length || adding) return;
    await addFiles(fresh, {folder: true, seen, from: last.name, root: await folders.keep(last.dir)}); await folders.save(last.dir, seen);
  } catch {} // the folder was moved or deleted: nothing to say until the person adds music again
}
document.addEventListener('visibilitychange', peek);
function drawAsk() { const show = !!asks && ui.view === 'mine'; $('folder').hidden = !show; $('folder').replaceChildren(...(show ? [el('button', {className: 'btn wide', type: 'button', textContent: `Look for new songs in “${asks.name}”`, onclick: () => addAgain(asks)})] : [])); }
async function readFolder(dir, seen) { asks = null; sheet.close(); toast('Looking for music…', null, null, true); const all = await walk(dir, n => toast(`Found ${n}…`, null, null, true)).catch(() => []); if (!all.length) return toast('No music in this folder.'); await addFiles(all, {folder: true, seen, root: await folders.keep(dir)}); await folders.save(dir, seen); }
// The same folder again, one tap. Songs removed from the app do not come back.
async function addAgain(last) { try { if (!await folders.allowed(last.dir)) return toast('The browser did not allow this folder.'); } catch { return toast('This folder is gone. Choose it again.'); } readFolder(last.dir, new Set(last.seen)); }

// ---------- screens
function openTrack(id) {
  const t = track(id); if (!t) return; const own = mine.get(id), on = player.state.id === id && player.state.playing, list = canMove() ? shown() : [], i = list.findIndex(x => x.id === id), heard = stats.of(id);
  const links = Object.entries(NAMES).filter(([k]) => titles.web(t[k])).map(([k, text]) => ({text, url: titles.web(t[k]), open: tg.open})); if (t.post) links.unshift({text: 'Post', url: `https://t.me/${data.channel}/${t.post}`, open: tg.open});
  const primary = playable(t) ? [{text: on ? 'Pause' : 'Play', main: true, do: () => play(id)}] : []; if (playable(t) && t.moment) primary.push({text: `Best moment ${t.moment}`, do: () => start(id, titles.seconds(t.moment))});
  if (playable(t) && player.state.id && player.state.id !== id) primary.push({text: 'Play next', do: () => { player.next(id); sheet.close(); toast('Plays next'); }});
  const actions = [{text: '＋ Album', do: () => pickAlbum(id)}, !own && {text: '＋ My tracks', do: () => saved(() => mine.keep(t), () => { openTrack(id); toast('Saved to My tracks'); })}, own && ui.view === 'channel' && {text: '✓ In My tracks', do: () => remove(id)},
    ...(i >= 0 && list.length > 1 ? [{text: '↑', label: 'Move up', off: !i, do: () => move(id, list[i - 2]?.id || null, () => openTrack(id))}, {text: '↓', label: 'Move down', off: i === list.length - 1, do: () => move(id, list[i + 1].id, () => openTrack(id))}] : []), ...rowActions(id)].filter(Boolean);
  ui.sheet = {id}; sheet.show(t.title, trackCard({track: t, base: BASE, primary, links, actions, facts: [t.tags.map(x => '#' + x).join(' '), t.local && 'on this device', heard && `${heard.plays} ${heard.plays === 1 ? 'play' : 'plays'}`, t.date].filter(Boolean).join(' · '), credit: t.credit && {text: t.credit, url: titles.web(t.license)},
    tagGroups: own?.own ? [Object.keys(MOOD), data.groups.genre || []].filter(g => g.length) : null, tag: (x, g) => saved(() => mine.tag(id, own.tags.filter(y => !g.includes(y)).concat(own.tags.includes(x) ? [] : [x])), () => openTrack(id))}), () => { ui.sheet = null; }, () => openTrack(id));
}
const groups = () => pick.groups(pool(), data.groups, ui);
const flip = x => { tg.tick(); ui.tags = ui.tags.includes(x) ? ui.tags.filter(y => y !== x) : [...ui.tags, x]; draw(); if (ui.sheet?.filters) openFilters(); };
const clear = () => { ui.tags = []; ui.query = $('q').value = ''; draw(); };
function openFilters() { ui.sheet = {filters: true}; sheet.show('Filters', allFilters({groups: groups(), tap: flip, found: shown().length, close: sheet.close, clear: () => { clear(); openFilters(); }}), () => { ui.sheet = null; }); }
const list = createList($('list'));
let late = false; function drawTracks() { if (ui.view === 'posts') return; if (swipe.busy) { late = true; return; } late = false; const s = player.state; list({tracks: shown(), base: BASE, playable, now: s.id, playing: s.playing, play, more: openTrack}); }
function empty(total, found) {
  if (ui.status === 'loading') return ['Loading…']; if (ui.status === 'error' && ['channel', 'posts'].includes(ui.view)) return ['Could not load the tracks.', 'Try again', load]; if (found) return null;
  if (total) return ['No tracks match.', 'Clear filters', clear]; if (ui.view === 'mine') return ['Your music in one place, sorted by itself.', 'Bring my Telegram music', () => openGuide(), 'Other ways to add', openAdd]; if (ownAlbum()) return ['This album is empty.', 'Choose tracks', fillAlbum]; if (ui.view === 'albums') return ['Nothing here now.'];
  if (ui.view === 'posts') return ['No posts yet. The first one is on its way.']; return data.tracks.some(audioPath) ? ['Every track is in the archive.', 'Open the archive', () => openAlbum('~archive')] : ['No tracks yet. The first one is on its way.'];
}
async function openAdd() { const last = canFolder() ? await folders.recall() : null; panel('Add music', addPanel({link: addLink, files: (fs, folder) => addFiles(fs, {folder}), again: last?.dir ? {name: last.name, go: () => addAgain(last), auto: app.alone()} : null, folder: canFolder() ? addFolder : null, guide: () => openGuide()}), openAdd); }
function openGuide(device = app.device) { panel('Telegram music', guidePanel({device, show: openGuide, pick: canFolder() ? addFolder : null, watches: canFolder() && app.alone(), files: () => folderInput((fs, folder) => addFiles(fs, {folder}), 'Choose the songs'), install: app.alone() ? null : openInstall}), () => openGuide(device)); }
const openSort = () => panel('Sort', menu({title: 'Sort', items: SORTS[ui.view].map(x => ({text: x, on: x === ui.sorts[ui.view], sub: /order/.test(x) && (ui.view === 'mine' || ownAlbum()) ? 'hold a track and drag it' : '', do: () => { ui.sorts[ui.view] = x; prefs.sorts = ui.sorts; remember(); sheet.close(); draw(); }}))}));

function openNow() {
  const t = track(player.state.id); if (!t) return; if (inline) { sheet.close(); return void toPost(inline); } ui.sheet = {now: true};
  sheet.show('Now playing', nowPanel({track: t, base: BASE, coming: queue.coming().map(track).filter(Boolean), asked: queue.asked, sleep, setSleep: m => { sleep.set(m); if (!m) player.volume(1); openNow(); }, jump: player.jump, drop: player.drop, details: () => openTrack(t.id)}), () => { ui.sheet = null; }, openNow);
}

// ---------- albums
let leave = null;
function openAlbum(id) { sheet.close(); ui.view = 'albums'; ui.album = id; leave?.(); leave = tg.back(() => go('albums')); clear(); scrollTo(0, 0); }
function go(view) { if (view !== ui.view) scrollTo(0, 0); prefs.view = view; remember(); leave?.(); leave = null; ui.view = view; ui.album = null; sheet.close(); clear(); }
const newAlbum = (ids = []) => panel('New album', albumForm({title: 'New album', button: 'Create', tracks: ids.length ? ids.map(track) : pick.sort(everything().map(t => ({...t, plays: stats.of(t.id)?.plays || 0})), 'most played'), chosen: ids, done: (n, x) => saveAlbum(n, x)}));
function pickAlbum(id) {
  const all = albums.all(); if (!all.length) return newAlbum([id]);
  panel('Add to album', menu({title: track(id).title, items: [{text: '＋ New album', do: () => newAlbum([id])}, ...all.map(a => { const on = a.ids.includes(id); return {text: a.name, sub: `${a.ids.length} ${a.ids.length === 1 ? 'track' : 'tracks'}`, on, do: () => saved(async () => { if (on) return albums.take(a.id, id); await keepAll([id]); await albums.add(a.id, [id]); }, () => { sheet.close(); toast(on ? `Taken out of ${a.name}` : `Added to ${a.name}`); })}; })]}), () => pickAlbum(id));
}
function fillAlbum() { const id = ownAlbum(), a = albums.get(id); panel('Choose tracks', albumForm({title: a.name, name: null, button: 'Add chosen', tracks: everything().filter(t => !a.ids.includes(t.id)), done: (_, x) => saved(async () => { await keepAll(x); await albums.add(id, x); }, sheet.close)})); }
function albumMenu() {
  const id = ownAlbum(), a = albums.get(id); panel('Album options', menu({title: a.name, items: [{text: 'Add tracks', do: fillAlbum}, {text: 'Rename', do: () => panel('Rename', albumForm({title: 'Rename', name: a.name, button: 'Save', done: n => saved(() => albums.rename(id, n), sheet.close)}))},
    {text: 'Delete album', sure: 'Delete? The tracks stay in My tracks', do: () => { go('albums'); saved(() => albums.remove(id), back => undo('Album deleted', back)); }}]}), albumMenu);
}
function openStats() { panel('Your listening', statsPanel({total: stats.total(), top: stats.most(10, id => !!track(id)).map(id => ({...track(id), ...stats.of(id)})), play: id => player.start([id], id), kept: {size: songs.size(), limit: songs.limit, clear: () => songs.clear().then(() => { openStats(); toast('Saved songs cleared'); })}, reset: () => saved(() => stats.reset(), () => { sheet.close(); toast('Statistics cleared'); })}), openStats); }
function openInstall() {
  const link = async () => { const all = await cloud.all(); let s = await pack(all); if (s.length > 2e5) s = await pack(Object.fromEntries(Object.entries(all).filter(([k]) => k[0] !== 's'))); return `${BASE}#take=${s}`; }, fail = () => toast('That did not work. Try again.');
  const b = (text, f, main) => el('button', {className: 'btn' + (main ? ' main' : ''), type: 'button', textContent: text, onclick: f}), p = (text, c = 'dim') => el('p', {className: c, textContent: text});
  const how = tg.inside ? [p('The full app opens from Chrome. Your lists, albums and statistics come along; add your audio files there once more.', 'note'), el('div', {className: 'acts'}, b('Open in Chrome', () => link().then(tg.chrome).catch(fail), true), b('Copy link', () => link().then(x => navigator.clipboard.writeText(x)).then(() => toast('Copied. Open it in Chrome.')).catch(fail))),
      tg.canIcon ? p('Or just an icon that opens ON:repeat inside Telegram, with everything you already have here:') : null, tg.canIcon ? el('div', {className: 'acts'}, b('Add an icon', () => { tg.icon(); sheet.close(); })) : null]
    : app.ready ? [el('div', {className: 'acts'}, b('Install', () => app.install().then(ok => { if (ok) sheet.close(); }), true))] : [p(app.apple ? 'In Safari tap Share, then Add to Home Screen.' : 'In Chrome tap ⋮, then Add to Home screen.', 'note')];
  panel('Install the app', el('div', {className: 'panel'}, el('h2', {textContent: 'ON:repeat on your home screen'}), el('ul', {className: 'why'}, ['Change tracks on the lock screen', 'Add a whole folder of music at once', 'Share songs to it from other apps', 'Your files play without internet'].map(x => el('li', {textContent: x}))), how, p('YouTube videos need the screen on: these are YouTube’s rules.')), openInstall);
}
// Offered once people have started using it, never on the first visit.
function drawInstall() {
  const show = !app.alone() && !prefs.noInstall && prefs.visits > 1 && !ui.album && ui.view !== 'posts' && ui.status === 'ready'; $('install').hidden = !show; if (!show || $('install').firstChild) return;
  $('install').append(el('div', {className: 'offer'}, el('b', {textContent: 'Keep ON:repeat on your home screen'}), el('p', {className: 'dim', textContent: 'Lock screen player, whole folders at once, works offline.'}), el('div', {className: 'acts'}, el('button', {className: 'btn main', type: 'button', textContent: 'Show me how', onclick: openInstall}), el('button', {className: 'btn', type: 'button', textContent: 'No, thanks', onclick: () => { prefs.noInstall = 1; remember(); draw(); }}))));
}
function drawShelves() {
  const card = a => { const ts = a.ids.map(track).filter(Boolean); return {id: a.id, name: a.name, tracks: ts, sub: a.id === '~videos' ? `${ts.length} ${ts.length === 1 ? 'video' : 'videos'}` : a.id[0] === '~' ? a.sub : `${ts.length} ${ts.length === 1 ? 'track' : 'tracks'}`}; }, sum = stats.total(), arc = archived().ids.length;
  drawAlbums($('albums'), {base: BASE, offer: offer(), videos: videos().ids.length ? [card(videos())] : [], smart: smart().map(card), own: albums.all().map(card), open: openAlbum, make: () => newAlbum(), rows: [...(app.alone() ? [] : [{text: 'Install the app', sub: 'lock screen player, whole folders, works offline', do: openInstall}]), {text: 'Your listening', sub: sum.plays ? `${sum.plays} ${sum.plays === 1 ? 'play' : 'plays'}` : 'starts counting with your first track', do: openStats}, ...(arc ? [{text: 'Archive', sub: `${arc} ${arc === 1 ? 'track' : 'tracks'}`, do: () => openAlbum('~archive')}] : [])]});
}
function drawHead() { const a = album(ui.album), ts = inAlbum(ui.album), away = ownAlbum() ? a.ids.length - ts.length : 0; $('head').replaceChildren(albumHead({name: a.name, sub: ownAlbum() ? away ? `${away} on another device` : 'your album' : a.sub, tracks: ts, base: BASE, back: () => go('albums'), more: ownAlbum() ? albumMenu : null})); }
function draw() {
  if (ui.album && !album(ui.album)) return go('albums'); const root = ui.view === 'albums' && !ui.album; swipe.close();
  const feed = ui.view === 'posts'; for (const v of VIEWS) $('tab-' + v).setAttribute('aria-selected', v === ui.view); $('albums').hidden = !root; $('head').hidden = !ui.album; $('list').hidden = root || feed; $('posts').hidden = !feed; if (ui.album) drawHead();
  if (ui.tags.includes(pick.NONE) && !pool().some(t => !t.tags.length)) ui.tags = ui.tags.filter(t => t !== pick.NONE);
  const total = pool().length, found = shown(), can = found.filter(playable), hid = ui.view === 'channel' ? data.tracks.filter(audioPath).length - total : 0, e = root ? null : empty(total, found.length), btn = (text, f, c = 'text') => el('button', {className: c, type: 'button', textContent: text, onclick: f});
  drawInstall(); drawAsk(); $('add').hidden = ui.view !== 'mine' || !total; $('find').hidden = !total; $('bar').hidden = !total || feed; if (feed) drawPosts(found); $('empty').hidden = !e; if (root) drawShelves();
  if (total) drawFilters($('filters'), {groups: groups(), tap: flip, more: openFilters});
  $('count').replaceChildren(`${found.length} ${found.length === 1 ? 'track' : 'tracks'}`, hid ? btn(`${hid} archived`, () => openAlbum('~archive')) : '');
  $('all').disabled = !can.length; $('mix').hidden = can.length < 2; $('sort').replaceChildren(ui.sorts[ui.view], icon('down')); $('sort').setAttribute('aria-label', `Sort: ${ui.sorts[ui.view]}`);
  if (e && !(ui.status === 'loading' && $('empty').querySelector('.load'))) $('empty').replaceChildren(ui.status === 'loading' ? logo('big load') : '', el('p', {textContent: e[0]}), e[1] ? btn(e[1], e[2], 'btn main') : '', e[3] ? el('div', {}, btn(e[3], e[4])) : ''); drawTracks();
}
function drawPosts(list) { posts.draw(list.map(({plays, n, ...t}) => ({t, can: playable(t), video: isVideo(t) ? titles.web(t.youtube) : '', links: [...Object.entries(NAMES).filter(([k]) => titles.web(t[k]) && !(k === 'youtube' && isVideo(t))).map(([k, text]) => ({text, url: titles.web(t[k])})), {text: 'In Telegram', url: `https://t.me/${data.channel}/${t.post}`}]})), {...player.state, inline}); }
const swipe = createSwipe($('list'), {actions: rowActions, right: {text: () => '＋ Album', do: pickAlbum}, canMove, move, tick: tg.tick, idle: () => { if (late) drawTracks(); }});
$('all').append(icon('play')); $('mix').append(icon('shuffle')); $('sort').onclick = openSort; $('add').onclick = openAdd; $('q').oninput = () => { ui.query = $('q').value; draw(); };
$('logo').onclick = () => { if (player.state.id) return toggle(); const t = shown().find(playable) || channelTracks().find(playable); if (t) { if (ui.view === 'albums' && !ui.album) player.start(channelTracks().filter(playable).map(x => x.id), t.id); else start(t.id); } };
$('all').onclick = () => { const t = shown().find(playable); if (t) start(t.id); }; $('mix').onclick = () => { tg.tick(); mix(shown().filter(playable)); };
document.addEventListener('keydown', e => { if (e.code === 'Space' && player.state.id && !e.target.closest('button,input,a,select')) { e.preventDefault(); toggle(); } });
for (const v of VIEWS) $('tab-' + v).onclick = () => go(v);
tabSwipes(document.querySelector('main'), $('page'), {can: d => !!VIEWS[VIEWS.indexOf(ui.view) + d], go: d => { tg.tick(); go(VIEWS[VIEWS.indexOf(ui.view) + d]); }});
flick($('player'), {open: () => openNow(), step: d => { tg.tick(); player.step(d); }});

// ---------- arriving from Telegram with lists and albums
async function arrive() {
  const m = location.hash.match(/^#take=([\w-]+)$/); if (!m || tg.inside) return false; history.replaceState(null, '', location.pathname + location.search);
  try {
    const got = await unpack(m[1]), n = k => Object.keys(got).filter(x => x[0] === k).length, tr = n('t'), al = n('a'); if (!Object.keys(got).length) return false;
    panel('Bring your music here', el('div', {className: 'panel'}, el('h2', {textContent: 'Bring your music here?'}), el('p', {className: 'note', textContent: `${tr} ${tr === 1 ? 'track' : 'tracks'} and ${al} ${al === 1 ? 'album' : 'albums'} from Telegram. What is already here stays.`}), el('div', {className: 'acts'}, el('button', {className: 'btn main', type: 'button', textContent: 'Bring', onclick: () => saved(async () => { for (const [k, v] of Object.entries(merge(await cloud.all(), got))) await cloud.set(k, v); }, () => location.reload())}), el('button', {className: 'btn', type: 'button', textContent: 'No, thanks', onclick: sheet.close})))); return true;
  } catch { toast('This link is damaged. Make a new one in Telegram.'); return false; }
}

let asked = false;
async function load() {
  ui.status = 'loading'; draw();
  try { const r = await fetch(BASE + 'tracks.json', {cache: 'no-cache'}); if (!r.ok) throw 0; data = await r.json(); data.tracks.forEach((t, n) => { t.n = n; }); songs.only(data.tracks.map(audioPath).filter(Boolean).map(p => BASE + p)); ui.status = 'ready'; } catch { ui.status = 'error'; }
  if (ui.status === 'ready' && !asked) { asked = true; const want = tg.start || new URLSearchParams(location.search).get('open') || ''; ui.view = VIEWS.includes(prefs.view) ? prefs.view : postList().length ? 'posts' : 'channel'; const got = data.tracks.find(t => t.id === want); if (got?.post) { draw(); return void toPost(want); } if (got) { ui.view = 'channel'; draw(); return openTrack(want); } const all = new Set(data.tracks.flatMap(t => t.tags)); ui.tags = want.split('-').filter(t => all.has(t)); if (ui.tags.length) ui.view = pick.find(postList(), ui).length ? 'posts' : 'channel'; }
  draw();
}
prefs.visits = (prefs.visits || 0) + 1; remember(); tg.ready(); draw();
Promise.all([mine.load(), albums.load().catch(() => {}), stats.load().catch(() => {})]).then(async ([p]) => {
  if (p.includes('cloud')) toast('Your saved tracks did not load. Open the app again.'); await load();
  if (!tg.inside) app.start(BASE); const go0 = new URLSearchParams(location.search); if (VIEWS.includes(go0.get('view'))) go(go0.get('view'));
  if (go0.has('shared')) { history.replaceState(null, '', location.pathname); go('mine'); go0.get('shared') === '1' ? app.inbox(addFiles).catch(() => toast('The shared files could not be read.')) : toast('The shared files could not be read.'); }
  peek();
  const p0 = prefs.place; if (p0 && !player.state.id && track(p0.id) && p0.queue?.ids?.[p0.queue.i] === p0.id) backToPlace(p0);
  if (!await arrive() && !prefs.hint && ['channel', 'mine'].includes(ui.view) && shown().length > 2 && !sheet.open && !p.length) { prefs.hint = 1; remember(); toast('Swipe a track: left to put it away, right to add it to an album'); }
});
