// Keeps the page up to date by itself: on return to the app and while it is on the screen. An unchanged answer costs the network almost nothing.
export function createFresh(check, {soon = 25e3, later = 120e3, active = 10 * 60e3, doc = document, now = Date.now} = {}) {
  let timer, since = now(), busy = false, again = false;
  const plan = () => { clearTimeout(timer); if (!doc.hidden) timer = setTimeout(look, now() - since < active ? soon : later); }; // often at first, seldom later
  async function look() { if (busy) { again = true; return; } busy = true; try { await check(); } catch (e) { if (e instanceof TypeError && !/fetch|network|load/i.test(e.message)) globalThis.reportError?.(e); } busy = false; if (again) { again = false; return look(); } plan(); } // a return during a check is not lost
  doc.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!doc.hidden) { since = now(); look(); } });
  globalThis.addEventListener?.('online', look); plan(); return {look};
}
// A new version of the app is taken by one reload. Once for a version: a slow network must not turn it into a loop.
const MINE = import.meta.url.match(/v\/[0-9a-f]{12}(?=\/)/)?.[0] || '';
export function outdated(v, store = globalThis.sessionStorage, mine = MINE) { if (!v || !mine || v === mine) return false; try { if (store.asked === v) return false; store.asked = v; return true; } catch { return false; } }
