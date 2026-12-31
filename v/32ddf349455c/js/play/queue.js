// What plays next. Knows only ids.
export function createQueue(random = Math.random) {
  let ids = [], i = -1, loop = false;
  const find = (d, skip) => { let k = i + d; while (k >= 0 && k < ids.length && skip?.(ids[k])) k += d; return k >= 0 && k < ids.length ? k : -1; };
  return {
    set(list, id) { ids = [...list]; i = ids.indexOf(id); },
    shuffle(list) { ids = [...list]; for (let k = ids.length - 1; k > 0; k--) { const j = Math.floor(random() * (k + 1)); [ids[k], ids[j]] = [ids[j], ids[k]]; } i = ids.length ? 0 : -1; return ids[0]; },
    step(d, skip) { const k = find(d, skip); if (k < 0) return null; i = k; return ids[i]; },
    after(id) { if (ids[i] === id) return; const k = ids.indexOf(id); if (k >= 0) { ids.splice(k, 1); if (k < i) i--; } ids.splice(i + 1, 0, id); },
    has: d => i >= 0 && find(d) >= 0, get loop() { return loop; }, set loop(v) { loop = !!v; },
  };
}
