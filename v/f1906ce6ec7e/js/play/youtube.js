// Engine for YouTube, with the official player. The video stays visible and stops when the app is not on screen: YouTube's rules.
// `where()` gives the box for the next video: inside a post, or in the player at the bottom.
// In the big player only the picture: while the song itself is on, touches stay with us (`clean`), or YouTube lays its title and links over it.
// On the whole screen it is the usual YouTube with its own strip. Its button for the whole screen is off: that is ours.
// An ad gets its touches, or it could not be skipped.
export function createYouTube(where) {
  let api, yt, box = null, want = null, clock;
  const script = () => api ||= new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { api = null; s.remove(); no(new Error('YouTube is not reachable')); }; document.head.append(s);
  });
  const drop = () => { clearInterval(clock); box?.classList.remove('clean'); try { yt?.destroy?.(); } catch {} yt = null; box?.replaceChildren(); box = null; };
  const e = {
    on() {}, warm() { script().catch(() => {}); }, // the player of YouTube is ready before the first tap
    async load(id, at = 0) {
      want = {id, at}; await script(); if (want?.id !== id) return; const host = where(); if (host !== box) drop();
      if (yt?.loadVideoById) return yt.loadVideoById(id, at); if (yt) return; // still starting: onReady takes the latest wish
      box = host; const spot = document.createElement('div'); host.replaceChildren(spot); let me; const mine = () => me === yt;
      me = yt = new YT.Player(spot, {videoId: id, playerVars: {autoplay: 1, playsinline: 1, rel: 0, controls: 1, fs: 0, iv_load_policy: 3, start: Math.floor(at)}, events: {
        onReady() { if (!mine()) return; if (!want) yt.stopVideo(); else if (want.id !== id) yt.loadVideoById(want.id, want.at); },
        onStateChange({data}) { if (!mine()) return; if (data === 1) host.classList.add('clean'); else if (data < 0 || data === 5) host.classList.remove('clean'); clearInterval(clock); if (data > 0 && data < 4) { let was = -1; clock = setInterval(() => { const pos = yt?.getCurrentTime?.() || 0; if (want && pos !== was) e.on('time', {pos: was = pos, len: yt.getDuration?.() || 0}); }, 500); } // YouTube's strip can move a paused or a loading video too
          if (want) e.on({0: 'end', 1: 'play', 2: 'pause'}[data] || ''); },
        onError() { if (mine() && want) e.on('error', 'The owner allows this video only on YouTube'); }}});
    },
    play() { yt?.playVideo?.(); }, pause() { yt?.pauseVideo?.(); }, stop() { want = null; drop(); }, seek(s) { yt?.seekTo?.(s, true); }, volume(v) { yt?.setVolume?.(v * 100); },
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && want) e.pause(); });
  return e;
}
