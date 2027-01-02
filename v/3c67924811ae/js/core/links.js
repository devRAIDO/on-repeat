// The link of a song is always YouTube: it plays in full inside the app for everyone. Spotify gives a stranger only 30 seconds.
// The bot checks the same once more (`tube` in onrepeat/post.py).
import {youtubeId} from './titles.js';
export const has = o => !!youtubeId(o.youtube || '');
export const shown = o => o.raw ?? (o.youtube || '');
export const wrong = o => !!o.raw?.trim() && !youtubeId(o.raw.trim());
// What is in the field is what the song gets.
export const typed = raw => ({raw, youtube: youtubeId(raw.trim()) ? raw.trim() : ''});
