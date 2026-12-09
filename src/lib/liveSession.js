// THE LAPSED SIGNED-IN SESSION (9 Dec 2026; Sentry BALL-IQ-3V, 3W, 3X, 36,
// 37, 39, two real players on 1.9.2 and the store reviewer before them).
//
// The app shows a signed-in player from the disk while supabase-js has no
// live token: the access token has expired and the refresh failed on the
// network. supabase-js then sends every request with the anon key as its
// bearer (its fetch wrapper falls back to the key when getSession() gives no
// session), and the database answers "permission denied" (42501), which went
// to Sentry from every read on screen. auth-js also keeps a failed refresh for
// 60 s (REFRESH_FAILURE_COOLDOWN_MS), so after the network returns no new
// refresh goes out for up to a minute and every request in that minute goes
// out as a stranger. Reproduced in WebKit: scripts/repro-lapsed-session.mjs.
//
// So, three small pieces, all here and all without imports (supabase.js and
// useAuth.jsx load this on Home's eager path):
//
//  1. tokenLive(): a synchronous "the access token is good right now", from
//     the last auth event's session and its expiry, checked against the clock
//     at the moment of asking (no event fires when a token quietly expires).
//  2. guardFetch(): the fetch the Supabase client uses. A data request
//     (rest, functions, storage; never auth, which must reach the server to
//     refresh) that is about to leave with the anon key while a signed-in
//     player is on screen is held back and fails like an offline fetch. The
//     app's offline paths already handle that quietly: profile retries, the
//     score outbox, owed streak days, and Sentry's network drop.
//  3. noteSession(): when a live token arrives for the player after something
//     was held back, it says so (useAuth and App reload what was skipped).
//
// A session the server truly refuses: auth-js removes it and sends
// SIGNED_OUT, and useAuth turns that into the guest with the calm "Welcome
// back" prompt. takeSignOut() covers the one it used to miss, at start-up.

let shownUserId = null
let liveUntil = 0
let liveUserId = null
let heldBack = 0
let signOutUnheard = false
// The player who was on screen until a moment ago (9 Dec 2026). Reads for
// them that were waiting inside auth-js when the session went leave with the
// anon key after the sign-out; a guest never asks for that id, so they are
// held back too, until someone else is shown.
let goneUserId = null

/** A request held back because no live token was there to send it with. */
export class NoLiveSessionError extends TypeError {
  constructor(path) {
    // "Failed to fetch" on purpose: every offline path in the app (and the
    // network drop in lib/sentryNormalize.js) already reads it as "did not
    // reach the server", which is true.
    super(`Failed to fetch: held back, no live session (${path || 'request'})`)
    this.name = 'NoLiveSessionError'
  }
}

/** Was this error (a thrown one, or the {message} supabase-js returns) a held-back request? */
export function isHeldBack(err) {
  const m = typeof err === 'string' ? err : String(err?.message ?? '')
  return err?.name === 'NoLiveSessionError' || /NoLiveSessionError|held back, no live session/.test(m)
}

/** useAuth says who is on screen as signed in (null for a guest). */
export function setShownUser(userId) {
  const next = userId || null
  if (!next && shownUserId) goneUserId = shownUserId
  if (next) goneUserId = null
  shownUserId = next
  if (!shownUserId) heldBack = 0
}
export function shownUser() { return shownUserId }

/** Is there an access token good for at least `marginMs` more? */
export function tokenLive(now = Date.now(), marginMs = 10_000) {
  return liveUntil - marginMs > now
}

/**
 * Feed every auth event here. Returns { userId, heldBack } when a live token
 * has just arrived for a player after requests were held back (the caller
 * announces it), else null.
 */
export function noteSession(event, session, now = Date.now()) {
  const exp = Number(session?.expires_at) || 0
  liveUntil = session?.access_token && exp ? exp * 1000 : 0
  liveUserId = session?.user?.id || null
  if (event === 'SIGNED_OUT') { heldBack = 0; signOutUnheard = true; return null }
  if (heldBack > 0 && liveUserId && tokenLive(now)) {
    const n = heldBack
    heldBack = 0
    return { userId: liveUserId, heldBack: n }
  }
  return null
}

/**
 * Was there a SIGNED_OUT that useAuth has not handled? A refresh token the
 * server refuses while the client starts up is removed, with SIGNED_OUT,
 * before useAuth has subscribed; without this the player just became a guest
 * with no word why. useAuth takes it when it handles a SIGNED_OUT itself and
 * when it settles at boot with no session.
 */
export function takeSignOut() {
  const was = signOutUnheard
  signOutUnheard = false
  return was
}

const DATA_PATH = /^\/(rest|functions|storage)\/v1\//

/** Pure: should this request be held back? */
export function shouldHoldBack({ url, authorization, key, shownUserId: shown, goneUserId: gone = null }) {
  let u
  try { u = new URL(url) } catch { return false }
  if (!DATA_PATH.test(u.pathname)) return false
  if (!(!authorization || authorization === `Bearer ${key}`)) return false
  if (shown) return true
  // Signed out a moment ago: a read still naming that player is theirs, not a guest's.
  return !!gone && decodeURIComponent(u.search).includes(gone)
}

function headerOf(input, init, name) {
  try {
    const h = init?.headers
    if (h) {
      if (typeof h.get === 'function') return h.get(name)
      if (Array.isArray(h)) { const e = h.find(([k]) => String(k).toLowerCase() === name.toLowerCase()); return e ? e[1] : null }
      for (const k of Object.keys(h)) if (k.toLowerCase() === name.toLowerCase()) return h[k]
    }
    if (input && typeof input === 'object' && input.headers?.get) return input.headers.get(name)
  } catch { /* unreadable headers: treated as none */ }
  return null
}

/** The fetch for createClient's `global.fetch`. */
export function guardFetch(key, baseFetch = (...a) => fetch(...a)) {
  return (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url || String(input))
    if (shouldHoldBack({ url, authorization: headerOf(input, init, 'Authorization'), key, shownUserId, goneUserId })) {
      heldBack += 1
      let p = ''
      try { p = new URL(url).pathname } catch { /* kept empty */ }
      return Promise.reject(new NoLiveSessionError(p))
    }
    return baseFetch(input, init)
  }
}

/** Tests only. */
export function _resetLiveSession() { shownUserId = null; liveUntil = 0; liveUserId = null; heldBack = 0; signOutUnheard = false; goneUserId = null }
export function _heldBackCount() { return heldBack }
