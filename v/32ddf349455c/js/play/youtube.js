// Engine for YouTube, with the official player. The video stays visible and stops when the app is not on screen: YouTube's rules.
export function createYouTube(host) {
  let api, yt, want = null, clock;
  const script = () => api ||= new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { api = null; s.remove(); no(new Error('YouTube is not reachable')); }; document.head.append(s);
  });
  const e = {
    on() {},
    async load(id, at = 0) {
      want = {id, at}; await script(); if (want?.id !== id) return;
      if (yt?.loadVideoById) return yt.loadVideoById(id, at);
      if (yt) return; // still starting: onReady takes the latest wish
      const box = document.createElement('div'); host.replaceChildren(box);
      yt = new YT.Player(box, {videoId: id, playerVars: {autoplay: 1, playsinline: 1, rel: 0, start: at}, events: {
        onReady() { if (!want) yt.stopVideo(); else if (want.id !== id) yt.loadVideoById(want.id, want.at); },
        onStateChange({data}) { clearInterval(clock); if (data === 1) clock = setInterval(() => { if (want) e.on('time', {pos: yt.getCurrentTime?.() || 0, len: yt.getDuration?.() || 0}); }, 1000); if (want) e.on({0: 'end', 1: 'play', 2: 'pause'}[data] || ''); },
        onError() { if (want) e.on('error', 'The owner allows this video only on YouTube'); }}});
    },
    play() { yt?.playVideo?.(); }, pause() { yt?.pauseVideo?.(); }, stop() { want = null; try { yt?.stopVideo?.(); } catch {} }, seek(s) { yt?.seekTo?.(s, true); },
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && want) e.pause(); });
  return e;
}
