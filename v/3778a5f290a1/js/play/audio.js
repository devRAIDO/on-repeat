// Engine for audio files.
export function createAudio(audio = new Audio()) {
  const e = {
    on() {}, async load(url, at = 0) { audio.volume = 1; audio.src = url; if (at) audio.currentTime = at; try { await audio.play(); } catch (x) { if (x.name === 'NotAllowedError') e.on('pause'); else if (x.name !== 'AbortError') throw new Error('This file could not be played'); } },
    play: () => audio.play().catch(() => {}), pause: () => audio.pause(), stop() { audio.pause(); audio.removeAttribute('src'); }, volume(v) { audio.volume = v; }, seek(s) { audio.currentTime = s; },
  };
  audio.addEventListener('play', () => e.on('play')); audio.addEventListener('pause', () => { if (!audio.ended) e.on('pause'); }); audio.addEventListener('ended', () => e.on('end'));
  audio.addEventListener('timeupdate', () => e.on('time', {pos: audio.currentTime, len: audio.duration || 0}));
  return e;
}
