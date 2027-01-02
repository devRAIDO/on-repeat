// Songs people added from a folder before 2027 still play from there. Nothing new is added.
export function createFolderMemory(idb = globalThis.indexedDB) {
  const db = () => new Promise((ok, no) => { const q = idb.open('on-repeat-folder', 1); q.onupgradeneeded = () => q.result.createObjectStore('it'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  return {async file({folder, path}) {
    const d0 = await db(), dir = await new Promise((ok, no) => { const q = d0.transaction('it').objectStore('it').get(folder); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); if (!dir) return null;
    const may = async f => (await dir[f]?.({mode: 'read'})) === 'granted'; if (!await may('queryPermission') && !await may('requestPermission')) return null;
    let d = dir; const parts = path.split('/'), name = parts.pop(); for (const p of parts) d = await d.getDirectoryHandle(p); return (await d.getFileHandle(name)).getFile();
  }};
}
