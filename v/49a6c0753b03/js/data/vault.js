// Full songs are for members of quality:REPEAT. The site holds them encrypted; the bot gives members a pass for the month.
// The same rules as in onrepeat/vault.py. Without a valid pass nothing here opens, and the app plays YouTube.
export function createVault({cloud, subtle = globalThis.crypto?.subtle} = {}) {
  const KEY = 'k_pass', text = new TextEncoder(), good = s => /^[\w-]{43}$/.test(s || ''), bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const mac = async (key, s) => new Uint8Array(await subtle.sign('HMAC', await subtle.importKey('raw', key, {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']), text.encode(s)));
  const path = x => /^audio\/[\w.-]+$/.test(x?.audio || '') && good(x.lock) ? x.audio : ''; let pass = '', given = '', on = false;
  const fits = async (p, sign) => { const a = await mac(bytes(p), 'check'); return bytes(sign).every((b, i) => b === a[i]); };
  return {
    path, get on() { return on; }, get late() { return !!pass && !on; }, // late: had access, the month is over
    // `gift`: a pass that came with the button of the bot. It is kept only once it proves right, so a made-up link cannot push out a good one.
    async load(gift) { if (good(gift)) given = gift; const s = (await cloud?.all())?.[KEY]; if (good(s)) pass = s; },
    // `sign` comes with the list of songs and tells whether the pass is still the right one.
    async match(sign) { try {
      if (!good(sign) || !subtle) on = false; else if (given && await fits(given, sign)) { pass = given; given = ''; on = true; await cloud?.set(KEY, pass).catch(() => {}); } else on = !!pass && await fits(pass, sign);
    } catch { on = false; } return on; },
    async open(blob, x) {
      const wrap = await mac(bytes(pass), path(x)), raw = bytes(x.lock).map((b, i) => b ^ wrap[i]), key = await subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']), body = await blob.arrayBuffer();
      return new Blob([await subtle.decrypt({name: 'AES-GCM', iv: new Uint8Array(body, 0, 12)}, key, new Uint8Array(body, 12))], {type: /\.mp3\b/.test(x.audio) ? 'audio/mpeg' : /\.wav\b/.test(x.audio) ? 'audio/wav' : /\.(ogg|opus)\b/.test(x.audio) ? 'audio/ogg' : /\.flac\b/.test(x.audio) ? 'audio/flac' : 'audio/mp4'});
    },
  };
}
