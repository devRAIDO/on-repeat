// The only place that knows about Telegram. Outside Telegram everything still works.
export function createTelegram(tg = globalThis.Telegram?.WebApp) {
  const inside = !!tg?.initData, here = inside || !!tg?.platform && tg.platform !== 'unknown', stack = [], last = () => stack.at(-1)?.(), dark = '#0e0d0e';
  const show = () => { if (here) { const b = tg.BackButton; stack.length ? b?.show() : b?.hide(); } else if (stack.length && !history.state?.on) history.pushState({on: 1}, ''); };
  if (here) tg.BackButton?.onClick(last); else globalThis.addEventListener?.('popstate', () => { last(); show(); });
  return {
    inside, here, start: tg?.initDataUnsafe?.start_param || '', lang: tg?.initDataUnsafe?.user?.language_code || globalThis.navigator?.language || 'en',
    cloud: inside && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null,
    ready() { try { tg?.ready(); tg?.expand(); tg?.disableVerticalSwipes?.(); tg?.setHeaderColor?.(dark); tg?.setBackgroundColor?.(dark); tg?.setBottomBarColor?.(dark); } catch {} },
    awake(f) { try { tg?.onEvent?.('activated', f); } catch {} }, // the app is on the screen again
    tick() { try { here ? tg.HapticFeedback?.selectionChanged() : globalThis.navigator?.userActivation?.hasBeenActive && navigator.vibrate?.(8); } catch {} },
    open(url) { if (!here) return false; /^https:\/\/t\.me\//.test(url) ? tg.openTelegramLink(url) : tg.openLink(url); return true; },
    // Telegram's own payment window over the app. `done` gets: paid, cancelled, failed, pending.
    pay(url, done) { if (!here || !tg.openInvoice || !tg.isVersionAtLeast?.('6.1')) return false; try { tg.openInvoice(url, done); return true; } catch { return false; } },
    // The whole phone screen, where Telegram can do it. Returns the way back, and does nothing if it was so already.
    whole() { try { if (!here || !tg.isVersionAtLeast?.('8.0') || tg.isFullscreen || !tg.requestFullscreen) return () => {}; tg.requestFullscreen(); return () => { try { tg.exitFullscreen(); } catch {} }; } catch { return () => {}; } },
    // A tablet shows the app as a small window. There it asks for the whole screen, and `changed` tells when to leave room for Telegram's own buttons.
    roomy(changed, screen = globalThis.screen) { try { if (!here || !/^(ios|android)/.test(tg.platform) || Math.min(screen.width, screen.height) < 700 || !tg.isVersionAtLeast?.('8.0') || !tg.requestFullscreen) return; tg.onEvent?.('fullscreenChanged', () => changed(!!tg.isFullscreen)); tg.isFullscreen ? changed(true) : tg.requestFullscreen(); } catch {} },
    // Studio only: gives the post to the bot and closes. Works when opened with the keyboard button of the bot.
    canSend: here && !inside && typeof tg?.sendData === 'function', send(data) { tg.sendData(data); }, close() { if (!here) return false; tg.close(); return true; },
    // The system back button closes the newest open thing. Returns a function that forgets it.
    back(f) { stack.push(f); show(); return () => { const i = stack.lastIndexOf(f); if (i >= 0) stack.splice(i, 1); show(); }; },
  };
}
