// Titles and links. Pure functions.
export function split(s) {
  const clean = s.replace(/\s*[([][^()[\]]*\b(official|video|audio|lyrics?|visuali[sz]er|hd|4k|mv)\b[^()[\]]*[)\]]/gi, '').trim();
  const m = clean.match(/^(.+?)\s+[-–—]\s+(.+)$/); return m ? [m[1].trim(), m[2].trim()] : ['', clean];
}
export function youtubeId(u) {
  try {
    const x = new URL(u), h = x.hostname.replace(/^(www|m|music)\./, '');
    const id = h === 'youtu.be' ? x.pathname.slice(1) : h === 'youtube.com' ? x.searchParams.get('v') || (x.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/) || [])[1] : '';
    return /^[\w-]{11}$/.test(id || '') ? id : '';
  } catch { return ''; }
}
export const web = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
