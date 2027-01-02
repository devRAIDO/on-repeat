// The mood record. Swiped sideways it stops on one of six moods; while songs scroll it folds into a header and keeps working.
import {MOODS, clamp, gap, near, tint} from '../core/mood.js';
import {calm, esc, icon} from '../core/draw.js';
const LOW = 124;
export function createFeel({main, touch, words, get, set, changed}) {
  const $ = q => main.querySelector(q); let geo = {D: 1, P: 1, W: 1}, tone = '', raf, d = null, held = false, snap, last = 0, down = true;
  const face = () => {
    const g = get(), disc = $('#disc'); if (!disc) return; const c = tint(Math.round(g / 5) * 5), m = near(g); if (c !== tone || !disc.style.transform) { tone = c; $('#top').style.setProperty('--t', c); } disc.style.transform = `rotate(${g}deg)`;
    main.querySelectorAll('.words button').forEach((b, i) => { const k = gap(MOODS[i].g, g) / 60, a = Math.abs(k); b.style.transform = `translateX(${k * 118}px) scale(${Math.max(.66, 1 - a * .34)})`; b.style.opacity = Math.max(0, 1 - a * .6); b.style.visibility = a > 1.55 ? 'hidden' : 'visible'; b.setAttribute('aria-pressed', MOODS[i] === m); });
  };
  const fold = () => {
    const top = $('#top'); if (!top) return; const {P, W, D} = geo, q = clamp(main.scrollTop, 0, D), p = q / D; top.style.clipPath = `inset(0 0 ${q}px 0)`; $('.plate').style.transform = `translate(${p * (20 - (W - P) / 2)}px,${-p * 2}px) scale(${1 - p * (1 - 60 / P)})`; $('.hub').style.transform = p > .02 ? `scale(${1 + p * 1.1})` : '';
    $('.words').style.transform = `translate(${p * (W < 350 ? 54 : 40)}px,${-p * (P + 10)}px)`; $('#find').style.transform = `translateY(${-q}px)`;
  };
  const size = () => { const top = $('#top'); if (!top) return; geo = {P: $('.plate').offsetWidth, W: top.offsetWidth, D: Math.max(1, top.offsetHeight - LOW)}; $('#list').style.minHeight = main.clientHeight - LOW - 24 + 'px'; fold(); };
  const settle = () => { main.scrollTop = Math.min(main.scrollTop, geo.D); face(); changed(); };
  function spin(to) { cancelAnimationFrame(raf); const a = get(), way = gap(to, a), t0 = performance.now(); let was = near(a); const f = n => { const k = calm ? 1 : clamp((n - t0) / 300, 0, 1); set(k === 1 ? to : (a + way * (1 - (1 - k) ** 3) + 360) % 360); const m = near(get()); if (m !== was) { was = m; touch.tick(); } face(); k < 1 ? raf = requestAnimationFrame(f) : settle(); }; raf = requestAnimationFrame(f); }
  touch.on('pointerdown', e => { if (!e.target.closest('#deck')) return; cancelAnimationFrame(raf); d = {x: e.clientX, g: get(), pts: [[e.timeStamp, e.clientX]], m: near(get()), id: e.pointerId}; });
  touch.on('pointermove', e => { if (!d) return; const dx = e.clientX - d.x; if (!d.on) { if (Math.abs(dx) < 8) return; d.on = true; touch.grab($('#deck'), d.id); } touch.hush(); d.pts.push([e.timeStamp, e.clientX]); if (d.pts.length > 5) d.pts.shift(); set((d.g - dx * .5 + 720) % 360); const m = near(get()); if (m !== d.m) { d.m = m; touch.tick(); } face(); });
  touch.on('pointerup pointercancel', () => { const s = d; d = null; if (!s) return; if (!s.on) { const g = near(get()).g; if (Math.abs(gap(g, get())) > 1) spin(g); return; } touch.free(); const a = s.pts[0], b = s.pts.at(-1), v = (b[1] - a[1]) / Math.max(16, b[0] - a[0]); let g = near((get() - clamp(Math.abs(v) > 1.8 ? v * 28 : 0, -70, 70) + 360) % 360).g; if (g === near(s.g).g && Math.abs(b[1] - s.x) > 28) g = (g - Math.sign(b[1] - s.x) * 60 + 360) % 360; spin(g); });
  const rest = () => { clearTimeout(snap); snap = setTimeout(() => { const y = main.scrollTop; if (held || !$('#top') || y < 1 || y >= geo.D - 1) return; main.scrollTo({top: down ? geo.D : 0, behavior: calm ? 'auto' : 'smooth'}); }, 130); };
  touch.on('touchstart', () => { held = true; }, {passive: true}); touch.on('touchend touchcancel', () => { held = false; rest(); }, {passive: true});
  main.addEventListener('scroll', () => { const y = main.scrollTop; if (Math.abs(y - last) > 1) { down = y > last; last = y; } fold(); rest(); }, {passive: true});
  return {
    html: query => `<div id="top"><div id="deck"><div class="plate" data-a="hub"><i class="disc" id="disc"></i><button class="hub" type="button" data-a="hub"></button></div><div class="words">${MOODS.map(m => `<button type="button" data-a="mood" data-i="${m.g}">${esc(words.t(m.id))}</button>`).join('')}</div></div><div id="find"><input id="q" class="bare" type="search" enterkeyhint="search" autocomplete="off" placeholder="${esc(words.t('search'))}" aria-label="${esc(words.t('search'))}" value="${esc(query)}"></div></div><div id="list"></div>`,
    spin, face, size, tuck: () => { if (main.scrollTop < geo.D) main.scrollTo({top: geo.D, behavior: calm ? 'auto' : 'smooth'}); },
    hub(playing) { const h = $('.hub'); if (h) { h.innerHTML = icon(playing ? 'pause' : 'play'); h.setAttribute('aria-label', words.t(playing ? 'pause' : 'play')); } },
  };
}
