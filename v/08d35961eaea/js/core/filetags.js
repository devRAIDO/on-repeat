// Title, artist and genre from inside MP3, FLAC and M4A. Reads only the parts it needs.
const GENRE = [['metalcore', /metal|hardcore|djent/i], ['rap', /rap|hip.?hop|trap|grime|drill/i], ['ambient', /ambient|new age|drone|classical/i],
  ['electronic', /electro|techno|house|trance|edm|drum.?(and|&|n).?bass|dubstep|synth|idm/i], ['rock', /rock|punk|grunge|shoegaze/i], ['pop', /pop|disco/i]];
const ID3 = {7: 'Hip-Hop', 9: 'Metal', 13: 'Pop', 15: 'Rap', 17: 'Rock', 18: 'Techno', 20: 'Rock', 26: 'Ambient', 31: 'Trance', 35: 'House', 40: 'Rock', 43: 'Punk', 52: 'Electronic'};
export function genre(g) {
  const n = (g || '').match(/^\(?(\d+)\)?/), s = (n && ID3[+n[1]] || '') + ' ' + (g || '');
  return (GENRE.find(([, x]) => x.test(s)) || [])[0] || '';
}
const text = (b, e = 'utf-8') => new TextDecoder(e).decode(b).replace(/^\ufeff/, '').split('\0')[0].trim();
const sync = (b, i) => b[i] << 21 | b[i + 1] << 14 | b[i + 2] << 7 | b[i + 3];
const big = (b, i, n = 4) => { let v = 0; while (n--) v = v * 256 + b[i++]; return v; };

async function id3(cut, h) {
  const out = {}, b = await cut(10, 10 + Math.min(sync(h, 6), 4e6)), old = h[3] === 2, n = old ? 6 : 10;
  const want = {TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TCON: 'genre', TCO: 'genre'};
  for (let i = 0; i + n < b.length && b[i];) {
    const id = text(b.slice(i, i + (old ? 3 : 4))), len = old ? big(b, i + 3, 3) : h[3] === 4 ? sync(b, i + 4) : big(b, i + 4); if (len < 1) break;
    if (want[id]) { const d = b.slice(i + n + 1, i + n + len); out[want[id]] = text(d, ['windows-1252', d[0] === 0xfe ? 'utf-16be' : 'utf-16le', 'utf-16be', 'utf-8'][b[i + n]] || 'utf-8'); }
    i += n + len;
  }
  return out;
}
async function flac(cut) {
  const out = {};
  for (let p = 4, k = 0; k < 64; k++) {
    const b = await cut(p, p + 4); if (b.length < 4) break; const len = big(b, 1, 3);
    if ((b[0] & 127) === 4) {
      const d = await cut(p + 4, p + 4 + Math.min(len, 1e6)), le = i => (d[i] | d[i + 1] << 8 | d[i + 2] << 16 | d[i + 3] << 24) >>> 0;
      let i = 4 + le(0), n = Math.min(le(i), 1000); i += 4;
      while (n-- > 0 && i < d.length) { const [key, ...v] = new TextDecoder().decode(d.slice(i + 4, i + 4 + le(i))).split('='); if (/^(title|artist|genre)$/i.test(key)) out[key.toLowerCase()] ||= v.join('=').trim(); i += 4 + le(i); }
      break;
    }
    if (b[0] & 128) break; p += 4 + len;
  }
  return out;
}
async function m4a(cut, size) {
  const out = {};
  for (const b of [await cut(0, 1e6), size > 1e6 ? await cut(Math.max(1e6, size - 2e6), size) : new Uint8Array()])
    for (let i = 0; i + 20 < b.length; i++) if (b[i] === 0xa9) {
      const k = {nam: 'title', ART: 'artist', gen: 'genre'}[text(b.slice(i + 1, i + 4))];
      if (k && text(b.slice(i + 8, i + 12)) === 'data') out[k] ||= text(b.slice(i + 20, i + 4 + big(b, i + 4)));
    }
  return out;
}
export async function read(file) {
  const cut = async (a, b) => new Uint8Array(await file.slice(a, b).arrayBuffer()), h = await cut(0, 10);
  if (h.length < 10) return {};
  if (text(h.slice(0, 3)) === 'ID3') return id3(cut, h);
  if (text(h.slice(0, 4)) === 'fLaC') return flac(cut);
  if (text(h.slice(4, 8)) === 'ftyp') return m4a(cut, file.size);
  return {};
}
