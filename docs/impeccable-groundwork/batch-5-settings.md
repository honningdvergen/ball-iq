# Batch 5: Settings (groundwork for an Impeccable review)

Source: `src/screens/SettingsScreen.jsx` (the screen, its toggles and its three confirm sheets), `src/app.css:1102-1148` (rows, toggles, the install card), `src/app.css:666-669` (the page header), `src/components/InstallCard.jsx`, `src/lib/appMeta.js:29-35` (the About buttons), and the three overlays Settings opens: Help and FAQ (`src/App.jsx:2255-2312`), Known issues (`src/App.jsx:2333-2387`) and the Privacy Policy (`src/screens/PrivacyScreen.jsx`, styles in `src/screens/privacyStyles.js`). Settings is opened from the app bar's gear on the web (`src/components/AppBar.jsx:22`), the header gear in an installed app (`src/App.jsx:7742`, `src/screens/HomeScreen.jsx:342`), and drawn at `src/App.jsx:8211`.

States script: `lib/batch-5/settings.mjs` (screen name `settings`), run by `capture-batch-5.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 58 ok, 4 skipped. The skipped ones are `notif-row` and `notif-blocked` at both widths: the Daily reminders row is drawn only when the build carries `VITE_VAPID_PUBLIC_KEY` (`src/lib/webpush.js:18, 35`), and the build used here was made without it. A build from the Mac's `.env.local` may carry it; the states then run.

No daily puzzle shows on these screens, so the spoiler rule does not bite. The clock is still moved back 5 days.

## 1. States the player can see

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Guest, top | Not signed in (the default). Account card: "Playing as guest", a line, and "Sign in / Create account" in green | SettingsScreen.jsx:236-246 | `.settings-screen`, `.page-hdr`, `.back-btn`, `.page-title`, `.ds-eyebrow.settings-section-title`, `.settings-card`, `.settings-row`, `.sr-left`, `.sr-label`, `.sr-desc`, `.sr-right`, `.sr-arrow` | `settings-guest-top-<w>` |
| Gameplay toggles | Always: Timer, Sound Effects, Haptics, Colour-blind tiles, Footle hard mode | SettingsScreen.jsx:255-310, 23-37, 68-82 | `.toggle.on`, `.toggle.off`, `.toggle-knob` (app.css:1117-1124) | in `guest-top`; `settings-toggles-flipped-<w>`, `settings-timer-off-<w>` |
| Language row | Only when `I18N_LIVE` is true. It is false today (`src/i18n/index.js:37`), so the row is hidden | SettingsScreen.jsx:300-309, 44-64 | inline styles only | not drawn today |
| Install card, iPhone Safari | iOS Safari user agent, not installed, not dismissed in the last while (`src/installPrompt.js:62-69, 137`). Three step pills: Share, Add to Home Screen, Add | InstallCard.jsx; app.css:1129-1148 | `.install-card`, `.install-card-header`, `.install-card-icon`, `.install-card-title`, `.install-card-desc`, `.install-card-dismiss`, `.install-card-ios`, `.install-card-step` | `settings-install-ios-<w>` |
| Install card, Chrome | The browser has offered an install (`beforeinstallprompt`): a green "Install" button | InstallCard.jsx; installPrompt.js:42 | `.install-card-btn` | `settings-install-android-<w>` |
| Daily reminders (web) | Web Push available (key in the build, service worker, PushManager) | SettingsScreen.jsx:329-352 | `.settings-row`, `.toggle` | `settings-notif-row-<w>` (skipped here) |
| Daily reminders blocked | `Notification.permission === "denied"`: the line tells the player to allow it in site settings; toggle disabled at 0.4 | SettingsScreen.jsx:337-347, 30 | `.toggle[disabled]` | `settings-notif-blocked-<w>` (skipped here) |
| Help rows | Help & FAQ, Known issues, Privacy Policy | SettingsScreen.jsx:352-402 | `.settings-row` (as `<button>`) | `settings-guest-help-rows-<w>` |
| About card | Always: icon, "Ball IQ", tagline, version, Rate / Share / Feedback, "Built solo in Norway" | SettingsScreen.jsx:425-475 | `.about-card-card`, `.about-card-brand`, `.about-card-ball`, `.about-card-name`; buttons from `ABOUT_ACTION_STYLE` | in `guest-foot` |
| Data rows | Clear My Stats (red), Clear question history | SettingsScreen.jsx:477-503 | `.settings-row.danger`, `.settings-row` | in `guest-foot` |
| Delete account, guest | Not signed in: the row at 0.5 opacity, "Sign in to manage your account" | SettingsScreen.jsx:535-541 | `.settings-row` | `settings-guest-foot-<w>` |
| Reset stats sheet | Tap Clear My Stats | SettingsScreen.jsx:546-578 | inline styles only (`role="dialog"`) | `settings-reset-sheet-<w>` |
| Question history cleared | Tap Clear question history: toast "✓ Question history cleared" | App.jsx:6698-6701; en.js:2171 | `.toast` | `settings-clear-history-toast-<w>` |
| Help and FAQ overlay | Tap Help & FAQ | App.jsx:2255-2312 | inline styles only | `settings-help-overlay-<w>` |
| Known issues overlay | Tap Known issues | App.jsx:2333-2387 | inline styles only | `settings-known-issues-overlay-<w>` |
| Privacy Policy overlay | Tap Privacy Policy | PrivacyScreen.jsx | inline styles only | `settings-privacy-overlay-<w>` |
| Signed in, top | A session with a profile: "Signed in as", the username, the email at 0.7 opacity, a red "Sign out" row | SettingsScreen.jsx:191-219 | `.settings-row`, `.settings-row.danger` | `settings-signed-in-top-<w>` |
| Signed in, long name and email | A 28-character username and a 52-character email | as above | as above | `settings-signed-in-long-<w>` |
| Signed in with Apple's hidden email | An `@privaterelay.appleid.com` address shows "Apple · Hide My Email" | SettingsScreen.jsx:201-205 | `.sr-desc` | `settings-signed-in-apple-relay-<w>` |
| Signed in, profile loading | `user` but no `profile`: "Signed in" and "email, profile loading…". Not reachable in practice: while the profile row is on its way, useAuth's stand-in profile is named "Player" (`src/useAuth.jsx:505`), so the screen shows "Signed in as Player" | SettingsScreen.jsx:220-232 | as above | `settings-signed-in-profile-loading-<w>` (shows the "Player" stand-in) |
| Signed in, foot | Blocked users row, red "Delete account" row | SettingsScreen.jsx:505-533 | `.settings-row`, `.settings-row.danger` | `settings-signed-in-foot-<w>` |
| Sign out sheet | Tap Sign out | SettingsScreen.jsx:581-611 | inline styles only | `settings-signout-sheet-<w>` |
| Delete account sheet | Tap Delete account | SettingsScreen.jsx:613-645 | inline styles only | `settings-delete-sheet-<w>` |
| Deleting | Tap "Delete Forever"; the RPC has not answered: "Deleting…", both buttons disabled, the sheet cannot be closed | SettingsScreen.jsx:137-174, 635 | inline styles | `settings-deleting-<w>` |
| Delete failed | The RPC answers an error (or the phone is offline): sheet closes, toast "⚠️ Couldn't delete account — please try again" | SettingsScreen.jsx:149-153, 167-172; App.jsx:6707-6711; en.js:2172 | `.toast` | `settings-delete-failed-<w>` |
| A guest account made for them | An anonymous session (a league or an online room): "Playing as guest", "Add an email and password…", "Save my account" | SettingsScreen.jsx:236-246 | as guest | `settings-anon-account-<w>` |
| Reviewer section | Only for the reviewer's own email (`REVIEWER_EMAIL`, appMeta.js) | SettingsScreen.jsx:404-423 | `.settings-row` | not captured (an internal tool, not a player state) |
| Loading | The Settings code chunk has not arrived: the shared "Loading settings…" spinner | App.jsx:144 (`withSuspense`) | the app's screen loader | `settings-loading-<w>` |
| Installed app | Opened from the home screen: no site header or app bar; the gear sits top right on Home | App.jsx:7742; app.css:3563-3567 | as above | `settings-installed-app-<w>` |

Edge states:

- **Long names:** `signed-in-long` (a 28-character username, a 52-character email). Both wrap; nothing is cut. The email breaks at its hyphen.
- **320 wide:** every state runs at 320. Nothing is cut and nothing runs off the screen on Settings itself. On the Privacy overlay one link runs 2 points past the right edge (section 3).
- **Large text:** `guest-large-text`, `signed-in-large-text` (the harness's `zoom: 1.3` stand-in). Rows wrap and stay readable; descriptions run right up to the toggles. The site header above Settings loses its first tab ("Play") and cuts the search placeholder; that header is outside this batch.
- **Spanish:** `guest-es`, `guest-foot-es`, `signed-in-es`, reached with `biq_lang=es` because the language row is hidden (`I18N_LIVE` false). The Privacy Policy has no Spanish: it is hard-coded English (PrivacyScreen.jsx:71-156).
- **Empty:** not applicable; every row is always there.
- **Loading:** `loading`, and the profile-loading branch above.
- **Error:** `delete-failed`. Sign out does not show an error.
- **Offline:** the only network action is Delete account; offline it ends in the same failure toast as `delete-failed`.
- **Signed out:** the guest states.
- **Already played:** not applicable.

## 2. How to reach each state

All states start from the harness defaults (`ballIQ_guestMode=true`, `biq_onboarded=1`, `biq_consent_analytics=denied`), a clock 5 days back at 12:00 Oslo, and open `/play?tab=home`, then tap the app bar's gear (`.fd-appbar-settings`). The installed-app state fakes `display-mode: standalone` and `navigator.standalone` (the `fakeStandalone` helper from `lib/batch-4/onboarding.mjs`) and taps the header gear (`button.icon-btn.hdr-ic[aria-label="Settings"]`) instead.

- **guest-help-rows, guest-foot:** scroll to the Help heading, or to the bottom.
- **toggles-flipped:** tap the Sound Effects, Colour-blind tiles and Footle hard mode toggles (`.toggle[aria-label="…"]`), then scroll back to the top. These write only to localStorage.
- **timer-off:** seed `biq_settings={"timer":false,"sound":false,"haptics":false}`.
- **reset-sheet, signout-sheet, delete-sheet:** tap the row; stop at the sheet. Nothing is reset, signed out or deleted.
- **clear-history-toast:** tap Clear question history. It clears this browser context's seen-question list only.
- **install-ios:** an init script makes `navigator.userAgent` an iPhone Safari string before the app boots.
- **install-android:** after Settings opens, dispatch a synthetic `beforeinstallprompt` event with `prompt()` and `userChoice` stubs; the app keeps it and the card shows "Install".
- **help-overlay, known-issues-overlay, privacy-overlay:** tap the row.
- **guest-es, guest-foot-es, signed-in-es:** seed `biq_lang=es` (the harness `lang: 'es'` option).
- **notif-row, notif-blocked:** open Settings; if the Daily reminders row is absent the state is recorded as skipped. `notif-blocked` also makes `Notification.permission` answer `denied`.
- **loading:** hold the request for `/assets/SettingsScreen-*.js` with `page.route` and never answer it.
- **Signed-in states:** seed `ballIQ_guestMode=null` (removed), then before the app boots write a made-up session to `sb-blcisypmngimqkwxrrdm-auth-token` (a fake JWT for user `00000000-0000-4000-8000-000000000001`, the recipe from `lib/batch-4/sign-in.mjs`). Every `/auth/v1/*` call is answered in the page (`/user` with the fake user, `/logout` with 204), and `/rest/v1/profiles` answers a row with the username. Options: a long username and email (`signed-in-long`), an Apple relay email (`signed-in-apple-relay`), a profiles GET that is never answered (`signed-in-profile-loading`), and an anonymous user (`anon-account`).
- **deleting:** the `rpc/delete_user_account` request is held and never answered; tap Delete account, then Delete Forever.
- **delete-failed:** the same RPC answers 500 with an error body; tap Delete Forever. Nothing reaches a real server in either.

## 3. Capture script

`lib/batch-5/settings.mjs` has 31 states (`settings` screen). Run it with:

```bash
BIQ_ONLY=settings node docs/impeccable-groundwork/capture-batch-5.mjs
```

What the measurements showed here (WebKit on Linux, to be confirmed by the Mac run):

- **Fonts:** every row that is a `<button>` draws in WebKit's default face, not Inter. That is "Sign in / Create account", "Sign out", Help & FAQ, Known issues, Privacy Policy, Clear My Stats, Clear question history, Blocked users and Delete account, their descriptions and their "›" arrows (measured: 17 to 23 text runs a screen in `-webkit-standard`). The rows that are `<div>` (the toggles' rows, the account label) are Inter. On an iPhone the button rows would draw in SF.
- **Cut text:** none, at either width, in any state.
- **Off the right edge:** none on Settings. On the Privacy overlay at 320, the AdSense paragraph's `policies.google.com/technologies/partner-sites` link runs to 322 (it does not break).
- **Small taps:**
  - The toggles measure 42x24. An invisible `::after` makes each 44 wide and 44 tall (app.css:1121), so they pass to the thumb.
  - The install card's "×" dismiss is 27x22 (app.css:1134), with no larger hit area.
  - The install card's "Install" button is 86x40 (app.css:1137).
  - The back button on all three overlays is 36x36 (App.jsx:2287, 2362; PrivacyScreen.jsx:62).
  - The hidden language switch's buttons are 32 tall (SettingsScreen.jsx:57).
- **Space between text and toggle:** 0 points on every row whose description wraps (Timer, Haptics, Colour-blind tiles, Footle hard mode at 393; also Sound Effects at 320). `.settings-row` has no `gap` and `.sr-left` no right margin (app.css:1106, 1110).
- **Sizes in use on Settings:** 19 (title), 11 (section labels), 14 (row labels), 12 (descriptions, arrows, version, "Built solo"), 12.5 (About buttons), 13 (tagline), 24 (the "Ball IQ" name).
- **Large text (zoom stand-in):** nothing is cut, and the page simply grows. Descriptions still meet the toggles with no gap.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:

- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "**Browser surfaces:** the parts you did not draw still carry the design." (the default face on button rows)
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight."
- craft-floor.md: "A kicker or eyebrow above a heading. This one is a ban, not a default" (the uppercase section labels sit above cards, not headings; the review decides whether they count)
- craft-floor.md: "**States:** hover, disabled, loading, error, empty."
- critique-rubric.md: "Confirmation before destructive actions (delete, overwrite)" (all three destructive rows have a sheet)
- critique-rubric.md: "Consistent terminology throughout the interface" (the FAQ says "Online Multiplayer" and "Local Multiplayer"; Home says "Play online" and "Pass and play")
- critique-rubric.md: "**Chunking**: Is information presented in digestible groups (≤4 items per group)?" (Gameplay holds five toggles)
- layout.md: "Group by meaning. Use proximity before adding containers or decoration."
- layout.md: "Keep touch targets usable even when their visible marks are small."
- typeset.md: "Keep repeated roles consistent across screens and states."
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- colorize.md: "| controls, icons, focus indicators | 3:1 |"
- quieter.md: "**Remove decorative elements**: Gradients, shadows, patterns, textures that don't serve purpose"

House rules:

- DESIGN.md:170: "Inter for everything a person reads."
- DESIGN.md:208: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
- DESIGN.md:215-227: the type roles (Section 22, Title 15, Body 15, Caption 13.5, Meta 12.5, Label 12 uppercase).
- DESIGN.md:228: "**Sentence case everywhere.**"
- DESIGN.md:250: "Flat. Depth is expressed by surface tone, not by shadow"
- DESIGN.md:206: "**The One Accent Rule.** Green means "press this to play" or "you got it right"."
- `src/screens/signedProfile.css:16`: "type at 11 / 13.5 / 16 / 24 and nothing between"; `src/app.css:4100`: the shared header name at 20.
- `src/app.css:1120`: "44 by 44 to the thumb, 42 by 24 to the eye (30 Nov 2026)."
- `src/screens/SettingsScreen.jsx:434-441`: the About card's own note that it "WAS A ⚽ EMOJI" and now uses the brand mark.

## 5. What is already wrong from the code alone

Facts, with file:line. No redesigns.

1. **Button rows draw in the browser's font, not Inter.** Every `<button className="settings-row">` sets no font-family, and a button does not inherit one: SettingsScreen.jsx:208-216, 228, 243, 357-399, 409-420, 480, 488-501, 510, 528; the rule `.settings-row` (app.css:1106) sets none either. Measured in WebKit: 9 rows and their arrows. The same class of fault as the seven buttons fixed in commit 013edb6.
2. **Confirm buttons fail contrast.** White 15px/800 on `--red` `#FF4747` is 3.36:1 (SettingsScreen.jsx:567, 599, 633). At 15px it is not "large text", so 4.5 applies.
3. **The disabled Delete account row for a guest** sets `opacity:0.5` on the whole row (SettingsScreen.jsx:536): its description computes to `#575A6A` on `#13151C`, 2.67:1.
4. **The signed-in email** is `--t2` at `opacity:0.7` (SettingsScreen.jsx:202): 4.05:1 on the card.
5. **The toggle's off track** is `--s3` `#232631` on the card `#13151C`, 1.21:1 (app.css:1119), under colorize.md's 3:1 for controls. The white knob still shows its position.
6. **Taps under 44:** the install card's "×" is 27x22 with no hit area (app.css:1134); "Install" is 40 tall (app.css:1137); the three overlays' back buttons are 36x36 (App.jsx:2287, 2362; PrivacyScreen.jsx:62); the language switch's buttons are 32 tall (SettingsScreen.jsx:57), though the row is hidden today.
7. **No space between a wrapped description and its toggle:** `.settings-row` has no gap (app.css:1106). Measured 0 points on four rows at 393 and five at 320.
8. **Sizes outside the house set and DESIGN.md's ramp:** page title 19 (app.css:669); row label 14 (app.css:1111, and the earlier 14 for `.sr-desc` at app.css:264 that line 1112 overrides); description 12 (app.css:1112); arrow 12 (app.css:1116); tagline 13 (SettingsScreen.jsx:452); version and "Built solo" 12 (SettingsScreen.jsx:454, 473); About buttons 12.5 (appMeta.js:33); sheet titles 18, sheet body 14 and 13, sheet buttons 15 (SettingsScreen.jsx:562-575, 595-608, 627-640); install card 15, 12 and 14 (app.css:1132, 1133, 1137, 1140); overlay titles 17, brand lines 22 at weight 900, intro 13 (App.jsx:2296, 2299-2300, 2371, 2374-2375; PrivacyScreen.jsx:71-79); privacy body 15 and headings 17 (privacyStyles.js).
9. **Weight 900:** the About "Ball IQ" (SettingsScreen.jsx:451) and the overlays' brand lines (App.jsx:2299, 2374; PrivacyScreen.jsx:74). DESIGN.md:212 lists 400 / 600 / 700 / 800.
10. **Emoji and text glyphs as icons:** "⚽" before the brand line on all three overlays (App.jsx:2299, 2374; PrivacyScreen.jsx:74) and as the install card's icon (InstallCard.jsx, `.install-card-icon`); "⤴" and "→" in the iPhone install steps; "×" as the dismiss; "›" as every row's arrow (`.sr-arrow`, app.css:1116); "🇳🇴" in "Built solo in Norway" (en.js:841); "✓" and "⚠️" in the toasts (en.js:2171-2172).
11. **Colours outside the tokens:** `var(--red, #FF5A5A)` on Delete account (SettingsScreen.jsx:530; the fallback hex is not a token); the Known issues header's `rgba(15,17,23,0.95)`, which is the retired pre-2026-09-04 card colour, while Help and Privacy use `rgba(11,12,16,0.95)` (App.jsx:2349 against 2271 and PrivacyScreen.jsx:45); `.settings-row.danger:hover` `rgba(248,113,113,0.05)` (app.css:1109); `white` for the toggle knob (app.css:1122).
12. **A shadow on every card:** `.settings-card` has `box-shadow:0 2px 16px rgba(0,0,0,0.35)` (app.css:1105), restored for installed apps at app.css:3566. DESIGN.md:250 says depth comes from surface tone, not shadow.
13. **Title Case against "Sentence case everywhere":** "Sound Effects", "Clear My Stats", "Privacy Policy", "Delete Account", "Delete Forever" (en.js:811, 843, 828, 866, 869), while "Clear question history" and "Delete account" are sentence case.
14. **Green beyond the one button:** the "on" toggles (app.css:1118), the guest's "Sign in / Create account" label (SettingsScreen.jsx:245), the About buttons' green text and border (appMeta.js:31-32), the overlays' green brand lines, and the install card's solid green "Install" (app.css:1137). On a Chrome visit with the install offer, the solid "Install" is the only solid green; elsewhere the toggles are.
15. **Two sizes for one role:** `.sr-desc` is set to 14 at app.css:264 and to 12 at app.css:1112; the later one wins. The desktop block sets 13 (app.css:2989).
16. **The "profile loading" branch cannot show.** useAuth gives a stand-in profile named "Player" while the real row loads (`src/useAuth.jsx:505`), so SettingsScreen.jsx:220-232 never draws, and a signed-in player sees "Signed in as Player" for that moment.
17. **The Privacy Policy is English only** and its close button's label is hard-coded English ("Close privacy policy", PrivacyScreen.jsx:60), while Help and Known issues are translated.
18. **The FAQ names screens that no longer exist under those names:** "Online Multiplayer", "Local Multiplayer" and "Create Room" (`faq.online.a`, en.home.js:422); Home says "Play online" and "Pass and play".
19. **A link runs off the Privacy overlay at 320:** the unbroken `policies.google.com/technologies/partner-sites` text inside the AdSense item (PrivacyScreen.jsx:136) ends at 322.
