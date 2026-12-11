// 1.3 Notifications Phase 2 — native remote push (APNs).
//
// Registers the device with Apple Push Notification service, stores the device
// token in Supabase (device_tokens), and routes notification taps. The SEND
// side lives in the `send-push` Supabase edge function, fired by a database
// webhook when a notifications row is inserted (play invite, and later friend
// requests). This module is the CLIENT half: token registration + tap routing.
//
// Native-only: @capacitor/push-notifications' remote APNs registration is
// meaningless on web (web push would need a different Web-Push/VAPID path), so
// everything here no-ops off-native. Best-effort throughout — push is a
// nice-to-have layered on top of the in-app inbox, never load-bearing.

import * as Sentry from '@sentry/react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { supabase } from '../supabase.js';

export function pushSupported() {
  // Both native platforms since 1.6.2. The Android half of the old crash
  // (ticket #1650: "Default FirebaseApp is not initialized" hard-crashing
  // outside the JS bridge) is fixed at the root — Firebase project
  // ball-iq-499016 + google-services.json now ship in the build, and
  // Capacitor's gradle template auto-applies the google-services plugin
  // when the file exists. The send-push edge function routes by token
  // platform: ios -> APNs, android -> FCM v1.
  try { return Capacitor.isNativePlatform(); } catch { return false; }
}

let _wired = false;        // listeners attached once for the app lifetime
let _uid = null;           // current signed-in user id (token may arrive async)
let _tapCb = null;         // app-provided router for notification taps
let _pendingTap = null;    // a tap that arrived before the router was set
let _tapWired = false;     // tap listener attached (independent of sign-in)
let _token = null;         // THIS device's token, so sign-out can scope its delete
let _retry = 0;            // sign-up retries used since the last success
let _retryTimer = null;

// WHEN THE PHONE SAYS NO (8 Dec 2026). Google's push service answers a sign-up
// with an error word. Three players hit SERVICE_NOT_AVAILABLE in late November
// (BALL-IQ-2J) and Play's test robot hit TOO_MANY_REGISTRATIONS on build 80
// (BALL-IQ-42). The player sees nothing either way: they just get no
// reminders until the next launch signs up again. A passing hiccup is now
// tried again in the same session (30 s, 2 min, 10 min) and reported only if
// all three fail. A phone that has used up its sign-ups (a limit on the phone,
// shared by every app on it) is not ours to fix: it is kept as a warning, one
// issue per error word, so it is counted without reading as a bug.
// FIS_AUTH_ERROR (11 Dec, BALL-IQ-44): Firebase could not vouch for the phone
// itself, here Play's test robot with its clock set to 2027. A wrong clock or
// a broken Play services install on the phone, so it is a warning too. If it
// ever comes from many real phones, the warning issue still counts them.
const PUSH_RETRY_MS = [30_000, 120_000, 600_000];
const PUSH_TRANSIENT = /SERVICE_NOT_AVAILABLE|TIMEOUT|INTERNAL_SERVER_ERROR|PHONE_REGISTRATION_ERROR/;
const PUSH_PHONE_SIDE = /TOO_MANY_REGISTRATIONS|FIS_AUTH_ERROR|SERVICE_NOT_AVAILABLE|TIMEOUT|INTERNAL_SERVER_ERROR|PHONE_REGISTRATION_ERROR/;

export function pushErrorCode(msg) {
  const m = String(msg || '').match(/\b([A-Z][A-Z_]{5,})\b/);
  return m ? m[1] : 'other';
}

// Returns true when a retry was scheduled (and nothing should be reported yet).
export function onPushRegistrationError(err, { schedule = setTimeout } = {}) {
  const msg = err?.error || 'unknown';
  if (PUSH_TRANSIENT.test(msg) && _uid && _retry < PUSH_RETRY_MS.length) {
    const wait = PUSH_RETRY_MS[_retry++];
    try { clearTimeout(_retryTimer); } catch { /* noop */ }
    _retryTimer = schedule(() => {
      _retryTimer = null;
      if (!_uid) return;
      try { Promise.resolve(PushNotifications.register()).catch(() => {}); } catch { /* noop */ }
    }, wait);
    try { Sentry.addBreadcrumb({ category: 'push', message: `sign-up retry ${_retry} in ${wait / 1000}s: ${pushErrorCode(msg)}` }); } catch { /* noop */ }
    return true;
  }
  try {
    const code = pushErrorCode(msg);
    Sentry.captureException(
      new Error(`push registration failed: ${msg}`),
      {
        level: PUSH_PHONE_SIDE.test(msg) ? 'warning' : 'error',
        tags: { platform: Capacitor.getPlatform(), area: 'push', push_error: code },
        // A known error word gets its own issue. An unknown one keeps Sentry's
        // own grouping, so a new kind of failure still opens a new issue.
        ...(code !== 'other' ? { fingerprint: ['push-registration', code] } : {}),
      },
    );
  } catch { /* reporting must never throw */ }
  return false;
}

// Persist this device's APNs token for the signed-in user so the edge function
// can target it. Goes through the SECURITY DEFINER register_device_token RPC,
// which clears any prior owner of the token (device re-homed) before inserting.
// ⚠️ supabase.rpc() RESOLVES with {data, error} on a Postgres error — it does
// NOT throw — so the previous try/catch here discarded failures without even
// logging them. If this RPC ever starts failing (a grant change, an RLS
// tweak, a new constraint) the token silently never lands and the user gets
// no push notifications FOREVER, with zero signal to us.
//
// Checked prod 2026-07-30 before changing anything: 20 tokens / 19 users, so
// this is hardening, not a live outage. But the same swallow-the-error shape
// had already cost us two real failures that day — sendPlayInvite telling
// users an opponent was invited when the RPC raised, and report_question
// thanking users while question_reports stayed empty for the app's whole life.
// ⚠️ MINUTES EAST OF UTC — getTimezoneOffset() returns the OPPOSITE sign,
// so it must be negated. Same convention as webpush.js:65, and the two must
// agree because v1_11's reminder query reads them from a single union.
//
// Why it is sent at all: the daily-reminder cron used to select only from
// web_push_subscriptions — one row — while 42 native users sat in
// device_tokens invisible to it, and six reminders had ever been sent in
// the product's life. The cron now reads both, but it needs a local hour
// to fire at. Until a device re-registers, v1_11 falls back to the hour
// that user actually plays in; this is what replaces the guess with a fact.
// The row was just replaced. Say again which hour this device reminds
// itself at, or the server may push it a second banner (see the note on
      // resyncReminderHour in lib/notifications.js).
// ⚠️ ONE SAVE AT A TIME (8 Dec 2026, BALL-IQ-34, four real players). The OS
// can hand the same token over twice in one instant (the passive and the
// explicit sign-up both call register()). Two register_device_token calls
// then both delete nothing and both insert, and the second fails on
// device_tokens_token_key. The token was saved by the first, so nobody lost
// a reminder, but every such launch filed an error. A save of the same token
// for the same player now joins the one in flight (or the one that already
// worked this session), and a clash with a save from elsewhere is tried
// once more after a moment instead of being reported.
let _saving = null;   // { key, promise, ok }
async function saveToken(token) {
  if (!_uid || !token) return;
  _token = token;   // remembered so unregisterPush can target this device alone
  const key = `${_uid}|${token}`;
  if (_saving && _saving.key === key && _saving.ok !== false) return _saving.promise;
  const entry = { key, ok: undefined, promise: null };
  entry.promise = (async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { error } = await supabase.rpc('register_device_token', {
          p_token: token,
          p_platform: Capacitor.getPlatform(),
          p_tz_offset: -new Date().getTimezoneOffset(),
        });
        if (!error) {
          entry.ok = true;
          import('./notifications.js').then((m) => m.resyncReminderHour?.()).catch(() => {});
          return;
        }
        if (error.code === '23505' && attempt === 0) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        // ⚠️ supabase.rpc() RESOLVES with {data, error} on a Postgres error;
        // it does not throw. A failure here means this device never gets a
        // push, so it is reported, never swallowed.
        console.warn('[push] register_device_token', error.message);
        Sentry.captureException(error, { tags: { area: 'push-token' } });
        entry.ok = false;
        return;
      } catch (e) {
        console.warn('[push] register_device_token threw', e?.message || e);
        entry.ok = false;
        return;
      }
    }
  })();
  _saving = entry;
  return entry.promise;
}

// Set the tap router. Receives the push's `data` payload (e.g. { type, code }).
//
// ⚠️ If a tap already arrived before the router was set, it is REPLAYED here.
// That buffer is the difference between working and not: on a cold launch from
// a notification, iOS delivers the tap while the app is still booting — long
// before React has mounted and called this — and `_tapCb?.()` would silently
// drop it. Reported 2026-08-22: "open the game when you got the app does not
// work when you get game notifications."
export function onPushTap(cb) {
  _tapCb = cb;
  if (_pendingTap) {
    const data = _pendingTap;
    _pendingTap = null;
    try { cb?.(data); } catch { /* routing must never throw */ }
  }
}

// Attach the tap listener as EARLY as possible, independent of sign-in.
//
// ⚠️ This used to live inside registerPush(), which is gated on a userId AND on
// permission already being granted, and is itself called from an effect keyed
// to `user?.id`. So on a cold launch from a notification tap the listener did
// not exist yet: auth had not resolved, registerPush had not run, and
// Capacitor does not buffer plugin events. The tap was dropped and the app
// opened on whatever screen it would have anyway — which is exactly what the
// deep link is supposed to prevent.
//
// Adding a listener does not require registration, permission, or a session,
// so there is no reason to make it wait for any of them. Idempotent.
export function initPushTapRouting() {
  if (!pushSupported() || _tapWired) return;
  _tapWired = true;
  try {
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const data = action?.notification?.data || {};
      if (_tapCb) { try { _tapCb(data); } catch { /* noop */ } }
      else _pendingTap = data;   // replayed by onPushTap()
    });
  } catch { /* a missing plugin must never break boot */ }
}

// Call after sign-in on native. Attaches listeners once and registers with
// APNs. Idempotent. `requestPermission: true` fires the ONE-SHOT iOS permission
// prompt (only the explicit user opt-in path may do this — a deny there is
// permanent); `requestPermission: false` is the passive path (session resolve):
// it only checks the existing permission and proceeds if already granted,
// never prompting.
export async function registerPush(userId, { requestPermission = true } = {}) {
  if (!pushSupported() || !userId) return;
  _uid = userId;
  try {
    const perm = requestPermission
      ? await PushNotifications.requestPermissions()
      : await PushNotifications.checkPermissions();
    if (perm.receive !== 'granted') return; // not granted — leave it
    if (!_wired) {
      _wired = true;
      // Token issued / rotated by APNs → persist it.
      PushNotifications.addListener('registration', (t) => { _retry = 0; saveToken(t.value); });
      // ⚠️ This used to swallow the error entirely, on the one code path with a
      // history of hard-crashing Android (#1650, "Default FirebaseApp is not
      // initialized"). Combined with native builds shipping no Sentry client at
      // all, an FCM registration failure on a real device was invisible twice
      // over: nothing thrown to the user, nothing reported to us, and a device
      // that simply never appears in device_tokens. Still non-fatal — a failed
      // registration must never break the app — but no longer silent.
      // A passing failure is tried again before it is reported: see
      // onPushRegistrationError above.
      PushNotifications.addListener('registrationError', (err) => { onPushRegistrationError(err); });
    }
    // Belt and braces: the tap listener is normally attached at boot by
    // initPushTapRouting(). Calling it again here is a no-op if it already
    // ran, and covers any path that reaches registration without booting
    // through the app shell.
    initPushTapRouting();
    await PushNotifications.register(); // fires 'registration' with the token
  } catch (err) {
    // Best-effort by design — push must never block sign-in — but report it,
    // for the same reason as registrationError above.
    try {
      Sentry.captureException(err, { tags: { platform: Capacitor.getPlatform(), area: 'push' } });
    } catch { /* reporting must never throw */ }
  }
}

// On sign-out, drop THIS device's token so a shared device doesn't keep
// pushing the previous account.
//
// ⚠️ IT USED TO DELETE EVERY DEVICE THE USER OWNED ON THIS PLATFORM. The
// filter was .eq('user_id', userId).eq('platform', ...) — no token — so
// signing out on an iPhone silently killed push on that person's iPad too,
// with nothing to tell them and no re-registration until the iPad next ran
// the register path. The comment above it said "this device's token(s)"; the
// query said otherwise, and the comment is why it read as correct for months.
//
// Scoping to the token is safe because sign-in already re-homes it. Verified
// against the deployed function, not the comment claiming so —
// register_device_token runs `delete from device_tokens where token = p_token`
// before inserting under auth.uid(). So the shared-device case is covered by
// the next sign-in regardless; this delete only shortens the window in
// between.
//
// If the token is unknown (registration never completed this session) we
// delete NOTHING. The residual risk is one push to a device between sign-out
// and the next sign-in. The alternative — falling back to the platform-wide
// delete — trades that for permanently silencing the user's other devices,
// which is strictly worse and is the bug being fixed.
export async function unregisterPush(userId) {
  if (!pushSupported()) return;
  _uid = null;
  _saving = null;
  try { clearTimeout(_retryTimer); } catch { /* noop */ }
  _retryTimer = null;
  _retry = 0;
  const token = _token;
  _token = null;
  if (!userId || !token) return;
  try {
    // ⚠️ A query builder RESOLVES on error — destructure, never bare-await.
    const { error } = await supabase
      .from('device_tokens')
      .delete()
      .eq('user_id', userId)
      .eq('token', token);
    if (error) {
      console.warn('[push] unregister', error.message || error);
      Sentry.captureException(error, { tags: { area: 'push-token', op: 'unregister' } });
    }
  } catch (e) {
    console.warn('[push] unregister threw', e?.message || e);
  }
}
