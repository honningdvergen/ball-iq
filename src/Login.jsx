import React, { useState, useEffect } from 'react'
import { useAuth } from './useAuth.jsx'
import { supabase } from './supabase.js'
import { isProfaneUsername } from './lib/profanity.js'
import './i18n/en.js' // the full English table: not on Home's eager path
import { t, useT } from './i18n/index.js'
import { rich } from './i18n/rich.jsx'

// ── Brand-moment login (Claude Design "Ball IQ Sign In" handoff) ──────────────
// A RE-STYLE of the auth screen: progressive disclosure (choices first, email
// form on demand), an immersive flaming-ball brand moment, and one-tap social.
// Every auth handler below (Apple / Google / email / reset / guest, gated-prompt
// variants, session-expired, profanity + duplicate-username handling) is
// UNCHANGED — only the presentation is new. Dark-only by design: the ambient
// flame glow IS the brand moment, so the screen ignores the light theme.

// KNOWN-GOOD Apple glyph (HIG, viewBox 0 0 384 512). Reused verbatim — the
// broken Apple logos elsewhere all came from hand-rolled paths, so we never
// author a new one. Inline SVG renders identically on iOS/Android/web.
const APPLE_GLYPH = (
  <svg width="17" height="17" viewBox="0 0 384 512" fill="#000" aria-hidden="true" focusable="false" style={{ flexShrink: 0 }}>
    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
  </svg>
)
const GOOGLE_GLYPH = (
  <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style={{ flexShrink: 0 }}>
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
    <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
  </svg>
)
const MAIL_GLYPH = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9BA0B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3.5 7 8.5 6 8.5-6" />
  </svg>
)

const LOGIN_CSS = `
.biql input::placeholder { color:var(--t3); }
.biql input:focus { outline:none; border-color:rgba(88,204,2,0.55); box-shadow:0 0 0 3px rgba(88,204,2,0.16); }
@keyframes biqGlow { 0%,100%{ opacity:.72; transform:translateX(-50%) scale(1); } 50%{ opacity:1; transform:translateX(-50%) scale(1.06); } }
@keyframes biqFloat { 0%,100%{ transform:translateY(0) rotate(-3deg); } 50%{ transform:translateY(-9px) rotate(3deg); } }
.biql-glow { animation:biqGlow 6s ease-in-out infinite; }
.biql-ball { animation:biqFloat 7s ease-in-out infinite; }
.biql-google:hover, .biql-email:hover { background:#1A1D27 !important; }
.biql-guest:hover { background:#1A1D27 !important; border-color:#3A3E4E !important; color:#FFFFFF !important; }
/* 44 to the thumb, unchanged to the eye (30 Nov 2026): an invisible box over the
   close/back tile (34) and "Log in" (17 tall). The two links in the last sentence
   take padding instead: on an inline link it moves no line, and it follows a
   link that wraps. The second Spanish one does, at 371 wide and under (measured):
   it then also stands under the first, so neither reaches towards the other. */
.biql-icobtn, .biql-login-top { position:relative; }
.biql-icobtn::after, .biql-login-top::after { content:""; position:absolute; top:50%; left:50%; width:100%; min-width:44px; height:44px; transform:translate(-50%,-50%); }
.biql a { padding:15.1px 5.1px; margin:0 -5.1px; }
@media (max-width:371px) { .biql a:lang(es) { padding-bottom:1.5px; } .biql a:lang(es) ~ a { padding-top:1.5px; padding-bottom:15.1px; } }
.biql-icobtn:hover { border-color:#3E4150 !important; }
/* The same invisible 44 for three text buttons (2 Dec 2026): the log-in or
   create-account switch (17 tall) and "All sign-in options" (16). "Forgot?"
   sits in the 35 between the two inputs, so its box fills that gap and no more:
   14 above the word, 6 below, measured at 393 and 320. */
.biql-tap, .biql-forgot { position:relative; }
.biql-tap::after { content:""; position:absolute; top:50%; left:50%; width:100%; min-width:44px; height:44px; transform:translate(-50%,-50%); }
.biql-forgot::after { content:""; position:absolute; top:-14px; bottom:-6px; left:-8px; right:-8px; }
.biql-login-top:hover { color:#fff !important; }
@media (prefers-reduced-motion: reduce) { .biql-glow, .biql-ball { animation:none !important; } }
/* A NARROW, SHORT PHONE (30 Nov 2026). At 320x568 "Continue as guest" ended at 621
   and the terms at 670, so both needed a scroll. There the space over the buttons
   is tighter: the logo is 56 and stands in the empty row between Close and
   "Log in" (34 tall, taken back by the margin), and the gaps under it are less.
   The words and their sizes are the same. !important, because the styles it
   overrides are inline. */
@media (max-width: 374px) and (max-height: 639px) {
  .biql-panel { padding-top:max(env(safe-area-inset-top,0px),12px) !important; }
  .biql-hero { margin-top:-34px; padding:0 0 12px !important; }
  .biql-hero .biql-ball { width:56px !important; height:56px !important; border-radius:14px !important; }
  .biql-hero .biql-wm { margin-top:10px !important; }
  .biql-hero h1, .biql-hero p { margin-top:8px !important; }
}
`

function readLastEmail() {
  try { return localStorage.getItem('biq_last_email') || '' } catch { return '' }
}

// gotrue always supplies a `message`, so any `|| 'fallback'` after error.message
// is dead — the raw string ("Invalid login credentials", "Email not confirmed")
// is what users actually saw. Map the known codes to copy that names the cause
// and the next tap. Matches on both `code` (newer gotrue) and `message` (older).
function authErrorCopy(error, fallback) {
  const code = error?.code || ''
  const raw = error?.message || ''
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(raw)) {
    return t('au.err.creds')
  }
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(raw)) {
    return t('au.err.confirm')
  }
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || /rate limit/i.test(raw)) {
    return t('au.err.rate')
  }
  if (code === 'user_not_found' || /user not found/i.test(raw)) {
    return t('au.err.noUser')
  }
  return fallback
}

// Sprint #100 guest-first: reward-framed hero copy shown when the Login overlay
// is opened from a specific gated feature. Keeps the "what's in it for me" front
// and centre instead of a bare wall.
// `hardGate` marks a feature a guest genuinely CANNOT use — online rooms and
// friends both need a real user id. On those walls "Continue as guest" was a
// false affordance: it sat under the heading "Sign up to play online" offering
// exactly the thing it cannot deliver, and tapping it dropped you on Home with
// your intent silently discarded. It now reads "Not now" and returns you where
// you were. Soft gates ('save', 'leaderboard') keep the guest wording, because
// there continuing as a guest really does work.
// The words are the au.p.<reason> keys (i18n step 7): `title` and `sub` name them.
const PROMPT_COPY = {
  online:      { title: 'au.p.online', sub: 'au.p.online.s', hardGate: true, back: 'online' },
  // ⚠️ THE DESTINATION MUST NAME THE ACTION THAT SENT YOU. Home's multiplayer
  // card says "Invite friends"; tapping it as a guest opened a screen headed
  // "Sign up to play online", on which the word INVITE appeared nowhere. The
  // design review flagged it as a dead end, and it reads as one: the thing you
  // asked for is not mentioned, so it looks like the app changed the subject.
  // Same gate, same flow — it just answers the question that was asked.
  invite:      { title: 'au.p.invite', sub: 'au.p.invite.s', hardGate: true, back: 'online' },
  friends:     { title: 'au.p.friends', sub: 'au.p.friends.s', hardGate: true, back: 'online' },
  // ⚠️ SAY WHICH LEADERBOARD. The only one that exists is the friends
  // mini-leaderboard on Profile (ProfileScreen.jsx:711), and it appears once
  // you have an accepted friend — `leaderboard.length > 1`. "Leaderboards",
  // plural and unqualified, reads as a global ranking the app has never had,
  // and OnlineHubTab.jsx:72 records that a real one was deliberately deferred.
  leaderboard: { title: 'au.p.leaderboard', sub: 'au.p.leaderboard.s' },
  save:        { title: 'au.save', sub: 'au.p.save.s' },
  // v1.6 guest entry — anonymous (invite-link) players upgrading in place.
  upgrade:     { title: 'au.save', sub: 'au.p.upgrade.s' },
}

const C = {
  canvas: 'var(--bg)', card: 'var(--s2)', border: 'var(--border)', borderHi: 'var(--border2)',
  green: 'var(--accent)', greenOn: 'var(--grn-ink)', greenSoft: 'var(--grn-soft)',
  t1: 'var(--text)', t1b: 'var(--tx2)', t2: 'var(--t2)', t3: 'var(--t3)', legal: 'var(--t3)',
}

export default function Login({ asOverlay = false, onClose, promptReason = null }) {
  useT()
  const { signUp, signIn, resetPassword, signInWithGoogle, signInWithApple, continueAsGuest, isAnonUser, upgradeAnonAccount, signInAsGuest } = useAuth()

  // Device test 2026-08-30: a signed-out player who was TOLD a room code (not
  // sent a link) had no way in without creating an account — while the exact
  // same room admits link-tapping guests anonymously. Same engine, new door:
  // normalize the code, persist it where the boot initializer already looks,
  // broadcast it for a mounted AppInner, and start the anon session. Shown on
  // the online/invite hard gates only — 'friends' genuinely needs an account.
  const [joinCode, setJoinCode] = useState('')
  const [joinOpen, setJoinOpen] = useState(false)
  const [joinBusy, setJoinBusy] = useState(false)
  const [joinErr, setJoinErr] = useState('')
  const joinWithCode = async () => {
    if (joinBusy) return
    const code = joinCode.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6)
    if (code.length < 4) { setJoinErr(t('au.codeShort')); return }
    setJoinBusy(true); setJoinErr('')
    try { localStorage.setItem('biq_pending_join', JSON.stringify({ c: code, at: Date.now() })) } catch {}
    try { window.dispatchEvent(new CustomEvent('biq:join-code', { detail: code })) } catch {}
    const { error } = await signInAsGuest()
    if (error) {
      setJoinBusy(false)
      setJoinErr(t('au.guestOff'))
      return
    }
    onClose?.()
  }
  // Progressive disclosure: 'choices' (brand + social + guest) → 'email' (form).
  // v1.6 guest entry: anonymous users land straight on the email form —
  // their upgrade path is email+password (social sign-in would START A NEW
  // SESSION and orphan the guest account's stats, so those buttons hide
  // below; identity LINKING for social is a follow-up).
  const [view, setView] = useState(isAnonUser ? 'email' : 'choices')
  // Internal auth mode stays 'login'/'signup' so handleSubmit is untouched.
  const [mode, setMode] = useState('signup')
  const [email, setEmail] = useState(readLastEmail)
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [showPw, setShowPw] = useState(false)
  // Age confirmation (30 Oct 2026). The privacy policy says accounts are for
  // 13+, Norway's digital age of consent; until now nothing asked. Required for
  // every email sign-up, including a guest saving their progress.
  const [ageOk, setAgeOk] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [sessionExpired, setSessionExpired] = useState(promptReason === 'expired')
  const prompt = promptReason && PROMPT_COPY[promptReason] ? PROMPT_COPY[promptReason] : null

  // "Forgot password?" — sends the Supabase recovery email; the link lands on
  // balliq.app/reset where the app mounts the new-password overlay.
  const handleForgot = async () => {
    if (loading) return
    setError(''); setMessage('')
    const target = (email || '').trim()
    if (!target) { setError(t('au.emailFirst')); return }
    setLoading(true)
    try {
      const { error } = await resetPassword(target)
      if (error) setError(authErrorCopy(error, t('au.resetFail')))
      else setMessage(t('au.resetSent', { email: target }))
    } finally { setLoading(false) }
  }

  // Listen for session-expired events (useAuth dispatches on unexpected SIGNED_OUT).
  useEffect(() => {
    const onSessionExpired = () => setSessionExpired(true)
    window.addEventListener('biq:session-expired', onSessionExpired)
    return () => window.removeEventListener('biq:session-expired', onSessionExpired)
  }, [])

  async function handleSubmit() {
    setError(''); setMessage(''); setLoading(true)
    try {
      if (mode === 'signup') {
        if (username.trim().length < 3) { setError(t('au.userShort')); setLoading(false); return }
        if (isProfaneUsername(username.trim())) {
          // Client-side gate before hitting Supabase. The SQL trigger
          // profiles_profanity_check is the bypass-proof backstop.
          setError(t('au.userBad')); setLoading(false); return
        }
        if (password.length < 6) { setError(t('au.pwShort')); setLoading(false); return }
        if (!ageOk) { setError(t('au.ageReq')); setLoading(false); return }
        if (isAnonUser) {
          // v1.6 guest entry — upgrade the anonymous account IN PLACE
          // (same auth.uid(), stats carry over) instead of creating a
          // second, empty account via signUp.
          const { error: upErr, usernameWarning } = await upgradeAnonAccount(email, password, username.trim())
          if (upErr) {
            setError(authErrorCopy(upErr, t('au.saveFail')))
          } else if (usernameWarning) {
            setMessage(t('au.upTaken', { name: username.trim() }))
          } else {
            setMessage(t('au.upDone'))
          }
          setLoading(false)
          return
        }
        const { data, error } = await signUp(email, password, username.trim())
        if (error) {
          // handle_new_user trigger fails signup when username collides with the
          // profiles.username UNIQUE constraint; map both Postgres + gotrue forms.
          const raw = error.message || ''
          let isDupUsername = /profiles_username_key|duplicate key|already (?:registered|taken)/i.test(raw)
          // gotrue says "Database error saving new user" for ANY failure in the signup trigger, an
          // outage included, so it alone told people their name was taken (3 Dec 2026, design batch
          // 4). Then ask whether the name really is taken (profiles are readable by anyone).
          if (!isDupUsername && /database error saving new user/i.test(raw)) {
            try {
              const { data: hit } = await supabase.from('profiles').select('id').eq('username', username.trim()).maybeSingle()
              isDupUsername = !!hit
            } catch { /* unknown: the general message below */ }
          }
          setError(isDupUsername
            ? t('au.userTaken', { name: username.trim() })
            : authErrorCopy(error, t('au.createFail')))
        } else if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
          // Supabase enumeration-protection returns success with identities=[]
          // when the email already exists (no confirmation email sent).
          setMessage(t('au.exists'))
        } else {
          setMessage(t('au.checkEmail'))
        }
      } else {
        const { data, error } = await signIn(email, password)
        if (error) setError(authErrorCopy(error, t('au.loginFail')))
        else if (!data?.session) setError(t('au.loginUnfinished'))
        // On success, onAuthStateChange swaps to AppInner, unmounting this.
      }
    } catch (e) {
      console.error('[login] handleSubmit exception', e?.name, e?.message)
      // Raw exception text stays in the console for debugging, never on screen.
      setError(t('au.ourEnd'))
    }
    setLoading(false)
  }

  const socialSignIn = (fn, label) => async () => {
    setError(''); setMessage(''); setLoading(true)
    const { error } = await fn()
    if (error) setError(authErrorCopy(error, t('au.socialFail', { label })))
    setLoading(false)
  }

  const openEmail  = () => { setError(''); setMessage(''); setMode('signup'); setView('email') }
  const openSignin = () => { setError(''); setMessage(''); setMode('login'); setView('email') }
  const backToChoices = () => { setError(''); setMessage(''); setView('choices') }
  const toggleMode = () => { setMode((m) => (m === 'signup' ? 'login' : 'signup')); setError(''); setMessage('') }
  // "Continue as guest": the front door creates a guest session; the on-demand
  // overlay (the user is ALREADY a guest) dismisses AND routes to Home. Landing
  // back on the screen the overlay was opened from (e.g. Settings' sign-in row)
  // surprised testers who expected "just let me play". AppInner listens for
  // biq:go-home (the overlay is its sibling in AppGate).
  const guestContinue = () => {
    // The results-screen 'save' nudge is the one overlay that opens ON TOP of
    // something the player has just earned. Measured 2026-09-03 (Assessment C):
    // "Continue as guest" here fired biq:go-home, so choosing guest LEFT the
    // results and the "Review N missed answers" panel was never seen — the
    // finish moment the day-1→2 baseline says predicts a return. On this one
    // prompt, guest means "close the sheet and let me see my score".
    if (asOverlay && promptReason === 'save') { onClose?.(); return }
    if (asOverlay) {
      // Hard gates return you to the tab you were on — you came here WANTING
      // to play online, so Home is a dead end that forgets what you asked for.
      // Soft gates keep the tested "just let me play" landing on Home.
      try {
        window.dispatchEvent(prompt?.back
          ? new CustomEvent('biq:auth-dismissed', { detail: { tab: prompt.back } })
          : new CustomEvent('biq:go-home'))
      } catch {}
      onClose?.()
    } else {
      continueAsGuest()
    }
  }

  const isSignup = mode === 'signup'
  const heroTitle = t(prompt ? prompt.title : 'au.hero')
  const heroSub = t(prompt ? prompt.sub : 'au.heroSub')
  const emailBusy = loading || !email || !password

  const S = {
    root: {
      position: 'fixed', top: 0, right: 0, bottom: 0, left: 0, inset: 0, zIndex: 1000, overflowY: 'auto',
      background: C.canvas, color: C.t1,
      display: 'flex', justifyContent: 'center',
      fontFamily: 'Inter, -apple-system, sans-serif',
    },
    glow: {
      position: 'absolute', top: -60, left: '50%', transform: 'translateX(-50%)',
      width: 520, height: 460, pointerEvents: 'none', zIndex: 0,
      background: 'radial-gradient(circle at 50% 40%, rgba(255,140,0,0.30), rgba(255,106,0,0.10) 38%, rgba(88,204,2,0.05) 58%, transparent 72%)',
    },
    panel: {
      position: 'relative', zIndex: 2, width: '100%', maxWidth: 430, minHeight: '100%',
      display: 'flex', flexDirection: 'column',
      padding: 'max(env(safe-area-inset-top,0px),18px) 26px calc(env(safe-area-inset-bottom,0px) + 26px)',
    },
    icoBtn: {
      width: 34, height: 34, borderRadius: 11, background: C.card, border: `1px solid ${C.border}`,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
      flexShrink: 0, WebkitTapHighlightColor: 'transparent',
    },
    btnBase: {
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%',
      // ⚠️ 999px, NOT 15px. Alex, 2026-08-25, looking at this screen: *"are the
      // login option buttons also a bit square and outdated?"* They were — the
      // app's primary button (.btn-3d: Play, Invite friends, Same phone) is a
      // full pill, and these were rounded rectangles, so the single highest-
      // stakes screen in the product was the one that looked least like it.
      // Sign in with Apple permits any radius up to half the height, so a pill
      // is within Apple's guidance.
      minHeight: 44, borderRadius: 999, fontSize: 15.5, fontWeight: 700, fontFamily: 'inherit',
      cursor: 'pointer', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent',
    },
    label: { display: 'block', fontSize: 12, fontWeight: 600, color: C.t2, marginBottom: 6 },
    input: {
      // 16px is a hard floor on iOS: WKWebView auto-zooms the page whenever a
      // focused input is under it, which shifts the whole layout sideways and
      // clips the right edge. Every sign-up field on this screen shared this
      // style, so every sign-up tap zoomed. Do not lower it for looks.
      width: '100%', padding: '14px 15px', borderRadius: 13, background: C.card,
      border: `1px solid ${C.border}`, color: '#fff', fontSize: 16, fontFamily: 'inherit',
    },
    banner: {
      padding: '10px 14px', borderRadius: 12, background: C.card, border: `1px solid ${C.border}`,
      color: C.t1b, fontSize: 13, textAlign: 'center', marginBottom: 12,
    },
    err: { color: '#ef4444', fontSize: 13.5, textAlign: 'center', lineHeight: 1.5 },
    msg: { color: C.greenSoft, fontSize: 13.5, textAlign: 'center', lineHeight: 1.5 },
  }

  // The people who see this most are the daily players whose tokens aged out
  // overnight — reassure that nothing was lost rather than reporting a systems
  // event at them. (Sign-ins expire by design; see the session-persistence note.)
  const banner = sessionExpired ? <div style={S.banner}>{t('au.expired')}</div> : null

  return (
    <div className="biql" style={S.root}>
      <style>{LOGIN_CSS}</style>
      <div className="biql-glow" style={S.glow} aria-hidden="true" />
      <div className="biql-panel" style={S.panel}>

        {view === 'choices' ? (
          <>
            {/* top row: close (overlay only) + Log in */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flex: '0 0 auto' }}>
              {asOverlay ? (
                <button type="button" className="biql-icobtn" style={S.icoBtn} onClick={onClose} aria-label={t('pf.close')}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={C.t2} strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
              ) : <span style={{ width: 34 }} />}
              <button type="button" className="biql-login-top" onClick={openSignin}
                style={{ border: 'none', background: 'none', fontSize: 14.5, fontWeight: 800, fontFamily: 'inherit', color: C.t1b, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
                {t('au.login')}
              </button>
            </div>

            {/* brand hero */}
            <div className="biql-hero" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '10px 0' }}>
              <img src="/icon-192.png" alt="Ball IQ" className="biql-ball" width="104" height="104" style={{ width: 104, height: 104, borderRadius: 26 }} />
              <div className="biql-wm" style={{ fontSize: 34, fontWeight: 900, letterSpacing: '-0.025em', color: '#fff', marginTop: 22 }}>Ball&nbsp;<span style={{ color: C.green }}>IQ</span></div>
              <h1 style={{ margin: '14px 0 0', maxWidth: '15ch', fontSize: 26, fontWeight: 800, lineHeight: 1.12, letterSpacing: '-0.02em', color: '#fff' }}>{heroTitle}</h1>
              <p style={{ margin: '12px 0 0', maxWidth: '30ch', fontSize: 14.5, lineHeight: 1.5, color: C.t2 }}>{heroSub}</p>
            </div>

            {/* alerts (social sign-in failures / expired) */}
            {(banner || error || message) && (
              <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                {banner}
                {error && <div style={S.err}>{error}</div>}
                {message && <div style={S.msg}>{message}</div>}
              </div>
            )}

            {/* button stack (bottom-anchored) */}
            <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* v1.6 guest entry: social sign-in REPLACES the session, which
                  would orphan an anonymous player's stats — so anon users get
                  the email upgrade path only (identity linking: follow-up). */}
              {!isAnonUser && (
                <button type="button" onClick={socialSignIn(signInWithApple, 'Apple')} disabled={loading} aria-label={t('au.apple')}
                  style={{ ...S.btnBase, padding: 16, border: 'none', background: '#fff', color: '#000', opacity: loading ? 0.6 : 1 }}>
                  {APPLE_GLYPH}<span>{t('au.apple')}</span>
                </button>
              )}
              {!isAnonUser && (
                <button type="button" className="biql-google" onClick={socialSignIn(signInWithGoogle, 'Google')} disabled={loading} aria-label={t('au.google')}
                  style={{ ...S.btnBase, padding: 16, border: `1px solid ${C.borderHi}`, background: C.card, color: C.t1, opacity: loading ? 0.6 : 1 }}>
                  {GOOGLE_GLYPH}<span>{t('au.google')}</span>
                </button>
              )}
              <button type="button" className="biql-email" onClick={openEmail} aria-label={t('au.email')}
                style={{ ...S.btnBase, padding: 16, border: `1px solid ${C.borderHi}`, background: C.card, color: C.t1 }}>
                {MAIL_GLYPH}<span>{t('au.email')}</span>
              </button>
              {prompt?.hardGate && (promptReason === 'online' || promptReason === 'invite') && (
                joinOpen ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 2 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        value={joinCode}
                        onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); setJoinErr('') }}
                        onKeyDown={(e) => { if (e.key === 'Enter') joinWithCode() }}
                        placeholder={t('au.codePh')}
                        maxLength={6}
                        autoFocus
                        autoCapitalize="characters"
                        autoCorrect="off"
                        spellCheck={false}
                        aria-label={t('oh.codeAria')}
                        style={{ flex: 1, minWidth: 0, padding: '13px 14px', borderRadius: 12, border: `1px solid ${C.borderHi}`, background: C.card, color: C.t1, fontFamily: "'JetBrains Mono','SF Mono',ui-monospace,Menlo,monospace", fontSize: 16, fontWeight: 700, letterSpacing: '0.2em', textAlign: 'center', outline: 'none' }}
                      />
                      <button type="button" onClick={joinWithCode} disabled={joinBusy}
                        style={{ ...S.btnBase, width: 'auto', padding: '13px 20px', border: 'none', background: 'var(--accent)', color: 'var(--grn-ink)', fontWeight: 800, opacity: joinBusy ? 0.6 : 1 }}>
                        {joinBusy ? t('lg.joining') : t('oh.join')}
                      </button>
                    </div>
                    {joinErr && <div role="alert" style={{ fontSize: 12, lineHeight: 1.4, color: '#ff6b6b', textAlign: 'center' }}>{joinErr}</div>}
                  </div>
                ) : (
                  <button type="button" onClick={() => setJoinOpen(true)}
                    style={{ ...S.btnBase, gap: 8, padding: 15, marginTop: 2, border: `1px solid ${C.borderHi}`, background: C.card, color: C.t1, fontSize: 15 }}>
                    {t('au.haveCode')}
                  </button>
                )
              )}
              {/* A real button, not a ghost link: on the 'save' sheet this is the
                  action most first-time players take (2026-09-03 play-through),
                  and the card fill + primary text keep it legible at the foot of
                  a full-height sheet. Still quieter than the green sign-up. */}
              <button type="button" className="biql-guest" onClick={guestContinue}
                style={{ ...S.btnBase, gap: 8, padding: 15, marginTop: 2, border: `1px solid ${C.borderHi}`, background: C.card, color: C.t1, fontSize: 15, fontWeight: 700 }}>
                {/* NOT "Continue as guest" on a hard gate. At the front door that
                    label is an ACTION — it creates the guest session. Here the
                    user is already a guest, so it describes no change, and under
                    the heading "Sign up to play online" it reads as an offer to
                    play online as a guest, which is the one thing it can't do.
                    "Maybe later" is honest without being a brush-off. */}
                {prompt?.hardGate ? t('au.later') : t('au.guest')}
              </button>
              <div style={{ textAlign: 'center', fontSize: 12, lineHeight: 1.5, color: C.legal, marginTop: 4 }}>
                {rich(t('au.termsAge'), {
                  terms: <a href="/privacy.html" target="_blank" rel="noopener" style={{ color: C.t2, textDecoration: 'none' }}>{t('au.termsLink')}</a>,
                  privacy: <a href="/privacy.html" target="_blank" rel="noopener" style={{ color: C.t2, textDecoration: 'none' }}>{t('au.privacyLink')}</a>,
                })}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* back row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '0 0 auto' }}>
              <button type="button" className="biql-icobtn" style={S.icoBtn} onClick={backToChoices} aria-label={t('game.back')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={C.t2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              </button>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.t2 }}>{t('game.back')}</span>
            </div>

            <div style={{ marginTop: 20 }}>
              <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: '#fff' }}>{isSignup ? (isAnonUser ? t('au.save') : t('au.createTitle')) : t('au.welcome')}</div>
              <p style={{ margin: '8px 0 0', maxWidth: '36ch', fontSize: 14, lineHeight: 1.5, color: C.t2 }}>
                {isSignup
                  ? (isAnonUser
                    ? t('au.upSub')
                    : t('au.createSub'))
                  : t('au.loginSub')}
              </p>
            </div>

            {banner && <div style={{ marginTop: 18 }}>{banner}</div>}

            <form style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 22 }}
              onSubmit={(e) => { e.preventDefault(); if (emailBusy) return; handleSubmit() }}>
              {isSignup && (
                <label style={{ display: 'block' }}>
                  <span style={S.label}>{t('au.username')}</span>
                  <input type="text" name="username" autoComplete="username" placeholder={t('au.usernamePh')}
                    value={username} onChange={(e) => setUsername(e.target.value)} style={S.input}
                    autoCapitalize="none" autoCorrect="off" spellCheck={false} />
                </label>
              )}
              <label style={{ display: 'block' }}>
                <span style={S.label}>{t('au.emailK')}</span>
                <input type="email" name="email" autoComplete="email" placeholder={t('au.emailPh')}
                  value={email} onChange={(e) => setEmail(e.target.value)} style={S.input}
                  autoCapitalize="none" autoCorrect="off" spellCheck={false} />
              </label>
              <label style={{ display: 'block' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: C.t2 }}>{t('au.password')}</span>
                  {!isSignup && (
                    <button type="button" className="biql-forgot" onClick={handleForgot} disabled={loading}
                      style={{ border: 'none', background: 'none', padding: 0, fontSize: 12, fontWeight: 700, fontFamily: 'inherit', color: C.greenSoft, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>{t('au.forgot')}</button>
                  )}
                </span>
                <span style={{ position: 'relative', display: 'block' }}>
                  <input type={showPw ? 'text' : 'password'} name="password"
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    placeholder={isSignup ? t('au.pwNewPh') : t('au.pwPh')}
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    style={{ ...S.input, paddingRight: 46 }} />
                  <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? t('au.pwHide') : t('au.pwShow')}
                    style={{ position: 'absolute', right: 2, top: '50%', transform: 'translateY(-50%)', width: 44, height: 44, border: 'none', background: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: C.t3, WebkitTapHighlightColor: 'transparent' }}>
                    {showPw ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 2l20 20" /><path d="M6.7 6.7A10.4 10.4 0 0 0 1 12s4 7 11 7a10 10 0 0 0 5.3-1.5M9.9 4.2A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" /><circle cx="12" cy="12" r="3" /></svg>
                    )}
                  </button>
                </span>
              </label>

              {isSignup && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 14, color: C.t1b, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
                  <input type="checkbox" name="age13" checked={ageOk}
                    onChange={(e) => { setAgeOk(e.target.checked); if (e.target.checked && error === t('au.ageReq')) setError('') }}
                    style={{ width: 20, height: 20, margin: 0, flex: '0 0 auto', accentColor: 'var(--accent)', cursor: 'pointer' }} />
                  <span>{t('au.age13')}</span>
                </label>
              )}

              {error && <div style={S.err}>{error}</div>}
              {message && <div style={S.msg}>{message}</div>}

              <button type="submit" disabled={emailBusy}
                style={{ width: '100%', marginTop: 6, padding: 16, minHeight: 52, border: 'none', borderRadius: 14, background: C.green, color: C.greenOn, fontSize: 16, fontWeight: 800, fontFamily: 'inherit', cursor: emailBusy ? 'not-allowed' : 'pointer', opacity: emailBusy ? 0.5 : 1, boxShadow: '0 10px 26px -8px rgba(88,204,2,0.6)', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}>
                {loading ? <span className="btn-spin" role="status" aria-label={isSignup ? t('au.creatingAria') : t('au.loggingAria')} /> : (isSignup ? t('au.create') : t('au.login'))}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 16, fontSize: 14, color: C.t2 }}>
              {isSignup ? t('au.haveAccount') : t('au.newHere')}
              <button type="button" className="biql-tap" onClick={toggleMode}
                style={{ border: 'none', background: 'none', padding: 0, fontSize: 14, fontWeight: 800, fontFamily: 'inherit', color: C.green, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
                {isSignup ? t('au.login') : t('au.create')}
              </button>
            </div>

            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid #16181F', textAlign: 'center' }}>
              <button type="button" className="biql-tap" onClick={backToChoices}
                style={{ border: 'none', background: 'none', fontSize: 13.5, fontWeight: 700, fontFamily: 'inherit', color: C.t3, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>{t('au.allOptions')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
