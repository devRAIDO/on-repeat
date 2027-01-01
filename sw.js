// Works only for the installed app and the browser: opens without internet.
const APP = 'app', ROOT = new URL('./', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function fresh(e, req, key, wait) { // newest first, the saved copy when there is no internet or it is slow. A late answer is still saved for the next look
  const box = await caches.open(APP), old = await box.match(key), net = fetch(req).then(async r => { if (r.ok) { await box.put(key, r.clone()); if (key === ROOT) tidy(r.clone(), box); } return r; });
  if (!old) return net; e.waitUntil(net.catch(() => {})); try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, wait, Error('slow')))]); } catch { return old; }
}
async function tidy(page, box) { const v = (await page.text()).match(/v\/[0-9a-f]{12}\//)?.[0]; if (v) for (const r of await box.keys()) if (/\/v\/[0-9a-f]{12}\//.test(r.url) && !r.url.includes(v)) await box.delete(r); }
async function kept(req) { const box = await caches.open(APP), old = await box.match(req.url); if (old) return old; const r = await fetch(req); if (r.ok && r.status === 200) await box.put(req.url, r.clone()); return r; }
self.addEventListener('fetch', e => {
  const u = req => new URL(req.url), url = u(e.request); if (!url.href.startsWith(ROOT)) return; const p = url.href.slice(ROOT.length).split(/[?#]/)[0];
  if (e.request.method !== 'GET') return;
  if (p === '' || p === 'index.html') return e.respondWith(fresh(e, new Request(e.request.url, {cache: 'no-cache'}), ROOT, 1500)); if (p === 'tracks.json') return e.respondWith(fresh(e, e.request, ROOT + p, 6000)); if (/^(v|covers)\//.test(p)) e.respondWith(kept(e.request));
});
