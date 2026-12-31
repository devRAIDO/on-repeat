// The smart counter. Lives only in the user's own storage: nobody else sees it.
// A play counts after 30 real seconds (or half of a short track). Jumping ahead is not listening. Fresh plays weigh more:
// `heat` halves every 30 days. Leaving within 10 seconds cools a track down.
const SHARDS = 16, LIMIT = 4000, DAY = 864e5, HALF = 30;
const shard = id => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % SHARDS;
export const PARTS = ['nights', 'mornings', 'days', 'evenings'];
export const partOf = h => h < 5 || h >= 23 ? 0 : h < 11 ? 1 : h < 17 ? 2 : 3;
export function createStats({cloud, now = Date.now}) {
  // id -> [plays, seconds, heat, day of the last play, skips, plays at night, morning, day, evening]
  let map = new Map(), ready = false, cur = null; const today = () => Math.floor(now() / DAY);
  const heat = e => e ? e[2] * .5 ** (Math.max(0, today() - e[3]) / HALF) : 0;
  const entry = id => { if (!map.has(id)) map.set(id, [0, 0, 0, today(), 0, 0, 0, 0, 0]); return map.get(id); };
  async function save(id) {
    if (!ready) return; // what could not be read must not be overwritten
    const n = shard(id), rows = [...map].filter(([k]) => shard(k) === n).sort((a, b) => heat(b[1]) - heat(a[1]) || b[1][0] - a[1][0]);
    let text; while ((text = JSON.stringify(Object.fromEntries(rows.map(([k, e]) => [k, e.map(x => Math.round(x * 100) / 100)])))).length > LIMIT) map.delete(rows.pop()[0]);
    await cloud.set('s_' + n, text);
  }
  const top = (score, n, ok) => [...map].map(([id, e]) => ({id, s: score(e)})).filter(x => x.s > 0 && (!ok || ok(x.id))).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.id);
  const api = {
    async load() {
      const all = await cloud.all();
      for (const [k, v] of Object.entries(all)) if (/^s_\d+$/.test(k)) try { for (const [id, e] of Object.entries(JSON.parse(v))) if (Array.isArray(e) && e.length === 9 && e.every(Number.isFinite)) map.set(id, e); } catch {}
      ready = true;
    },
    // Called on every tick of the player. `turn` is new each time a track starts, also on repeat. Returns true when a play has just counted.
    listen({id, turn, pos, len}) {
      if (!cur || cur.turn !== turn) { api.leave(); cur = {id, turn, pos, heard: 0, counted: false}; return false; }
      const d = pos - cur.pos; cur.pos = pos; if (d <= 0 || d > 5) return false; cur.heard += d;
      if (cur.counted || cur.heard < Math.min(30, len ? len / 2 : 30)) return false;
      const e = entry(id); e[2] = heat(e) + 1; e[0]++; e[3] = today(); e[5 + partOf(new Date(now()).getHours())]++; cur.counted = true; api.flush(); return true;
    },
    // Writes the seconds heard so far.
    flush() { if (!cur || !cur.heard) return; if (!cur.counted) return; const e = entry(cur.id); e[1] += cur.heard; cur.heard = 0; save(cur.id).catch(() => {}); },
    leave() {
      if (!cur) return; const c = cur; if (c.counted) api.flush(); else if (c.heard > 0) {
        const e = map.get(c.id); if (e) { if (c.heard < 10) { e[2] = Math.max(0, heat(e) - .5); e[3] = Math.max(e[3], today()); e[4]++; } e[1] += c.heard; save(c.id).catch(() => {}); }
      } cur = null;
    },
    of(id) { const e = map.get(id); return e && e[0] ? {plays: e[0], seconds: e[1], days: today() - e[3]} : null; },
    heat: id => heat(map.get(id)),
    total: () => [...map.values()].reduce((a, e) => ({plays: a.plays + e[0], seconds: a.seconds + e[1]}), {plays: 0, seconds: 0}),
    most: (n, ok) => top(e => e[0], n, ok),
    repeat: (n, ok) => top(e => { const h = heat(e); return h >= 1.8 ? h : 0; }, n, ok),
    forgotten: (n, ok) => top(e => e[0] >= 4 && today() - e[3] >= 30 ? e[0] : 0, n, ok),
    hour(n, ok) { const p = partOf(new Date(now()).getHours()); return {part: PARTS[p], ids: top(e => e[5 + p] >= 2 ? e[5 + p] / e[0] * heat(e) : 0, n, ok)}; },
    async reset() { cur = null; map = new Map(); for (let n = 0; n < SHARDS; n++) await cloud.del('s_' + n); ready = true; },
  };
  return api;
}
