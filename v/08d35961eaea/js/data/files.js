// Audio files on this device only. Nothing here ever goes to a server.
export function createFiles(idb = globalThis.indexedDB) {
  let p; const db = () => p ||= new Promise((ok, no) => {
    const q = idb.open('on-repeat', 1); q.onupgradeneeded = () => { q.result.createObjectStore('meta', {keyPath: 'id'}); q.result.createObjectStore('blob'); };
    q.onsuccess = () => ok(q.result); q.onerror = () => { p = null; no(q.error); };
  });
  const tx = async (mode, f) => { const t = (await db()).transaction(['meta', 'blob'], mode), q = f(t.objectStore('meta'), t.objectStore('blob')); return new Promise((ok, no) => { t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
  return {
    list: () => tx('readonly', m => m.getAll()), blob: id => tx('readonly', (m, b) => b.get(id)),
    meta: t => tx('readwrite', m => m.put(t)), add: (t, blob) => tx('readwrite', (m, b) => { b.put(blob, t.id); m.put(t); }),
    del: id => tx('readwrite', (m, b) => { m.delete(id); b.delete(id); }),
  };
}
