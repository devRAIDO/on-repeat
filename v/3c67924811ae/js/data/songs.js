// Our own cache of channel songs: the second listen and the next track start at once, also offline.
// Never grows over the limit: the song not heard for the longest time leaves first.
export function createSongs({box = globalThis.caches, get = globalThis.fetch?.bind(globalThis), limit = 500e6, store = globalThis.localStorage, slow = () => !!globalThis.navigator?.connection?.saveData} = {}) {
  const BOX = 'songs', read = () => { try { const x = JSON.parse(store.getItem(BOX)); return Array.isArray(x) ? x : []; } catch { return []; } }, write = x => { try { store.setItem(BOX, JSON.stringify(x)); } catch {} };
  const sum = x => x.reduce((a, [, n]) => a + n, 0); let list = read(), busy = Promise.resolve(); // [address, bytes], the last heard at the end
  const drop = async (b, url) => { await b.delete(url); list = list.filter(x => x[0] !== url); write(list); };
  async function keep(url) {
    if (!box || slow() || list.some(x => x[0] === url)) return; /* what was already played is taken from the browser, not from the network again */ const r = await get(url, {cache: 'force-cache'}); if (r.status !== 200) return; const blob = await r.blob(); if (blob.size > limit / 5) return;
    const b = await box.open(BOX); while (list.length && sum(list) + blob.size > limit) await drop(b, list[0][0]);
    try { await b.put(url, new Response(blob)); } catch { return; } list.push([url, blob.size]); write(list);
  }
  const saved = async url => { const i = list.findIndex(x => x[0] === url); if (i < 0 || !box) return null; const r = await (await box.open(BOX)).match(url); if (!r) { list.splice(i, 1); write(list); return null; } list.push(...list.splice(i, 1)); write(list); return r.blob(); };
  return {
    blob: saved, // only what is on the device
    async get(url) { const b = await saved(url).catch(() => null); if (b) return b; const r = await get(url); if (!r.ok) throw Error('no song'); return r.blob(); }, // or from the network
    keep: urls => busy = busy.then(async () => { for (const u of urls) await keep(u).catch(() => {}); }), // one at a time
    // A song taken off the site leaves the device too.
    only: urls => busy = busy.then(async () => { const on = new Set(urls), gone = list.filter(x => !on.has(x[0])); if (gone.length) { const b = await box.open(BOX); for (const [u] of gone) await drop(b, u); } }).catch(() => {}),
    clear: () => busy = busy.then(async () => { await box?.delete(BOX); list = []; write(list); }), size: () => sum(list), limit,
  };
}
