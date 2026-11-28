// Shared plumbing for the Trail and Mystery islands — the parts footle.jsx
// carries inline. Events, the phone-only app link, a vibrate-only haptic, the
// toast line and the mount itself. Each island stays a few lines of wiring.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { marketingEvent } from '../lib/marketingEvent.js';
import { enableVisitorPush, visitorRemindState, visitorRemindEvent, lastVisitorPushReason } from '../lib/webpushVisitor.js';
import { PlatformStoreBadge, isAndroidUA, isIOSUA } from '../components/StoreBadge.jsx';

// Events go through the homepage's sink (literal project URL, the app's
// visitor id, the robot guard) — see src/islands/footle.jsx for why an env
// read here silently deleted the whole request on the first Footle deploy.
export const makeFunnel = (surface) => (event, meta) => marketingEvent(event, { surface, ...(meta || {}) });

export const isAndroid = isAndroidUA();
export const isIOS = isIOSUA();

// Vibrate where the browser allows it; the app's richer patterns need the
// native bridge. Cold guesses ('select') get the lightest tap.
export const haptic = (type) => {
  try {
    navigator.vibrate?.(type === 'hardCorrect' || type === 'correct' ? [20, 40, 20] : type === 'wrong' ? 60 : 10);
  } catch {}
};

// The app's post-game nudge under a result: the visitor's own store badge —
// the same badge the pages and the homepage draw — plus one line, phone-only
// (nothing on desktop, where there is no store). No counts: the binding rule.
export function makeGetAppCTA(funnel, where) {
  return function GetAppCTA() {
    return (
      <PlatformStoreBadge
        onClick={(store) => funnel('store-out', { store, where })}
        caption="Streaks, daily reminders and every quiz in one app"
      />
    );
  };
}

// Status line for share/copy feedback (the app has a toast host; these pages
// have one quiet line under the board).
export function toastHost(id) {
  window.addEventListener('biq:show-toast', (e) => {
    const t = document.getElementById(id);
    if (!t) return;
    t.textContent = String(e.detail || '');
    t.hidden = false;
    clearTimeout(t._h);
    t._h = setTimeout(() => { t.hidden = true; }, 2500);
  });
}

// Mounts the screen and answers the one question these pages did not have:
// does anyone FINISH the daily on the web.
// Host services for the return-loop panel on a static page: a visitor-keyed
// web-push reminder (webpushVisitor.js), links to the other daily pages as
// "still open today", the page's funnel as the tracker. `game` is filtered out by the panel.
const DAILY_PAGES = [
  { key: 'footle',  name: "Today's Footle",         href: '/football-wordle/' },
  { key: 'daily7',  name: "Today's Daily 7",        href: '/daily-football-quiz/' },
  { key: 'trail',   name: "Today's Transfer Trail", href: '/transfer-trail/' },
  { key: 'mystery', name: "Today's Mystery Player", href: '/mystery-player/' },
];
export function makeDailyDoneServices(funnel) {
  // THE REMINDER, FOR VISITORS (2026-09-09). Since the results panel shipped,
  // 22 of its 42 mounts were on these pages — every one signed out, every one
  // with no ask, because the whole push pipeline was keyed by user id. It is
  // keyed by visitor now (v2_5). `state` is a getter: the panel re-renders on
  // its own clock, so the pill flips to the hour after the tap without any
  // wiring back into the island.
  const remind = {
    get state() { return visitorRemindState(); },
    onRemind: async () => {
      funnel('web-remind-tap', { before: visitorRemindState() });
      const after = await enableVisitorPush();
      funnel(visitorRemindEvent(after), { reason: lastVisitorPushReason() });
    },
  };
  return { remind, streak: undefined, save: undefined, nextUp: DAILY_PAGES, track: (n, m) => funnel(n, m) };
}

export function mountDaily({ hostId, game, funnel, element }) {
  window.addEventListener('biq:daily-completed', (e) => {
    const d = e?.detail || {};
    if (d.game !== game) return;
    funnel(`${game}-web-finish`, { won: d.won === true, attempts: d.attempts || null });
  });
  const host = document.getElementById(hostId);
  if (!host) return;
  funnel(`${game}-web-view`, {});
  createRoot(host).render(<React.StrictMode>{element}</React.StrictMode>);
  // The page holds the game's space until it mounts (gen-seo-pages.mjs, the
  // #trail-today and #mystery-today min-heights) so nothing under it jumps.
  // Mounted, the game sets its own height; two frames on, the hold comes off.
  requestAnimationFrame(() => requestAnimationFrame(() => { try { host.style.minHeight = '0'; } catch { /* leave the hold */ } }));
}
