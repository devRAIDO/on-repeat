// Engine for YouTube, with the official player. The video stays visible and stops when the app is not on screen: YouTube's rules.
// `where()` gives the box for the next video: inside a post, or in the player at the bottom.
// `frames`: the page may open the video on the whole screen with YouTube's own button. Where it may not, the button is not shown.
export function createYouTube(where, frames = true) {
  let api, yt, box = null, want = null, clock;
  const script = () => api ||= new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { api = null; s.remove(); no(new Error('YouTube is not reachable')); }; document.head.append(s);
  });
  const drop = () => { clearInterval(clock); try { yt?.destroy?.(); } catch {} yt = null; box?.replaceChildren(); box = null; };
  const e = {
    on() {}, warm() { script().catch(() => {}); }, // the player of YouTube is ready before the first tap
    async load(id, at = 0) {
      want = {id, at}; await script(); if (want?.id !== id) return; const host = where(); if (host !== box) drop();
      if (yt?.loadVideoById) return yt.loadVideoById(id, at); if (yt) return; // still starting: onReady takes the latest wish
      box = host; const spot = document.createElement('div'); host.replaceChildren(spot); let me; const mine = () => me === yt;
      me = yt = new YT.Player(spot, {videoId: id, playerVars: {autoplay: 1, playsinline: 1, rel: 0, fs: frames ? 1 : 0, start: Math.floor(at)}, events: {
        onReady() { if (!mine()) return; if (!want) yt.stopVideo(); else if (want.id !== id) yt.loadVideoById(want.id, want.at); },
        onStateChange({data}) { if (!mine()) return; clearInterval(clock); if (data === 1) clock = setInterval(() => { if (want) e.on('time', {pos: yt.getCurrentTime?.() || 0, len: yt.getDuration?.() || 0}); }, 1000); if (want) e.on({0: 'end', 1: 'play', 2: 'pause'}[data] || ''); },
        onError() { if (mine() && want) e.on('error', 'The owner allows this video only on YouTube'); }}});
    },
    play() { yt?.playVideo?.(); }, pause() { yt?.pauseVideo?.(); }, stop() { want = null; drop(); }, seek(s) { yt?.seekTo?.(s, true); }, volume(v) { yt?.setVolume?.(v * 100); },
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && want) e.pause(); });
  return e;
}
