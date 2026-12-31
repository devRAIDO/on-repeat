// A whole folder of music at once. Tells music from voice messages and ringtones, and remembers the folder for the next time.
const MUSIC = /\.(mp3|m4a|aac|flac|ogg|oga|opus|wav)$/i, VOICE = /\.(ogg|oga|opus|m4a|aac)$/i;
const NOISE = /(^|\/)(ringtones?|alarms?|notifications?|recordings?|voice[^/]*|whatsapp (audio|voice notes)|call[^/]*|sounds?)\//i;
export const isMusic = f => MUSIC.test(f.name) || /^audio\//.test(f.type || '');
// `path` is folder/…/name. Short files without a title inside are voice messages, not songs.
export const isSong = ({path, size, titled}) => MUSIC.test(path) && !NOISE.test(path) && size > 150e3 && (titled || !VOICE.test(path) || size > 1e6);
export const canFolder = (on = globalThis) => typeof on.showDirectoryPicker === 'function';
export async function walk(dir, found = () => {}, out = [], path = '', depth = 0) {
  for await (const h of dir.values()) { const p = path + h.name; try { if (h.kind === 'directory') { if (depth < 6 && !NOISE.test(p + '/')) await walk(h, found, out, p + '/', depth + 1); } else if (MUSIC.test(h.name)) { out.push({path: p, getFile: () => h.getFile()}); if (out.length % 25 === 0) found(out.length); } } catch {} } return out;
}
// The browser opens the picker in Music and then remembers the last folder. A page may not name a deeper path itself.
export const pickFolder = (on = globalThis) => on.showDirectoryPicker({id: 'music', mode: 'read', startIn: 'music'});
export function createFolderMemory(idb = globalThis.indexedDB) {
  let p; const db = () => p ||= new Promise((ok, no) => { const q = idb.open('on-repeat-folder', 1); q.onupgradeneeded = () => q.result.createObjectStore('it'); q.onsuccess = () => ok(q.result); q.onerror = () => { p = null; no(q.error); }; });
  const run = async (mode, f) => { const t = (await db()).transaction('it', mode), q = f(t.objectStore('it')); return new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
  return {
    recall: () => run('readonly', s => s.get('last')).catch(() => null), // {dir, name, seen}
    save: (dir, seen) => run('readwrite', s => s.put({dir, name: dir.name, seen: [...seen]}, 'last')).catch(() => {}),
    // Songs are played from their place in the folder. A place is {folder, path}: nothing is copied. null when the browser cannot remember folders.
    async keep(dir) { try { const all = await run('readonly', s => s.getAllKeys()), old = all.filter(k => k.startsWith('d_')); for (const k of old) if (await (await run('readonly', s => s.get(k))).isSameEntry(dir)) return k; const k = 'd_' + Date.now().toString(36); await run('readwrite', s => s.put(dir, k)); return k; } catch { return null; } },
    async file({folder, path}) {
      const no = say => Object.assign(new Error(say), {say}), dir = await run('readonly', s => s.get(folder)); if (!dir) throw no('This folder is gone. Choose it again.');
      if (!await this.allowed(dir).catch(() => false)) throw no('Tap play again and allow the music folder.');
      try { let d = dir; const parts = path.split('/'), name = parts.pop(); for (const p of parts) d = await d.getDirectoryHandle(p); return await (await d.getFileHandle(name)).getFile(); } catch { throw no('This file is no longer in its folder.'); }
    },
    allowed: async dir => (await dir.queryPermission?.({mode: 'read'})) === 'granted' || (await dir.requestPermission?.({mode: 'read'})) === 'granted',
  };
}
