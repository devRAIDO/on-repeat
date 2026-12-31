// The user's own albums: a name and an ordered list of track ids. Every removal can be undone.
const LIMIT = 4000;
export function createAlbums({cloud, now = Date.now}) {
  let list = []; const get = id => list.find(a => a.id === id);
  async function save(a) { const text = JSON.stringify({name: a.name, ids: a.ids, date: a.date}); if (text.length > LIMIT) throw new Error('This album is full. Start another one.'); await cloud.set('a_' + a.id, text); }
  async function change(a, props) { const old = {name: a.name, ids: a.ids}; Object.assign(a, props); try { await save(a); } catch (e) { Object.assign(a, old); throw e; } }
  return {
    async load() { for (const [k, v] of Object.entries(await cloud.all())) if (k.startsWith('a_')) try { const a = JSON.parse(v); list.push({id: k.slice(2), name: String(a.name || 'Album').slice(0, 60), ids: Array.isArray(a.ids) ? a.ids.filter(x => typeof x === 'string') : [], date: +a.date || 0}); } catch {} },
    all: () => [...list].sort((a, b) => b.date - a.date), get, holds: id => list.some(a => a.ids.includes(id)),
    async create(name, ids = []) { let date = now(); while (get(date.toString(36))) date++; const a = {id: date.toString(36), name: name.trim().slice(0, 60) || 'My album', ids: [...new Set(ids)], date}; await save(a); list.push(a); return a.id; },
    rename: (id, name) => change(get(id), {name: name.trim().slice(0, 60) || get(id).name}),
    async add(id, tracks) { const a = get(id); await change(a, {ids: [...new Set([...a.ids, ...tracks])]}); },
    async take(id, track) { const a = get(id), i = a.ids.indexOf(track); if (i < 0) return async () => {}; await change(a, {ids: a.ids.filter(x => x !== track)}); return async () => { if (!a.ids.includes(track)) await change(a, {ids: a.ids.toSpliced(Math.min(i, a.ids.length), 0, track)}); }; },
    async move(id, track, after) { const a = get(id), ids = a.ids.filter(x => x !== track); ids.splice(after ? ids.indexOf(after) + 1 : 0, 0, track); await change(a, {ids}); },
    async remove(id) { const a = get(id); await cloud.del('a_' + id); list = list.filter(x => x !== a); return async () => { if (get(id)) return; await save(a); list.push(a); }; },
  };
}
