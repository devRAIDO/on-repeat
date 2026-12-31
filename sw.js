// Works only for the installed app and the browser. Two jobs: open without internet, and take music shared from other apps.
const APP = 'app', INBOX = 'inbox', ROOT = new URL('./', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function take(req) {
  try { const files = (await req.formData()).getAll('music').filter(f => f instanceof File), box = await caches.open(INBOX), t = Date.now(); let n = 0; for (const f of files) await box.put(`${ROOT}inbox/${t}-${String(n++).padStart(5, '0')}`, new Response(f, {headers: {'x-name': encodeURIComponent(f.name)}})); return Response.redirect(ROOT + '?shared=1', 303); } catch { return Response.redirect(ROOT + '?shared=0', 303); }
}
async function fresh(req, key) { // newest first, the saved copy when there is no internet
  const box = await caches.open(APP); try { const r = await fetch(req); if (r.ok) { await box.put(key, r.clone()); if (key === ROOT) tidy(r.clone(), box); } return r; } catch (e) { const old = await box.match(key); if (old) return old; throw e; }
}
async function tidy(page, box) { const v = (await page.text()).match(/v\/[0-9a-f]{12}\//)?.[0]; if (v) for (const r of await box.keys()) if (/\/v\/[0-9a-f]{12}\//.test(r.url) && !r.url.includes(v)) await box.delete(r); }
async function kept(req) { const box = await caches.open(APP), old = await box.match(req.url); if (old) return old; const r = await fetch(req); if (r.ok && r.status === 200) await box.put(req.url, r.clone()); return r; }
self.addEventListener('fetch', e => {
  const u = req => new URL(req.url), url = u(e.request); if (!url.href.startsWith(ROOT)) return; const p = url.href.slice(ROOT.length).split(/[?#]/)[0];
  if (e.request.method === 'POST' && p === 'share') return e.respondWith(take(e.request)); if (e.request.method !== 'GET') return;
  if (p === '' || p === 'index.html') return e.respondWith(fresh(e.request, ROOT)); if (p === 'tracks.json') return e.respondWith(fresh(e.request, ROOT + p)); if (/^(v|covers)\//.test(p)) e.respondWith(kept(e.request));
});
