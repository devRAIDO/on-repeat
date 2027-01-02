// The feed. Every look answers to touch in its own way: pull, spin, scrub, turn. Studio uses the same hands to set the moment.
import {clamp, gap, hourMood, near, tint} from '../core/mood.js';
import {ang, art, calm, clock, dial, esc, groove, length, record, ringIn, secs} from '../core/draw.js';
export const words = (p, w) => p.v === 'quiet' || !w.say(p) ? '' : `<span class="say">${esc(w.say(p))}</span>`;
const other = (p, w) => p.v === 'quiet' || !w.other(p) ? '' : `<p class="other">${esc(w.other(p))}</p>`;
export function postHtml(p, {track, row, w}) {
  const t = track(p.id), s = words(p, w), u = p.v === 'discs' && track(p.pair); if (u) return `<article class="post" data-post="${esc(p.id)}">${s}${other(p, w)}<div class="pair">${[t, u].map(x => `<button class="half" type="button" data-a="play" data-i="${esc(x.id)}">${record(x, 'data-fx="spin"')}<b>${esc(x.title)}</b><span class="dim">${esc(x.artist)}</span></button>`).join('')}</div></article>`;
  const from = ['groove', 'disc', 'digits'].includes(p.v) ? ` data-from="${esc(p.at)}"` : ''; return `<article class="post" data-post="${esc(p.id)}"><button class="tapb" type="button" data-a="play" data-i="${esc(t.id)}"${from} aria-label="${esc(t.title)}, ${esc(t.artist)}">${art(p.v === 'discs' ? {...p, v: 'sleeve'} : p, t, s, w.say(p))}</button>${other(p, w)}${row(t)}</article>`;
}
// The strip was moved by a finger: shows the author's moment again.
export function rewind(b, t) { const el = b.querySelector('.grv'); if (!el) return; const at = b.dataset.from, f = clamp(secs(at) / length(t), 0, 1), c = el.querySelector('canvas'), i = el.querySelector('i'); c.dataset.f = f; i.textContent = at; i.style.left = clamp(f * 100, 7, 93) + '%'; groove(c, +c.dataset.w, f, c.dataset.c, 0, true); }
// `act.edit()` is the draft in Studio, null in the app.
export function createHands({touch, track, act}) {
  let fx = null; const SET = ['seek', 'dial', 'ring', 'digits'];
  touch.on('pointerdown', e => {
    let el = e.target.closest('[data-fx]'), k = el?.dataset.fx; const d = act.edit(); if (d) { if (!SET.includes(k)) { el = e.target.closest('#card'); k = 'card'; } } else if (k === 'ring') k = 'spin'; else if (k === 'digits') return; if (!el || e.target.closest('.swap')) return;
    const r = el.getBoundingClientRect(); fx = {el, k, x: e.clientX, y: e.clientY, r, a: ang(e, r), rot: 0, v: 0, id: e.pointerId};
  });
  touch.on('pointermove', e => {
    const f = fx; if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y, d = act.edit();
    if (!f.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { fx = null; return; } if (Math.abs(dx) < 8) return; f.on = true; touch.grab(f.el, f.id); f.el.closest('.post')?.classList.remove('hey'); f.el.classList.add('held'); f.s = secs(f.el.dataset.at); if (f.k === 'dial') { const [h, m] = f.el.dataset.at.split(':'); f.s = +h * 60 + +m; } }
    touch.hush(); const a = ang(e, f.r), da = gap(a, f.a), t = d || track(f.el.closest('[data-i]')?.dataset.i), len = t ? length(t) : 210, svg = f.el.querySelector(':scope>svg'); f.a = a;
    if (f.k === 'card') f.el.style.transform = `translateX(${dx * .7}px) rotate(${dx * .012}deg)`;
    else if (f.k === 'pull') f.el.style.setProperty('--x', clamp(-44 + dx, -60, 10) + 'px');
    else if (f.k === 'spin') { f.rot += da; f.v = f.v * .6 + da * .4; f.el.style.transform = `rotate(${f.rot}deg)`; }
    else if (f.k === 'seek') { f.f = clamp((e.clientX - f.r.left) / f.r.width, 0, .995); const c = f.el.querySelector('canvas'), i = f.el.querySelector('i'); c.dataset.f = f.f; groove(c, +c.dataset.w, f.f, c.dataset.c, .5, true); i.style.left = clamp(f.f * 100, 7, 93) + '%'; i.textContent = clock(f.f * len); if (d) d.at = i.textContent; }
    else if (f.k === 'ring' || f.k === 'digits') { f.s = clamp(f.s + (f.k === 'ring' ? da / 360 * len : (e.clientX - (f.px ?? f.x)) * .25), 0, len - 1); f.px = e.clientX; d.at = f.el.dataset.at = clock(f.s); svg ? svg.innerHTML = ringIn(t, f.s / len, d.at) : f.el.textContent = d.at; }
    else if (f.k === 'dial') {
      f.s = (f.s + da * 2 + 1440) % 1440; const m = Math.round(f.s / 10) * 10 % 1440, at = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; if (at === f.el.dataset.at) return; f.el.dataset.at = at; svg.innerHTML = ringIn(t, dial(at), at, true); if (d) { d.at = at; return; }
      const M = hourMood(m / 60); if (M !== f.M) { f.M = M; touch.tick(); f.el.querySelector('.disc').style.setProperty('--t', tint(M)); }
    }
  });
  touch.on('pointerup pointercancel', e => {
    const f = fx; fx = null; if (!f?.on) return; touch.free(); f.el.classList.remove('held'); const up = e.type === 'pointerup', dx = e.clientX - f.x, b = f.el.closest('[data-i]'), d = act.edit();
    if (f.k === 'card') { f.el.style.transform = ''; if (up && Math.abs(dx) > 60) return act.turn(-Math.sign(dx)); if (!calm) f.el.animate([{transform: `translateX(${dx * .7}px)`}, {}], {duration: 220, easing: 'ease-out'}); }
    else if (f.k === 'pull') { f.el.style.removeProperty('--x'); const on = act.playing(b.dataset.i); if (up && (dx > 26 && !on || dx < -26 && on)) act.play(b.dataset.i, b); }
    else if (f.k === 'spin') { let v = clamp(f.v, -28, 28), r = f.rot; const go = () => { v *= .965; r += v; if (calm || Math.abs(v) < 1.2) { f.el.style.transform = ''; f.el.animate([{transform: `rotate(${r}deg)`}, {transform: `rotate(${Math.round(r / 360) * 360}deg)`}], {duration: calm ? 1 : 700, easing: 'cubic-bezier(.2,.7,.3,1)'}); return; } f.el.style.transform = `rotate(${r}deg)`; requestAnimationFrame(go); }; go(); }
    else if (f.k === 'seek') { const c = f.el.querySelector('canvas'); groove(c, +c.dataset.w, f.f, c.dataset.c, 0, true); if (!d && up) act.playAt(b.dataset.i, secs(f.el.querySelector('i').textContent)); }
    else if (f.k === 'dial' && !d) act.hour(b, hourMood(parseInt(f.el.dataset.at, 10)));
    if (d) act.edited();
  });
}
// Each post moves a little once, when it is first seen: it can be touched.
export function createPeek(root) { let io; return () => { io?.disconnect(); if (calm || !globalThis.IntersectionObserver) return; io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('hey'); io.unobserve(e.target); } }), {root, threshold: .6}); root.querySelectorAll('.post').forEach(p => io.observe(p)); }; }
