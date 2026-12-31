// Carries lists, albums and statistics to a browser inside the link itself. The part after # never reaches a server. Audio files do not travel.
const KEY = /^(t_[pby][\w-]{1,40}|a_[a-z0-9]{1,20}|h_[pb]-?\d+|s_\d{1,2})$/;
const pass = async (bytes, S, max = 5e6) => { const out = [], r = new Blob([bytes]).stream().pipeThrough(S).getReader(); let n = 0; for (;;) { const {done, value} = await r.read(); if (done) break; if ((n += value.length) > max) throw new Error('Too much data'); out.push(value); } return new Uint8Array(await new Blob(out).arrayBuffer()); };
export async function pack(all) {
  const b = await pass(new TextEncoder().encode(JSON.stringify(Object.fromEntries(Object.entries(all).filter(([k, v]) => v && KEY.test(k))))), new CompressionStream('deflate-raw'));
  let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function unpack(text) {
  const b = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), d = JSON.parse(new TextDecoder().decode(await pass(b, new DecompressionStream('deflate-raw')))), out = {};
  for (const [k, v] of Object.entries(d)) if (KEY.test(k) && typeof v === 'string' && v.length <= 4096) { const x = k[0] === 'h' ? {} : JSON.parse(v); if (x && typeof x === 'object') out[k] = v; }
  return out;
}
// Joins what is already here with what arrives. Nothing here is lost: tracks are added, albums get missing tracks, the higher counter stays.
export function merge(here, there) {
  const out = {};
  for (const [k, v] of Object.entries(there)) {
    if (!here[k]) { out[k] = v; continue; } let a, b; try { a = JSON.parse(here[k]); b = JSON.parse(v); } catch { continue; }
    if (k[0] === 'a' && Array.isArray(b.ids)) out[k] = JSON.stringify({...a, ids: [...new Set([...(a.ids || []), ...b.ids])]});
    if (k[0] === 's') { for (const [id, e] of Object.entries(b)) if (!a[id] || e[0] > a[id][0]) a[id] = e; out[k] = JSON.stringify(a); }
  }
  return out;
}
