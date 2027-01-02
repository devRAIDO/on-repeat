// Keeps the page up to date by itself: on return to the app and while it is on the screen. An unchanged answer costs the network almost nothing.
export function createFresh(check, {soon = 25e3, later = 120e3, active = 10 * 60e3, doc = document, now = Date.now} = {}) {
  let timer, since = now(), busy = false, again = false, seen = now();
  const plan = () => { clearTimeout(timer); if (!doc.hidden) timer = setTimeout(look, now() - since < active ? soon : later); }; // often at first, seldom later
  async function look() { if (busy) { again = true; return; } busy = true; seen = now(); try { await check(); } catch (e) { if (e instanceof TypeError && !/fetch|network|load/i.test(e.message)) globalThis.reportError?.(e); } busy = false; if (again) { again = false; return look(); } plan(); } // a return during a check is not lost
  doc.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!doc.hidden) { since = now(); look(); } });
  globalThis.addEventListener?.('online', look); globalThis.addEventListener?.('focus', () => { if (now() - seen > 2000) look(); }); // some phones report only the focus
  plan(); return {look};
}
// The list itself. GitHub's servers may keep an old copy for ten minutes, so the address changes with time; an unchanged list answers 304 without a body.
export function createSource(url, {get = (...a) => fetch(...a), now = Date.now} = {}) {
  let tag = '', body = ''; return async () => { const r = await get(`${url}?t=${Math.floor(now() / 1e4)}`, {cache: 'no-store', headers: tag ? {'If-None-Match': tag} : {}}); if (r.status === 304 && body) return body; if (!r.ok) throw Error('load'); body = await r.text(); tag = r.headers.get('etag') || ''; return body; };
}
// A new version of the app is taken by one reload. Not more often than once in two minutes: a slow network must not turn it into a loop.
const MINE = import.meta.url.match(/v\/[0-9a-f]{12}(?=\/)/)?.[0] || '';
export function outdated(v, store = globalThis.sessionStorage, mine = MINE) { if (!v || !mine || v === mine) return false; try { const [was, at] = String(store.asked || '').split(' '); if (was === v && Date.now() - at < 120e3) return false; store.asked = `${v} ${Date.now()}`; return true; } catch { return false; } }
