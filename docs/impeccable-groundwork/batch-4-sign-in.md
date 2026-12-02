# Batch 4: Sign-in (groundwork for an Impeccable review)

Source files:
- `src/Login.jsx` (the whole sheet: the choices view and the email form; its styles are inline plus the `LOGIN_CSS` string at `Login.jsx:38-72`)
- `src/useAuth.jsx` (what each button calls: `signUp` `:941`, `signIn` `:997`, `signInAsGuest` `:1018`, `resetPassword` `:1067`, `signInWithOAuth` `:1090`, `signInWithApple` `:1173`, `openAuthPrompt` `:1590`, the unasked-for sign-out that opens the 'expired' sheet `:449-458`)
- `src/App.jsx:8936-8943` (AppGate: Login only ever renders as an overlay), `src/App.jsx:2056-2103` (`ResetPasswordOverlay`), `src/App.jsx:7616-7640` (`UsernameSetupModal` mount)
- `src/components/UsernameSetupModal.jsx:150-203` (the username sheet after a first Apple or Google sign-in; it borrows the `.onboard-*` classes)
- Doors into the sheet: `src/screens/ProfileScreen.jsx:1569` and `:2554-2555` (guest Profile: 'save'), `src/screens/SettingsScreen.jsx:243` (Settings row: 'save' or 'upgrade'), `src/App.jsx:5036-5038`, `:8045-8048` (online: 'online'), `src/screens/OnlineMultiplayer.jsx:1234`, `:1986` ('upgrade'), `src/App.jsx:3094` ('league')
- Words: the `au.*`, `ap.pw*` and `us.*` lines in `src/i18n/en.js` (`:1766-1834`, `:2057-2066`, `:2277-2281`) and `src/i18n/es.js`

Capture status: tested in WebKit (Playwright's WebKit on Linux) here on 2 December 2026: 54 ok, 0 skipped, 0 failed (27 states at two widths). One state is approximate (the expired banner) and some states are not captured (Apple and Google errors on the web, the anonymous 'upgrade' sheet, password updated); all explained below. `reset-password` failed once in an earlier run on a 15-second wait while other workers loaded the machine; the wait is now 30 seconds.

How it is reached: since the guest-first change the app always opens as a guest (`App.jsx:8929-8935`, comment) and Login is an overlay opened by `openAuthPrompt(reason)`. `reason` picks the heading (`PROMPT_COPY`, `Login.jsx:111-130`): online, invite, friends, leaderboard (hard and soft gates), save, upgrade. Any other reason ('league', 'expired', none) shows the plain hero, "How good is your Ball IQ?".

## 1. States the player can see

| State | Trigger | File:line | What draws it (Login has no classes beyond `biql-*`; styles are inline objects) | Capture name |
|---|---|---|---|---|
| Choices, 'save' | Guest Profile, "Create free account" | `Login.jsx:374-479`; copy `au.save`, `au.p.save.s` | `.biql`, `.biql-glow`, `.biql-panel`, `.biql-icobtn`, `.biql-login-top`, `.biql-hero`, `.biql-ball`, `.biql-wm`, `S.btnBase` buttons, `.biql-google`, `.biql-email`, `.biql-guest` | `signin-save-choices-<w>` |
| Choices, hard gate ('online' / 'invite') | Multiplayer tab, "Challenge your friends" | `Login.jsx:427-457`, `:470` ("Maybe later" not "Continue as guest") | as above plus the code button | `signin-online-gate-<w>` |
| Room code field | "Have a room code? Join as a guest" | `Login.jsx:428-450` | inline; JetBrains Mono input, green Join | `signin-online-gate-code-<w>` |
| Room code too short | Enter with fewer than 4 characters | `Login.jsx:155`, `:449` | `#ff6b6b` 12px line | `signin-online-gate-code-error-<w>` |
| Guest entry refused | Anonymous sign-in fails | `Login.jsx:159-164` | same line, `au.guestOff` | `signin-online-gate-code-refused-<w>` |
| Choices, 'friends' / 'leaderboard' / 'upgrade' / 'league' / no reason | other doors | `Login.jsx:111-130`, `:308-309` | same layout, other words; 'upgrade' (an anonymous player) hides Apple and Google (`:411-422`) and opens on the email form (`:172`) | not captured (same layout as 'save' and 'online'; 'upgrade' needs an anonymous session, see section 2) |
| Session expired banner | Supabase signs the player out without being asked | `useAuth.jsx:449-458`, `Login.jsx:186`, `:204-209`, `:366` | `S.banner` | `signin-expired-banner-approx-<w>` (approximate) |
| Social sign-in loading / failed | Apple or Google tapped | `Login.jsx:268-273`, `:412-422` | buttons at opacity 0.6; `S.err` line | not captured: on the web a tap leaves the page for Supabase's consent page (`useAuth.jsx:1146-1158`), so there is no in-sheet error to reach without the real provider |
| Email form, sign-up | "Continue with email" | `Login.jsx:480-573` | inline; `S.input`, `S.label`, the age checkbox `:544-551`, green submit `:556-559` | `signin-signup-form-<w>`, `signin-signup-filled-<w>` |
| Username too short | Create with a username under 3 | `Login.jsx:215` | `S.err` | `signin-signup-error-username-<w>` |
| Age not ticked | Create without the box | `Login.jsx:222` | `S.err` | `signin-signup-error-age-<w>`, `signin-es-signup-error-age-<w>` |
| Creating (loading) | waiting on `/auth/v1/signup` | `Login.jsx:558` | `.btn-spin` in the submit | `signin-signup-loading-<w>` |
| Check your email | sign-up accepted | `Login.jsx:252` | `S.msg` (`--grn-soft`) | `signin-signup-check-email-<w>` |
| Already have an account | Supabase answers with no identities | `Login.jsx:247-250` | `S.msg` | `signin-signup-exists-<w>` |
| Username taken (long name) | the database rejects the name | `Login.jsx:242-246` | `S.err` | `signin-signup-username-taken-<w>` |
| Too many tries | rate limit | `Login.jsx:91-93` | `S.err` | `signin-signup-rate-limit-<w>` |
| Email form, log in | "Log in" top right | `Login.jsx:491-559` (`au.welcome`) | as sign-up, no username or age | `signin-login-form-<w>` |
| Returning player | `biq_last_email` set | `Login.jsx:74-76`, `:175` | email prefilled | `signin-login-returning-<w>` |
| Wrong password | `invalid_credentials` | `Login.jsx:85-87` | `S.err` | `signin-login-bad-password-<w>` |
| Offline | the request cannot be sent | `Login.jsx:256` (fallback `au.loginFail`) | `S.err` | `signin-login-offline-<w>` |
| Forgot, no email | "Forgot?" with the field empty | `Login.jsx:195` | `S.err` | `signin-forgot-no-email-<w>` |
| Reset link sent | "Forgot?" with an email | `Login.jsx:200` | `S.msg` | `signin-forgot-sent-<w>` |
| Email not confirmed / no user | `email_not_confirmed`, `user_not_found` | `Login.jsx:88-96` | `S.err` | not captured (same line as wrong password, other words) |
| Anonymous upgrade saved / name taken | 'upgrade' form submitted | `Login.jsx:223-236` | `S.msg` | not captured (needs an anonymous session) |
| Set a new password | the reset link opens the app | `App.jsx:2056-2103` | inline only | `signin-reset-password-<w>` |
| Passwords do not match | the two fields differ | `App.jsx:2067`, `:2092` | inline, `#FF6B6B` | `signin-reset-password-mismatch-<w>` |
| Password updated | update accepted | `App.jsx:2073-2084` | inline | not captured (needs `PUT /auth/v1/user` answered; easy to add) |
| Pick your username | first Apple or Google sign-in | `UsernameSetupModal.jsx:150-203`, mounted `App.jsx:7620` | `.onboard-wrap`, `.onboard-icon`, `.onboard-title`, `.onboard-body`, `.profile-name-input`, `.onboard-btn` | `signin-username-sheet-<w>` |
| Spanish | `biq_lang=es` | `es.js` `au.*` | as above | `signin-es-save-choices-<w>`, `signin-es-signup-error-age-<w>` |
| Large text | harness `textScale: 1.3` (page zoom 1.3, a stand-in for Larger Text) | all sizes are inline px | | `signin-large-text-save-choices-<w>` |
| 320 wide | every state at 320x568; there is a short-phone rule at `Login.jsx:59-71` | | | `...-320` |
| Long names | the username-taken state uses a 28-character name, and the username sheet a 28-character prefill | | | as above |
| Empty | the email form with nothing typed is `signup-form` and `login-form` | | | as above |
| Already signed in | not applicable to Login (a signed-in player is never offered it; Settings shows Sign out) | | | |

## 2. How to reach each state

All in `lib/batch-4/sign-in.mjs`. Seeds: the harness defaults (`ballIQ_guestMode=true`, `biq_onboarded=1`, `biq_consent_analytics=denied`). Clock moved back 5 days (nothing here depends on the day; no daily is opened).

Doors:
- 'save': open `/play?tab=profile`, tap `.gp-cta`.
- 'online' hard gate: open `/play?tab=online`, tap `.oh-go` ("Challenge your friends").
- Email sign-up: from 'save', tap `.biql-email`. Log in: from 'save', tap `.biql-login-top`.

Network (never a real auth server): each state answers Supabase auth with `page.route` on `https://blcisypmngimqkwxrrdm.supabase.co/auth/v1/<endpoint>`, which wins over the harness's context route (that one answers 401 to every `/auth/` call). Bodies follow GoTrue: `{ error_code, msg }` for errors, a user object for a sign-up.
- Check your email: `signup` 200 with a user whose `identities` has one entry.
- Already have an account: `signup` 200 with `identities: []`.
- Username taken: `signup` 400 `{ error_code: 'unexpected_failure', msg: 'Database error saving new user' }` (a 500 would be retried by supabase-js as a network error).
- Too many tries: `signup` 429 `{ error_code: 'over_email_send_rate_limit' }`.
- Creating: `signup` held for 30 seconds; the picture is taken while it waits.
- Guest entry refused: `signup` 422 `{ error_code: 'anonymous_provider_disabled' }` (anonymous sign-in posts to `/signup`). Code typed: `ABCD23`.
- Wrong password: `token` 400 `{ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }`.
- Offline: `token` aborted with `internetdisconnected`.
- Reset link sent: `recover` 200 `{}`.
- Returning player: seed `biq_last_email` = `a.rather.long.address.for.a.phone@example-football-club.com`.

Approximate state:
- Expired banner: the real path is an unasked-for `SIGNED_OUT` from Supabase, which opens the sheet with reason 'expired' and the plain hero. Without a real session that event cannot be produced, so the state opens the 'save' sheet and dispatches the same window event useAuth sends (`biq:session-expired`), which turns the banner on (`Login.jsx:204-209`). The banner is real; the heading above it is the 'save' one, not the plain hero. Say so in a review.

States that need a signed-in session (all made up, sent nowhere real):
- Set a new password: open `/reset#access_token=<made-up JWT>&expires_in=3600&expires_at=...&refresh_token=test-refresh&token_type=bearer&type=recovery`. supabase-js reads the hash, asks `/auth/v1/user` (answered with a test user) and fires `PASSWORD_RECOVERY`, which mounts `ResetPasswordOverlay`. Mismatch: type `secret123` and `secret124`, press Enter.
- Pick your username: seeds `ballIQ_guestMode` removed and `biq_needs_username=1`; an init script stores a made-up session under `sb-blcisypmngimqkwxrrdm-auth-token` (expiry 30 days ahead); REST `profiles` is answered with a row whose username is `Kristoffer Haugland-Johansen` (28 characters, a long-name test) and `onboarded_at` set, so onboarding does not cover it. Open `/play?tab=home`.

Not reached: Apple and Google errors on the web (the tap leaves the page), and the anonymous 'upgrade' sheet (an anonymous session could be made the same way as the username one, with `is_anonymous: true` on the user; not done here).

## 3. Capture script

`node docs/impeccable-groundwork/capture-batch-4.mjs` (or `BIQ_ONLY=signin`) runs 27 states at 393x852 and 320x568 (54 pictures).

What the measurements showed (measured in WebKit on Linux; the Mac run should confirm). The harness measures the whole page, and the Profile or Multiplayer tab is still under the sheet, so its JSON also lists that tab's controls; the numbers below are the sheet's own, from a probe limited to `.biql`.
- Fonts: the sheet sets `fontFamily: 'Inter, -apple-system, sans-serif'` on its root (`Login.jsx:317`), but buttons do not inherit a font in WebKit. Every button without its own `fontFamily: 'inherit'` draws in WebKit's default face (`-webkit-standard`), not Inter: "Log in" at the top (`Login.jsx:383-384`), "Forgot?" (`:523-524`), the sign-up / log-in switch (`:564-565`), "All sign-in options" (`:571-572`). The pill buttons are fine (`S.btnBase` sets `fontFamily: 'inherit'`, `:343`).
- Taps under 44 (the sheet only): "Forgot?" 45x15 with `padding: 0` (`Login.jsx:524`); the switch "Create account" / "Log in" 106x17 (`:565`); "All sign-in options" 136x16 (`:572`); "Show password" 32x32 (`:534`). The close / back tile (34x34) and the top "Log in" (43x17) measure small but carry an invisible 44 box (`::after`, `Login.jsx:47-53`), which this measure cannot see. The age checkbox is 20x20 inside a 44-tall label (`:545`), so the tap is fine.
- 320x568, 'save' choices: everything fits (sheet height 568, terms end at 552) thanks to the short-phone rule (`Login.jsx:59-71`).
- 320x568, 'online' hard gate: the sheet is 625 tall; the terms start at 577, below the fold. "Have a room code? Join as a guest" wraps to two lines (70 tall).
- 320x568, Spanish 'save': the terms run to 569, 1px past the fold, and wrap to three lines.
- 393x852: the button stack sits at the bottom (Apple 538, guest 727 to 778), the terms at 792.
- Username sheet at 320: the 28-character prefill is wider than the field and its first and last letters are cut by the field's edges (`.profile-name-input` 18px, centred, `app.css:1503`; inline `maxWidth: 340`, `UsernameSetupModal.jsx:161`). The field caps typing at 24 (`:181`) but the prefill is longer. WebKit also draws a green box round the whole field in this state (a focus ring or outline, not in the code as a border); the Mac run should confirm.
- Large text (harness `textScale: 1.3`, page zoom 1.3), 'save' choices: at 393 the stack no longer fits; the terms line is cut by the bottom edge and needs a scroll. At 320 "Continue with Apple" wraps onto two lines and everything from Google down is below the fold.
- Nothing past the right edge except `.biql-glow`, the decorative 520-wide gradient (`Login.jsx:319-323`), which is clipped by the sheet.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:
- critique-rubric.md: "Visual hierarchy: Is it immediately clear what's most important on the screen?"; "Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted."; "Errors displayed near the source of the problem"; "Form validation feedback (inline, not just on submit)"; "Error messages should use plain language, precisely indicate the problem, and constructively suggest a solution."
- craft-floor.md: "Contrast: body and placeholder text ≥4.5:1"; "Depth: shadows carry an offset and a soft blur. A zero-offset colored halo is decoration."; "Unicode glyphs or emoji standing in for an icon system."; "States: hover, disabled, loading, error, empty."
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."; "Check interactive states, overlays, text on images, disabled content".
- layout.md: "Keep touch targets usable even when their visible marks are small."; "Extremes: Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- typeset.md: "Use 1rem / 16px as the ordinary web body floor"; "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."; "Stress: What happens with long headings, localization expansion, zoom, narrow containers".
- quieter.md: "Remove decorative animations: Keep functional motion, remove flourishes"; "Clean up effects: Reduce or remove blur effects, glows, multiple shadows".

House rules:
- One accent: `DESIGN.md:206` "Green means "press this to play" or "you got it right"."
- No glows or gradients: `DESIGN.md:167`, `DESIGN.md:250` "There are no glows behind heroes or buttons".
- Inter only, weights 400/600/700/800: `DESIGN.md:212`.
- Type steps: `src/screens/signedProfile.css:16` ("type at 11 / 13.5 / 16 / 24 and nothing between") and `DESIGN.md`'s ramp (section 22, title 15, body 15, caption 13.5, meta 12.5, label 12, input 16, lead 20).
- Inputs at 16: `DESIGN.md:223`, and `Login.jsx:348-351` "16px is a hard floor on iOS".
- Contrast floor and 12px floor: `DESIGN.md:208` "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
- Pills for buttons: `Login.jsx:336-342` (Alex: the sign-in buttons should be pills like the app's primary), `DESIGN.md:260`.
- Taps 44 or more: `Login.jsx:47-55` (the invisible 44 boxes) and the 2026-11-30 short-phone note `:59-64`.
- Tokens only: `src/design/tokens.js`.

## 5. What is already wrong from the code alone

Facts only.

1. Not Inter: buttons without `fontFamily: 'inherit'` fall back to the browser's own face (measured in WebKit): `Login.jsx:383-384` (top "Log in"), `:523-524` ("Forgot?"), `:564-565` (sign-up / log-in switch), `:571-572` ("All sign-in options"). The room-code field is JetBrains Mono (`Login.jsx:442`), the counter face, which `DESIGN.md:212-213` keeps for numbers inside a game.
2. Sizes outside 11/13.5/16/20/24 and outside DESIGN.md's ramp: wordmark 34 weight 900 (`Login.jsx:392`), hero 26 (`:393`), hero sub 14.5 (`:394`), "Log in" top 14.5 weight 800 (`:384`), pill buttons 15.5 (`:343`), guest and code buttons 15 (`:453`, `:463`), terms 11.5 (`:472`), form title 24 (`:491`, on the 11/13.5/16/24 set but not DESIGN.md's ramp), form sub 14 (`:492`), labels 12 (`:346`, `:521`), banner 13 (`:357`), back label 13 (`:487`), switch line 14 (`:562`, `:565`), "Forgot?" 12 (`:524`), the code-error line 12 (`:449`). Reset overlay: 40 (emoji), 20 weight 900, 13, 13 (`App.jsx:2080`, `:2081`, `:2086`, `:2092`, `:2097`). Weight 900 is outside `DESIGN.md:212`.
3. Colours outside the tokens: `C.t3` `#6E7180` and `C.legal` `#5A5F70` (`Login.jsx:135`); placeholder `#5A5F70` (`:39`); error `#ef4444` (`:359`) and `#ff6b6b` (`:449`) where the token is `--wrong` `#FF4747`; hovers `#1A1D27`, `#3A3E4E`, `#FFFFFF` (`:45-46`); `#3E4150` (`:56`, equals `--bd3`, written as a hex); `#fff` text instead of `--text` (`:353`, `:392`, `:393`, `:491`); the divider `#16181F` (`:570`); the glow's oranges `rgba(255,140,0,…)`, `rgba(255,106,0,…)` (`:322`). Reset overlay error `#FF6B6B` (`App.jsx:2092`). Username sheet error `#ef4444` (`UsernameSetupModal.jsx:186`).
4. Contrast under 4.5:1, computed from the hexes: the terms line `#5A5F70` on `#0B0C10` is 3.08:1 at 11.5px (`Login.jsx:472`); placeholders `#5A5F70` on the field `#1B1E27` are 2.62:1 (`:39`, `:352`); "All sign-in options" `#6E7180` on `#0B0C10` is 4.04:1 at 13.5px (`:572`). The disabled submit (opacity 0.5 on green) is about 2.86:1; WCAG exempts disabled controls, the rubric asks to check them. Passing pairs: error `#ef4444` 5.19:1, `#ff6b6b` 7.04:1, `--grn-soft` 11.93:1, the terms links `#9BA0B8` 7.55:1, green-ink on green 8.02:1.
5. Text under 12px: the terms line at 11.5px (`Login.jsx:472`), against `DESIGN.md:208`.
6. Taps under 44 with no added hit box: "Forgot?" (`Login.jsx:523-524`, `padding: 0`, measured 45x15), the sign-up / log-in switch (`:564-565`, `padding: 0`, 106x17), "All sign-in options" (`:571-572`, 136x16), "Show password" (`:533-534`, 32x32). Reset overlay "Cancel" is a bare 13px text button (`App.jsx:2097`).
7. Shapes: the email form's submit is a rounded rectangle, `borderRadius: 14` (`Login.jsx:557`), while the note at `:336-342` made every other sign-in button a pill for exactly that reason.
8. Glows and motion: the sheet's background is an orange radial glow that pulses (`biqGlow`, `Login.jsx:41`, `:43`, `:319-323`) and the logo floats and rotates on a 7-second loop (`biqFloat`, `:42`, `:44`, `:391`), against `DESIGN.md:250` and quieter.md. Both stop under reduced motion (`:58`). Green glow shadows on the submit `0 10px 26px -8px rgba(88,204,2,0.6)` (`:557`) and the reset button (`App.jsx:2094`).
9. Two solid fills compete on the choices sheet: the white "Continue with Apple" (`Login.jsx:413`) is the loudest thing on the screen; on the room-code row a solid green Join sits under it (`:445`). On the form, the green submit is the only solid fill, and the switch link is also full green text (`:565`).
10. Emoji as icons: `ResetPasswordOverlay` shows 🔒 and ✅ at 40px (`App.jsx:2080`); the username sheet shows ⚽️ at 88px with a drop shadow (`UsernameSetupModal.jsx:154`, `app.css:1837`). See craft-floor.md:40.
11. Em dashes in the shipped copy: `au.err.confirm`, `au.p.online.s`, `au.p.save.s`, `au.codeShort`, `au.resetSent`, `au.checkEmail`, `au.expired` and more (`src/i18n/en.js:1766-1834`); `ap.pwSub`, `ap.pwFail` (`:2058`, `:2062`); `us.taken` (`:2277`).
12. Errors are one line under the whole form, not at the field (`Login.jsx:553`); the username, password-length and age checks run only on submit (`:215-222`).
13. The username sheet's prefill can be longer than the field allows by typing (`maxLength={24}`, `UsernameSetupModal.jsx:181`; the 28-character test name is cut at both edges at 320, measured).
