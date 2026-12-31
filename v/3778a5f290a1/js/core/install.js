// Installing as an app, and music shared from other apps. The only place that knows about the service worker.
export function createInstall({changed = () => {}, on = globalThis} = {}) {
  const nav = on.navigator || {}; let ask = null; const alone = () => !!on.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true;
  on.addEventListener?.('beforeinstallprompt', e => { e.preventDefault(); ask = e; changed(); }); on.addEventListener?.('appinstalled', () => { ask = null; changed(true); });
  return {
    alone, get ready() { return !!ask; }, apple: /iPhone|iPad/.test(nav.userAgent || ''), get device() { return this.apple ? 'apple' : /Android/.test(nav.userAgent || '') ? 'android' : 'computer'; },
    async start(root) { try { await nav.serviceWorker?.register(root + 'sw.js'); } catch {} },
    async install() { const e = ask; if (!e) return false; ask = null; e.prompt(); return (await e.userChoice).outcome === 'accepted'; },
    // Files other apps shared with us. Each is forgotten only after `add` has stored it.
    async inbox(add) { if (!on.caches) return; const box = await on.caches.open('inbox'), keys = await box.keys(); if (!keys.length) return; await add(await Promise.all(keys.map(async k => { const r = await box.match(k), name = decodeURIComponent(r.headers.get('x-name') || 'track'); return new File([await r.blob()], name); }))); for (const k of keys) await box.delete(k); },
  };
}
