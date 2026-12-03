# Batch 8: Settings, Help, Known issues and Privacy, refreshed on current main

This note refreshes `batch-5-settings.md` on current main (origin/main at 300497f7, 3 December 2026).

Source: `src/screens/SettingsScreen.jsx`, `src/app.css:1113-1146` (rows, toggles, the install card), `src/components/InstallCard.jsx`, `src/lib/appMeta.js` (the About buttons), and the three overlays: Help and FAQ (`src/App.jsx:2252-2312`), Known issues (`src/App.jsx:2330-2385`) and the Privacy Policy (`src/screens/PrivacyScreen.jsx`). The overlays are drawn at `src/App.jsx:8247-8248`.

States script: `lib/batch-8/settings.mjs` (screen name `settings`), run by `capture-batch-8.mjs`.

Capture status: WebKit (Playwright 1.64, Linux) on 3 December 2026 at 393x852 and 320x568.

- Plain build: 58 ok, 4 skipped, 0 failed (31 states). The skipped ones are `notif-row` and `notif-blocked` at both widths.
- Second build with a made-up web push key: those 4 ok. The Daily reminders row is captured for the first time.

No daily puzzle shows here, so the spoiler rule does not bite. Signed-in states use a made-up session; nothing reaches a real server.

What changed on main since batch 5 that touches Settings (all 2 December 2026):

- 338f56d9: `.settings-row` now sets `font-family:inherit` (app.css:1117), so the button rows draw in Inter.
- faeca9c7: the signed-in email loses its 0.7 opacity.
- 0b29f8e8: `hit44` on the install card's dismiss and Install (InstallCard.jsx:35, 44) and on the three overlays' back buttons (App.jsx:2282, 2357; PrivacyScreen.jsx:60).
- The toasts lost their tick and warning emoji (en.js:2125-2126).
- The Privacy Policy's AdSense item is gone; it now says "We do not currently display ads" (PrivacyScreen.jsx:129).

## 1. States the player can see

| State | Trigger | File:line | Capture name |
|---|---|---|---|
| Guest, top | not signed in: "Playing as guest" and a green "Sign in / Create account" | SettingsScreen.jsx:237-246 | `settings-guest-top-<w>` |
| Gameplay toggles | always: Timer, Sound Effects, Haptics, Colour-blind tiles, Footle hard mode | SettingsScreen.jsx:259-301; toggle 23-37 | in `guest-top`; `settings-toggles-flipped-<w>`, `settings-timer-off-<w>` |
| Language row | only when `I18N_LIVE` is true; it is false, so the row is hidden | SettingsScreen.jsx:300-309 | not drawn |
| Install card, iPhone Safari | iOS Safari, not installed | InstallCard.jsx; app.css:1138-1146 | `settings-install-ios-<w>` |
| Install card, Chrome | a `beforeinstallprompt` was kept | InstallCard.jsx:44 | `settings-install-android-<w>` |
| Daily reminders (web) | Web Push available: key in the build, service worker, PushManager, Notification | SettingsScreen.jsx:329-352; `src/lib/webpush.js` | `settings-notif-row-<w>` (second build) |
| Daily reminders blocked | `Notification.permission` is denied: the line tells the player to allow it in site settings; the toggle is disabled at 0.4 | SettingsScreen.jsx:337-345, 31 | `settings-notif-blocked-<w>` (second build) |
| Help rows | Help & FAQ, Known issues, Privacy Policy | SettingsScreen.jsx:359-400 | `settings-guest-help-rows-<w>` |
| About card | icon, name, tagline, version, Rate / Share / Feedback, "Built solo in Norway" with a flag | SettingsScreen.jsx:425-475 | in `guest-foot` |
| Data rows | Clear My Stats (red), Clear question history | SettingsScreen.jsx:480-503 | in `guest-foot` |
| Delete account, guest | the row at 0.5 opacity | SettingsScreen.jsx:536 | `settings-guest-foot-<w>` |
| Reset stats sheet | tap Clear My Stats | SettingsScreen.jsx:546-578 | `settings-reset-sheet-<w>` |
| Question history cleared | tap Clear question history: a toast | App.jsx (toast); en.js:2125 | `settings-clear-history-toast-<w>` |
| Help, Known issues, Privacy overlays | tap the row | App.jsx:2252-2312, 2330-2385; PrivacyScreen.jsx | `settings-help-overlay-<w>`, `settings-known-issues-overlay-<w>`, `settings-privacy-overlay-<w>` |
| Signed in, top | a session with a profile: "Signed in as", the name, the email, a red Sign out | SettingsScreen.jsx:191-216 | `settings-signed-in-top-<w>` |
| Signed in, long name and email | 28-character name, 52-character email | as above | `settings-signed-in-long-<w>` |
| Apple hidden email | an Apple relay address shows "Apple · Hide My Email" | SettingsScreen.jsx:201-205 | `settings-signed-in-apple-relay-<w>` |
| Signed in, profile loading | not reachable: the screen shows the "Player" stand-in | SettingsScreen.jsx:220-232 | `settings-signed-in-profile-loading-<w>` |
| Signed in, foot | Blocked users, a red Delete account | SettingsScreen.jsx:510, 528 | `settings-signed-in-foot-<w>` |
| Sign out sheet, Delete account sheet | tap the row | SettingsScreen.jsx:581-611, 613-645 | `settings-signout-sheet-<w>`, `settings-delete-sheet-<w>` |
| Deleting | the delete call held | SettingsScreen.jsx:137-174, 633 | `settings-deleting-<w>` |
| Delete failed | the delete call answers an error: a toast | SettingsScreen.jsx:149-172; en.js:2126 | `settings-delete-failed-<w>` |
| A guest account made for them | an anonymous session: "Save my account" | SettingsScreen.jsx:237-246 | `settings-anon-account-<w>` |
| Loading | the Settings chunk held | App.jsx (`withSuspense`) | `settings-loading-<w>` |
| Installed app | standalone mode faked; opened from Home's header gear | App.jsx; app.css standalone block | `settings-installed-app-<w>` |
| Reviewer section | only for the reviewer's email | SettingsScreen.jsx:404-423 | not captured (internal) |

Edge states: every state runs at 320. Large text (`guest-large-text`, `signed-in-large-text`, the zoom 1.3 stand-in; main has no text-size setting of its own), Spanish (`guest-es`, `guest-foot-es`, `signed-in-es`), loading, error (`delete-failed`) and signed out (the guest states) are covered. Empty and already played do not apply.

## 2. How to reach each state

The same recipes as batch 5 (`batch-5-settings.md`, section 2). What is new:

- **notif-row and notif-blocked.** Two things hid the row in batch 5. The build had no `VITE_VAPID_PUBLIC_KEY`, and WebKit's phone mode (`isMobile: true`) hides `PushManager` and `Notification` (checked with a small probe: both are missing in phone mode, both present without it). So these two states now carry `isMobile: false` (a new harness option), and they ran on a second build made with a made-up public key. That key is a dummy; nothing is subscribed and nothing reaches a push server.

```bash
VITE_VAPID_PUBLIC_KEY=<any dummy base64url key> npx vite build --outDir <scratch>/dist-vapid
```

```bash
BIQ_DIST=<scratch>/dist-vapid BIQ_OUT=docs/impeccable-groundwork/out/batch-8-vapid BIQ_ONLY=settings BIQ_STATES=notif-row,notif-blocked node docs/impeccable-groundwork/capture-batch-8.mjs
```

A build with `--outDir` outside the project also wrote into the main `dist/index.html` here (the preload plugin), so rebuild the main `dist` afterwards. On the Mac a build from `.env.local` may already carry the real public key; then the plain run captures these states too, as long as `isMobile` stays off for them.

## 3. Capture script

```bash
BIQ_ONLY=settings node docs/impeccable-groundwork/capture-batch-8.mjs
```

What the measurements showed (WebKit on Linux, to be confirmed on the Mac):

- **Fonts:** every text run is Inter on every state. In batch 5, 17 to 23 runs a screen were in WebKit's default face.
- **Cut text:** none, at either width, in any state.
- **Off the right edge:** none on Settings or the overlays. Batch 5's Privacy link at 320 is gone with the AdSense item.
- **Small taps (visible boxes):** the toggles are 42 by 24 with an invisible 44 by 44 area (app.css:1132). The install card's dismiss and Install and the overlays' back buttons now carry `hit44`. The rest of the list is the site header above Settings, outside this batch.
- **Space between a wrapped description and its toggle:** 0 points on four of five toggle rows at 393 (Sound Effects has 21). At 320 the check pairs three toggles a state with the text on their line, and all three touch. In Spanish at 393 two rows have room (130 and 32) and three touch; at 320 one has 57 and two touch. (`gap.mjs` in the scratchpad measured this; it compares each toggle's box with the row text beside it.) `.settings-row` still has no gap (app.css:1117).
- **Daily reminders:** at 393 the blocked description wraps to two lines, and its first line ends right against a toggle drawn at 0.4 opacity. At that opacity the off track all but vanishes and the knob reads as a grey dot after the word "your".
- **Sizes on Settings:** 11 (section labels), 12 (descriptions, arrows, version), 12.5 (About buttons), 13 (tagline), 14 (row labels), 19 (title), 24 (the name).
- **Large text:** nothing is cut on Settings; the site header loses its "Play" tab, as in batch 5.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:

- craft-floor.md:9, Contrast: body text at 4.5:1 or more, large text at 3:1 or more.
- craft-floor.md:40: "Unicode glyphs or emoji standing in for an icon system."
- critique-rubric.md:183: "Consistent terminology throughout the interface"
- critique-rubric.md:48, Chunking: groups of four or fewer (Gameplay holds five toggles).
- critique-rubric.md:198-206, Error prevention: confirmation before destructive actions (all three destructive rows have a sheet).
- critique-rubric.md:278-289, Recover from errors: plain words and an action to take.
- colorize.md: controls need 3:1.
- quieter.md: remove decorative shadows that do not serve a purpose.

House rules:

- DESIGN.md:170: "Inter for everything a person reads."
- DESIGN.md:206: "The One Accent Rule."
- DESIGN.md:212: weights 400 / 600 / 700 / 800.
- DESIGN.md:228: "Sentence case everywhere."
- DESIGN.md:250: "Flat. Depth is expressed by surface tone, not by shadow"

## 5. What is wrong, against batch 5

Batch 5's nineteen findings, marked on current main, then the new ones.

1. **Button rows not in Inter.** FIXED by 338f56d9. `.settings-row` sets `font-family:inherit` (app.css:1117); every run measures Inter.
2. **Confirm buttons fail contrast.** STILL OPEN. White 15px on `--red` `#FF4747` is 3.36:1 (SettingsScreen.jsx:567, 599, 633).
3. **The guest's disabled Delete account row at 0.5 opacity.** STILL OPEN (SettingsScreen.jsx:536): its description is 2.67:1.
4. **The signed-in email at 0.7 opacity.** FIXED by faeca9c7.
5. **The toggle's off track** `--s3` on the card, 1.21:1. STILL OPEN (app.css:1130).
6. **Taps under 44.** FIXED for the install card's dismiss and Install and the three back buttons (0b29f8e8). The language switch's 32-tall buttons are unchanged but the row is still hidden.
7. **No space between a wrapped description and its toggle.** STILL OPEN. 0 points on most rows at both widths (section 3).
8. **Sizes outside the house set and the ramp.** STILL OPEN: 19, 14, 12, 12.5, 13, and 18, 15 and 13 on the sheets.
9. **Weight 900.** STILL OPEN: the About name (SettingsScreen.jsx:451) and the overlays' brand lines (PrivacyScreen.jsx:74 and the same in App.jsx).
10. **Emoji and text glyphs as icons.** STILL OPEN for the football emoji on the three overlays and the install card (PrivacyScreen.jsx:74, InstallCard.jsx:28), the share-arrow and right-arrow glyphs in the iPhone install steps, the multiply sign as the dismiss, the chevron glyph on every row, and the Norway flag in "Built solo in Norway" (en.js:826). FIXED for the toasts: the tick and the warning emoji are gone (en.js:2125-2126).
11. **Colours outside the tokens.** STILL OPEN: `var(--red, #FF5A5A)` (SettingsScreen.jsx:530), the Known issues header's `rgba(15,17,23,0.95)` (App.jsx:2346) against Help's `rgba(11,12,16,0.95)` (App.jsx:2268), the danger hover `rgba(248,113,113,0.05)` (app.css:1120), `white` for the knob.
12. **A shadow on every card.** STILL OPEN (app.css:1116).
13. **Title Case.** STILL OPEN: "Sound Effects" (en.js:796), "Privacy Policy" (813), "Clear My Stats" (828), "Delete Account" (851), "Delete Forever" (854).
14. **Green beyond the one button.** STILL OPEN: the on toggles, the guest's sign-in label, the About buttons, the overlays' brand lines, the solid Install.
15. **Two sizes for `.sr-desc`.** STILL OPEN: 14 in the shared list at app.css:275, 12 at app.css:1123; the later wins.
16. **"Signed in as Player" while the profile loads.** STILL OPEN.
17. **The Privacy Policy is English only, with a hard-coded label.** STILL OPEN ("Close privacy policy", PrivacyScreen.jsx:60).
18. **The FAQ names old screens.** STILL OPEN: `faq.online.a` still says "Online Multiplayer" and "Create Room" (en.home.js:421).
19. **A link off the Privacy overlay at 320.** FIXED: the AdSense item is gone (PrivacyScreen.jsx:129) and nothing runs off.

New in batch 8:

20. **NEW. The Daily reminders blocked row is hard to read and hard to act on.** Its description runs up to a toggle drawn at 0.4 opacity (SettingsScreen.jsx:31), whose track all but disappears, so the knob reads as a stray grey dot in the sentence. The toggle does nothing; the line asks the player to leave the app for the browser's site settings and names the domain. `settings-notif-blocked-393.png`.
21. **NEW. The delete-failed toast at 320 covers the Delete account row** it is about (`settings-delete-failed-320.png`).

## REVIEW

An Impeccable critique of Settings and its three overlays on main, using `critique-rubric.md`.

**Cognitive load (critique-rubric.md:43-56).** One failure: chunking, Gameplay holds five toggles in one card (critique-rubric.md:48). Low.

**Heuristics (critique-rubric.md:112-316).**

| Heuristic | Score | Why |
|---|---|---|
| 1 Visibility of system status | 3 | Toggles show state; Deleting disables both buttons. "Signed in as Player" is wrong for a moment. |
| 2 Match with the real world | 3 | Plain words. The FAQ names screens that no longer exist. |
| 3 User control and freedom | 4 | Every sheet cancels; every overlay closes. |
| 4 Consistency and standards | 2 | Title Case beside sentence case; two header colours on the overlays; English-only Privacy; the FAQ's old names. |
| 5 Error prevention | 4 | All three destructive actions confirm. |
| 6 Recognition over recall | 3 | Every row has a label and a line. |
| 7 Flexibility and efficiency | 3 | Short page, nothing hidden. |
| 8 Aesthetic and minimalist design | 2 | Shadows, green in five roles, emoji and glyph icons, text that touches its toggle. |
| 9 Recover from errors | 3 | The delete failure toast says try again, but sits over the row. |
| 10 Help and documentation | 3 | Help and Known issues are one tap away; the FAQ is out of date. |
| Total | 30/40 | Good. |

**Personas.** Sam (critique-rubric.md:381-400) meets the 3.36:1 confirm buttons on the three most serious actions in the app, a 1.21:1 off track and a 2.67:1 disabled row. Riley the stress tester (critique-rubric.md:409-414) finds that Spanish, with longer words, still leaves most descriptions touching their toggles.

**Ranked findings, in plain words:**

1. **P1. The three red confirm buttons are too faint to read comfortably** (2). Sign out, Clear my stats and Delete forever all use white on a light red at 3.36:1.
2. **P2. Descriptions touch their toggles** on most rows, in both languages (7). One gap rule fixes every row.
3. **P2. The off switch is nearly invisible** against its card (5), and the disabled guest row is too faint to read (3).
4. **P2. The blocked reminders row** reads as a long instruction with a ghost switch inside it (20). A short line and a plain link would do.
5. **P2. Words that disagree:** Title Case labels beside sentence case, and the FAQ's old screen names (13, 18).
6. **P3. Decoration:** card shadows, emoji and glyph icons, the flag, weight 900, the stray header colour (9, 10, 11, 12).

What got better since batch 5: the font fault, the email's opacity, the small taps, the toast emoji and the Privacy link are fixed.
