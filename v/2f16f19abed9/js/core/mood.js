// Six moods on a circle: dark on the left, light on the right, energy above, calm below. Pure functions.
export const MOODS = [
  {id: 'joy', g: 30, rgb: [222, 164, 66]}, {id: 'drive', g: 90, rgb: [214, 104, 62]}, {id: 'calm', g: 150, rgb: [86, 164, 150]},
  {id: 'sad', g: 210, rgb: [104, 128, 166]}, {id: 'night', g: 270, rgb: [106, 92, 196]}, {id: 'heavy', g: 330, rgb: [190, 52, 54]}];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const gap = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
export const near = g => MOODS.reduce((a, m) => Math.abs(gap(m.g, g)) < Math.abs(gap(a.g, g)) ? m : a);
// The place of a track: its own angle, or the mood tag, or night.
export const angle = t => Number.isFinite(t?.g) ? t.g : MOODS.find(m => t?.tags?.includes(m.id))?.g ?? 270;
// Colours are 'r g b', ready for rgb() in styles.
export function tint(g) { const k = ((g - 30) % 360 + 360) % 360 / 60, i = Math.floor(k), a = MOODS[i % 6].rgb, b = MOODS[(i + 1) % 6].rgb; return a.map((v, n) => Math.round(v + (b[n] - v) * (k - i))).join(' '); }
const mix = (c, k, add) => c.split(' ').map(v => Math.min(255, Math.floor(v * k + add))).join(' ');
export const soft = c => mix(c, .55, 118), paper = c => mix(c, .35, 158);
export const around = (list, g) => [...list].sort((a, b) => Math.abs(gap(angle(a), g)) - Math.abs(gap(angle(b), g)));
export const hourMood = h => h < 5 || h >= 22 ? 270 : h < 9 ? 150 : h < 13 ? 30 : h < 18 ? 90 : 210;
