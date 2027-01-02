// The player on the lock screen and in notifications. Works where the browser allows it; the Telegram window on Android does not.
export function createLockScreen({toggle, step, seek}, session = globalThis.navigator?.mediaSession, Meta = globalThis.MediaMetadata) {
  const on = (k, f) => { try { session?.setActionHandler(k, f); } catch {} }; let key = '', playing = false, sent = {pos: -9, len: 0, at: 0};
  on('play', () => { if (!playing) toggle(); }); on('pause', () => { if (playing) toggle(); }); on('seekto', d => seek(d.seekTime));
  // The phone counts by itself, so only jumps are reported.
  const time = (s, force) => { const t = Date.now() / 1000; if (!force && s.len === sent.len && Math.abs(sent.pos + t - sent.at - s.pos) < 1.5) return; sent = {pos: s.pos, len: s.len, at: t}; try { if (s.len > 0) session?.setPositionState?.({duration: s.len, position: Math.min(s.pos, s.len), playbackRate: 1}); } catch {} };
  return {
    supported: !!session, time,
    draw(s, t, art) {
      if (!session) return; playing = s.playing; if (!s.loading) session.playbackState = s.playing ? 'playing' : 'paused';
      on('previoustrack', s.prev ? () => step(-1) : null); on('nexttrack', s.next ? () => step(1) : null);
      const k = `${s.id}|${t.title}|${t.artist}`; if (k !== key) { key = k; session.metadata = new Meta({title: t.title, artist: t.artist, album: 'ON:repeat', artwork: art(t)}); } time(s, true);
    },
  };
}
