# Impeccable groundwork: batches 2 to 5

Groundwork for the Impeccable design reviews, prepared in a cloud session on 2 December 2026. The local design session only has to run the pictures, look, get an independent review and rule.

Nothing here changes the app. Only this folder was added. HQ builds any change later, and only after Alex approves before-and-after pictures. Batch 1 (answer reveals and the leave-quiz sheet) is done locally and is not in this folder.

## What is in the folder

- `batch-N-<screen>.md`: one note per screen. Each has five parts: every state the player can see (with file:line, the classes that draw it and what triggers it), how to reach each state in a headless browser, what the capture covers and what it measured, the Impeccable rules that bear on it, and what is already wrong from the code alone (facts with file:line, no redesigns).
- `capture-batch-2.mjs` to `capture-batch-5.mjs`: one capture run per batch. Each loads the states from `lib/batch-N/`.
- `fixes/README.md`: twelve small fixes found on the way, one commit each, with before-and-after pictures, for HQ to land.
- `large-text.md`: what iPhone Larger Text does to the app today, what bigger text breaks, and three options.
- `lib/harness.mjs`: the shared parts. It serves the build, opens WebKit, mocks the network, moves the clock back, seeds localStorage, takes the pictures and measures them.
- `lib/batch-N/<screen>.mjs`: the states for one screen, with the clicks and seeds that reach them.
- `out/`: where the pictures and measurements go. It is git-ignored.

## Batches

| Batch | Screen | Note | States | Run here (WebKit, both widths) |
|---|---|---|---|---|
| 2 | Footle won | batch-2-footle.md | 12 | 24 ok |
| 2 | Transfer Trail won | batch-2-transfer-trail.md | 10 | 20 ok |
| 2 | Mystery Player won (finish card) | batch-2-mystery-player.md | 9 | 18 ok |
| 2 | Top 10 perfect | batch-2-top10.md | 12 | 24 ok |
| 2 | Draft finish (Season) | batch-2-draft.md | 13 | 26 ok |
| 3 | True or false after answering | batch-3-true-false.md | 7 | 12 ok, 2 skipped |
| 3 | Typed answers (not in use: no ruling needed) | batch-3-typed-answer.md | 5 | 10 ok, test data only |
| 3 | The "Why?" box | batch-3-why-box.md | 5 | 10 ok |
| 3 | Last question of a round | batch-3-last-question.md | 2 | 4 ok |
| 3 | Hot Streak | batch-3-hot-streak.md | 15 | 30 ok |
| 3 | Round results screen | batch-3-results.md | 20 | 40 ok |
| 4 | First run and onboarding | batch-4-onboarding.md | 9 | 18 ok (plus 4 Chromium pictures) |
| 4 | Every sign-in step | batch-4-sign-in.md | 27 | 54 ok |
| 5 | History tab | batch-5-history.md | 17 | 34 ok |
| 5 | Profile tab and the screens behind its rows | batch-5-profile.md | 27 | 54 ok |
| 5 | Multiplayer tab, join, lobby, mocked rooms | batch-5-multiplayer.md | 34 | 68 ok |
| 5 | Pass and play setup | batch-5-pass-and-play.md | 9 | 18 ok |
| 5 | Settings, Help, Known issues, Privacy | batch-5-settings.md | 31 | 58 ok, 4 skipped |
| 7 | Mates' leagues: page, rules, join, create, Home's card | batch-7-leagues.md | 27 | 54 ok |
| 7 | Stump a mate (the side that opens the link) | batch-7-stump.md | 12 | 24 ok |
| 7 | Top 10 in turns | batch-7-top10-turns.md | 15 | 30 ok |
| 7 | Daily review (and the unreachable Footle review) | batch-7-reviews.md | 10 | 18 ok, 2 skipped |
| 8 | Profile tab on a phone, refreshed on main | batch-8-profile.md | 28 | 56 ok |
| 8 | Settings, Help, Known issues, Privacy, refreshed on main | batch-8-settings.md | 31 | 58 ok, 4 skipped (4 ok on a second build with a dummy push key) |
| 8 | Profile tab on a wide window (1024 and 1280) | batch-8-profile-wide.md | 17 | 32 ok, 2 skipped |

All four batches are done. Batch 5 was added on 2 December 2026 at Alex's request. In batch 3 the two skipped captures are true or false "time's up", which does not exist: a true or false question has no clock (`QuizEngine.jsx:466`). In batch 5 the four skipped captures are the Daily reminders row and its blocked form, which only appear in a build with the web push key (`VITE_VAPID_PUBLIC_KEY`). Signed-in states in batches 4 and 5 use a made-up session; nothing reaches a real server. Live online play that needs a second player or realtime is not captured (see the Multiplayer note). Each note lists the states it could not capture and why, with a recipe for the Mac.

Batch 7 was added on 2 December 2026, run with `node docs/impeccable-groundwork/capture-batch-7.mjs` on the final build: 128 captures, 126 ok, 0 failed, 2 skipped. The two skipped are the Footle review, which no tap reaches. League tables are made-up fixtures served by routing the league RPCs. The review, Stump and Top 10 in turns captures use questions and lists picked at run time that no current or future daily can hold; none is written in a note. The batch 6 rows are not in this table yet.

Batch 8 was added on 3 December 2026, run on current main (300497f7) with `node docs/impeccable-groundwork/capture-batch-8.mjs`: 152 captures, 146 ok, 6 skipped, 0 failed, then the 4 skipped reminder states ok on a second build. It refreshes batch 5's Profile and Settings and marks each batch 5 finding NEW, STILL OPEN or FIXED, and adds the wide-window Profile, which nothing had reviewed. Each batch 8 note ends with a REVIEW section: an Impeccable critique against `critique-rubric.md` with ranked findings. The harness gained two wide sizes (1024 and 1280), per-state `widths` and `isMobile`, and `BIQ_STATES`. Key pictures are in `batch-8-pictures/`.

## How to run it on the Mac

From the repository root:

```bash
npm run build
```

```bash
node docs/impeccable-groundwork/capture-batch-2.mjs
```

The same for batches 3 and 4. Pictures land in `docs/impeccable-groundwork/out/batch-N/` as `<screen>-<state>-<width>.png`, with `measurements-batch-N.json` beside them. One run at a time suits the 8 GB Mac; a full batch takes several minutes.

Useful knobs:

- `BIQ_ONLY=footle` runs one screen (the screen names are in each note).
- `BIQ_WIDTHS=320` runs one width (`1024` and `1280` are the wide sizes).
- `BIQ_STATES=a,b` runs only the named states.
- `BIQ_BROWSER=chromium` uses Chromium instead of WebKit.
- `BIQ_OUT=<folder>` writes somewhere else.
- `BIQ_HEADED=1` shows the browser.

The harness imports Playwright from the repository's own `node_modules/playwright`, the same copy the webkit-verifier agent uses.

## What the harness does

- **Build:** it serves `dist/` on a free local port, with the single-page fallback for app paths and a 404 for any missing file.
- **Sizes:** 393x852 and 320x568, at device scale 2, in WebKit, with touch on, time zone Europe/Oslo and locale en-GB (es-ES for the Spanish states).
- **Network:** Supabase is answered with test data (empty lists, no session; a state can feed its own data), and every other host is aborted. Nothing reaches the real backend, a real auth server or a real email. Fonts come from the build.
- **Clock:** moved back a whole number of days at 12:00 local, with time still running, so countdowns and animations behave.
- **Storage:** every state starts as a guest who is past onboarding with analytics consent denied (`ballIQ_guestMode`, `biq_onboarded`, `biq_consent_analytics`). States add or remove keys from there.
- **Measurements, per picture:** the positions of the main elements, text that is cut off (including WebKit's sub-pixel ellipsis cuts, which `scrollWidth` hides), anything running off the right edge, tappable things under 44 points tall or wide, the fonts and font sizes in use, and whether Inter loaded.

## The spoiler rule, and how it is kept

- Every daily game plays a past day: 4 or 5 days back, or a day between 4 and 60 back for the long-name states. Top 10 also uses archive lists, and Draft uses practice boards.
- Answers are worked out at run time from the app's own source and data. No answer is written in any `.mjs` or `.md` file.
- The pictures themselves show past days' answers, as the rule allows. Keep `out/` out of git, as the `.gitignore` here does.

## What could not be done, and what to know

- **Large text is a stand-in.** The app sets its text sizes in px, so a bigger root font size changes nothing. The harness's `textScale` option adds `zoom` on the page as a stand-in. It narrows the layout as Larger Text does in effect, but it is not Dynamic Type. Under zoom the small-tap counts mean little, because zoom scales the boxes up. Confirm any large-text ruling on a phone.
- **WebKit here is Playwright's Linux WebKit**, installed into a scratch folder for this session. The Mac has its own WebKit; its run is the one to trust for pixel numbers.
- **The `dist/` used here was built with `vite build` and a dummy Supabase key,** not the full `npm run build`, which also runs every test and audit. The app code is the same.
- **Signed-in states are not captured.** The harness signs nobody in. The notes say which states need it and how to fake a session.
- **Typed answers are not in use** (Alex, 2 December 2026). The bank has 0 typed questions out of 9,397, so no player can reach that screen. The typed states swap one question to typed in flight, as test data, and need no ruling. Deleting the dead `TypedInput` path is HQ's call.
- **Some states can only be approached:** the "session expired" banner in sign-in (the heading above it is the wrong one), Apple and Google sign-in errors on the web (the tap leaves the page), and the guest-account upgrade sheet. Each note says so.
- **Onboarding only shows in an installed app.** The states fake that by making `matchMedia('(display-mode: standalone)')` and `navigator.standalone` true. CSS rules for standalone mode cannot be faked this way.
- **Mystery Player photos** come from upload.wikimedia.org, which the harness blocks, so the finish always shows the no-photo shirt. The note says how to let photos through.
- **The tap check counts element boxes only.** Hit areas added by an invisible `::after` (Back to Home, the Top 10 pills) are worked out from the CSS in the notes.
- **The measurements cover the whole page.** On a sheet, the JSON also lists controls of the tab beneath it; the sign-in note gives numbers limited to the sheet.

## The findings that recur across screens

These show up in more than one note. Each note has the file:line.

- **Sizes outside the house set.** The house set is 11 / 13.5 / 16 / 20 / 24: `src/screens/signedProfile.css:16` names 11 / 13.5 / 16 / 24, and `src/app.css:4100` puts the shared header name at 20. DESIGN.md has its own ramp. Sizes such as 72, 52, 32, 27, 18, 17, 14.5, 14, 13 and 12.5 appear on these screens.
- **Larger text does not reach the app**, because every size is in px. Under the zoom stand-in, names are cut (Draft pitch, Transfer Trail clubs, the shared header at 320), Footle's played rows run past the card, and main buttons fall below the fold at 320.
- **Colours outside `src/design/tokens.css`:** the result card's pitch greens and gold `#FFD34D`, the XP card's `#9AA0B4`, the quiz tiles' gradients, and a set of reds and greys in `Login.jsx`.
- **Solid green that is not the one main button:** the Top 10 rank chips, Transfer Trail's "Got him here" row, and green on Hot Streak's score, category chip and rating. DESIGN.md allows green for "you got it right" while the house rule keeps solid green for the main button; the notes cite both so the review can rule.
- **Text not in Inter:** several sign-in buttons, the "?" icon button, "Got it" and the level-up "Let's go" set no font and draw in the browser default.
- **Contrast under 4.5:** the right-answer tile's white text (3.6 to 4.3; Alex ruled these tiles stay), Trail's green row (4.42), the sign-in terms line (3.08), placeholders (2.62), "tap to skip" (3.68).
- **Taps under 44:** Footle's "Tell us" link, the typed Submit (43) and suggestion rows (39), several sign-in text links, Hot Streak's "Run it back" (43) and "Back to Home" (37).
- **Real bugs found on the way** are fixed on this branch, one commit each, with pictures: see `fixes/README.md`. What was looked at and left, and why, is listed there too.

## Noticed in passing, outside these batches

- `index.html:79-90` loads the Anton face from Google Fonts on every app start, but no stylesheet under `src/` uses Anton. Only the generated SEO pages name it (`scripts/gen-seo-pages.mjs:1673`).
- On the web, a data chunk that fails to load reloads to bare `/play`, which a browser sends to the front door (`src/main.jsx:204-233` with `:299`). The player never sees a screen's own failure text. See the Top 10 and Draft notes.
