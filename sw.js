// Works only for the installed app and the browser: opens without internet.
const APP = 'app', ROOT = new URL('./', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function fresh(req, key) { // newest first, the saved copy when there is no internet or it is slow
  const box = await caches.open(APP); const old = await box.match(key); try { const r = await (old ? Promise.race([fetch(req), new Promise((_, no) => setTimeout(no, 1500, Error('slow')))]) : fetch(req)); if (r.ok) { await box.put(key, r.clone()); if (key === ROOT) tidy(r.clone(), box); } return r; } catch (e) { if (old) return old; throw e; }
}
async function tidy(page, box) { const v = (await page.text()).match(/v\/[0-9a-f]{12}\//)?.[0]; if (v) for (const r of await box.keys()) if (/\/v\/[0-9a-f]{12}\//.test(r.url) && !r.url.includes(v)) await box.delete(r); }
async function kept(req) { const box = await caches.open(APP), old = await box.match(req.url); if (old) return old; const r = await fetch(req); if (r.ok && r.status === 200) await box.put(req.url, r.clone()); return r; }
self.addEventListener('fetch', e => {
  const u = req => new URL(req.url), url = u(e.request); if (!url.href.startsWith(ROOT)) return; const p = url.href.slice(ROOT.length).split(/[?#]/)[0];
  if (e.request.method !== 'GET') return;
  if (p === '' || p === 'index.html') return e.respondWith(fresh(e.request, ROOT)); if (p === 'tracks.json') return e.respondWith(fresh(e.request, ROOT + p)); if (/^(v|covers)\//.test(p)) e.respondWith(kept(e.request));
});
