// Opening without internet, for the browser and the installed app. The only place that knows about the service worker.
export const createInstall = (nav = globalThis.navigator || {}) => ({async start(root) { try { await nav.serviceWorker?.register(root + 'sw.js'); } catch {} }});
