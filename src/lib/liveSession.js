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
//
// Added the same evening, from the independent bug hunt of this fix (each
// one run against the real library, bug-hunt-1.9.3-scripts in the notes):
//
//  4. A 429 on the token refresh is not a refusal. auth-js treats every 4xx
//     on the refresh as "the session is dead" and signs the player out; a
//     rate limit says only "not now". guardFetch turns it into a fetch that
//     did not reach the server and sends no refresh until the limit is over.
//  5. kickRefresh(): the 60 s the library sits on a failed refresh is skipped
//     when the phone says it is back (online, the return to the app). Never
//     from a held request itself: a refresh that fails is retried for 25 s
//     and every request waits on it, so asking on each held request made an
//     offline phone hang where it now fails at once (tried, and taken out).
//     supabase.js supplies the function; this file still imports nothing.
//  6. The calls anyone may make (the anon-granted functions the app reaches
//     through this client) are never held: they went through in a lapse
//     before the guard and still do.
//  7. noteSession() does not ask the clock whether a token just handed over
//     is live. A phone whose clock runs an hour fast said "no" to every new
//     token, and the token-back signal never fired there.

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
let lapsed = false            // a request for the shown player was held back and no fresh token has come since
let refreshBlockedUntil = 0   // a 429 on the refresh: no refresh is sent before this
let kick = null               // supabase.js: forget the failed refresh and ask again
let lastKick = 0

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
  if (!shownUserId) { heldBack = 0; lapsed = false }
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
  if (event === 'SIGNED_OUT') { heldBack = 0; lapsed = false; signOutUnheard = true; return null }
  // A token the server has just handed over is live whatever this phone's
  // clock says (TOKEN_REFRESHED, SIGNED_IN). Any other event may carry a
  // session read from the disk, so that one is checked against the clock.
  const fresh = event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN'
  const live = !!(liveUserId && session?.access_token && (fresh || tokenLive(now)))
  if (live) lapsed = false
  if (heldBack > 0 && live) {
    const n = heldBack
    heldBack = 0
    return { userId: liveUserId, heldBack: n }
  }
  return null
}

/** Has a request been held back with no fresh token since? */
export function isLapsed() { return lapsed }

/** supabase.js hands over the function that forgets the failed refresh and asks for the session again. */
export function setRefreshKick(fn) { kick = typeof fn === 'function' ? fn : null }

/**
 * Ask for a fresh token now instead of waiting out the library's 60 s. For
 * the moments the phone says it is back (online, the return to the app): at
 * most every 3 s, only while lapsed (a healthy session is never touched) and
 * never inside a rate limit's wait. Returns whether it asked.
 */
export function kickRefresh(now = Date.now()) {
  if (!kick || !lapsed || !shownUserId) return false
  if (now < refreshBlockedUntil) return false
  if (now - lastKick < 3_000) return false
  lastKick = now
  // Outside the caller's turn: the function calls supabase-js.
  setTimeout(() => { try { Promise.resolve(kick()).catch(() => {}) } catch { /* the next signal asks again */ } }, 0)
  return true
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
// Functions granted to anon that the app calls through this client
// (supabase/prod-snapshot/rpc-grants.json): counts, a question report, the
// sign-up name check, a room lookup, a league's word (league_for_word, v4_6,
// written 9 Dec 2026, not yet applied: until it is, the lookup simply fails
// and the box says leagues are not open). As a stranger they still do their
// job, so a lapse must not stop them (tests/unit/live-session.test.js keeps
// this list inside the granted ones, a pending migration's grant included).
export const ANON_RPC = ['record_funnel_event', 'record_challenge_event', 'report_question', 'username_taken', 'room_lookup', 'league_for_word']
const ANON_OK = new RegExp(`^/rest/v1/rpc/(${ANON_RPC.join('|')})$`)

/** Pure: should this request be held back? */
export function shouldHoldBack({ url, authorization, key, shownUserId: shown, goneUserId: gone = null }) {
  let u
  try { u = new URL(url) } catch { return false }
  if (!DATA_PATH.test(u.pathname) || ANON_OK.test(u.pathname)) return false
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

/** A token refresh the server answered with 429, or one not sent because that limit is still on. */
export class RefreshRateLimitedError extends TypeError {
  constructor() {
    // "Failed to fetch" for the same reason as above: auth-js then keeps the
    // session and tries again later, as it does for a dropped connection.
    super('Failed to fetch: the token refresh is rate limited, tried again later')
    this.name = 'RefreshRateLimitedError'
  }
}

function isRefresh(url) {
  try { const u = new URL(url); return u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'refresh_token' } catch { return false }
}

/** The fetch for createClient's `global.fetch`. */
export function guardFetch(key, baseFetch = (...a) => fetch(...a)) {
  return (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url || String(input))
    if (shouldHoldBack({ url, authorization: headerOf(input, init, 'Authorization'), key, shownUserId, goneUserId })) {
      heldBack += 1
      // Lapsed is about the player on screen: a late read for one who has left asks for no token.
      if (shownUserId) lapsed = true
      let p = ''
      try { p = new URL(url).pathname } catch { /* kept empty */ }
      return Promise.reject(new NoLiveSessionError(p))
    }
    if (isRefresh(url)) {
      // A RATE LIMIT IS NOT A REFUSAL. Only the refresh: a 429 on a sign-in
      // must still reach the sign-in screen, which has its own words for it.
      if (Date.now() < refreshBlockedUntil) return Promise.reject(new RefreshRateLimitedError())
      return Promise.resolve(baseFetch(input, init)).then((res) => {
        if (res && res.status === 429) {
          let wait = 0
          try { wait = Number(res.headers?.get?.('retry-after')) * 1000 } catch { /* no header */ }
          // The server's own wait when it gives one, else a minute; never under 5 s, never over 5 min.
          refreshBlockedUntil = Date.now() + Math.min(Math.max(wait > 0 ? wait : 60_000, 5_000), 300_000)
          throw new RefreshRateLimitedError()
        }
        return res
      })
    }
    return baseFetch(input, init)
  }
}

/** Tests only. */
export function _resetLiveSession() { shownUserId = null; liveUntil = 0; liveUserId = null; heldBack = 0; signOutUnheard = false; goneUserId = null; lapsed = false; refreshBlockedUntil = 0; kick = null; lastKick = 0 }
export function _heldBackCount() { return heldBack }
