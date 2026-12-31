// What plays next. Knows only ids. Tracks the user asked for ("Play next") survive when another list is started.
export function createQueue() {
  let ids = [], i = -1, loop = false, asked = new Set();
  const find = (d, skip) => { let k = i + d; while (k >= 0 && k < ids.length && skip?.(ids[k])) k += d; return k >= 0 && k < ids.length ? k : -1; };
  const waiting = () => ids.slice(i + 1).filter(x => asked.has(x));
  const go = k => { i = k; asked.delete(ids[i]); return ids[i]; };
  const q = {
    set(list, id) { const keep = waiting().filter(x => x !== id), rest = list.filter(x => !keep.includes(x)); i = rest.indexOf(id); if (i < 0) { rest.unshift(id); i = 0; } ids = [...rest.slice(0, i + 1), ...keep, ...rest.slice(i + 1)]; asked = new Set(keep); },
    step(d, skip) { const k = find(d, skip); return k < 0 ? null : go(k); },
    // First asked, first played.
    ask(id) { if (ids[i] === id) return; q.drop(id); ids.splice(i + 1 + waiting().length, 0, id); asked.add(id); },
    // Plays one from further down. Nothing above it is lost.
    jump(id) { if (!ids.slice(i + 1).includes(id)) return null; q.drop(id); ids.splice(i + 1, 0, id); return go(i + 1); },
    drop(id) { const k = ids.indexOf(id); if (k < 0 || k === i) return; ids.splice(k, 1); if (k < i) i--; asked.delete(id); },
    coming: () => ids.slice(i + 1), asked: id => asked.has(id),
    save: (max = 300) => { const a = Math.max(0, i - 20); return {ids: ids.slice(a, a + max), i: i - a, asked: waiting()}; },
    restore(s) { ids = [...s.ids]; i = s.i; asked = new Set(s.asked); },
    has: d => i >= 0 && find(d) >= 0, get loop() { return loop; }, set loop(v) { loop = !!v; },
  };
  return q;
}
