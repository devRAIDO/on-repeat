// Search, filters, sorting. Pure functions.
export const NONE = 'unsorted';
export const norm = s => (s || '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
const has = (t, tag) => tag === NONE ? !t.tags.length : t.tags.includes(tag);

export function find(tracks, {tags = [], query = ''} = {}) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  return tracks.filter(t => tags.every(x => has(t, x)) && words.every(w =>
    w[0] === '#' ? t.tags.some(x => norm(x).startsWith(w.slice(1))) : norm(t.artist + ' ' + t.title).includes(w)));
}
const ORDER = {
  newest: (a, b) => b.n - a.n, 'my order': (a, b) => a.o - b.o, 'album order': (a, b) => a.o - b.o,
  artist: (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title), title: (a, b) => a.title.localeCompare(b.title),
  'most played': (a, b) => (b.plays || 0) - (a.plays || 0) || b.n - a.n,
};
export const sort = (tracks, by) => [...tracks].sort(ORDER[by] || ORDER.newest);

// Only tags that exist in the list, each with the number of tracks it would leave.
export function groups(tracks, known, {tags = [], query = ''} = {}) {
  const used = new Set(tracks.flatMap(t => t.tags)), all = Object.values(known).flat();
  const more = [...used].filter(t => !all.includes(t)).sort(); if (tracks.some(t => !t.tags.length)) more.unshift(NONE);
  return Object.entries({...known, more}).map(([name, list]) => ({name, tags: list.filter(t => used.has(t) || t === NONE).map(tag => {
    const on = tags.includes(tag); return {tag, on, count: find(tracks, {tags: on ? tags : [...tags, tag], query}).length};
  })})).filter(g => g.tags.length);
}
