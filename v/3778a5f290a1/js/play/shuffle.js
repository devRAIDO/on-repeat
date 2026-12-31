// Honest shuffle: every track once, what was heard lately goes to the second half, one artist does not play twice in a row while there is a choice.
export function shuffle(list, {artist = () => '', lately = () => false, random = Math.random} = {}) {
  const mix = a => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const spread = (a, last) => {
    const by = new Map(); for (const x of a) { const n = artist(x) || x; by.has(n) ? by.get(n).push(x) : by.set(n, [x]); } const out = [];
    while (out.length < a.length) { // an artist with too many tracks left must go now, otherwise chance decides
      const left = a.length - out.length, all = [...by].filter(([, v]) => v.length), can = all.filter(([n]) => n !== last), full = can.find(([, v]) => v.length * 2 > left); let pick = full;
      if (!pick) { const from = can.length ? can : all; let r = random() * from.reduce((s, [, v]) => s + v.length, 0); pick = from.find(([, v]) => (r -= v.length) < 0) || from[0]; }
      out.push(pick[1].pop()); last = pick[0];
    }
    return out;
  };
  const fresh = spread(mix(list.filter(x => !lately(x)))), old = mix(list.filter(lately)); return [...fresh, ...spread(old, fresh.length ? artist(fresh.at(-1)) || fresh.at(-1) : undefined)];
}
