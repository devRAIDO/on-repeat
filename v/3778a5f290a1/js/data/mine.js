// My tracks. Links and saved channel tracks live in `cloud`, audio files in `files`. Every removal can be undone.
const cutText = (s, n) => (s || '').slice(0, n);
export function createMine({cloud, files, today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }}) {
  let top = 0, list = [], hidden = new Set();
  const get = id => list.find(t => t.id === id), last = () => top = Math.floor(list.reduce((a, t) => Math.max(a, t.o), top)) + 1; // never the same number twice, also when several files arrive at once
  const pack = t => JSON.stringify({artist: cutText(t.artist, 200), title: cutText(t.title, 200), tags: t.tags.slice(0, 12).map(x => cutText(x, 40)), youtube: cutText(t.youtube, 300), spotify: cutText(t.spotify, 300), o: t.o, date: t.date, own: !!t.own});
  const save = t => t.local ? files.meta({...t}) : cloud.set('t_' + t.id, pack(t));
  // Shows the change at once and takes it back if saving fails.
  async function change(apply, back, store) { apply(); try { await store(); } catch (e) { back(); throw e; } }
  return {
    async load() {
      const problems = [];
      try { for (const [k, v] of Object.entries(await cloud.all())) { if (k.startsWith('h_')) hidden.add(k.slice(2)); else if (k.startsWith('t_')) try { const t = JSON.parse(v); list.push({...t, artist: t.artist || '', title: t.title || '', tags: Array.isArray(t.tags) ? t.tags : [], o: +t.o || 0, id: k.slice(2)}); } catch {} } } catch { problems.push('cloud'); }
      try { list.push(...await files.list()); } catch { problems.push('files'); }
      return problems;
    },
    all: () => list, get, has: id => !!get(id), hidden: () => hidden, isHidden: id => hidden.has(id),
    async keep(track) { if (get(track.id)) return; const t = {...track, tags: [...track.tags], o: last(), date: today()}; await change(() => list.push(t), () => { list = list.filter(x => x !== t); }, () => save(t)); },
    async addFile(track, blob) { const t = {...track, local: true, own: true, o: last(), date: today()}; await (t.place ? files.meta(t) : files.add(t, blob)); list.push(t); }, // `place`: the song stays in its folder
    async remove(id) {
      const t = get(id); if (!t) return async () => {}; const old = list, blob = t.local && !t.place ? await files.blob(id) : null;
      await change(() => { list = list.filter(x => x !== t); }, () => { list = old; }, () => t.local ? files.del(id) : cloud.del('t_' + id));
      return async () => { if (get(id)) return; t.local && !t.place ? await files.add(t, blob) : await save(t); list.push(t); };
    },
    async tag(id, tags) { const t = get(id), old = t.tags; await change(() => { t.tags = tags; }, () => { t.tags = old; }, () => save(t)); },
    // Puts a track right after another one, or first. Only the moved track is written.
    async move(id, after) {
      const t = get(id), rest = list.filter(x => x !== t).sort((a, b) => a.o - b.o), i = after ? rest.findIndex(x => x.id === after) : -1; if (!t || (after && i < 0)) return;
      const a = rest[i]?.o, b = rest[i + 1]?.o, old = t.o, o = a === undefined ? (b ?? 1) - 1 : b === undefined ? a + 1 : (a + b) / 2; await change(() => { t.o = o; }, () => { t.o = old; }, () => save(t));
    },
    async hide(id, yes = true) { await change(() => yes ? hidden.add(id) : hidden.delete(id), () => yes ? hidden.delete(id) : hidden.add(id), () => yes ? cloud.set('h_' + id, '1') : cloud.del('h_' + id)); },
  };
}
