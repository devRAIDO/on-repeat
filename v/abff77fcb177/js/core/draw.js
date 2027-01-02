// What everything is drawn with: icons, records, song rows, looks of a post, the groove. Returns HTML; every text goes through esc().
import {angle, clamp, paper, soft, tint} from './mood.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
const P = {
  heart: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>', play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', pause: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3.200"/>', next: '<path d="M6 6v12l9-6z" fill="currentColor"/><path d="M18 6v12"/>', prev: '<path d="M18 6v12l-9-6z" fill="currentColor"/><path d="M6 6v12"/>',
  tube: '<rect x="3" y="6" width="18" height="12.500" rx="3.500"/><path d="M10.500 9.500v5.500l4.500-2.750z" fill="currentColor"/>',
  wide: '<path d="M9 4.500H4.500V9M15 4.500h4.500V9M9 19.500H4.500V15M15 19.500h4.500V15"/>',
  down: '<path d="m6 9 6 6 6-6"/>', x: '<path d="M7 7l10 10M17 7 7 17"/>', check: '<path d="m6.500 12.500 3.800 3.800 7.500-8.300"/>', plus: '<path d="M12 6v12M6 12h12"/>', pen: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', bin: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>', undo: '<path d="M8 6 4.500 9.500 8 13"/><path d="M5 9.500h8.500a5 5 0 0 1 0 10H9"/>', swap: '<path d="M8 5 4.500 8.500 8 12M5 8.500h14M16 12l3.500 3.500L16 19M19 15.500H5"/>',
  loop: '<path d="M5 11a7 7 0 0 1 12.500-3.200M19 13a7 7 0 0 1-12.500 3.200"/><path d="M18 4v4h-4M6 20v-4h4"/>', star: '<path d="M12 3.600l2.600 5.300 5.800.8-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L3.600 9.700l5.800-.8z"/>', moon: '<path d="M19 14.500A7.500 7.500 0 1 1 9.500 5a6 6 0 0 0 9.500 9.500z"/>', flip: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>', off: '<rect x="7" y="3.500" width="10" height="17" rx="2.500"/><path d="M11 17.500h2"/>', file: '<circle cx="12" cy="12" r="8"/><path d="M12 9v6M9 12h6"/>',
  feel: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="2.500"/><path d="M12 6.500a5.500 5.500 0 0 1 5.500 5.500"/>', posts: '<rect x="3.500" y="5" width="12" height="14" rx="1.500"/><path d="M15.500 7.500a5 5 0 0 1 0 9"/>', saved: '<circle cx="9.500" cy="12" r="6"/><circle cx="9.500" cy="12" r="1.500"/><path d="M14 6.300a6 6 0 0 1 0 11.400M18 7.300a6.500 6.500 0 0 1 0 9.400"/>', post: '<path d="M20 4 3.500 11l6 2.500L12 20z"/>', send: '<path d="M12 19V6M6.500 11.500 12 6l5.500 5.500"/>'};
export const icon = k => `<svg class="g" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
export const disc = (c, g, attr = '') => `<span class="cd" ${attr}><span class="disc" style="--t:${c};transform:rotate(${g}deg)"></span></span>`;
export const record = (t, attr) => disc(tint(angle(t)), angle(t), attr), blank = attr => `<span class="cd" ${attr || ''}><span class="blank">${icon('plus')}</span></span>`;
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, secs = m => String(m || '').split(':').reduce((a, x) => a * 60 + (+x || 0), 0), seed = t => t.title.length * 7 + (t.title.charCodeAt(0) || 1), dial = at => { const [h, m] = String(at).split(':'); return ((+h || 0) % 12 + (+m || 0) / 60) / 12; };
export const length = t => t.len || 210;
export const row = (t, {saved, on, ck, words}) => `<div class="row${on ? ' on' : ''}${ck ? ' ck' : ''}" data-row="${esc(t.id)}"><div class="do"><span></span><span></span></div><div class="in"><i class="tick">${icon('check')}</i><button class="main" type="button" data-a="play" data-i="${esc(t.id)}"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></button><button class="ico heart" type="button" data-a="heart" data-i="${esc(t.id)}" aria-pressed="${!!saved}" aria-label="${esc(words.t('keep'))}: ${esc(t.title)}">${icon('heart')}</button></div></div>`;
export function ringIn(t, f, text, hours) {
  const a = f * 2 * Math.PI, x = 50 + 50 * Math.sin(a), y = 50 - 50 * Math.cos(a), r = x >= 50, ticks = Array.from({length: 12}, (_, i) => { const b = i * Math.PI / 6, k = i % 3 ? 48 : 46.5; return `<path d="M${50 + 50 * Math.sin(b)} ${50 - 50 * Math.cos(b)}L${50 + k * Math.sin(b)} ${50 - k * Math.cos(b)}" stroke="#a39c96" stroke-width=".5"/>`; }).join('');
  return `<circle cx="50" cy="50" r="50" fill="none" stroke="#3a3738" stroke-width=".5"/>${hours ? ticks : `<circle cx="50" cy="50" r="50" fill="none" stroke="rgb(${soft(tint(angle(t)))})" stroke-width=".9" pathLength="1" stroke-dasharray="${f} 1" transform="rotate(-90 50 50)"/>`}<circle cx="${x}" cy="${y}" r="2.300" fill="#f0ebe3"/><text x="${x + (r ? 5 : -5)}" y="${y + 3}" text-anchor="${r ? 'start' : 'end'}">${esc(text)}</text>`;
}
const size = (s, a, b, c = 999) => s.length > c ? 'xxs' : s.length > b ? 'xs' : s.length > a ? 'sm' : '';
// The nine looks. `s` is the phrase: text in the app, a field in Studio.
export function art(p, t, s, phrase = '') {
  const g = angle(t), c = tint(g), at = p.at || '0:00', f = clamp(secs(at) / length(t), 0, 1), ring = (k, v, hours) => `<span class="cd ringed" data-fx="${k}" data-at="${esc(at)}"><span class="disc" style="--t:${c}"></span><svg viewBox="0 0 100 100">${ringIn(t, v, at, hours)}</svg></span>`;
  switch (p.v) {
    case 'sleeve': return `<span class="sleeve ${size(phrase, 30, 50)}" data-fx="pull" style="--t:${c}">${record(t)}<span class="cover">${s}<small>${esc(t.artist)}</small></span></span>`;
    case 'label': return `<span class="label" data-fx="spin" style="--p:${paper(c)}"><span class="disc" style="--t:${c};transform:rotate(${g}deg)"></span><span class="paper"><b class="${size(t.title, 12, 26, 42)}">${esc(t.title)}</b><i></i><span>${esc(t.artist)}</span></span></span>${s}`;
    case 'groove': return `<span class="grv" data-fx="seek"><canvas data-w="${seed(t)}" data-f="${f}" data-c="${soft(c)}"></canvas><i class="num" style="left:${clamp(f * 100, 7, 93)}%">${esc(at)}</i></span>${s}`;
    case 'disc': return ring('ring', f) + s; case 'clock': return ring('dial', dial(at), true) + s;
    case 'digits': return `<span class="digits num" data-fx="digits" data-at="${esc(at)}" style="--h:${soft(c)}">${esc(at)}</span>${s}`;
    case 'quiet': return `<span class="alone">${record(t, 'data-fx="spin"')}</span>`; default: return s;
  }
}
// One calm line. `lift` makes it swell under the finger. The path is kept while nothing but the position changes.
export function groove(c, n, f, color, lift = 0, tall = false) {
  const w = c.clientWidth, h = c.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return; if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
  const mid = tall ? h * .62 : h / 2, amp = (tall ? h * .27 : h * .2) * (1 + lift * .55), at = clamp(f, 0, 1) * w, y = p => { const e = p / w, k = clamp(Math.min(p / 46, (w - p) / 46), 0, 1); return mid + amp * k * k * (3 - 2 * k) * (.34 + .66 * (.5 + .5 * Math.sin(e * 8.5 + n))) * Math.sin(p * .165 + Math.sin(e * 6 + n) * 1.1); }, key = [w, h, n, lift.toFixed(2)].join();
  if (c._k !== key) { c._k = key; c._p = new Path2D(); for (let p = 0; p <= w; p += 3) c._p.lineTo(p, y(p)); } x.lineCap = x.lineJoin = 'round'; x.lineWidth = 1.6; x.strokeStyle = '#4b4647'; x.stroke(c._p);
  x.save(); x.beginPath(); x.rect(0, 0, at, h); x.clip(); const l = x.createLinearGradient(0, 0, Math.max(1, at), 0); l.addColorStop(0, `rgb(${color} / .3)`); l.addColorStop(1, `rgb(${color})`); x.strokeStyle = l; x.lineWidth = 2.4; x.stroke(c._p); x.restore();
  x.fillStyle = `rgb(${color} / .2)`; x.beginPath(); x.arc(at, y(at), 9 + lift * 6, 0, 7); x.fill(); x.fillStyle = '#f0ebe3'; x.beginPath(); x.arc(at, y(at), 4 + lift * 2, 0, 7); x.fill();
}
export const grooves = root => root.querySelectorAll('canvas[data-w]').forEach(c => groove(c, +c.dataset.w, +c.dataset.f, c.dataset.c, 0, true));
export const ang = (e, r) => Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI;
// A price in Telegram Stars inside a phrase with {}.
export const price = (text, n) => esc(text).replace('{}', `<span class="price">${+n}<i role="img" aria-label="Stars">${icon('star')}</i></span>`);
