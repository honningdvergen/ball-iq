// ─── WHICH LINK BROUGHT THIS INSTALL (1.9.3, 9 Dec 2026) ──────────────────────
// Alex: "that we don't show them less than they are actually getting … every
// install that gets done with their link gets credited to them".
//
// A creator's bio link is balliq.app/<slug> (api/get.js). An Android phone is
// sent to Google Play with referrer=utm_source=<slug>&utm_medium=social, and
// Play hands that string to the app itself, through the Play Install Referrer
// API (android/.../InstallReferrerPlugin.java), for 90 days after install.
// Play Console's own numbers fold small sources into "Other" and arrive days
// late, so the app counts the install itself, once, the first time it opens.
//
// What leaves the phone: one 'install-referrer' row, meta { src, platform }
// and nothing else. Anonymous like every native count (privacy §4): no
// visitor id, no account id (p_anon nulls both on the server), and no
// timestamps, because a click time to the second would join this row to its
// 'get-click' row. The partner page only counts rows, so nothing is lost.
//
// Once per install: a flag in localStorage. A service that is not up yet is
// asked again on a later launch, for at most 90 days, the time Play keeps the
// referrer. Android only; on iOS and the web this does nothing (Apple gives an
// app no way to learn which link brought it). Lazy: App.jsx imports this file
// only on Android, so nothing here is on Home's eager path.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { supabase } from '../supabase.js';
import { isSyntheticTraffic } from './funnel.js';

export const REF_KEY = 'biq_install_ref';          // "done:<why>" once settled
export const FIRST_TRY_KEY = 'biq_install_ref_try'; // ms of the first attempt
export const EVENT = 'install-referrer';
const DAY_MS = 86400000;
export const GIVE_UP_DAYS = 90;
const SRC = /^[a-z0-9-]{1,40}$/;
// Codes worth asking again on a later launch; anything else settles it.
const RETRY = new Set(['SERVICE_UNAVAILABLE', 'SERVICE_DISCONNECTED', 'ERROR']);

/**
 * The creator's tag from a Play referrer string, or null.
 * 'utm_source=halverton&utm_medium=social' -> 'halverton'.
 * Organic installs ('utm_source=google-play&utm_medium=organic'), an empty
 * string and anything not a plain lowercase slug -> null.
 */
export function parseReferrer(ref) {
  if (typeof ref !== 'string' || !ref) return null;
  let s = ref.trim();
  // Some paths hand the string over still encoded once.
  if (!s.includes('=') && /%3d/i.test(s)) { try { s = decodeURIComponent(s); } catch { return null; } }
  let src;
  try { src = new URLSearchParams(s).get('utm_source'); } catch { return null; }
  if (!src || !SRC.test(src) || src === 'google-play') return null;
  return src;
}

const settle = (storage, why) => { try { storage.setItem(REF_KEY, `done:${why}`); } catch { /* next launch asks again */ } };

/** Sends the one row. True only when the database said yes. */
async function sendInstall(src) {
  if (isSyntheticTraffic()) return 'synthetic';
  const { error } = await supabase.rpc('record_funnel_event', { // install-referrer: its own birthday line
    p_event: 'install-referrer',
    p_meta: { src, platform: 'android' },
    p_visitor: null,
    p_anon: true,
  });
  return !error;
}

let running = false;
let plugin = null;
const defaultRead = () => {
  if (!plugin) plugin = registerPlugin('InstallReferrer');
  return plugin.read();
};
const defaultPlatform = () => {
  try { return Capacitor.isNativePlatform?.() ? Capacitor.getPlatform?.() : 'web'; } catch { return 'web'; }
};

/**
 * Reads the referrer once and reports a creator install. Never throws; the
 * answer ('sent', 'organic', 'retry', …) is for the tests. Every dependency
 * can be passed in, for the same reason.
 */
export async function reportInstallReferrer({
  platform = defaultPlatform(),
  read = defaultRead,
  send = sendInstall,
  storage = (typeof localStorage !== 'undefined' ? localStorage : null),
  now = Date.now(),
} = {}) {
  if (platform !== 'android' || !storage) return 'not-android';
  if (running) return 'busy';
  running = true;
  try {
    if (String(storage.getItem(REF_KEY) || '').startsWith('done:')) return 'already';
    let first = Number(storage.getItem(FIRST_TRY_KEY));
    if (!(first > 0)) { first = now; try { storage.setItem(FIRST_TRY_KEY, String(now)); } catch { /* fine */ } }
    if (now - first > GIVE_UP_DAYS * DAY_MS) { settle(storage, 'gave-up'); return 'gave-up'; }

    let res;
    try { res = await read(); } catch { res = { code: 'ERROR' }; }
    const code = String(res?.code || 'ERROR');
    if (code !== 'OK') {
      if (RETRY.has(code)) return 'retry';
      settle(storage, code.toLowerCase());
      return code.toLowerCase();
    }
    const src = parseReferrer(res.referrer);
    if (!src) { settle(storage, 'organic'); return 'organic'; }
    let ok;
    try { ok = await send(src); } catch { ok = false; }
    if (ok === 'synthetic') { settle(storage, 'synthetic'); return 'synthetic'; }
    if (!ok) return 'retry';
    settle(storage, 'sent');
    return 'sent';
  } finally {
    running = false;
  }
}
