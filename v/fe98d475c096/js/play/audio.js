// Engine for audio files.
// Android may lose the sound after quick jumps: the seconds go on, or stand, and nothing is heard. So jumps go one at a time,
// and a watch looks whether the song really moves and is being decoded. If not, the same file starts again from the same place.
export function createAudio(audio = new Audio(), every = (f, ms) => setInterval(f, ms)) {
  const BAD = 'This file could not be played', STILL = 5, MUTE = 8, TRIES = 3; // half-second looks
  let want = null, place = 0, ready = false, tries = 0, still = 0, mute = 0, good = 0, was = -1, fed = -1;
  const calm = () => { still = mute = good = 0; was = fed = -1; }, here = () => want ?? audio.currentTime;
  async function start(url, at) {
    want = null; ready = false; place = at; calm(); audio.src = url; if (at) audio.currentTime = at;
    try { await audio.play(); } catch (x) { if (x.name === 'NotAllowedError') e.on('pause'); else if (x.name !== 'AbortError') throw new Error(BAD); }
  }
  function revive() { if (++tries > TRIES) { audio.pause(); return e.on('error', BAD); } start(audio.src, place).catch(x => e.on('error', x.message)); }
  const e = {
    on() {}, load(url, at = 0) { audio.volume = 1; tries = 0; return start(url, at); },
    play: () => audio.play().catch(() => {}), pause: () => audio.pause(), stop() { want = null; ready = false; audio.pause(); audio.removeAttribute('src'); }, volume(v) { audio.volume = v; },
    seek(s) { place = s; calm(); if (audio.seeking) want = s; else audio.currentTime = s; }, // while one jump runs, only the last wish is kept
  };
  const look = () => {
    if (!ready || audio.paused || audio.ended) return calm();
    const pos = audio.currentTime, bytes = audio.webkitAudioDecodedByteCount, near = audio.duration - pos < 10; // the end of a song is decoded ahead
    still = pos === was || audio.seeking ? still + 1 : 0; mute = bytes > 0 && bytes === fed && !near ? mute + 1 : 0; was = pos; fed = bytes;
    if (still >= STILL || mute >= MUTE) return revive();
    if (!still && !mute && ++good > 20) tries = 0;
  };
  every(look, 500);
  audio.addEventListener('loadedmetadata', () => { ready = true; }); audio.addEventListener('error', () => { if (ready) revive(); });
  audio.addEventListener('seeked', () => { if (want === null) return; const s = want; want = null; audio.currentTime = s; });
  audio.addEventListener('play', () => e.on('play')); audio.addEventListener('pause', () => { if (!audio.ended) e.on('pause'); }); audio.addEventListener('ended', () => e.on('end'));
  audio.addEventListener('timeupdate', () => { if (!ready) return; place = here(); e.on('time', {pos: place, len: audio.duration || 0}); });
  return e;
}
