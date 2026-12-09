import { useState, useEffect, useRef, createContext, useContext } from 'react'
import { defaultAvatarId } from './lib/avatarColour.js'
import { rawAnswered } from './lib/ballIqCard.js'
import * as Sentry from '@sentry/react'
import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { App as CapApp } from '@capacitor/app'
import { SignInWithApple } from '@capacitor-community/apple-sign-in'

import { supabase, readStoredSession, forgetStoredSession } from './supabase.js'
import { recordSignupAttribution } from './lib/firstTouch.js'
import { safeSetItem } from './safeStorage.js'
import { mergeWordleRecords, localBoardLeads } from './lib/wordleStatus.js'
import { perfMark } from './lib/perf.js'
import { isProfaneUsername } from './lib/profanity.js'
import { unregisterPush } from './lib/push.js'
import { syncOwed, clearSyncOwed, markSyncOwed } from './lib/syncOwed.js'
import { serverErrorKey, logServerError } from './lib/serverErrors.js'
import { t } from './i18n/index.js'
import { setShownUser, isHeldBack, takeSignOut, tokenLive, isLapsed, kickRefresh } from './lib/liveSession.js'

// PostHog identity (web only). public/ph.js is consent-gated and never loads
// in the native app, so window.posthog only exists where it may be used. The
// uid is also parked on window so ph.js can identify a player who signed in
// BEFORE they allowed analytics. Account id only — never email or username.
function phIdentify(uid) {
  try {
    if (Capacitor.isNativePlatform?.()) return
    const prev = window.__biqUid || null
    window.__biqUid = uid || null
    const ph = window.posthog
    if (!ph || typeof ph.identify !== 'function') return
    if (uid) ph.identify(uid)
    // Only a real sign-out resets; the listener also reports "no session"
    // for every guest boot, and resetting then would mint a new anonymous id
    // per page load.
    else if (prev) ph.reset()
  } catch { /* analytics must never affect auth */ }
}

// Sprint #94 III3: native OAuth uses a custom URL scheme registered in
// ios/App/App/Info.plist (CFBundleURLTypes). Supabase redirects the auth
// flow to this URI after consent; Capacitor's appUrlOpen handler catches
// it and exchanges the code for a session.
const NATIVE_OAUTH_REDIRECT = 'app.balliq://auth/callback'

// Sprint #96 Track 1: native Apple sign-in uses ASAuthorizationController
// via @capacitor-community/apple-sign-in. The JWT issued by Apple has
// aud = bundle ID (not the Services ID used for the web/browser flow).
// Supabase Auth → Providers → Apple → "Client IDs" must include BOTH
// "app.balliq.signin" (web Services ID) AND "app.balliq" (native bundle
// ID) — comma-separated — or signInWithIdToken rejects the JWT with an
// audience-mismatch error. Verified configured 2026-06-10.
const NATIVE_APPLE_BUNDLE_ID = 'app.balliq'

const AuthContext = createContext(null)

// Per-user localStorage keys cleared on sign-out and account delete to
// prevent User A's data from leaking into User B's session on shared
// devices via hydrate's max/union merges. Device-scoped keys (UX
// preferences and dismiss-flags) are intentionally preserved:
//   - biq_settings, biq_first_tip_shown, biq_rate_shown, biq-splash
//   - biq_onboarded (UX dismiss-flag — same-device sign-out followed by
//     re-sign-in should NOT replay onboarding; the original Phase B
//     inclusion was an over-zealous catch-all and caused real-user
//     replay reports. performDelete clears it explicitly since account
//     deletion is the "nuke everything" path.)
//   - biq_install_dismissed (Sprint #34 BB2: 30-day TTL flag set when
//     the user dismisses the "Install Ball IQ" card in Settings. Install
//     state is per-device — preserving on sign-out matches user intent.)
//   - biq_streak_death_ack (UX dismiss-flag — day number of the last
//     acknowledged streak death; keeps the "streak reset" toast one-shot.
//     Safe across accounts: biq_login_streak IS cleared on sign-out, so a
//     new user's first tick has no cached streak and the death check
//     can't fire until a fresh death lands on a new day number.)
//   - biq_modes_seen (UX dismiss-flag — which More-modes tiles this device has
//     opened, so a "NEW" badge retires itself once seen. Per-device by intent:
//     signing out and back in on your own phone should not re-announce a mode
//     you already played.)
//   - ballIQ_guestMode (handled separately by signOut)
const USER_SCOPED_STATIC_KEYS = [
  'biq_xp',
  'biq_stats',
  'biq_login_streak',
  'biq_streak_owed', // days the streak call failed for (lib/streak.js); another account must never send them
  'biq_iq_history',
  'biq_hotstreak_best',
  'biq_skill_level',
  'biq_profile',
  'biq_review_idx',
  'biq_seen_history_v2',
  'biq_pending_join',
  'biq_last_email',
  'biq_mp_history', // Online-tab h2h ledger — per-user W/L record, must not leak across accounts
  'biq_sync_owed', // a sync this phone owes the account (lib/syncOwed.js); another account must not inherit the mark
  'biq_ledger_reconcile_at', // per-user delta-reconcile throttle — a stale one would suppress the next user's reconcile
  'biq_league_home', // the Home league card's last answer (lib/leagues.js cachedLeagues): one account's league must not show for the next
  'biq_held_toasts', // a milestone held for Home (lib/heldToasts.js): it was this account's, never the next one's
]
const USER_SCOPED_PREFIXES = ['biq_daily_', 'biq_wordle_', 'biq_profile_row_']

// The signed-in player's own profile row as last read, kept on the phone so
// they are still themselves with no network (loadProfile says why). Only what
// the screens draw a person with; never the game state, which has its own
// keys and its own merge. Cleared with the rest on sign-out (the prefix above).
const PROFILE_ROW_KEY = (userId) => `biq_profile_row_${userId}`
const PROFILE_ROW_FIELDS = ['username', 'avatar_id', 'avatar_url', 'total_score', 'games_played', 'correct_answers', 'onboarded_at']
function saveProfileRow(userId, row) {
  try {
    const slim = {}
    for (const k of PROFILE_ROW_FIELDS) if (row?.[k] != null) slim[k] = row[k]
    localStorage.setItem(PROFILE_ROW_KEY(userId), JSON.stringify(slim))
  } catch { /* storage full or off: the stand-in is "Player" again */ }
}
function readProfileRow(userId) {
  try {
    const row = JSON.parse(localStorage.getItem(PROFILE_ROW_KEY(userId)) || 'null')
    return row && typeof row === 'object' ? row : null
  } catch { return null }
}

export function clearAllUserLocalStorage() {
  try {
    for (const k of USER_SCOPED_STATIC_KEYS) localStorage.removeItem(k)
    const matches = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && USER_SCOPED_PREFIXES.some(p => k.startsWith(p))) matches.push(k)
    }
    for (const k of matches) localStorage.removeItem(k)
  } catch {}
}

// HAS THIS PHONE'S COPY OF THE TOTALS BEEN MERGED WITH THE ACCOUNT'S, THIS
// SESSION? (23 Nov 2026.) A finished game writes games played, correct
// answers and the bests to the profile as ABSOLUTE numbers taken from this
// phone. That is only safe after hydrateLocalFromRemote has max-merged the
// account's numbers into the phone's. When the profile read failed at boot
// (a bad connection on a new phone or a reinstall), nothing was merged, the
// phone held near-zero, and one finished game replaced the account's bests
// and its Ball IQ card with that. Writers ask this first and skip the
// absolute write when the answer is no; the XP and score ledgers are sent as
// deltas and are unaffected, and the next good sign-in merge catches the
// totals up.
// THE GUEST FLAG, THROUGH GUARDED STORAGE (23 Nov 2026). These five reads and
// writes sat bare in AuthProvider's boot effect and its sign-in handlers. In
// a browser that blocks storage (Safari "Block All Cookies", Chrome with
// cookies off) reading localStorage THROWS, so the boot effect threw, the
// player got "Something went wrong", and Restart did it again. "Continue as
// guest" was a dead button for the same reason.
const guestFlag = {
  on() { try { return localStorage.getItem('ballIQ_guestMode') === 'true' } catch { return false } },
  set() { try { localStorage.setItem('ballIQ_guestMode', 'true') } catch { /* guest for this session only */ } },
  clear() { try { localStorage.removeItem('ballIQ_guestMode') } catch { /* nothing stored to clear */ } },
}

let _statsHydratedUserId = null
export function statsHydratedFor(userId) { return !!userId && _statsHydratedUserId === userId }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isGuest, setIsGuest] = useState(false)
  // Sprint #100 guest-first: the Login screen is an on-demand overlay, not
  // the app's front door. authPromptOpen drives it; authPromptReason lets a
  // trigger pass context ('online' / 'friends' / 'leaderboard' / 'save' /
  // 'expired') so the overlay can show a reward-framed header.
  const [authPromptOpen, setAuthPromptOpen] = useState(false)
  const [authPromptReason, setAuthPromptReason] = useState(null)
  // Password-recovery flow: supabase fires PASSWORD_RECOVERY when the user
  // arrives via the balliq.app/reset email link (the recovery session is
  // already active); this mounts the new-password overlay app-wide.
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  // Tracks the currently-authenticated userId for hydrate-race protection.
  // hydrateLocalFromRemote captures userId at start; if this ref no longer
  // matches when hydrate runs, the user has signed out or switched accounts
  // mid-flight and hydrate aborts to avoid leaking the previous user's
  // data into the new session. signOut() invalidates this synchronously
  // BEFORE its supabase.auth.signOut() await so any in-flight hydrate
  // resolved during that await window sees the change and bails.
  const activeUserIdRef = useRef(null)

  useEffect(() => {
    if (user?.id) {
      loadProfile(user.id, user)
    } else {
      setProfile(null)
    }
  }, [user?.id])

  useEffect(() => {
    // Sprint #100 guest-first: pre-set guest for instant UI if the user
    // previously chose guest explicitly. We no longer early-return here —
    // getSession + the auth listener ALWAYS run so a guest can convert to
    // an account on demand (via the auth overlay) and be caught below.
    if (guestFlag.on()) setIsGuest(true)

    perfMark('useAuth: getSession() called');

    const applySession = (session) => {
      activeUserIdRef.current = session?.user?.id ?? null
      setShownUser(activeUserIdRef.current)
      setUser(session?.user ?? null)
      // Sprint #61 DD3: tag initial-session user. onAuthStateChange handles
      // subsequent sign-ins / sign-outs.
      if (session?.user) {
        // Clear any stale guest pre-set (line above may have set it from the
        // ballIQ_guestMode flag). The event listener also does this, but the
        // watchdog's optimistic restore below bypasses supabase-js events
        // entirely — without this, a restored user renders with guest chrome.
        setIsGuest(false)
        try { Sentry.setUser({ id: session.user.id, segment: 'authenticated' }) } catch {}
        phIdentify(session.user.id)
      } else {
        // Sprint #100 guest-first: no stored session → land in the app as a
        // guest instead of showing a login wall. The Login screen is now an
        // on-demand overlay (openAuthPrompt), not the front door. Guests can
        // play everything except online MP / friends / leaderboards, and are
        // prompted to sign up only when they reach for those.
        setIsGuest(true)
      }
      setLoading(false)
    }

    // ⚠️ getSession() CAN HANG FOREVER OFFLINE — it does not reject, it just
    // never settles. Measured 2026-08-14 with an expired token and fetch
    // failing: still PENDING at 8.8s, neither resolved nor caught. A bare
    // .then() therefore never runs, `loading` never clears, and since AppGate
    // watchdogs only the PROFILE wait, the user sits on the branded splash
    // indefinitely — no error, no offline play, just the animated bar.
    //
    // That is the ordinary commute case (expired token + tunnel), and it
    // wasted the whole service-worker cache, which holds the app shell, all
    // 110 chunks AND the question bank — everything needed to play offline.
    //
    // So cap the wait and enter as a guest. Local play works immediately; the
    // onAuthStateChange listener below promotes us the moment a real session
    // materialises (TOKEN_REFRESHED fires when the network returns), so a
    // signed-in user loses nothing but the splash.
    let authSettled = false
    const authWatchdog = setTimeout(() => {
      if (authSettled) return
      // ⚠️ SLOW IS NOT SIGNED OUT. A cold start after an app update ALWAYS
      // lands here with an expired access token, so getSession() has to
      // refresh over the network before it settles — and on a busy
      // post-update launch that can outlast this timer. The old fallback
      // dropped straight to guest, which showed a real signed-in player the
      // "Sign in / Create account" card after every single update (verified
      // 2026-09-01: his June session was alive and refreshing server-side the
      // whole time — 107 of his games forked into a guest-local bucket the
      // server never saw). So before demoting anyone, ask the disk: if a
      // session blob exists, show the player as themselves. supabase-js keeps
      // refreshing in the background and the real session state reconciles
      // through applySession/onAuthStateChange; score writes queue in the
      // outbox until the token lands. Guest is now only for people who
      // genuinely have no session.
      readStoredSession().then((stored) => {
        if (authSettled) return
        if (stored?.user) {
          perfMark('useAuth: getSession() slow — restored stored session optimistically')
          applySession({ user: stored.user })
        } else {
          perfMark('useAuth: getSession() TIMED OUT — entering as guest (offline?)')
          applySession(null)
        }
      })
    }, 5000)

    // ⚠️ "NO SESSION" FROM getSession() IS NOT "SIGNED OUT" EITHER (28 Nov 2026).
    // Alex, after an hour on a plane with no wifi: "it just does not save your
    // profile ... and it asked me to save it by logging in, i am logged in i
    // am just offline". With the access token expired (it lasts an hour) and
    // no network, supabase-js cannot refresh, and getSession() does not hang:
    // it RESOLVES with no session and an error, or rejects. Both paths dropped
    // a signed-in player to guest: a stranger's name, the shirt for a face,
    // "Create free account" and "live on this phone only", and every game
    // played went to the guest's side. supabase-js keeps the stored session on
    // a network failure and removes it only when the server refuses it, so the
    // disk is the honest witness, exactly as for the slow start above: a
    // session on disk means show the player as themselves; none means guest.
    const settleWithoutSession = (why) => {
      authSettled = true
      clearTimeout(authWatchdog)
      readStoredSession().then((stored) => {
        if (stored?.user) {
          perfMark(`useAuth: ${why} — restored the stored session (offline?)`)
          applySession({ user: stored.user })
        } else {
          applySession(null)
          // The server refused the stored session while the client started up
          // (lib/liveSession.js takeSignOut): the player was signed in a moment
          // ago, so they get the same calm word as a sign-out mid-session.
          if (takeSignOut()) promptExpired()
        }
      }).catch(() => applySession(null))
    }
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        perfMark(`useAuth: getSession() resolved (user=${!!session?.user})`);
        if (!session?.user) { settleWithoutSession('getSession() gave no session'); return }
        authSettled = true
        clearTimeout(authWatchdog)
        applySession(session)
      })
      .catch((e) => {
        // A rejection is the same failure as the hang, minus the waiting.
        console.warn('[useAuth] getSession failed', e)
        settleWithoutSession('getSession() failed')
      })

    // ⚠️ AN EVENT WITH NO SESSION IS NOT A SIGN-OUT UNLESS IT SAYS SO (28 Nov
    // 2026; reproduced in WebKit with an expired token and no network). The
    // slow-start watchdog above shows a signed-in player as themselves from
    // the disk at 5 s. About a minute later supabase-js gives up refreshing
    // and reports its start-up result, INITIAL_SESSION with no session, and
    // this listener used to take that as "nobody": the player flipped to
    // guest mid-session, with the session still on the phone. That was Alex
    // on a plane. Only SIGNED_OUT ends a session (supabase-js sends it, and
    // removes the stored session, when the server refuses the token or the
    // player signs out). For any other event with no session, the disk
    // decides: a stored session means the player stays who they are.
    const onAuthEvent = (event, session, checked = false) => {
        if (!session?.user && event !== 'SIGNED_OUT' && !checked) {
          readStoredSession().then((stored) => {
            if (!stored?.user) { onAuthEvent(event, session, true); return }
            perfMark(`useAuth: ${event} with no session — kept the stored session (offline?)`)
            authSettled = true
            clearTimeout(authWatchdog)
            if (activeUserIdRef.current !== stored.user.id) applySession({ user: stored.user })
            else setLoading(false)
          }).catch(() => onAuthEvent(event, session, true))
          return
        }
        activeUserIdRef.current = session?.user?.id ?? null
        setShownUser(activeUserIdRef.current)
        setUser(session?.user ?? null)
        if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
        if (session?.user) {
          // Mates' leagues: a guest who signed in to an EXISTING account has a
          // new user id; redeem the claim issued before the sign-in so their
          // memberships and results follow them (lib/leagues.js). Deferred out
          // of this callback: supabase-js must not be called from inside it.
          try {
            if (localStorage.getItem('biq_league_claim')) {
              const uid = session.user.id
              setTimeout(() => {
                import('./lib/leagues.js')
                  .then((m) => m.redeemLeagueClaim(uid))
                  .then((moved) => { if (moved != null) window.dispatchEvent(new CustomEvent('biq:league-claimed', { detail: { moved } })) })
                  .catch(() => {})
              }, 0)
            }
          } catch {}
          setIsGuest(false)
          setAuthPromptOpen(false)   // close the auth overlay on success
          guestFlag.clear()
          // Sprint #61 DD3: attach user id to every Sentry event so the 2am
          // launch-day debugger can answer "who hit this?". main.jsx's
          // beforeSend already strips email + username so this stays
          // PII-safe — id only.
          try { Sentry.setUser({ id: session.user.id, segment: 'authenticated' }) } catch {}
          phIdentify(session.user.id)
          // Sprint #100 guest→account convergence. Guarded by the
          // biq_auth_attempt sentinel (set at the start of every USER-
          // INITIATED sign-in/up) so this runs exactly once per real
          // conversion — NEVER on a silent session restore at launch or a
          // background token refresh (either of which would otherwise wipe
          // a returning user's local stats on every app open).
          //
          //   • New / fresh account  → ABSORB. We do NOT clear the user-
          //     scoped localStorage; hydrate's max-merge carries the guest's
          //     XP / stats / streak up into the 0/0 server account and
          //     pushes it on the next sync. The try-before-signup payoff,
          //     identical for email and social.
          //   • Existing account     → WIPE the guest-scoped localStorage so
          //     the real account's remote data is authoritative and a
          //     throwaway guest session can't pollute it. (Also fixes a
          //     latent bug where guest→signin merged into real stats.)
          //
          // Discriminator: account age. created_at is the auth.users
          // creation time, fixed at signup — a brand-new account is < 2 min
          // old; a returning user's is older. The legacy email-signup
          // sentinel also forces "new". biq_pending_join is preserved across
          // a wipe so a guest who followed an invite link, then signed in,
          // still lands in the room.
          try {
            // medical auth-session (low): the sentinel used to be a bare '1'
            // that was never cleared on a failed/cancelled attempt, so it
            // could linger for days and mis-fire the migration on a much
            // later unrelated SIGNED_IN. Now a timestamp with a 10-minute
            // TTL — abandoned attempts expire on their own. ('1' accepted
            // one release for pre-deploy stragglers.)
            const attemptRaw = localStorage.getItem('biq_auth_attempt')
            if (attemptRaw) localStorage.removeItem('biq_auth_attempt') // consume on ANY sign-in, fresh or stale
            const attemptFresh = attemptRaw === '1'
              || (Number(attemptRaw) > 0 && Date.now() - Number(attemptRaw) < 600000)
            if (attemptFresh) {
              const createdAtMs = Date.parse(session.user.created_at || '') || 0
              const isFreshAccount = createdAtMs > 0 && (Date.now() - createdAtMs) < 120000
              const explicitSignup = localStorage.getItem('biq_signup_pending_clear') === '1'
              const isNewSignup = explicitSignup || isFreshAccount
              // First-touch source for the new account (web only, insert-once).
              // Fire-and-forget: attribution must never block or break sign-in.
              if (isNewSignup) recordSignupAttribution(supabase, session.user.id)
              if (!isNewSignup) {
                // Preserve a few keys across the existing-account wipe:
                //   • biq_pending_join — an invite-link guest still lands in
                //     the room they were headed to.
                //   • TODAY's Footle + Daily-7 — a guest who just played
                //     today's puzzles shouldn't lose them merely by signing
                //     in (1.0.2 fix for "Footle doesn't save"). hydrate's
                //     max-merge still lets the account's own remote state win
                //     if it already completed today on another device, so this
                //     only rescues the same-day progress the guest can see.
                const todayKey = (() => {
                  const d = new Date()
                  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                })()
                const preserve = {}
                for (const k of ['biq_pending_join', `biq_wordle_${todayKey}`, `biq_daily_${todayKey}`]) {
                  try { const v = localStorage.getItem(k); if (v != null) preserve[k] = v } catch {}
                }
                clearAllUserLocalStorage()
                for (const k of Object.keys(preserve)) {
                  try { localStorage.setItem(k, preserve[k]) } catch {}
                }
              } else if (!explicitSignup) {
                // Fresh SOCIAL sign-up (Apple/Google). Email sign-ups already
                // chose a username at the Login screen (explicitSignup); social
                // ones land on a server default (player_xxxxx). Flag the
                // one-time "pick your username" step — App shows it once
                // authProfile resolves, and clears the flag when done. (1.0.2
                // Feature E.)
                try { localStorage.setItem('biq_needs_username', '1') } catch {}
              }
              // else: new account → keep guest-local; hydrate absorbs it.
              localStorage.removeItem('biq_signup_pending_clear')
            }
          } catch {}
        } else {
          try { Sentry.setUser(null) } catch {}
          phIdentify(null)
          // Sprint #100 guest-first: after sign-out or session expiry, drop
          // the user back into the app as a guest (not a login wall).
          setIsGuest(true)
        }
        setLoading(false)

        // Distinguish intentional signOut from Supabase-driven session
        // expiry (refresh token TTL, multi-device rotation invalidation,
        // server-side revocation). signOut() and performDelete() set a
        // localStorage sentinel with a fresh timestamp right before
        // calling supabase.auth.signOut(); if the flag is absent or
        // older than 5s when SIGNED_OUT fires, this was expiry. On expiry
        // we open the auth overlay with an "expired" reason so the user can
        // re-authenticate without losing their place (they're now a guest).
        if (event === 'SIGNED_OUT') {
          takeSignOut()   // heard here; the boot path must not say it twice
          promptExpired()
        }
    }
    function promptExpired() {
      let intentional = false
      try {
        const flagAt = parseInt(localStorage.getItem('biq_signout_intentional_at') || '0', 10)
        intentional = flagAt > 0 && (Date.now() - flagAt) < 5000
      } catch {}
      if (!intentional) {
        try { window.dispatchEvent(new CustomEvent('biq:session-expired')) } catch {}
        setAuthPromptReason('expired')
        setAuthPromptOpen(true)
      }
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => onAuthEvent(event, session))

    return () => { clearTimeout(authWatchdog); subscription.unsubscribe() }
  }, [])

  // A failed profile read is tried again, twice: after 4 s and after 20 s.
  // Until one succeeds the player sees the stand-in and nothing is merged.
  function retryLoadProfile(userId, userObj, attempt) {
    if (attempt >= 2) return
    setTimeout(() => {
      if (activeUserIdRef.current === userId) loadProfile(userId, userObj, attempt + 1)
    }, attempt === 0 ? 4000 : 20000)
  }

  // ...and again when the phone comes back: a cold start in a tunnel outlasts
  // both timers, the token refresh keeps the same user id, and nothing else
  // re-ran the load, so the whole session went unmerged (and so unsaved, see
  // statsHydratedFor). At most once every fifteen seconds.
  const lastLoadRef = useRef({ userId: null, userObj: null, at: 0 })
  useEffect(() => {
    const again = () => {
      const { userId, userObj, at } = lastLoadRef.current
      // Merged already and nothing owed: nothing to do. A sync still owed
      // (lib/syncOwed.js) is the other reason to read again: the read runs the
      // catch-up a cold start would.
      if (!userId || activeUserIdRef.current !== userId || (statsHydratedFor(userId) && !syncOwed())) return
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      if (Date.now() - at < 15000) return
      loadProfile(userId, userObj, 1)
    }
    // THE TOKEN IS BACK after reads were held back for want of one (9 Dec
    // 2026, lib/liveSession.js): read the profile again for the same player,
    // whatever the throttle says. Its hydrate sends the owed streak days and
    // the ledgers; App flushes the score outbox and saves the push token.
    const back = (e) => {
      const { userId, userObj } = lastLoadRef.current
      if (!userId || e?.detail?.userId !== userId || activeUserIdRef.current !== userId) return
      loadProfile(userId, userObj, 1)
    }
    // Coming back to the app with a dead token: ask for the session, which
    // refreshes it. supabase-js does this itself on visibilitychange; the
    // native resume is the second witness, in case a WebView misses that one.
    let resumeSub = null
    if (Capacitor.isNativePlatform?.()) {
      try {
        resumeSub = CapApp.addListener('resume', () => {
          if (!activeUserIdRef.current) return
          // Lapsed: skip the library's 60 s and refresh now. Otherwise only ask when the clock says the token has run out.
          if (isLapsed()) kickRefresh()
          else if (!tokenLive()) supabase.auth.getSession().catch(() => {})
        })
      } catch { /* no App plugin: visibilitychange still covers it */ }
    }
    window.addEventListener('online', again)
    document.addEventListener('visibilitychange', again)
    window.addEventListener('biq:session-back', back)
    return () => {
      window.removeEventListener('online', again); document.removeEventListener('visibilitychange', again)
      window.removeEventListener('biq:session-back', back)
      Promise.resolve(resumeSub).then((h) => h?.remove?.()).catch(() => {})
    }
    // loadProfile is a fresh function each render but reads only refs and setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loadProfile(userId, userObj, attempt = 0) {
    lastLoadRef.current = { userId, userObj, at: Date.now() }
    const metaUsername = userObj?.user_metadata?.username
    const fallbackProfile = {
      id: userId,
      username: metaUsername || 'Player',
      // ⚠️ Not '⚽'. Every new account used to be seeded with the legacy emoji,
      // which hashes to ONE colour (c09 forest) — so everyone looked the same until
      // their row loaded. defaultAvatarId existed for exactly this and was never
      // called.
      avatar_id: defaultAvatarId(userId),
      total_score: 0,
      games_played: 0,
      correct_answers: 0,
      // ⚠️ A STAND-IN, NOT THE ROW (22 Nov 2026). Shown while the real
      // profile loads, and it has no onboarded_at. The onboarding sync in
      // App.jsx read that as "this account never finished the intro" and
      // wrote the date at once, often before the session token was ready
      // (the slow-start path restores the user from disk first), so the
      // database answered as to a stranger: "permission denied for table
      // profiles" (Sentry BALL-IQ-36 and -37, 15 events from 10 players).
      // Anything that writes back must wait for the real row.
      _placeholder: true,
    }
    // THE LAST ROW THIS PHONE READ IS THE BETTER STAND-IN (28 Nov 2026). With
    // no network the read below fails, and the stand-in above is "Player" with
    // a default avatar: Alex's own name and avatar were gone on the plane. The
    // row is kept on the phone after every good read (saveProfileRow) and
    // shown here until the next one. Still marked _placeholder, so nothing
    // writes it back and nothing merges from it.
    const cachedRow = readProfileRow(userId)
    const standIn = cachedRow ? { ...fallbackProfile, ...cachedRow, id: userId, _placeholder: true } : fallbackProfile
    // Only on the first try: a retry must not flash the stand-in over a
    // profile that is already on screen.
    if (attempt === 0) setProfile(standIn)

    try {
      // Phase I cutover: profile metadata + aggregate stats live on `profiles`;
      // game state (daily_*, wordle_state, login_streak) lives on
      // `user_game_state`. Fetch both in parallel and merge so the rest of
      // the app continues to see a unified `profile.*` shape.
      const [profileResult, gameStateResult] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('user_game_state').select('*').eq('user_id', userId).maybeSingle(),
      ])

      const { data: profileData, error: profileError, status: profileStatus } = profileResult
      const { data: gameStateData, error: gameStateError, status: gameStateStatus } = gameStateResult

      // AN ANSWER FOR A PLAYER WHO IS NO LONGER HERE IS NOBODY'S (9 Dec 2026).
      // A read still being retried when the player signed out came back
      // refused, and was logged and sent to Sentry as this player's error.
      // Nothing below may run for them: no report, no retry, no merge.
      if (activeUserIdRef.current !== userId) return

      if (profileError) {
        // Not hydrated: statsHydratedFor() stays false, so nothing writes this
        // phone's totals over the account's (see the note at its definition).
        if (isHeldBack(profileError)) {
          // No live token (lib/liveSession.js): not an error. The read runs
          // again when the token is back ('biq:session-back' below).
          console.warn('[loadProfile] held back: no live session yet', { userId })
        } else {
          console.error('[loadProfile] profiles error', { userId, status: profileStatus, code: profileError.code, message: profileError.message, details: profileError.details, hint: profileError.hint })
          Sentry.captureException(profileError, { tags: { area: 'load-profile' } })
        }
        retryLoadProfile(userId, userObj, attempt)
        return
      }
      if (!profileData) {
        console.warn('[loadProfile] no profile row found for user — keeping metadata fallback', { userId, username: metaUsername })
        // Silent-empty signal: an authenticated user with no profile row means
        // the on-signup trigger never fired or RLS is blocking SELECT. User
        // experience degrades silently to "Player" fallback; Sentry alert
        // routes the regression.
        Sentry.captureMessage('Empty result: profiles row missing for authenticated user', {
          level: 'warning',
          tags: { check: 'empty-profile' },
          extra: { user_id: userId },
        })
        return
      }

      // user_game_state failure is non-fatal: keep going with profile-only
      // data. UI shows fallback/empty for daily/wordle/streak; hydrate falls
      // back to local biq_* cache if present.
      let gameState = null
      if (gameStateError) {
        console.error('[loadProfile] user_game_state error (non-fatal)', { userId, status: gameStateStatus, code: gameStateError.code, message: gameStateError.message })
        if (!isHeldBack(gameStateError)) Sentry.captureException(gameStateError, { tags: { area: 'load-game-state' } })
      } else if (!gameStateData) {
        console.warn('[loadProfile] no user_game_state row for user — trigger should have created one', { userId })
        Sentry.captureMessage('Empty result: user_game_state row missing for authenticated user', {
          level: 'warning',
          tags: { check: 'empty-user-game-state' },
          extra: { user_id: userId },
        })
      } else {
        gameState = gameStateData
      }

      // Merge: profile fields, then explicitly source the 5 game-state
      // columns from gameState. Sprint #69 KK2 dropped these columns from
      // profiles, so the spread no longer carries them — but keep the
      // explicit assignment for shape stability and so a user_game_state
      // fetch failure leaves the keys as undefined (not stale).
      const merged = {
        ...profileData,
        daily_scores:        gameState?.daily_scores,
        daily_wrong_answers: gameState?.daily_wrong_answers,
        daily_all_answers:   gameState?.daily_all_answers,
        wordle_state:        gameState?.wordle_state,
        login_streak:        gameState?.login_streak,
        username: profileData.username || metaUsername || 'Player',
        // The game-state READ failed. That is not an account with no days in
        // it: hydrate must not treat every day on this phone as unsynced.
        _gameStateUnread: !!gameStateError,
      }
      setProfile(merged)
      saveProfileRow(userId, profileData)
      // Cross-device sync: max-merge local <-> remote so signing in on a fresh
      // device (or PWA install) restores progress, while never losing newer
      // local progress that hasn't synced yet.
      hydrateLocalFromRemote(userId, merged).catch(e => {
        console.error('[hydrate] failed', e?.message || e)
        Sentry.captureException(e, { tags: { area: 'hydrate' } })
      })
    } catch (e) {
      console.error('[loadProfile] exception', { userId, error: e })
      retryLoadProfile(userId, userObj, attempt)
    }
  }

  // Cross-device sync: takes max(local, remote) for each tracked field and
  // writes the result to localStorage. Read-only with respect to Supabase —
  // saveStats (App.jsx) is the canonical writer via atomic delta RPCs. After
  // resolving, dispatches a custom 'biq:hydrated' event so AppInner can
  // refresh its in-memory xp/stats state (its useState initializers ran once
  // at mount with whatever was in localStorage at the time, so we need to
  // push the new values back through).
  //
  // Why no back-sync to Supabase: previously this function did
  // `update(profiles) SET total_score = finalTotalCorrect` etc. when local
  // was higher than remote. That created a race: if the user reset Supabase
  // to zero (or another device wrote fresh values) while localStorage still
  // held an old higher value, hydration would silently restore the old
  // values, undoing the reset/write. Local-only merge is safe because
  // genuinely-ahead local values get pushed up by the next saveStats RPC.
  //
  // Failure modes:
  //   - Network error reading remote: hydration is a no-op, local values stay
  //     intact. App continues to work offline.
  //   - Empty remote stats column (existing pre-migration users): treated as
  //     {} so local values dominate locally; remote catches up via saveStats.
  async function hydrateLocalFromRemote(userId, remoteProfile) {
    if (!remoteProfile) return
    // Hydrate-race guard: if the active userId no longer matches the one
    // this hydrate was started for, bail without writing. Prevents an
    // in-flight hydrate (started after sign-in's profiles SELECT) from
    // repopulating biq_* keys after a fast sign-out has already wiped
    // them. Diagnostic warning kept enabled in production — if this
    // ever fires we want visibility.
    if (activeUserIdRef.current !== userId) {
      console.warn('[hydrate] aborted — userId changed mid-flight', {
        capturedUserId: userId,
        currentUserId: activeUserIdRef.current,
      })
      return
    }

    let localXp = 0
    try { localXp = parseInt(localStorage.getItem('biq_xp') || '0', 10) || 0 } catch {}
    let localStats = {}
    try { localStats = JSON.parse(localStorage.getItem('biq_stats') || '{}') || {} } catch {}

    const remoteXp = remoteProfile.xp || 0
    const remoteTotalScore = remoteProfile.total_score || 0
    const remoteGamesPlayed = remoteProfile.games_played || 0
    const remoteCorrectAnswers = remoteProfile.correct_answers || 0
    const remoteStats = (remoteProfile.stats && typeof remoteProfile.stats === 'object') ? remoteProfile.stats : {}

    // Per-field max
    const finalXp = Math.max(localXp, remoteXp)
    const finalGamesPlayed = Math.max(localStats.gamesPlayed || 0, remoteGamesPlayed)
    // totalCorrect tracked locally is the canonical "running correct-answers" count;
    // remote stores the same number under both total_score (delta-incremented) and
    // correct_answers (snapshot). Pull max of all three.
    const finalTotalCorrect = Math.max(
      localStats.totalCorrect || 0,
      remoteTotalScore,
      remoteCorrectAnswers
    )
    const bestKeys = ['bestScore', 'bestStreak', 'bestIQ', 'bestHotStreak', 'bestTrueFalse', 'totalAnswered']
    const finalStats = { ...localStats, gamesPlayed: finalGamesPlayed, totalCorrect: finalTotalCorrect }
    for (const k of bestKeys) {
      finalStats[k] = Math.max(localStats[k] || 0, remoteStats[k] || 0)
    }

    // catStats (per-competition {c,a,d}) powers the Ball IQ card. It's a jsonb
    // map, not a scalar, so it needs its own merge: pick the fuller record per
    // cat so a fresh install / new device restores it from remote, while a
    // device with more local play keeps its higher counts. Without this the
    // card resets to a flat all-baseline on every reinstall.
    //
    // ⚠️ THE TIEBREAK IS rawAnswered, NOT `a` — and this is load-bearing.
    // `a` used to grow with every answer, so it doubled as "how much does this
    // record know". It no longer does: since 2026-09-10 new play only ever
    // writes the raw `d` counts and `a` is a FROZEN legacy value (see
    // recordAnswers). Comparing `a` would compare two stale numbers and could
    // hand the merge to whichever device played LESS — silently discarding a
    // session's worth of answers on the next sync. rawAnswered is max(d, a),
    // so it tracks total evidence under both schemes.
    //
    // `d` buckets are then merged bucket-by-bucket by count. The two devices
    // hold overlapping views of ONE account's history, so max is right and
    // adding is not: summing would count the same answer once per device.
    const localCat = (localStats.catStats && typeof localStats.catStats === 'object') ? localStats.catStats : {}
    const remoteCat = (remoteStats.catStats && typeof remoteStats.catStats === 'object') ? remoteStats.catStats : {}
    const mergedCat = {}
    for (const cat of new Set([...Object.keys(localCat), ...Object.keys(remoteCat)])) {
      const l = localCat[cat] || { c: 0, a: 0 }
      const r = remoteCat[cat] || { c: 0, a: 0 }
      const base = (rawAnswered(r) > rawAnswered(l)) ? r : l
      const other = base === r ? l : r
      const d = { ...(base.d || {}) }
      for (const [k, ob] of Object.entries(other.d || {})) {
        if (!Array.isArray(ob)) continue
        const bb = d[k]
        if (!Array.isArray(bb) || (ob[1] || 0) > (bb[1] || 0)) d[k] = ob
      }
      mergedCat[cat] = Object.keys(d).length ? { ...base, d } : base
    }
    finalStats.catStats = mergedCat

    // Write to localStorage. Hydration is intentionally read-only with respect
    // to Supabase for ABSOLUTE values: saveStats (App.jsx) is the canonical
    // writer for aggregate snapshots. Letting hydration write absolutes back
    // creates a race where stale localStorage values can overwrite
    // freshly-zeroed or freshly-incremented Supabase values.
    safeSetItem('biq_xp', String(finalXp))
    safeSetItem('biq_stats', JSON.stringify(finalStats))

    // ⚠️ DELTA LEDGERS CANNOT SELF-HEAL — reconcile them here, as deltas.
    // xp and total_score are written by atomic delta RPCs (increment_xp /
    // increment_score) that no-op for guests. Every game finished while the
    // app wrongly believed the player was a guest (the false-logout boot bug,
    // 2026-09-01) is a delta the server never received and never will:
    // snapshot columns (games_played, stats jsonb) converge on the next
    // signed-in save, but a delta ledger stays short forever. Measured on the
    // player who reported it: device 10,961 XP, server 4,591 — his friends saw
    // a card 6,370 XP poorer than the one he sees.
    // Pushing the DEFICIT as a delta is safe against the clobber race the
    // note above guards: adds compose with concurrent adds from other
    // devices, unlike an absolute SET. The one residual risk is double-adding
    // if two boots race the same deficit, so a short-lived marker suppresses
    // repeat pushes while one is in flight.
    try {
      const RECONCILE_FLAG = 'biq_ledger_reconcile_at'
      const lastAt = parseInt(localStorage.getItem(RECONCILE_FLAG) || '0', 10) || 0
      const xpDeficit = finalXp - remoteXp
      const scoreDeficit = finalTotalCorrect - remoteTotalScore
      // Nothing short on the account: whatever was owed (lib/syncOwed.js) has
      // arrived. Short and inside the five minutes: still owed, the next
      // return of the phone tries again.
      let settled = xpDeficit <= 0 && scoreDeficit <= 0
      if (!settled && Date.now() - lastAt > 5 * 60 * 1000) {
        safeSetItem(RECONCILE_FLAG, String(Date.now()))
        let failed = false
        if (xpDeficit > 0) {
          const { error } = await supabase.rpc('increment_xp', { user_id: userId, xp_delta: xpDeficit })
          if (error) { failed = true; console.warn('[hydrate] xp reconcile failed', error.message); Sentry.captureException(error, { tags: { area: 'hydrate-xp' } }) }
        }
        if (scoreDeficit > 0) {
          const { error } = await supabase.rpc('increment_score', { user_id: userId, score_delta: scoreDeficit })
          if (error) { failed = true; console.warn('[hydrate] score reconcile failed', error.message); Sentry.captureException(error, { tags: { area: 'hydrate-score' } }) }
        }
        settled = !failed
      }
      if (settled) clearSyncOwed()
    } catch { /* reconcile is best-effort; the next hydrate retries */ }

    // ── Phase 5v: cross-device sync for daily/wordle ──
    // (login_streak removed from hydrate in Phase G — handled by the
    //  tick_login_streak RPC instead.) These two remaining categories are
    // per-day-keyed, so union-merge is safe — there's no "delete a day"
    // operation that a stale local value could undo. Local-only days
    // back-sync up.

    // ⚠️ ONLY WITH A REAL READ (23 Nov 2026). A failed user_game_state read
    // arrived here as "no days on the server", so every day on this phone
    // looked unsynced and was sent up, and upsert_wordle_state replaces the
    // day outright: a stale board here could overwrite another phone's win.
    // The totals above are merged; the days wait for the next good read.
    if (remoteProfile._gameStateUnread) {
      _statsHydratedUserId = userId   // see the note at the full dispatch below
      try {
        window.dispatchEvent(new CustomEvent('biq:hydrated', { detail: { xp: finalXp, stats: finalStats, dailyScores: null, wordleState: null, loginStreak: null, partial: true } }))
      } catch {}
      return
    }

    // Daily scores (score per YMD) AND daily wrongAnswers (array per YMD).
    // Phase 5w followup added the wrongAnswers sync; folded into the same
    // merge pass so each per-day localStorage write happens once with
    // both fields. The two remote columns are independent; the local
    // representation keeps both in the same biq_daily_<ymd> record.
    const remoteDailyScores = (remoteProfile.daily_scores && typeof remoteProfile.daily_scores === 'object')
      ? remoteProfile.daily_scores : {}
    const localDailyScores = readLocalMap(/^biq_daily_(\d{4}-\d{2}-\d{2})$/, p => (typeof p?.score === 'number' ? p.score : null))
    const mergedDailyScores = { ...localDailyScores, ...remoteDailyScores }

    const remoteDailyWA = (remoteProfile.daily_wrong_answers && typeof remoteProfile.daily_wrong_answers === 'object')
      ? remoteProfile.daily_wrong_answers : {}
    const localDailyWA = readLocalMap(
      /^biq_daily_(\d{4}-\d{2}-\d{2})$/,
      p => (Array.isArray(p?.wrongAnswers) && p.wrongAnswers.length > 0 ? p.wrongAnswers : null)
    )
    const mergedDailyWA = { ...localDailyWA, ...remoteDailyWA }

    // Phase 5x: full per-question review. allAnswers is the source of
    // truth for the Daily review screen; wrongAnswers is now derivable
    // (filter !isCorrect) but kept in parallel for legacy paths.
    const remoteDailyAA = (remoteProfile.daily_all_answers && typeof remoteProfile.daily_all_answers === 'object')
      ? remoteProfile.daily_all_answers : {}
    const localDailyAA = readLocalMap(
      /^biq_daily_(\d{4}-\d{2}-\d{2})$/,
      p => (Array.isArray(p?.allAnswers) && p.allAnswers.length > 0 ? p.allAnswers : null)
    )
    const mergedDailyAA = { ...localDailyAA, ...remoteDailyAA }

    // One write per day with all three fields. Skip orphan WA/AA entries
    // that somehow lack a score (shouldn't happen, defensive).
    const allDailyDays = new Set([
      ...Object.keys(mergedDailyScores),
      ...Object.keys(mergedDailyWA),
      ...Object.keys(mergedDailyAA),
    ])
    for (const ymd of allDailyDays) {
      const score = mergedDailyScores[ymd]
      if (typeof score !== 'number') continue
      const wrongs = mergedDailyWA[ymd]
      const all = mergedDailyAA[ymd]
      const record = { score }
      if (wrongs) record.wrongAnswers = wrongs
      if (all) record.allAnswers = all
      safeSetItem(`biq_daily_${ymd}`, JSON.stringify(record))
    }

    // Back-sync: one-time per device per user. Pre-launch, no need to
    // batch — at worst a few dozen rows. Flag for batching (chunks of
    // 50 with a delay) if/when this becomes load-bearing.
    const localOnlyDailyDays = Object.keys(localDailyScores).filter(d => !(d in remoteDailyScores))
    if (localOnlyDailyDays.length > 0) {
      Promise.all(localOnlyDailyDays.map(d =>
        supabase.rpc('upsert_daily_score', { p_ymd: d, p_score: localDailyScores[d] })
          .then(({ error }) => { if (error) { console.warn('[hydrate back-sync daily]', d, error.message); Sentry.captureException(error, { tags: { area: 'hydrate-back-sync' } }); markSyncOwed() } })
      )).catch(e => console.warn('[hydrate back-sync daily]', e?.message || e))
    }
    const localOnlyDailyWADays = Object.keys(localDailyWA).filter(d => !(d in remoteDailyWA))
    if (localOnlyDailyWADays.length > 0) {
      Promise.all(localOnlyDailyWADays.map(d =>
        supabase.rpc('upsert_daily_wrong_answers', { p_ymd: d, p_wrongs: localDailyWA[d] })
          .then(({ error }) => { if (error) { console.warn('[hydrate back-sync daily wa]', d, error.message); Sentry.captureException(error, { tags: { area: 'hydrate-back-sync' } }); markSyncOwed() } })
      )).catch(e => console.warn('[hydrate back-sync daily wa]', e?.message || e))
    }
    const localOnlyDailyAADays = Object.keys(localDailyAA).filter(d => !(d in remoteDailyAA))
    if (localOnlyDailyAADays.length > 0) {
      Promise.all(localOnlyDailyAADays.map(d =>
        supabase.rpc('upsert_daily_all_answers', { p_ymd: d, p_answers: localDailyAA[d] })
          .then(({ error }) => { if (error) { console.warn('[hydrate back-sync daily aa]', d, error.message); Sentry.captureException(error, { tags: { area: 'hydrate-back-sync' } }); markSyncOwed() } })
      )).catch(e => console.warn('[hydrate back-sync daily aa]', e?.message || e))
    }

    // Wordle state (full {guesses, status} per YMD).
    const remoteWordleState = (remoteProfile.wordle_state && typeof remoteProfile.wordle_state === 'object')
      ? remoteProfile.wordle_state : {}
    const localWordleState = readLocalMap(/^biq_wordle_(\d{4}-\d{2}-\d{2})$/, p => (
      p && Array.isArray(p.guesses) && typeof p.status === 'string' ? p : null
    ))
    // Remote wins, but keeps a local answer / arc stamp it lacks, and yields
    // to a local board that is the same game further along (wordleStatus.js).
    const mergedWordleState = mergeWordleRecords(localWordleState, remoteWordleState)
    for (const [ymd, st] of Object.entries(mergedWordleState)) {
      safeSetItem(`biq_wordle_${ymd}`, JSON.stringify(st))
    }
    // Days the server lacks, and days where this phone's board is the same
    // game further along (wordleStatus.js localBoardLeads).
    const localOnlyWordleDays = Object.keys(localWordleState).filter(d => !(d in remoteWordleState) || localBoardLeads(localWordleState[d], remoteWordleState[d]))
    if (localOnlyWordleDays.length > 0) {
      Promise.all(localOnlyWordleDays.map(d =>
        supabase.rpc('upsert_wordle_state', { p_ymd: d, p_state: localWordleState[d] })
          .then(({ error }) => { if (error) { console.warn('[hydrate back-sync wordle]', d, error.message); Sentry.captureException(error, { tags: { area: 'hydrate-back-sync' } }); markSyncOwed() } })
      )).catch(e => console.warn('[hydrate back-sync wordle]', e?.message || e))
    }

    // ⚠️ THE STREAK IS READ BACK HERE, AND THIS COMMENT USED TO BE A LIE.
    // Phase G removed login_streak from hydrate "because tick_login_streak is
    // the single source of truth" and "AppInner's tickLoginStreak useEffect
    // calls the RPC after auth settles". THAT useEffect DOES NOT EXIST — the
    // tick fires in exactly one place, on daily-puzzle completion. So nothing
    // fed the streak display on a device whose localStorage did not already
    // have it, and a signed-in player with {streak: 1, best: 58} on the server
    // was shown "0 day streak - play one puzzle to light it", beside a History
    // strip painting their own green squares. Any reinstall or new phone.
    //
    // Hydrate still does not WRITE it — the RPC keeps that job, and opening
    // the app must never extend a streak. This is a read, passed to the UI to
    // display through liveStreak(). See src/lib/streak.js.

    // Notify AppInner — its xp/stats/dailyHistory useState initializers
    // already ran with the pre-hydration localStorage values, so they need
    // a kick to pick up the freshly-merged numbers.
    // From here this phone's totals contain the account's, and the event below
    // puts them in the app's state in the same breath: a finished game may now
    // write them back as absolutes (statsHydratedFor). Set HERE, not where the
    // merge is stored: between the two this function awaits the ledger
    // top-up, and a game finished in that gap would have written the app's
    // still-unmerged numbers.
    _statsHydratedUserId = userId
    try {
      window.dispatchEvent(new CustomEvent('biq:hydrated', {
        detail: {
          xp: finalXp,
          stats: finalStats,
          dailyScores: mergedDailyScores,
          wordleState: mergedWordleState,
          loginStreak: remoteProfile?.login_streak || null,
        },
      }))
    } catch {}
  }

  // Scan localStorage for keys matching `pattern`. For each match, parse
  // the stored JSON and run `extract` to either pluck a value or reject
  // (return null). Returns a {ymd: value} map. Used by hydrate for
  // daily_scores / wordle_state local-side reads.
  function readLocalMap(pattern, extract) {
    const out = {}
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        const m = k && k.match(pattern)
        if (!m) continue
        try {
          const p = JSON.parse(localStorage.getItem(k))
          const v = extract(p)
          if (v !== null && v !== undefined) out[m[1]] = v
        } catch {}
      }
    } catch {}
    return out
  }

  async function signUp(email, password, username) {
    Sentry.addBreadcrumb({ category: 'auth', message: 'sign-up attempted', level: 'info' })
    // Sprint #100: mark a user-initiated auth so the SIGNED_IN handler runs
    // the guest→account migration exactly once (and not on session restore).
    try { localStorage.setItem('biq_auth_attempt', String(Date.now())) } catch {}
    // emailRedirectTo lands the confirm link on a GAME path (/play), not the
    // Site URL (=/ marketing). Marketing renders WITHOUT AuthProvider, so the
    // session token Supabase appends to the redirect hash would go unconsumed —
    // the user would confirm, land on the landing page, and still not be logged
    // in. /play mounts GameRoot → useAuth picks up the session → SIGNED_IN runs
    // the guest→account migration. Harmless if not yet allowlisted (Supabase
    // falls back to Site URL = today's behaviour); takes effect once
    // https://balliq.app/play is added to Auth → URL Configuration → Redirect URLs.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: username },
        emailRedirectTo: 'https://balliq.app/play',
      }
    })
    if (error) return { error }
    // Prefill the return trip: signup forces an email-confirm round trip that
    // bounces through the browser, so when the user comes back to sign in the
    // address should already be waiting in the form (signIn persists this on
    // success; the signup path previously never did).
    safeSetItem('biq_last_email', email)
    // Sprint #76 RR1: schedule a clear of guest-progress local-storage on
    // the next sign-in. Done at first-signin (not now) because the user
    // is still in guest mode between this signUp and email confirmation —
    // wiping immediately would clear their session state mid-browse.
    //
    // Only set on REAL new signups. Supabase's enumeration-protection
    // returns success with data.user.identities=[] when the email is
    // already registered; that path is handled in Login.jsx with a
    // clarifying message and shouldn't trigger a guest-progress wipe.
    try {
      if (Array.isArray(data?.user?.identities) && data.user.identities.length > 0) {
        localStorage.setItem('biq_signup_pending_clear', '1')
      }
    } catch {}
    return { data }
  }

  // Mates' leagues: before an ANONYMOUS player signs in to an account, issue a
  // single-use claim for their league rows (redeemed in the SIGNED_IN handler
  // above). Only for a league member; never waits more than 2.5 s; a failure
  // costs the guest's league history, never the sign-in.
  async function prepareLeagueClaimIfAnon() {
    try {
      if (!user?.is_anonymous || localStorage.getItem('biq_league_member') !== '1') return
      const m = await import('./lib/leagues.js')
      await Promise.race([m.prepareLeagueClaim(user.id), new Promise((r) => setTimeout(r, 2500))])
    } catch {}
  }

  async function signIn(email, password) {
    Sentry.addBreadcrumb({ category: 'auth', message: 'sign-in attempted', level: 'info' })
    try { localStorage.setItem('biq_auth_attempt', String(Date.now())) } catch {}
    await prepareLeagueClaimIfAnon()
    const result = await supabase.auth.signInWithPassword({ email, password })
    if (!result.error && result.data?.session) {
      // Pre-fill convenience for next visit (post-expiry, re-launch).
      // Cleared by clearAllUserLocalStorage on explicit signOut so a
      // shared device's next user starts blank.
      safeSetItem('biq_last_email', email)
    }
    return result
  }

  // v1.6 guest entry — Supabase anonymous sign-in for invite-link guests.
  // Deliberately does NOT set the biq_auth_attempt sentinel: the account is
  // brand-new so there is no existing-account wipe to run, and setting it
  // would trip the fresh-social-signup branch (biq_needs_username) and put a
  // username modal between the invite tap and the room. Guest-local stats
  // survive untouched; hydrate's max-merge absorbs them into the anon
  // account exactly like a silent restore.
  async function signInAsGuest() {
    Sentry.addBreadcrumb({ category: 'auth', message: 'anonymous sign-in attempted', level: 'info' })
    const { data, error } = await supabase.auth.signInAnonymously()
    // Most likely error while the dashboard toggle is off:
    // "Anonymous sign-ins are disabled" — caller falls back to openAuthPrompt.
    if (error) return { error }
    return { data }
  }

  // v1.6 guest entry — upgrade an anonymous account in place. Same uid, so
  // MP stats / XP / profile rows carry over; GoTrue flips is_anonymous once
  // the email is verified (the on_auth_user_upgraded trigger then clears
  // profiles.is_anon). Password applies immediately; the email stays pending
  // until the confirmation link is clicked, so the caller should show a
  // "check your inbox" message on success.
  async function upgradeAnonAccount(email, password, username) {
    Sentry.addBreadcrumb({ category: 'auth', message: 'anon-upgrade attempted', level: 'info' })
    const { data, error } = await supabase.auth.updateUser({
      email,
      password,
      data: { username },
    })
    if (error) return { error }
    safeSetItem('biq_last_email', email)
    // Claim the chosen username on the profile (it's player_xxxxxxxx until
    // now). Soft-fail: a collision or profanity-trigger rejection must not
    // sink the account upgrade itself — the user can rename in Profile.
    let usernameWarning = null
    const uid = activeUserIdRef.current
    if (username && uid) {
      const { error: unameErr } = await supabase
        .from('profiles')
        .update({ username: username })
        .eq('id', uid)
      if (unameErr) {
        console.warn('[upgradeAnonAccount] username claim failed', unameErr.message)
        usernameWarning = unameErr.message
      } else {
        setProfile(prev => (prev ? { ...prev, username } : prev))
      }
    }
    return { data, usernameWarning }
  }

  // Password reset: sends the recovery email; its link lands on
  // balliq.app/reset (non-/ paths render the game), where the
  // PASSWORD_RECOVERY event above mounts the new-password overlay.
  // NOTE: https://balliq.app/reset must be listed in Supabase Auth →
  // URL Configuration → Redirect URLs or the link falls back to Site URL.
  async function resetPassword(email) {
    Sentry.addBreadcrumb({ category: 'auth', message: 'password-reset requested', level: 'info' })
    return supabase.auth.resetPasswordForEmail(email, { redirectTo: 'https://balliq.app/reset' })
  }

  async function updatePassword(newPassword) {
    Sentry.addBreadcrumb({ category: 'auth', message: 'password-update attempted', level: 'info' })
    return supabase.auth.updateUser({ password: newPassword })
  }

  // Sprint #94 III3: social-auth shared helper. Web: standard
  // signInWithOAuth redirect (Supabase handles the browser hop + auto-
  // detects tokens on return). Native: skipBrowserRedirect so we get
  // the consent URL back, then open it via @capacitor/browser; the
  // Supabase auth callback redirects to app.balliq://auth/callback,
  // which Capacitor's appUrlOpen handler catches (App.jsx) and
  // exchanges for a session via exchangeOAuthCallback below.
  //
  // Email collision: Supabase's default for an existing email signed
  // up email/password and then re-attempting via OAuth is to BLOCK with
  // a "User already registered" error. We surface the error verbatim
  // so the user can sign in with their original method and link the
  // OAuth identity from Settings (post-launch task — not blocking V1).
  async function signInWithOAuth(provider) {
    Sentry.addBreadcrumb({ category: 'auth', message: `oauth ${provider} attempted`, level: 'info' })
    await prepareLeagueClaimIfAnon()
    try { localStorage.setItem('biq_auth_attempt', String(Date.now())) } catch {}
    const isNative = Capacitor.isNativePlatform?.()
    if (isNative) {
      console.log('[OAuth] start', { provider, redirectTo: NATIVE_OAUTH_REDIRECT })
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: NATIVE_OAUTH_REDIRECT,
          skipBrowserRedirect: true,
        },
      })
      if (error) {
        console.log('[OAuth] supabase.signInWithOAuth error', error.message)
        return { error }
      }
      // Surface the redirect_to Supabase embedded in the consent URL so we
      // can tell from logs whether the dashboard allow-list accepted our
      // app.balliq:// scheme. If logs show redirect_to=https%3A%2F%2Fballiq.app
      // (the Site URL), the dashboard hasn't been updated to allow the custom
      // scheme — Supabase silently falls back, the redirect goes to web,
      // and the appUrlOpen listener below never fires.
      try {
        const u = new URL(data?.url || '')
        console.log('[OAuth] supabase returned URL', {
          host: u.host,
          path: u.pathname,
          redirect_to: u.searchParams.get('redirect_to'),
          provider: u.searchParams.get('provider'),
          hasCodeChallenge: !!u.searchParams.get('code_challenge'),
        })
      } catch (e) {
        console.log('[OAuth] could not parse supabase URL', { err: e?.message })
      }
      if (data?.url) {
        try {
          console.log('[OAuth] opening browser sheet')
          await Browser.open({ url: data.url, presentationStyle: 'popover' })
          console.log('[OAuth] Browser.open resolved — sheet presented')
        } catch (e) {
          console.log('[OAuth] Browser.open threw', e?.message)
          // The player's words, never the plugin's English (lib/serverErrors.js; round 11).
          logServerError('signin', e)
          return { error: { message: t(serverErrorKey('signin', e)), code: 'signin_browser' } }
        }
      }
      // Session arrives asynchronously when the callback URL fires.
      // Caller should not navigate — onAuthStateChange + AppGate will.
      return { data, pending: true }
    }
    // Web / PWA: full-page redirect. After consent, Supabase returns to
    // location.origin with tokens in the URL; the supabase-js client
    // auto-detects + calls onAuthStateChange.
    // Come back to the GAME, not "/". main.jsx renders marketing for browser
    // visitors on "/", so returning to bare origin dropped every successful
    // web Google/Apple sign-in on the homepage. Preserve the path the user
    // signed in from when it is already a game path; otherwise use /play.
    let webRedirect
    if (typeof window !== 'undefined') {
      const p = window.location.pathname
      const onGamePath = p !== '/'
      webRedirect = window.location.origin + (onGamePath ? p : '/play')
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: webRedirect },
    })
    return { data, error }
  }

  async function signInWithGoogle() { return signInWithOAuth('google') }

  // Sprint #96 Track 1: Apple sign-in. On native iOS, use the system
  // ASAuthorizationController sheet (Face ID, no Safari, in-app) via
  // @capacitor-community/apple-sign-in. On web, full-page redirect
  // through Supabase OAuth (unchanged). If the native path throws
  // anywhere (plugin missing, capability not enabled, audience
  // mismatch, network error mid-flow), we fall back SILENTLY to the
  // browser-based flow (the Sprint #94 path that's known to work) so
  // a single misconfiguration can't brick auth for users — and log a
  // Sentry warning so we still see the failure rate.
  // User cancellations are NOT bubbled through Sentry (they're noise);
  // they return cleanly so Login can clear its loading state.
  async function signInWithApple() {
    Sentry.addBreadcrumb({ category: 'auth', message: 'apple sign-in attempted', level: 'info' })
    try { localStorage.setItem('biq_auth_attempt', String(Date.now())) } catch {}
    // The system sheet is iOS-only: on Android the plugin has no
    // implementation, so every Android tap threw, logged a "fallback" to
    // Sentry and only then opened the browser (BALL-IQ-V, mostly Play
    // pre-launch bots). Android goes straight to the browser flow.
    if (Capacitor.getPlatform?.() !== 'ios') return signInWithOAuth('apple')
    try {
      return await signInWithAppleNative()
    } catch (e) {
      const msg = e?.message || ''
      const code = e?.code || e?.errorCode || ''
      // User-cancellation codes vary by error origin: native cancel = 1001
      // (ASAuthorizationErrorCanceled); plugin wraps that as a JS Error
      // with message containing 'canceled' / 'cancelled' / '1001'.
      const isUserCancel =
        /1001|cancell?ed|cancel/i.test(msg) ||
        String(code).includes('1001') ||
        msg.toLowerCase().includes('user canceled')
      if (isUserCancel) {
        console.log('[OAuth] native Apple: user cancelled, no fallback')
        return { error: { message: 'Sign-in cancelled' }, cancelled: true }
      }
      console.log('[OAuth] native Apple failed, falling back to browser', { msg, code })
      try {
        Sentry.captureMessage('Native Apple sign-in fallback to browser', {
          level: 'warning',
          tags: { feature: 'auth-apple-fallback' },
          // Sentry's server-side scrubber replaced `error` with [Filtered]
          // (the messages mention tokens/nonces), hiding every cause. Send a
          // coarse, scrub-safe reason alongside it.
          extra: { error: msg, code, reason: appleFailureReason(msg, code) },
        })
      } catch {}
      return signInWithOAuth('apple')
    }
  }

  function appleFailureReason(msg, code) {
    const m = String(msg || '').toLowerCase()
    if (m.includes('no identity token')) return 'no-id-token'
    if (m.includes('not implemented') || m.includes('unimplemented')) return 'plugin-missing'
    if (m.includes('nonce')) return 'nonce-mismatch'
    if (m.includes('audience')) return 'audience-mismatch'
    if (/load failed|network|offline|timed out/.test(m)) return 'network'
    if (String(code) === '1000' || m.includes('1000')) return 'apple-unknown-1000'
    if (m.includes('provider is not enabled') || m.includes('unsupported provider')) return 'supabase-provider'
    return 'other'
  }

  // Sprint #96 Track 1: native Apple via ASAuthorizationController.
  // Generates a raw nonce, SHA-256-hashes it, passes the hash to Apple
  // (Apple embeds it in the issued JWT), then passes the RAW nonce to
  // Supabase's signInWithIdToken which re-hashes and compares. This
  // closes a replay window where a stolen JWT could be re-presented.
  async function signInWithAppleNative() {
    console.log('[OAuth] native Apple sheet — start')
    const rawNonce = (typeof crypto?.randomUUID === 'function')
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
    const hashedNonce = await sha256Hex(rawNonce)

    // clientId is required by the plugin type but is only used as a
    // fallback for web/Android paths. On iOS native, ASAuthorization
    // derives the audience from the bundle ID automatically. Passing
    // the bundle ID here keeps types happy and matches the Supabase
    // Client IDs allowlist.
    const result = await SignInWithApple.authorize({
      clientId: NATIVE_APPLE_BUNDLE_ID,
      redirectURI: NATIVE_OAUTH_REDIRECT,
      scopes: 'email name',
      state: 'native',
      nonce: hashedNonce,
    })
    console.log('[OAuth] native Apple sheet returned', {
      hasIdentityToken: !!result?.response?.identityToken,
      hasAuthCode: !!result?.response?.authorizationCode,
      hasGivenName: !!result?.response?.givenName,
      hasFamilyName: !!result?.response?.familyName,
      hasEmail: !!result?.response?.email,
      userIdLen: result?.response?.user?.length,
    })

    const idToken = result?.response?.identityToken
    if (!idToken) {
      const err = new Error('Apple sign-in returned no identity token')
      throw err
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: idToken,
      nonce: rawNonce,
    })
    console.log('[OAuth] signInWithIdToken returned', {
      hasSession: !!data?.session,
      userId: data?.session?.user?.id || data?.user?.id,
      error: error?.message,
    })
    if (error) throw error

    // Sprint #96 Track 2: derive username from Apple's first-sign-in
    // name fields. Apple ONLY sends givenName/familyName on the FIRST
    // sign-in for a given (clientId, Apple ID) pair — including across
    // app uninstalls. Subsequent sign-ins return them as null. Capture
    // here while available; loadProfile + handle_new_user have already
    // created the profile row with the default username by this point.
    const derivedName = [result.response.givenName, result.response.familyName]
      .filter(Boolean).join(' ').trim()
    const user = data?.user || data?.session?.user
    if (derivedName && user) {
      // Fire-and-forget — failure here doesn't fail the sign-in.
      deriveUsernameFromIdentity(user.id, derivedName, 'apple-native').catch(e => {
        console.log('[OAuth] deriveUsernameFromIdentity (apple-native) failed', e?.message)
        try {
          Sentry.captureException(e, { tags: { feature: 'username-derive' }, extra: { source: 'apple-native' } })
        } catch {}
      })
    }

    return { data }
  }

  // Sprint #96 Track 2: SHA-256 → lowercase hex. Used to hash the
  // sign-in-with-Apple nonce per Apple + Supabase spec.
  async function sha256Hex(s) {
    const buf = new TextEncoder().encode(s)
    const digest = await crypto.subtle.digest('SHA-256', buf)
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  }

  // Sprint #96 Track 2: rename the auto-generated profile username to
  // something derived from the provider's full name on first social
  // sign-up. Safe to call multiple times — early-returns if the user
  // has already customised their username (i.e. it doesn't match the
  // server-assigned default shape).
  //
  // Default shapes treated as "needs-override":
  //   - 'Player'                  (client-side fallback in loadProfile)
  //   - /^player_/i              (server-side handle_new_user trigger)
  //   - 'Player_<short-id>'      (some legacy paths)
  //
  // Collision strategy: try base, then "Base 2", "Base 3"... up to 50
  // suffixes. If all collide or the candidate fails the profanity
  // check, silently leave the default in place — user can change it
  // manually in Profile.
  async function deriveUsernameFromIdentity(userId, fullName, source) {
    if (!userId || !fullName) return
    console.log('[OAuth] deriveUsername start', { userId, source, name: fullName })
    const { data: current, error: fetchError } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', userId)
      .maybeSingle()
    if (fetchError) {
      console.log('[OAuth] deriveUsername: fetch failed', fetchError.message)
      return
    }
    const existing = current?.username || ''
    const isDefault = /^player(_|$)/i.test(existing) || existing === 'Player'
    if (!isDefault) {
      console.log('[OAuth] deriveUsername: existing username is user-set, skipping', existing)
      return
    }
    const cleaned = fullName.trim().replace(/\s+/g, ' ').slice(0, 24)
    if (cleaned.length < 3) {
      console.log('[OAuth] deriveUsername: cleaned name too short, skipping')
      return
    }
    if (isProfaneUsername(cleaned)) {
      console.log('[OAuth] deriveUsername: profanity-filtered, keeping default')
      return
    }
    for (let suffix = 0; suffix < 50; suffix++) {
      const candidate = suffix === 0 ? cleaned : `${cleaned} ${suffix + 1}`
      if (candidate.length > 30) break
      const { data: clash } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', candidate)
        .maybeSingle()
      if (!clash) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ username: candidate })
          .eq('id', userId)
        if (updateError) {
          // Most common: the SQL profanity trigger blocked it (extra
          // belt-and-braces — we already client-checked) or a race-
          // condition concurrent update from another session. Either
          // way, leave the default in place.
          console.log('[OAuth] deriveUsername: update failed', updateError.message)
          return
        }
        console.log('[OAuth] deriveUsername: set to', candidate)
        return
      }
    }
    console.log('[OAuth] deriveUsername: too many collisions, keeping default')
  }

  // Sprint #96 Track 2: wrapper that extracts a usable display name from
  // a Supabase user (post-browser-flow sign-in) and dispatches to
  // deriveUsernameFromIdentity if present. Fire-and-forget — failure
  // never blocks sign-in. Identity providers expose name under several
  // metadata keys depending on the provider + version of supabase-js,
  // so we check the union.
  function tryDeriveUsernameFromUser(user, source) {
    if (!user) return
    const m = user.user_metadata || {}
    const nameCandidates = [
      m.full_name,
      m.name,
      m.preferred_username,
      [m.given_name, m.family_name].filter(Boolean).join(' '),
      m.display_name,
    ].filter(s => typeof s === 'string' && s.trim().length > 0)
    const name = nameCandidates[0]
    if (!name) {
      console.log('[OAuth] tryDeriveUsernameFromUser: no name in user_metadata', { source, keys: Object.keys(m) })
      return
    }
    deriveUsernameFromIdentity(user.id, name, source).catch(e => {
      console.log('[OAuth] tryDeriveUsernameFromUser failed', e?.message)
      try {
        Sentry.captureException(e, { tags: { feature: 'username-derive' }, extra: { source } })
      } catch {}
    })
  }

  // Sprint #94 III3: called from App.jsx's appUrlOpen handler when a
  // app.balliq://auth/callback URL arrives after OAuth consent. Extracts
  // the PKCE auth code from the URL and exchanges it for a session.
  // Browser.close() drops the in-app browser sheet on success or error
  // (otherwise it hangs around in front of the app on iOS).
  // Sprint #94 III3: native-only listener for the OAuth callback URL
  // (app.balliq://auth/callback?code=...). MUST live in AuthProvider
  // because the user is on the Login screen during sign-in — AppInner
  // is not yet mounted, so its appUrlOpen listener (for /join/ Universal
  // Links) cannot catch the callback. AuthProvider stays mounted across
  // auth states, so this listener fires whenever the URL arrives.
  useEffect(() => {
    if (!Capacitor.isNativePlatform?.()) return
    // Diagnostic: also report the launch URL if the app was cold-started
    // by a deep-link tap (some Supabase + iOS combinations route the
    // callback as a launch rather than appUrlOpen, especially if the app
    // wasn't running when Apple sign-in started).
    CapApp.getLaunchUrl().then(r => {
      // Never the whole URL: a sign-in callback carries the session in it,
      // and Sentry keeps console arguments as breadcrumbs.
      if (r?.url) console.log('[OAuth] CapApp.getLaunchUrl on mount', { url: String(r.url).split(/[?#]/)[0] })
    }).catch(e => console.log('[OAuth] getLaunchUrl failed', e?.message))
    let handlePromise = CapApp.addListener('appUrlOpen', e => {
      const url = e?.url
      console.log('[OAuth] appUrlOpen fired', { url: url ? String(url).split(/[?#]/)[0] : url })
      if (!url) {
        console.log('[OAuth] appUrlOpen: empty url, ignoring')
        return
      }
      try {
        const u = new URL(url)
        const hashStr = u.hash?.startsWith('#') ? u.hash.slice(1) : (u.hash || '')
        const hashKeys = hashStr ? Array.from(new URLSearchParams(hashStr).keys()) : []
        console.log('[OAuth] appUrlOpen parsed', {
          protocol: u.protocol,
          host: u.host,
          pathname: u.pathname,
          paramKeys: Array.from(u.searchParams.keys()),
          hashKeys,
        })
        if (u.protocol === 'app.balliq:' && (u.host === 'auth' || u.pathname.startsWith('/auth'))) {
          console.log('[OAuth] URL matched auth pattern, calling exchangeOAuthCallback')
          // Fire-and-forget — onAuthStateChange fires AppGate routing on success
          exchangeOAuthCallback(url)
        } else {
          console.log('[OAuth] URL did NOT match auth pattern (protocol+host check failed)')
        }
      } catch (err) {
        console.log('[OAuth] URL parse failed in appUrlOpen', err?.message)
      }
    })
    return () => {
      Promise.resolve(handlePromise).then(h => h?.remove?.()).catch(() => {})
    }
  }, [])

  async function exchangeOAuthCallback(url) {
    console.log('[OAuth] exchangeOAuthCallback start')
    try {
      const parsed = new URL(url)
      // Supabase returns the OAuth result in one of two shapes:
      //   - Implicit flow: tokens in the URL HASH fragment
      //       app.balliq://auth/callback#access_token=...&refresh_token=...
      //     Handler: supabase.auth.setSession({ access_token, refresh_token }).
      //   - PKCE flow: code in the query string
      //       app.balliq://auth/callback?code=...
      //     Handler: supabase.auth.exchangeCodeForSession(code).
      // Native Supabase OAuth currently returns the implicit-flow shape (the
      // earlier 'hasCodeChallenge: false' log on the consent URL confirmed
      // PKCE wasn't engaged). We accept BOTH so future flow changes / web
      // re-use don't break this path.
      const queryParams = parsed.searchParams
      const hashStr = parsed.hash?.startsWith('#') ? parsed.hash.slice(1) : (parsed.hash || '')
      const hashParams = new URLSearchParams(hashStr)

      const code = queryParams.get('code')
      const accessToken = hashParams.get('access_token')
      const refreshToken = hashParams.get('refresh_token')
      const errDesc = queryParams.get('error_description') || hashParams.get('error_description')

      console.log('[OAuth] callback parsed', {
        hasCode: !!code,
        hasAccessToken: !!accessToken,
        hasRefreshToken: !!refreshToken,
        errDesc,
      })

      if (errDesc) {
        console.log('[OAuth] supabase returned error_description', errDesc)
        try { await Browser.close() } catch {}
        return { error: { message: decodeURIComponent(errDesc) } }
      }

      // Implicit flow: hash fragment carries the session directly.
      if (accessToken && refreshToken) {
        console.log('[OAuth] implicit flow detected — calling setSession')
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        console.log('[OAuth] setSession returned', {
          hasSession: !!data?.session,
          userId: data?.session?.user?.id,
          error: error?.message,
        })
        try { await Browser.close() } catch {}
        if (error) return { error }
        tryDeriveUsernameFromUser(data?.user || data?.session?.user, 'browser-implicit')
        return { data }
      }

      // PKCE flow: query string carries the auth code.
      if (code) {
        console.log('[OAuth] PKCE flow detected — calling exchangeCodeForSession')
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)
        console.log('[OAuth] exchangeCodeForSession returned', {
          hasSession: !!data?.session,
          userId: data?.session?.user?.id,
          error: error?.message,
        })
        try { await Browser.close() } catch {}
        if (error) return { error }
        tryDeriveUsernameFromUser(data?.user || data?.session?.user, 'browser-pkce')
        return { data }
      }

      console.log('[OAuth] callback had neither code nor tokens')
      try { await Browser.close() } catch {}
      return { error: { message: t('se.callback'), code: 'callback_empty' } }
    } catch (e) {
      console.log('[OAuth] exchangeOAuthCallback threw', e?.message)
      try { await Browser.close() } catch {}
      logServerError('callback', e)
      return { error: { message: t(serverErrorKey('callback', e)), code: 'callback_failed' } }
    }
  }

  async function signOut() {
    Sentry.addBreadcrumb({ category: 'auth', message: 'sign-out initiated', level: 'info' })
    // Sentinel flag for the auth state listener: marks this SIGNED_OUT
    // as intentional so it won't dispatch biq:session-expired (which
    // would surface a confusing "session expired" banner on Login).
    // Uses localStorage so cross-tab sign-outs propagate the intent;
    // 5s TTL on the read side means a stale flag from an interrupted
    // signOut won't bleed into a later genuine expiry event. Set FIRST
    // so the flag is in place even if anything in the cleanup path
    // below throws.
    try { localStorage.setItem('biq_signout_intentional_at', String(Date.now())) } catch {}

    // Order matters:
    // 1. Invalidate the userId ref synchronously so any in-flight hydrate
    //    (resolved during the supabase.auth.signOut await window below)
    //    sees the mismatch and bails before writing.
    // 2. Wipe user-scoped localStorage keys synchronously so the next
    //    user's hydrate doesn't max/union-merge stale data on shared
    //    devices. Device-scoped keys (settings, UX dismiss-flags) are
    //    preserved by the helper.
    // 3. End the auth session.
    // 4. Clear ballIQ_guestMode + isGuest state.
    const signedOutUid = activeUserIdRef.current
    activeUserIdRef.current = null
    _statsHydratedUserId = null
    clearAllUserLocalStorage()
    // Drop this device's push token BEFORE ending the session — the delete is
    // RLS-gated on auth.uid(), so it must run while still authenticated. Stops
    // a shared device from receiving pushes for the account that just signed
    // out. Best-effort, native-only (no-ops on web). (medical auth-session.)
    try { await unregisterPush(signedOutUid) } catch {}
    let signOutError = null
    try { ({ error: signOutError } = await supabase.auth.signOut()) } catch (e) { signOutError = e }
    // The server could not take it (lapsed token, no network): forget the
    // session on this phone anyway, or the player is signed in again the
    // moment the network returns (lib/supabase.js, forgetStoredSession).
    // The intent flag is stamped again first: a failing signOut can outlast
    // its 5 s window, and the SIGNED_OUT this sends must not read as expiry.
    if (signOutError) {
      try { localStorage.setItem('biq_signout_intentional_at', String(Date.now())) } catch {}
      await forgetStoredSession()
      // Whether or not the library sent SIGNED_OUT (it does through
      // _removeSession today; a later auth-js may not), this phone is signed
      // out now: the screen must not keep showing the player until a restart.
      setUser(null)
    }
    // Only now is the guard turned off (9 Dec 2026): turned off before the
    // session was gone, three reads still in flight for the signed-in player
    // left with the anon key and were refused (seen in WebKit).
    setShownUser(null)
    guestFlag.clear()
    setIsGuest(false)
  }

  function continueAsGuest() {
    guestFlag.set()
    setIsGuest(true)
  }

  function exitGuestMode() {
    guestFlag.clear()
    setIsGuest(false)
  }

  // Sprint #100 guest-first: open / close the Login overlay on demand.
  // reason is a short tag a trigger can pass for a contextual header.
  function openAuthPrompt(reason = null) {
    setAuthPromptReason(reason)
    setAuthPromptOpen(true)
  }
  function closeAuthPrompt() {
    setAuthPromptOpen(false)
  }

  // Crops centered to a square and resizes to targetW × targetH, then encodes JPEG.
  async function resizeImageToBlob(file, targetW, targetH) {
    let dataURL
    try {
      dataURL = await new Promise((resolve, reject) => {
        const r = new FileReader()
        r.onload = () => resolve(r.result)
        r.onerror = () => reject(new Error('FileReader error: ' + (r.error?.message || 'unknown')))
        r.readAsDataURL(file)
      })
    } catch (e) {
      console.error('[uploadAvatar] resize: FileReader failed', e)
      throw e
    }
    let img
    try {
      img = await new Promise((resolve, reject) => {
        const i = new Image()
        i.onload = () => resolve(i)
        i.onerror = () => reject(new Error('Image decode failed. The format may be unsupported, for example HEIC.'))
        i.src = dataURL
      })
    } catch (e) {
      console.error('[uploadAvatar] resize: image decode failed', e)
      throw e
    }
    const side = Math.min(img.width, img.height)
    if (!side) {
      console.error('[uploadAvatar] resize: image has zero dimensions')
      throw new Error('Image has no dimensions')
    }
    const sx = (img.width - side) / 2
    const sy = (img.height - side) / 2
    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      console.error('[uploadAvatar] resize: could not get canvas 2d context')
      throw new Error('Canvas 2d unavailable')
    }
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetW, targetH)
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Canvas toBlob returned null'))), 'image/jpeg', 0.85)
    })
    return blob
  }

  // Dumps EVERY property of an error-like object — Supabase's storage errors
  // are plain objects (not Error instances), so JSON.stringify can collapse
  // them to "{}" unless we pull props out by name.
  function dumpErr(e) {
    if (!e) return null
    const out = {}
    const keys = [
      'message', 'statusCode', 'status', 'error', 'cause', 'name', 'code',
      'details', 'hint', 'stack', 'originalError', 'body',
    ]
    for (const k of keys) {
      try { if (e[k] !== undefined) out[k] = e[k] } catch {}
    }
    try {
      for (const k of Object.getOwnPropertyNames(e)) {
        if (out[k] === undefined) out[k] = e[k]
      }
    } catch {}
    return out
  }

  // Direct REST-API upload path. Bypasses the supabase-js storage client
  // entirely and POSTs the blob straight to the Supabase Storage endpoint
  // with the current session's Bearer token, so we can see the raw HTTP
  // status + body if anything fails.
  async function uploadAvatar(file) {
    if (!file) {
      console.error('[uploadAvatar] aborted: no file')
      return { error: 'No file provided' }
    }
    // Defensive guard. The primary gate is in App.jsx handleFileChosen
    // (rejects before CropModal opens, where the actual decode/canvas
    // crash happens on low-RAM devices). This catches any future caller
    // that uploads a blob without going through the cropper path.
    if (file.size > 10 * 1024 * 1024) {
      return { error: 'Photo is too large. Please pick one under 10MB' }
    }

    // 1. Pull the live session — need the access_token for the Bearer header
    //    and user.id for the object path.
    const { data: sessionData, error: sessErr } = await supabase.auth.getSession()
    if (sessErr) console.error('[uploadAvatar] getSession error', dumpErr(sessErr))
    const token = sessionData?.session?.access_token
    const userId = sessionData?.session?.user?.id
    if (!token || !userId) {
      console.error('[uploadAvatar] aborted: no session token / user id')
      return { error: 'No session' }
    }

    // 2. Resize/crop to a 400×400 JPEG blob
    let blob
    try {
      blob = await resizeImageToBlob(file, 400, 400)
      if (!blob || blob.size === 0) { console.error('[uploadAvatar] resize: empty blob'); return { error: t('se.photo') } }
    } catch (e) {
      console.error('[uploadAvatar] resize threw', dumpErr(e))
      return { error: t('se.photo') }
    }

    // 3. Upload via REST — POST /storage/v1/object/avatars/{path}
    const path = `${userId}.jpg`
    const url = `https://blcisypmngimqkwxrrdm.supabase.co/storage/v1/object/avatars/${path}`
    let response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'image/jpeg',
          'x-upsert': 'true',
        },
        body: blob,
      })
    } catch (fetchEx) {
      console.error('[uploadAvatar] fetch threw (network-level failure)', dumpErr(fetchEx))
      return { error: fetchEx?.message || 'Network error' }
    }

    if (!response.ok) {
      const bodyText = await response.text().catch(() => '<unreadable body>')
      console.error('[uploadAvatar] Storage upload failed:', response.status, bodyText)
      console.error('[uploadAvatar] response details', {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        contentType: response.headers.get('content-type'),
      })
      return { error: bodyText }
    }

    // 4. Build a public URL with a cache-busting query string
    const publicUrl = `https://blcisypmngimqkwxrrdm.supabase.co/storage/v1/object/public/avatars/${path}?t=${Date.now()}`

    // 5. Persist onto the profile row
    try {
      const { error: updErr } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId)
      if (updErr) {
        console.error('[uploadAvatar] profile update failed', dumpErr(updErr))
      }
    } catch (updEx) {
      console.error('[uploadAvatar] profile update threw', dumpErr(updEx))
    }

    // Auth-boundary guard (Audit Phase 1, Finding 1.1): if the user
    // signed out + signed in as a different account during the upload
    // window (resize + REST POST + profile UPDATE — typically 1-3s),
    // skip the in-memory setProfile so the NEW user doesn't briefly
    // see the OLD user's avatar URL on their profile. The server-side
    // writes already landed correctly against the OLD user's id (storage
    // path + profiles row both used the captured userId), so no server-
    // side leak. This guards the React state only.
    if (activeUserIdRef.current !== userId) {
      return { url: publicUrl }
    }
    // Update in-memory profile so the avatar swaps immediately
    setProfile(prev => (prev ? { ...prev, avatar_url: publicUrl } : prev))
    return { url: publicUrl }
  }

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      isGuest,
      // v1.6 guest entry: anonymous Supabase session (real auth.uid(), no
      // email). Distinct from isGuest, which means NO session at all.
      isAnonUser: !!user?.is_anonymous,
      signInAsGuest,
      upgradeAnonAccount,
      signUp,
      signIn,
      resetPassword,
      updatePassword,
      passwordRecovery,
      clearPasswordRecovery: () => setPasswordRecovery(false),
      signInWithGoogle,
      signInWithApple,
      exchangeOAuthCallback,
      signOut,
      continueAsGuest,
      exitGuestMode,
      uploadAvatar,
      authPromptOpen,
      authPromptReason,
      openAuthPrompt,
      closeAuthPrompt,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
