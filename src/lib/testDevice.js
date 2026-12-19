// A phone or simulator that a test suite drives is not a player.
//
// WHY (4 Dec 2026). Every "robots must not vote" gate (funnel.js,
// dailyResults.js, challengeReplies.js) says "native builds have neither
// signal, so real app traffic is untouched": navigator.webdriver is never set
// inside the Capacitor WebView, and the native origin is localhost by design,
// so the gates answer "real" for every app run. That was true while nobody
// drove the apps by script. The Maestro suite in tests/maestro does: it plays
// every daily to its finish on the iOS simulator and the Android emulator for
// each store build, and without a mark each run would write Daily results,
// Ballpark crowd guesses and funnel events into PRODUCTION (there is no
// staging project), the same corruption the Playwright suite caused on
// 21 Aug 2026 (767 fake rows against 13-17 real players a day).
//
// THE MARK. The suite opens app.balliq://test-device right after clearing the
// app's data, which cold-starts the app with that link. The link stores a
// flag in this app's own storage; each gate reads it before anything else.
// Clearing the app's data (or reinstalling) removes it. A player who typed the
// link by hand would only stop counting in our own numbers: nothing they see
// or keep changes, apart from the word "test device" next to the version in
// Settings, which is how the suite proves the mark took.
//
// The scheme is the app's own (Info.plist CFBundleURLSchemes, the Android
// intent filter). app.balliq://auth/* belongs to AuthProvider; this path does
// not collide with it.
//
// No imports on purpose: dailyResults.js and challengeReplies.js also run in
// the static web islands (/football-wordle/ and the rest), which must not
// bundle Capacitor. The native bridge puts window.Capacitor there itself.

const KEY = 'biq_test_device';
const LINK = /^app\.balliq:\/\/test-device\/?$/i;

// A QA BUILD (19 Dec 2026) is a test device from its first launch, with no link
// to remember: VITE_QA_BUILD=1 at build time. It is for the simulator design
// and usability audits (ChatGPT/Codex on the new Mac), so a forgotten
// app.balliq://test-device cannot put a walkthrough into production numbers.
// Vite writes the flag in at build time, so a normal build carries neither the
// flag nor the marker below. ~/ball-iq-release/store/asc-store.mjs refuses to
// submit any archive whose bundle contains the marker.
export function isQaBuild() {
  try { return import.meta.env.VITE_QA_BUILD === '1'; } catch { return false; }
}
// Written as one expression so Vite folds it away: a normal bundle carries no marker.
export const QA_BUILD_MARKER = import.meta.env.VITE_QA_BUILD === '1' ? 'BIQ_QA_BUILD_NEVER_SUBMIT' : '';

export function isTestDevice() {
  if (isQaBuild()) return true;
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function markIfTestLink(url) {
  if (!url || !LINK.test(String(url).trim())) return false;
  try { localStorage.setItem(KEY, '1'); } catch { return false; }
  return true;
}

// Called once from main.jsx on native. Listens for the link both ways it can
// arrive: as the launch URL (a cold start, which is how the suite opens it)
// and as appUrlOpen (the app already running).
export function watchTestDeviceLink() {
  try {
    const C = typeof window !== 'undefined' ? window.Capacitor : null;
    if (!C?.isNativePlatform?.()) return;
    // The native bridge's own proxy: registerPlugin('App') here would make the
    // real @capacitor/app import in App.jsx warn that it is registered twice.
    const App = C.Plugins?.App;
    if (!App) return;
    App.getLaunchUrl?.().then((r) => markIfTestLink(r?.url)).catch(() => {});
    App.addListener?.('appUrlOpen', (e) => markIfTestLink(e?.url));
  } catch { /* no plugin: nothing to mark */ }
}
