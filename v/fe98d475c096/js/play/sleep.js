// The sleep timer never cuts a song in half: when the time is up, the current track plays to its end and gets quieter.
const FADE = 10;
export function createSleep(now = Date.now) {
  let mode = 0, until = 0;
  return {
    set(m) { mode = m; until = typeof m === 'number' && m ? now() + m * 6e4 : 0; }, get mode() { return mode; },
    left: () => until ? Math.max(0, Math.ceil((until - now()) / 6e4)) : 0, last: () => mode === 'track' || (!!until && now() >= until),
    volume({pos, len}) { return this.last() && len > FADE && len - pos < FADE ? Math.max(0, (len - pos) / FADE) : 1; },
  };
}
