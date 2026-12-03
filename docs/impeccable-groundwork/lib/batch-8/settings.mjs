// Batch 8 (a refresh of batch 5 on main), Settings: the states (src/screens/SettingsScreen.jsx and the three
// overlays it opens: Help and FAQ, Known issues, Privacy Policy).
// See batch-8-settings.md for what each state is and why.
//
// Nothing here reaches a real server. Supabase answers come from the harness
// (empty lists, signed out) or from the `supabase` map and page routes below.
// Signed-in states use a made-up session written to localStorage before the
// app boots (the recipe from lib/batch-4/sign-in.mjs); its token is never sent
// anywhere real, because every supabase.co request is answered in the page.
// Sign out and Delete account stop at their confirm sheets, except two states
// that press "Delete Forever" against a mocked RPC: one held for ever
// ("Deleting..."), one answered with an error (the failure toast).
//
// No daily puzzle is shown on these screens, so the spoiler rule does not bite;
// the clock is still moved back like every other batch.

import { fakeStandalone } from '../batch-4/onboarding.mjs';
import { SKIP } from '../harness.mjs';

const D = 5;
const AUTH = 'https://blcisypmngimqkwxrrdm.supabase.co/auth/v1/';
const REST = 'https://blcisypmngimqkwxrrdm.supabase.co/rest/v1/';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
};
const UID = '00000000-0000-4000-8000-000000000001';

const SEL = {
  screen: '.settings-screen',
  header: '.settings-screen .page-hdr',
  back: '.settings-screen .back-btn',
  title: '.settings-screen .page-title',
  sections: '.settings-screen .settings-section-title',
  cards: '.settings-screen .settings-card',
  rows: '.settings-screen .settings-row',
  toggles: '.settings-screen .toggle',
  about: '.about-card-card',
  sheet: '[role="dialog"]',
  toast: '.toast',
  install: '.install-card',
  // Batch 8: the text block of each row, to measure its gap to the toggle.
  rowText: '.settings-screen .settings-row .sr-left',
};

// ── Session ────────────────────────────────────────────────────────────────
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
function fakeJwt(anon = false) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: UID, aud: 'authenticated', role: 'authenticated', email: anon ? '' : 'test.player@example.com', is_anonymous: anon, exp: now + 86400 * 30, iat: now, session_id: 'test' })}.test-signature`;
}
const fakeUser = ({ email = 'test.player@example.com', anon = false } = {}) => ({
  id: UID, aud: 'authenticated', role: 'authenticated', email: anon ? '' : email,
  is_anonymous: anon, identities: anon ? [] : [{ id: 'g', provider: 'google' }],
  user_metadata: {}, app_metadata: { provider: anon ? 'anonymous' : 'google' },
  created_at: '2026-11-01T12:00:00Z',
});
const fakeSession = (opts) => ({
  access_token: fakeJwt(opts?.anon), token_type: 'bearer', expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 86400 * 30, refresh_token: 'test-refresh',
  user: fakeUser(opts),
});
const profileRow = (username) => ({ id: UID, username, onboarded_at: '2026-11-01T00:00:00Z', xp: 1240, games_played: 42 });

// The profiles query is a maybeSingle(): it asks for one object.
const profilesAnswer = (username) => (req) => (/vnd\.pgrst\.object/.test(req.headers().accept || '')
  ? profileRow(username) : [profileRow(username)]);

async function signIn(page, { email, anon = false, username = 'TestPlayer', holdProfile = false } = {}) {
  await page.route((u) => u.href.startsWith(AUTH), async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const url = route.request().url();
    if (url.includes('/user')) return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(fakeUser({ email, anon })) });
    if (url.includes('/logout')) return route.fulfill({ status: 204, headers: CORS });
    if (url.includes('/token')) return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(fakeSession({ email, anon })) });
    return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '{}' });
  });
  await page.route((u) => u.href.startsWith(REST + 'profiles'), async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (holdProfile && route.request().method() === 'GET') return; // never answered: "profile loading"
    const body = route.request().method() === 'GET' ? profilesAnswer(username)(route.request()) : [];
    return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
  });
  await page.addInitScript((session) => {
    try {
      if (!sessionStorage.getItem('__sess')) {
        localStorage.setItem('sb-blcisypmngimqkwxrrdm-auth-token', JSON.stringify(session));
        sessionStorage.setItem('__sess', '1');
      }
    } catch {}
  }, fakeSession({ email, anon }));
}

// ── Getting there ──────────────────────────────────────────────────────────
async function openSettings(page, origin, { standalone = false } = {}) {
  await page.goto(`${origin}/play?tab=home`, { waitUntil: 'domcontentloaded' });
  // An installed app has no app bar: its gear is the icon button at top right.
  const gear = standalone ? page.locator('button.icon-btn.hdr-ic[aria-label="Settings"]').first() : page.locator('.fd-appbar-settings').first();
  await gear.waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(400);
  await gear.click();
  await page.locator(SEL.screen).waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);
}

async function scrollToText(page, re, offset = 80) {
  const el = page.getByText(re).first();
  await el.waitFor({ state: 'attached', timeout: 8000 });
  await el.evaluate((n, off) => { const y = n.getBoundingClientRect().top + window.scrollY - off; window.scrollTo(0, Math.max(0, y)); }, offset);
  await page.waitForTimeout(300);
}
async function scrollToEnd(page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(400);
}
async function tapRow(page, re) {
  const row = page.locator('.settings-screen .settings-row').filter({ hasText: re }).first();
  await row.scrollIntoViewIfNeeded();
  await row.click();
  await page.waitForTimeout(500);
}

const iosSafari = () => {
  const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
  try { Object.defineProperty(navigator, 'userAgent', { get: () => ua }); } catch {}
};
// Chrome's install offer: the app keeps the event and shows an Install button.
const fireInstallPrompt = () => {
  const ev = new Event('beforeinstallprompt', { cancelable: true });
  ev.prompt = () => Promise.resolve();
  ev.userChoice = Promise.resolve({ outcome: 'dismissed' });
  window.dispatchEvent(ev);
};

const SIGNED = { ballIQ_guestMode: null };
const base = { screen: 'settings', daysBack: D, selectors: SEL, settle: 500 };

export const states = [
  // ── Guest (the harness default: a guest past onboarding) ──
  { ...base, state: 'guest-top', run: (p, c) => openSettings(p, c.origin) },
  { ...base, state: 'guest-help-rows', run: async (p, c) => { await openSettings(p, c.origin); await scrollToText(p, /^Help$/); } },
  { ...base, state: 'guest-foot', run: async (p, c) => { await openSettings(p, c.origin); await scrollToEnd(p); } },
  { ...base, state: 'toggles-flipped', run: async (p, c) => {
    await openSettings(p, c.origin);
    for (const name of ['Sound Effects', 'Colour-blind tiles', 'Footle hard mode']) {
      await p.locator(`.settings-screen .toggle[aria-label="${name}"]`).click();
      await p.waitForTimeout(250);
    }
    await p.evaluate(() => window.scrollTo(0, 0));
  } },
  { ...base, state: 'timer-off', seeds: { biq_settings: JSON.stringify({ timer: false, sound: false, haptics: false }) }, run: (p, c) => openSettings(p, c.origin) },
  { ...base, state: 'reset-sheet', run: async (p, c) => { await openSettings(p, c.origin); await tapRow(p, /Clear My Stats/); await p.locator(SEL.sheet).waitFor({ state: 'visible' }); } },
  { ...base, state: 'clear-history-toast', settle: 200, run: async (p, c) => { await openSettings(p, c.origin); await tapRow(p, /Clear question history/); await p.locator(SEL.toast).waitFor({ state: 'visible', timeout: 4000 }); } },
  { ...base, state: 'install-ios', run: async (p, c) => { await p.addInitScript(iosSafari); await openSettings(p, c.origin); } },
  { ...base, state: 'install-android', run: async (p, c) => { await openSettings(p, c.origin); await p.evaluate(fireInstallPrompt); await p.locator('.install-card-btn').waitFor({ state: 'visible', timeout: 5000 }); await p.evaluate(() => window.scrollTo(0, 0)); } },
  { ...base, state: 'help-overlay', run: async (p, c) => { await openSettings(p, c.origin); await tapRow(p, /Help & FAQ/); await p.getByText(/Common questions|FAQ/).first().waitFor({ state: 'visible' }); } },
  { ...base, state: 'known-issues-overlay', run: async (p, c) => { await openSettings(p, c.origin); await tapRow(p, /Known issues/); await p.waitForTimeout(300); } },
  { ...base, state: 'privacy-overlay', run: async (p, c) => { await openSettings(p, c.origin); await tapRow(p, /Privacy Policy/); await p.getByText(/The short version/).first().waitFor({ state: 'visible' }); } },
  { ...base, state: 'guest-es', lang: 'es', run: (p, c) => openSettings(p, c.origin) },
  { ...base, state: 'guest-foot-es', lang: 'es', run: async (p, c) => { await openSettings(p, c.origin); await scrollToEnd(p); } },
  { ...base, state: 'guest-large-text', textScale: 1.3, run: (p, c) => openSettings(p, c.origin) },
  // Daily reminders on the web. The row is drawn only when the build carries
  // VITE_VAPID_PUBLIC_KEY (src/lib/webpush.js:35) and the browser has service
  // workers, PushManager and Notification. A build without the key skips these.
  // WebKit's phone mode hides Notification and PushManager, as iPhone Safari
  // does in a tab, so these two run with it off: the picture stands for an
  // Android Chrome tab or an installed app. Batch 8 ran them on a second build
  // with a made-up key (see batch-8-settings.md, section 3).
  { ...base, isMobile: false, state: 'notif-row', run: async (p, c) => {
    await openSettings(p, c.origin);
    if (!(await p.getByText(/Daily reminders/).count())) SKIP('no Daily reminders row: this build has no VITE_VAPID_PUBLIC_KEY, or the browser has no Web Push');
    await scrollToText(p, /Daily reminders/, 160);
  } },
  { ...base, isMobile: false, state: 'notif-blocked', run: async (p, c) => {
    await p.addInitScript(() => { try { Object.defineProperty(Notification, 'permission', { get: () => 'denied' }); } catch {} });
    await openSettings(p, c.origin);
    if (!(await p.getByText(/Daily reminders/).count())) SKIP('no Daily reminders row: this build has no VITE_VAPID_PUBLIC_KEY, or the browser has no Web Push');
    await scrollToText(p, /Daily reminders/, 160);
  } },
  { ...base, state: 'installed-app', run: async (p, c) => { await p.addInitScript(fakeStandalone); await openSettings(p, c.origin, { standalone: true }); } },
  { ...base, state: 'loading', settle: 200, run: async (p, c) => {
    // The Settings chunk is held, so the lazy screen's "Loading settings" shows.
    await p.route(/\/assets\/SettingsScreen-[^/]+\.js$/, () => {});
    await p.goto(`${c.origin}/play?tab=home`, { waitUntil: 'domcontentloaded' });
    const gear = p.locator('.fd-appbar-settings').first();
    await gear.waitFor({ state: 'visible', timeout: 20000 });
    await p.waitForTimeout(400);
    await gear.click();
    await p.waitForTimeout(1200);
  } },

  // ── Signed in (made-up session, every call answered in the page) ──
  { ...base, state: 'signed-in-top', seeds: SIGNED, run: async (p, c) => { await signIn(p); await openSettings(p, c.origin); } },
  { ...base, state: 'signed-in-long', seeds: SIGNED, run: async (p, c) => { await signIn(p, { username: 'Kristoffer Haugland-Johansen', email: 'kristoffer.haugland-johansen.fotball@example-mail.com' }); await openSettings(p, c.origin); } },
  { ...base, state: 'signed-in-apple-relay', seeds: SIGNED, run: async (p, c) => { await signIn(p, { email: 'x7f2kq9mzp@privaterelay.appleid.com' }); await openSettings(p, c.origin); } },
  { ...base, state: 'signed-in-profile-loading', seeds: SIGNED, run: async (p, c) => { await signIn(p, { holdProfile: true }); await openSettings(p, c.origin); } },
  { ...base, state: 'signed-in-foot', seeds: SIGNED, run: async (p, c) => { await signIn(p); await openSettings(p, c.origin); await scrollToEnd(p); } },
  { ...base, state: 'signed-in-es', lang: 'es', seeds: SIGNED, run: async (p, c) => { await signIn(p); await openSettings(p, c.origin); } },
  { ...base, state: 'signout-sheet', seeds: SIGNED, run: async (p, c) => { await signIn(p); await openSettings(p, c.origin); await tapRow(p, /^Sign out/); await p.locator(SEL.sheet).waitFor({ state: 'visible' }); } },
  { ...base, state: 'delete-sheet', seeds: SIGNED, run: async (p, c) => { await signIn(p); await openSettings(p, c.origin); await tapRow(p, /Delete account/); await p.locator(SEL.sheet).waitFor({ state: 'visible' }); } },
  { ...base, state: 'deleting', seeds: SIGNED, settle: 300, run: async (p, c) => {
    await signIn(p);
    // The delete RPC is held: the button reads "Deleting..." and the sheet stays.
    await p.route((u) => u.href.startsWith(REST + 'rpc/delete_user_account'), async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    });
    await openSettings(p, c.origin); await tapRow(p, /Delete account/);
    await p.getByRole('button', { name: /Delete Forever/ }).click();
    await p.getByText(/Deleting/).first().waitFor({ state: 'visible', timeout: 4000 });
  } },
  { ...base, state: 'delete-failed', seeds: SIGNED, settle: 300, run: async (p, c) => {
    await signIn(p);
    await p.route((u) => u.href.startsWith(REST + 'rpc/delete_user_account'), (route) => (route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: CORS })
      : route.fulfill({ status: 500, contentType: 'application/json', headers: CORS, body: JSON.stringify({ code: 'XX000', message: 'test harness: delete failed' }) })));
    await openSettings(p, c.origin); await tapRow(p, /Delete account/);
    await p.getByRole('button', { name: /Delete Forever/ }).click();
    await p.locator(SEL.toast).waitFor({ state: 'visible', timeout: 5000 });
  } },
  { ...base, state: 'signed-in-large-text', textScale: 1.3, seeds: SIGNED, run: async (p, c) => { await signIn(p); await openSettings(p, c.origin); } },

  // ── A guest account made for them (a league or an online room) ──
  { ...base, state: 'anon-account', seeds: SIGNED, run: async (p, c) => { await signIn(p, { anon: true }); await openSettings(p, c.origin); } },
];
