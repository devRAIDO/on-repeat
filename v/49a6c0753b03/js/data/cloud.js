// Small key -> text storage: the user's own Telegram cloud, or this browser when opened outside Telegram.
export function createCloud(cs, local = globalThis.localStorage) {
  const ask = (m, ...a) => new Promise((ok, no) => cs[m](...a, (e, v) => e ? no(new Error(e)) : ok(v)));
  if (cs) return {
    async all() { const ks = await ask('getKeys'), out = {}; for (let i = 0; i < ks.length; i += 100) Object.assign(out, await ask('getItems', ks.slice(i, i + 100))); return out; },
    set: (k, v) => ask('setItem', k, v), del: k => ask('removeItem', k),
  };
  return {
    async all() { return Object.fromEntries(Object.keys(local).filter(k => /^[thask]_/.test(k)).map(k => [k, local.getItem(k)])); },
    async set(k, v) { local.setItem(k, v); }, async del(k) { local.removeItem(k); },
  };
}
