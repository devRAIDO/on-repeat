// The only place that knows about Telegram. Outside Telegram everything still works.
export function createTelegram(tg = globalThis.Telegram?.WebApp) {
  const inside = !!tg?.initData, stack = [], last = () => stack.at(-1)?.();
  const show = () => { if (inside) { const b = tg.BackButton; stack.length ? b?.show() : b?.hide(); } else if (stack.length && !history.state?.on) history.pushState({on: 1}, ''); };
  if (inside) tg.BackButton?.onClick(last); else globalThis.addEventListener?.('popstate', () => { last(); show(); });
  return {
    inside, start: tg?.initDataUnsafe?.start_param || '',
    cloud: inside && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null,
    ready() { try { tg?.ready(); tg?.expand(); tg?.disableVerticalSwipes?.(); tg?.setHeaderColor?.('#0d0d0f'); tg?.setBackgroundColor?.('#0d0d0f'); } catch {} },
    tick() { try { tg?.HapticFeedback?.selectionChanged(); } catch {} },
    open(url) { if (!inside) return false; /^https:\/\/t\.me\//.test(url) ? tg.openTelegramLink(url) : tg.openLink(url); return true; },
    // An icon on the home screen that opens this app inside Telegram.
    canIcon: inside && !!tg.isVersionAtLeast?.('8.0') && !!tg.addToHomeScreen, icon() { try { tg.addToHomeScreen(); } catch {} },
    chrome(url) { tg.openLink(url, {try_browser: 'chrome'}); },
    // The system back button closes the newest open thing. Returns a function that forgets it.
    back(f) { stack.push(f); show(); return () => { const i = stack.lastIndexOf(f); if (i >= 0) stack.splice(i, 1); show(); }; },
  };
}
