// Batch 4: every sign-in step (src/Login.jsx, the reset-password overlay in
// src/App.jsx, and the username sheet in src/components/UsernameSetupModal.jsx).
//
// How the sheet is reached: since the guest-first change (AppGate in App.jsx)
// the app always opens as a guest and Login only ever shows as an overlay,
// opened by openAuthPrompt(reason). The two simplest doors in a browser:
//   - Profile tab (?tab=profile), "Create free account" (.gp-cta): reason 'save'
//   - Multiplayer tab (?tab=online), "Challenge your friends" (.oh-go): a hard
//     gate ('online' or 'invite', whichever the button asks for)
//
// Nothing reaches a real auth server. Every Supabase auth call is answered
// here by page.route (it takes precedence over the harness's context route,
// which would answer 401 to every /auth/ call). Bodies follow GoTrue's shape:
// error_code + msg for errors, a user object for a sign-up that needs email
// confirmation.
//
// No daily puzzle is opened by any of these states. The clock is still moved
// back 5 days, as everywhere in this groundwork, so nothing renders today.

const AUTH = 'https://blcisypmngimqkwxrrdm.supabase.co/auth/v1/';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
};

// Answer one auth endpoint. `delayMs` holds the answer back so a loading
// state can be photographed; `abort` simulates no connection.
async function mockAuth(page, endpoint, { status = 200, body = {}, delayMs = 0, abort = false } = {}) {
  await page.route((u) => u.href.startsWith(AUTH + endpoint), async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    try {
      if (abort) return await route.abort('internetdisconnected');
      return await route.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
    } catch { /* the page closed while the answer was held back */ }
  });
}

const FAKE_USER = (identities = [{ id: 'test-identity', provider: 'email' }]) => ({
  id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated',
  email: 'test.player@example.com', identities, user_metadata: { username: 'TestPlayer' },
  created_at: '2026-11-27T12:00:00Z', confirmation_sent_at: '2026-11-27T12:00:00Z',
});

const SEL = {
  sheet: '.biql',
  hero: '.biql-hero h1',
  heroSub: '.biql-hero p',
  logo: '.biql-ball',
  wordmark: '.biql-wm',
  close: '.biql-icobtn',
  loginTop: '.biql-login-top',
  buttons: '.biql-panel button',
  terms: '.biql a',
};
const FORM = {
  sheet: '.biql',
  title: '.biql-panel > div:nth-child(2) > div',
  inputs: '.biql input',
  submit: '.biql button[type="submit"]',
  back: '.biql-icobtn',
};

const D = 5; // days back on the clock

async function openSave(page, origin) {
  await page.goto(`${origin}/play?tab=profile`, { waitUntil: 'domcontentloaded' });
  const cta = page.locator('.gp-cta');
  await cta.waitFor({ state: 'visible', timeout: 15000 });
  await cta.click();
  await page.locator('.biql').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForTimeout(500);
}

async function openOnlineGate(page, origin) {
  await page.goto(`${origin}/play?tab=online`, { waitUntil: 'domcontentloaded' });
  const go = page.locator('.oh-go').first();
  await go.waitFor({ state: 'visible', timeout: 15000 });
  await go.click();
  await page.locator('.biql').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForTimeout(500);
}

// The email form, in sign-up mode (from "Continue with email") or log-in
// mode (from "Log in" at the top right).
async function openForm(page, origin, mode) {
  await openSave(page, origin);
  if (mode === 'login') await page.locator('.biql-login-top').click();
  else await page.locator('.biql-email').click();
  await page.locator('.biql form').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForTimeout(300);
}

async function fillSignup(page, { username = 'TestPlayer', email = 'test.player@example.com', password = 'secret123', age = true } = {}) {
  await page.locator('.biql input[name="username"]').fill(username);
  await page.locator('.biql input[name="email"]').fill(email);
  await page.locator('.biql input[name="password"]').fill(password);
  if (age) await page.locator('.biql input[name="age13"]').check();
}

async function submit(page) {
  await page.locator('.biql button[type="submit"]').click();
}

// Large text: the harness's textScale passes no argument to its init script
// (font-size becomes "NaN%"), so this sets it here. Login's sizes are inline px,
// so they are not expected to follow it; the picture shows whether they do.
const largeText = (s) => {
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.style.fontSize = `${s * 100}%`;
    document.documentElement.style.webkitTextSizeAdjust = `${s * 100}%`;
  });
};

export const states = [
  // ── The choices sheet ───────────────────────────────────────────────────
  {
    screen: 'signin', state: 'save-choices', daysBack: D, selectors: SEL, settle: 800,
    run: async (page, { origin }) => { await openSave(page, origin); },
  },
  {
    screen: 'signin', state: 'online-gate', daysBack: D, selectors: SEL, settle: 800,
    run: async (page, { origin }) => { await openOnlineGate(page, origin); },
  },
  {
    screen: 'signin', state: 'online-gate-code', daysBack: D, selectors: { ...SEL, code: '.biql input' }, settle: 800,
    run: async (page, { origin }) => {
      await openOnlineGate(page, origin);
      await page.locator('.biql button', { hasText: /room code/i }).click();
      await page.locator('.biql input').waitFor({ state: 'visible', timeout: 5000 });
    },
  },
  {
    // A code too short: the line under the field ("au.codeShort").
    screen: 'signin', state: 'online-gate-code-error', daysBack: D, selectors: { ...SEL, code: '.biql input' }, settle: 800,
    run: async (page, { origin }) => {
      await openOnlineGate(page, origin);
      await page.locator('.biql button', { hasText: /room code/i }).click();
      await page.locator('.biql input').fill('AB');
      await page.locator('.biql input').press('Enter');
    },
  },
  {
    // Guest entry with a code, refused by the server ("au.guestOff"):
    // anonymous sign-in is a POST to /auth/v1/signup with no email.
    screen: 'signin', state: 'online-gate-code-refused', daysBack: D, selectors: { ...SEL, code: '.biql input' }, settle: 1200,
    run: async (page, { origin }) => {
      await mockAuth(page, 'signup', { status: 422, body: { error_code: 'anonymous_provider_disabled', msg: 'Anonymous sign-ins are disabled' } });
      await openOnlineGate(page, origin);
      await page.locator('.biql button', { hasText: /room code/i }).click();
      await page.locator('.biql input').fill('ABCD23');
      await page.locator('.biql input').press('Enter');
    },
  },
  {
    screen: 'signin', state: 'es-save-choices', lang: 'es', daysBack: D, selectors: SEL, settle: 800,
    run: async (page, { origin }) => { await openSave(page, origin); },
  },
  {
    screen: 'signin', state: 'large-text-save-choices', daysBack: D, selectors: SEL, settle: 800,
    run: async (page, { origin }) => { await page.addInitScript(largeText, 1.3); await openSave(page, origin); },
  },
  {
    // The 'expired' banner. The real trigger is a SIGNED_OUT event from
    // Supabase that the app did not ask for (useAuth.jsx), which opens the
    // sheet with reason 'expired'. A browser cannot fake that event without a
    // real session, so this state opens the 'save' sheet and then dispatches
    // the same window event useAuth sends (biq:session-expired), which turns
    // the banner on (Login.jsx). The heading is therefore the 'save' one, not
    // the plain hero an expired sign-in shows. Approximate; say so in a review.
    screen: 'signin', state: 'expired-banner-approx', daysBack: D, selectors: { ...SEL }, settle: 800,
    run: async (page, { origin }) => {
      await openSave(page, origin);
      await page.evaluate(() => window.dispatchEvent(new CustomEvent('biq:session-expired')));
    },
  },
  // ── The email form, sign-up ─────────────────────────────────────────────
  {
    screen: 'signin', state: 'signup-form', daysBack: D, selectors: FORM,
    run: async (page, { origin }) => { await openForm(page, origin, 'signup'); },
  },
  {
    screen: 'signin', state: 'signup-filled', daysBack: D, selectors: FORM,
    run: async (page, { origin }) => { await openForm(page, origin, 'signup'); await fillSignup(page); },
  },
  {
    screen: 'signin', state: 'signup-error-username', daysBack: D, selectors: FORM,
    run: async (page, { origin }) => { await openForm(page, origin, 'signup'); await fillSignup(page, { username: 'ab' }); await submit(page); },
  },
  {
    screen: 'signin', state: 'signup-error-age', daysBack: D, selectors: FORM,
    run: async (page, { origin }) => { await openForm(page, origin, 'signup'); await fillSignup(page, { age: false }); await submit(page); },
  },
  {
    screen: 'signin', state: 'signup-loading', daysBack: D, selectors: FORM, settle: 400,
    run: async (page, { origin }) => {
      await mockAuth(page, 'signup', { body: FAKE_USER(), delayMs: 30000 });
      await openForm(page, origin, 'signup'); await fillSignup(page); await submit(page);
    },
  },
  {
    screen: 'signin', state: 'signup-check-email', daysBack: D, selectors: FORM, settle: 1000,
    run: async (page, { origin }) => {
      await mockAuth(page, 'signup', { body: FAKE_USER() });
      await openForm(page, origin, 'signup'); await fillSignup(page); await submit(page);
    },
  },
  {
    // Supabase's answer for an email already registered: success with no identities.
    screen: 'signin', state: 'signup-exists', daysBack: D, selectors: FORM, settle: 1000,
    run: async (page, { origin }) => {
      await mockAuth(page, 'signup', { body: FAKE_USER([]) });
      await openForm(page, origin, 'signup'); await fillSignup(page); await submit(page);
    },
  },
  {
    screen: 'signin', state: 'signup-username-taken', daysBack: D, selectors: FORM, settle: 1000,
    run: async (page, { origin }) => {
      await mockAuth(page, 'signup', { status: 500, body: { msg: 'Database error saving new user' } });
      // 500 is retried by supabase-js as a network error; a 400 carries the text.
      await page.unroute((u) => u.href.startsWith(AUTH + 'signup'));
      await mockAuth(page, 'signup', { status: 400, body: { error_code: 'unexpected_failure', msg: 'Database error saving new user' } });
      await openForm(page, origin, 'signup'); await fillSignup(page, { username: 'AVeryLongUsernameThatIsTaken' }); await submit(page);
    },
  },
  {
    screen: 'signin', state: 'signup-rate-limit', daysBack: D, selectors: FORM, settle: 1000,
    run: async (page, { origin }) => {
      await mockAuth(page, 'signup', { status: 429, body: { error_code: 'over_email_send_rate_limit', msg: 'email rate limit exceeded' } });
      await openForm(page, origin, 'signup'); await fillSignup(page); await submit(page);
    },
  },
  {
    screen: 'signin', state: 'es-signup-error-age', lang: 'es', daysBack: D, selectors: FORM,
    run: async (page, { origin }) => { await openForm(page, origin, 'signup'); await fillSignup(page, { age: false }); await submit(page); },
  },
  // ── The email form, log in ──────────────────────────────────────────────
  {
    screen: 'signin', state: 'login-form', daysBack: D, selectors: FORM,
    run: async (page, { origin }) => { await openForm(page, origin, 'login'); },
  },
  {
    // The address is filled from biq_last_email (a returning player).
    screen: 'signin', state: 'login-returning', daysBack: D, selectors: FORM,
    seeds: { biq_last_email: 'a.rather.long.address.for.a.phone@example-football-club.com' },
    run: async (page, { origin }) => { await openForm(page, origin, 'login'); },
  },
  {
    screen: 'signin', state: 'login-bad-password', daysBack: D, selectors: FORM, settle: 1000,
    run: async (page, { origin }) => {
      await mockAuth(page, 'token', { status: 400, body: { error_code: 'invalid_credentials', msg: 'Invalid login credentials' } });
      await openForm(page, origin, 'login');
      await page.locator('.biql input[name="email"]').fill('test.player@example.com');
      await page.locator('.biql input[name="password"]').fill('wrongpass');
      await submit(page);
    },
  },
  {
    screen: 'signin', state: 'login-offline', daysBack: D, selectors: FORM, settle: 1500,
    run: async (page, { origin }) => {
      await mockAuth(page, 'token', { abort: true });
      await openForm(page, origin, 'login');
      await page.locator('.biql input[name="email"]').fill('test.player@example.com');
      await page.locator('.biql input[name="password"]').fill('secret123');
      await submit(page);
    },
  },
  {
    screen: 'signin', state: 'forgot-no-email', daysBack: D, selectors: FORM,
    run: async (page, { origin }) => {
      await openForm(page, origin, 'login');
      await page.locator('.biql button', { hasText: /forgot/i }).click();
    },
  },
  {
    screen: 'signin', state: 'forgot-sent', daysBack: D, selectors: FORM, settle: 1000,
    run: async (page, { origin }) => {
      await mockAuth(page, 'recover', { body: {} });
      await openForm(page, origin, 'login');
      await page.locator('.biql input[name="email"]').fill('test.player@example.com');
      await page.locator('.biql button', { hasText: /forgot/i }).click();
    },
  },
  // ── After sign-in: the reset-password overlay and the username sheet ─────
  // Both need a signed-in session. A real one cannot be made offline, so a
  // recovery link is faked: the URL hash carries a made-up access token with
  // type=recovery, supabase-js asks /auth/v1/user who it belongs to (answered
  // here), then fires PASSWORD_RECOVERY, which mounts ResetPasswordOverlay.
  {
    screen: 'signin', state: 'reset-password', daysBack: D, settle: 1500,
    selectors: { inputs: 'input[type="password"]' },
    run: async (page, { origin }) => {
      await mockAuth(page, 'user', { body: FAKE_USER() });
      await page.goto(`${origin}/reset#access_token=${fakeJwt()}&expires_in=3600&expires_at=${Math.floor(Date.now() / 1000) + 3600}&refresh_token=test-refresh&token_type=bearer&type=recovery`, { waitUntil: 'domcontentloaded' });
      await page.locator('input[type="password"]').first().waitFor({ state: 'visible', timeout: 15000 });
    },
  },
  {
    screen: 'signin', state: 'reset-password-mismatch', daysBack: D, settle: 800,
    selectors: { inputs: 'input[type="password"]' },
    run: async (page, { origin }) => {
      await mockAuth(page, 'user', { body: FAKE_USER() });
      await page.goto(`${origin}/reset#access_token=${fakeJwt()}&expires_in=3600&expires_at=${Math.floor(Date.now() / 1000) + 3600}&refresh_token=test-refresh&token_type=bearer&type=recovery`, { waitUntil: 'domcontentloaded' });
      const pw = page.locator('input[type="password"]');
      await pw.first().waitFor({ state: 'visible', timeout: 15000 });
      await pw.nth(0).fill('secret123');
      await pw.nth(1).fill('secret124');
      await pw.nth(1).press('Enter');
    },
  },
  {
    // The username sheet after a first Apple or Google sign-in: a stored
    // session (made up, never sent anywhere real), biq_needs_username=1, and a
    // profile row answered from the REST mock.
    screen: 'signin', state: 'username-sheet', daysBack: D, settle: 1500,
    seeds: { ballIQ_guestMode: null, biq_needs_username: '1' },
    selectors: { title: '.onboard-title', input: '.profile-name-input', button: '.onboard-btn' },
    supabase: {
      profiles: (req) => (/vnd\.pgrst\.object/.test(req.headers().accept || '')
        ? { id: '00000000-0000-4000-8000-000000000001', username: 'Kristoffer Haugland-Johansen', onboarded_at: '2026-11-01T00:00:00Z' }
        : [{ id: '00000000-0000-4000-8000-000000000001', username: 'Kristoffer Haugland-Johansen', onboarded_at: '2026-11-01T00:00:00Z' }]),
    },
    run: async (page, { origin }) => {
      await mockAuth(page, 'user', { body: FAKE_USER() });
      await page.addInitScript((session) => {
        try { if (!sessionStorage.getItem('__sess')) { localStorage.setItem('sb-blcisypmngimqkwxrrdm-auth-token', JSON.stringify(session)); sessionStorage.setItem('__sess', '1'); } } catch {}
      }, fakeSession());
      await page.goto(`${origin}/play?tab=home`, { waitUntil: 'domcontentloaded' });
      await page.locator('.profile-name-input').waitFor({ state: 'visible', timeout: 15000 });
    },
  },
];

function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
function fakeJwt() {
  const now = Math.floor(Date.now() / 1000);
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'test.player@example.com', exp: now + 86400 * 30, iat: now, session_id: 'test' })}.test-signature`;
}
function fakeSession() {
  return {
    access_token: fakeJwt(), token_type: 'bearer', expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 86400 * 30, refresh_token: 'test-refresh',
    user: FAKE_USER([{ id: 'g', provider: 'google' }]),
  };
}
