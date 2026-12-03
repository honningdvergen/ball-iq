# Batch 3: Hot Streak (groundwork for an Impeccable review)

Source files:
- `src/App.jsx:1153-1347`, `HotStreakEngine` (the 60-second round).
- `src/screens/ModeResults.jsx:28-81`, `HotStreakResults` (the finish).
- `src/App.jsx:8593-8604` and `src/App.jsx:8686-8695` (where both are mounted).
- `src/App.jsx:7829-7843` (the rules sheet behind "?"), `src/App.jsx:2682-2693` (`HOW_TO_PLAY`).
- Styles: `src/app.css` (`.quiz-wrap` 720, `.q-top` 730, `.prog-wrap` 731, `.q-ctr` 756, `.q-card` 779, `.q-tag` 794, `.q-text` 795 and 265, `.opts` 796, `.opt` 797, `.opt.correct` 828, `.opt.wrong` 834, `.opt-l` 837-839, `.hs-miss` 918, `.new-best` 947, `.ds-eyebrow` 180, `.btn-3d` 197, `.results-actions` 251-254, `.results-row` 255, `.results-exit` 243-246, `.toast` 1657). Most of the playing screen's header row and the Why box are inline styles in `App.jsx`.

Capture status: tested in WebKit (Playwright 1.64.1, WebKit 2370) on Linux on 2 December 2026 against a `vite build` of HEAD with a dummy Supabase key: 15 states at 393 and 320 wide, 30 of 30 ok, none skipped. (13 states ran in one pass; the two larger-text states ran in a second pass after the harness gained `textScale`.)

## 1. States the player can see

| State | Trigger | file:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Question, clock running | `?game=hotstreak` or the Hot Streak row; `startMode("hotstreak")` draws from the whole bank, MCQ only | App.jsx:5067, 1269-1320 | `.quiz-wrap`, `.q-top` (`.back-btn`, `.prog-wrap` > `.prog-bar`, `.q-ctr`, `.icon-btn`), inline header row (Flame icon, "Hot Streak", score in green, "pts"), `.q-card` > `.q-tag` + `.q-text`, `.opts` > `.opt` > `.opt-l` | `hotstreak-question-<w>` |
| Right answer | tap the right option; moves on by itself after 400 ms | App.jsx:1219-1238, 1306-1319 | `.opt.correct`, the letter chip becomes a tick (`.opt.correct .opt-l`, solid green) | `hotstreak-right-<w>` |
| Wrong answer with the "Why?" box | tap a wrong option on a question with a hint; costs 3 s; held up to 1.8 s, a tap anywhere or Enter skips | App.jsx:1226-1238, 1278, 1321-1343 | `.opt.wrong` (cross), `.opt.correct` on the right one, `.hs-miss` ("−3s" in red), inline Why box (10 px "Why?" label, 10 px "tap to skip →", 13 px hint) | `hotstreak-wrong-why-<w>` |
| Wrong answer, no hint | same, on a question with no `hint`; advances after 400 ms | App.jsx:1237 | as above without the Why box | not captured (most questions carry a hint) |
| Clock 20 to 11 s | `timeLeft` 20 or less | App.jsx:1264 | `.prog-bar` turns gold (`var(--gold)`) | not captured on its own; passes through on the way to the next state |
| Last ten seconds | `timeLeft` 10 or less | App.jsx:1264, 1279 | `.prog-bar` red, `.q-ctr` red at weight 800 | `hotstreak-last-ten-<w>` |
| Miss with 3 s or less left | the miss ends the run at once | App.jsx:1229-1232 | goes straight to the finish | covered by the finish states |
| Long question or long options | whatever the draw gives; the script answers right until a question of 110+ characters or an option of 34+ characters is on screen | App.jsx:1290-1291, app.css:795 | `.q-text` (18 px, `!important` at app.css:265), `.opt` wraps | `hotstreak-long-question-<w>` |
| Rules sheet | "?" in the top bar; the clock stops while it is open | App.jsx:1170-1187, 1280, 7829-7843 | inline bottom sheet `role="dialog"`, five numbered green discs, "Got it ✓" | `hotstreak-rules-<w>` |
| Spanish | `biq_lang` = `es`; header reads "Crono", question from `questions.es.json` | App.jsx:1286, i18n/questionText.js:259 | same classes | `hotstreak-question-es-<w>`, `hotstreak-finish-es-<w>` |
| Finish, first run | no `biq_hotstreak_best` stored, score above 0 | ModeResults.jsx:29-81 | `.screen.foot-clear`, back arrow (ResultsCloseBtn, 44 x 44), `.ds-eyebrow` "HOT STREAK", `.numeric` 88 px, title 17 px, line 14 px, "Personal best" 13 px, "+N XP" in gold, `.results-actions` > `.btn-3d` (solid green "Run it back"), `.results-row` > `.btn-3d.ghost` ("Share score"), `.results-exit` ("Back to Home") | `hotstreak-finish-first-<w>` |
| Finish, zero | no right answers; the number is grey (`var(--t2)`), no XP line | ModeResults.jsx:56, 66 | as above | `hotstreak-finish-zero-<w>` |
| Finish, under the best | stored best higher than this run | ModeResults.jsx:65 | "Personal best: N" in `var(--t3)` | `hotstreak-finish-under-best-<w>` |
| Finish, 8 or more | `strong`: the number turns green with a green glow | ModeResults.jsx:41, 56-57 | `.numeric` with `text-shadow` | `hotstreak-finish-new-best-<w>` |
| Finish, 15 or more | confetti | ModeResults.jsx:44 | `Confetti` | `hotstreak-finish-confetti-<w>` |
| Finish, new best (as written) | meant to show "New Hot Streak best. It was N." | ModeResults.jsx:32, 63 | `.new-best` | cannot be reached, see section 5 |
| Finish, first run callout (as written) | meant to show "First Hot Streak run: N correct" | ModeResults.jsx:33, 64 | `.new-best` | cannot be reached, see section 5 |
| Toast over the finish | 1.4 s after a run of 5+ that beats `stats.bestHotStreak` ("[lightning emoji] Hot Streak record" or "[lightning emoji] New Hot Streak best") | App.jsx:6428-6433, en.js:2166-2167 | `.toast` (fixed, 28 px from the bottom) | visible in `finish-new-best`, `finish-confetti`, `finish-es` |
| Mastery toast | 10+ right while a category other than "All" is set | App.jsx:6441-6443, en.js:2169 | `.toast` | not captured: `startMode` sets the category to "All" for Hot Streak (App.jsx:5049), so this looks unreachable from the mode's own doors |
| Level-up overlay over the finish | the run's XP (8 per right answer) crosses a rung of `LEVELS` | App.jsx:5864, 8017-8029 | full-screen inline overlay | captured once in `batch-3-results.md` (`results-level-up-overlay`); every Hot Streak state starts at 1000 XP so it does not cover these |
| Loading | the finish's code is a lazy chunk (`ModeResults`), prefetched while playing | App.jsx:142, 6843-6847, 2516-2560 | `ScreenLoading` ("Loading results", then after 8 s a note and a green "Back to Home") | the stalled version is captured in `batch-3-results.md` (`results-loading-stalled`); the same component serves this finish |
| 320 wide | every state above at 320 x 568 | | | every `-320` capture |
| Large text | `textScale: 1.3`: the harness zooms the page to 130% (the app's sizes are all px, 316 px font sizes and no rem in app.css, so iOS Larger Text does not reach them; zoom is the stand-in) | | same classes | `hotstreak-question-large-text-<w>`, `hotstreak-finish-large-text-<w>` |
| Offline | not applicable once the round has started: the bank and the finish chunk are already loaded. Offline before the chunk arrives is the loading state above. | | | none |
| Empty | not applicable: the bank never runs dry (999 questions drawn, `idx % questions.length`, App.jsx:1168) | | | none |
| Signed out versus signed in | the screens are the same; only the XP and best are stored locally (`biq_hotstreak_best`, `biq_xp`) | App.jsx:3740-3746, 6643-6647 | | all captures are a guest |
| Already played | not applicable: Hot Streak is not a daily | | | none |

## 2. How to reach each state

Every state starts a fresh WebKit page on the local build, guest mode, past onboarding, analytics consent denied, and `biq_xp` = `1000` (so no run crosses a level). Every request to Supabase gets an empty answer and every other host is aborted (`lib/harness.mjs`).

- Question: open `/play?game=hotstreak`. No sheet or picker comes first.
- Right: as above, then tap the right option. The script finds it by reading the question on screen and looking it up in `src/questions.js` (and `src/i18n/questions.es.json` for Spanish) in memory. Hot Streak is not a daily, so this breaks no spoiler rule. Screenshot about 120 ms after the tap, inside the 400 ms before it moves on.
- Wrong with Why: answer right until a question that has a `hint` is on screen, then tap a wrong option. Screenshot about 450 ms later.
- Last ten seconds: miss on purpose (each miss costs 3 s, skipped with Enter) until the counter is 12 or less, then wait for 10 and a fresh question.
- Long question: answer right until the question is 110+ characters or an option is 34+ characters (at most 35 draws).
- Rules: tap "?" (`.q-top .icon-btn`).
- Spanish: localStorage `biq_lang` = `es`.
- Larger text: the state carries `textScale: 1.3`; the harness sets `zoom` on `<html>` before the app boots.
- Finish states: answer right N times, then miss until the clock is gone (each miss skipped with Enter), then wait 1.25 s (the number counts up for 900 ms after 250 ms; the best toast comes at 1.4 s).
  - first: no `biq_hotstreak_best`, 3 right.
  - zero: `biq_hotstreak_best` = `6`, 0 right.
  - under the best: `biq_hotstreak_best` = `40`, 4 right.
  - new best (and 8 or more): `biq_hotstreak_best` = `3`, 9 right.
  - confetti: `biq_hotstreak_best` = `10`, 16 right.
  - Spanish: as new best, with `biq_lang` = `es`.
  - larger text: as new best, with `textScale: 1.3`.
- No clock change is needed (`daysBack` 0): nothing here depends on the day.

## 3. Capture script

`capture-batch-3.mjs` runs `lib/batch-3/hot-streak.mjs`. One screen only: `BIQ_ONLY=hotstreak node docs/impeccable-groundwork/capture-batch-3.mjs`. 15 states at two widths, 30 pictures, plus `measurements-batch-3.json`.

What this run measured (WebKit on Linux; the Mac run should confirm the numbers):
- Fonts: every visible text is Inter (Inter loaded) except two buttons whose computed font is `-webkit-standard`, the browser default: the "?" in the top bar (`.icon-btn`, app.css:275 sets no `font-family`) and "Got it ✓" on the rules sheet (App.jsx:7838, inline style with no `fontFamily`). On Linux that default happens to be a sans; on a Mac and an iPhone it is Times.
- Font sizes in use on the playing screen: 11.5, 12, 13, 15, 16, 18, 22 px (10 px with the Why box). On the finish: 11, 13, 14, 15, 17, 88 px. On the rules sheet: 11, 14, 15, 18 px.
- Taps under 44: "Run it back" is 43 tall (361 x 43 at 393; `.results-actions .btn-3d` sets `min-height: 0` and `padding: 12px 20px`, app.css:252). "Back to Home" (`.results-exit`) is 126 x 37. In a browser the site header adds its own (logo 26 x 26, "Get app" 74 x 34, the five app-bar tabs 26 x 44 at 320 where their labels are hidden); the header is not part of this screen. The back arrow and "?" are 44 x 44; options are 61 tall.
- Text cut off: none (the only hit was the 1 x 1 screen-reader timer, which the updated harness now skips).
- Nothing runs off the right edge at 100%. At 130% the site header's app bar runs off the right at 393 (`fd-appbar-tab`, x 316, 90 wide).
- Positions at 393 x 852: back arrow (16, 20) 44 x 44; timer bar 218 x 3 at y 41; counter at x 298; "?" (333, 20); question card from y 120, 175 to 233 tall; four options 61 tall from y 309 to 367; on a miss the Why box sits at y 590, 82 tall.
- At 320 x 568 the fourth option is not fully on screen on an ordinary question: options start at y 338 to 367 and end near 609 to 638. On a miss the Why box (and "tap to skip") is below the fold: the player answers with option D and the explanation out of sight (`hotstreak-wrong-why-320`, `hotstreak-long-question-320`, where only the first option and a half show).
- At 130% on 320 x 568 one option shows above the fold (question card 271 tall, options from y 446, each 78 tall). At 130% on 393 x 852 all four fit, ending near y 830.
- Finish at 393 x 852: back arrow at (16, 112) under the site header; eyebrow y 132; number y 154, 88 tall; "Run it back" y 376; "Share score" y 427; "Back to Home" y 485. All controls sit in the top 60% of the screen; the bottom 40% is empty. With no XP line (a zero) everything moves up 31.
- Finish at 320 x 568: everything fits; at 130% on 320 "Back to Home" is below the fold.
- The best-score toast lands at y 790 (393) and over "Back to Home" at 320 (`hotstreak-finish-new-best-320`).

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:
- critique-rubric.md: "**Visual hierarchy**: Is it immediately clear what's most important on the screen?" and "Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted." The finish has a green number, a solid green button, a gold XP line and (in a browser) the site header's solid green "Get app".
- critique-rubric.md: "Are touch targets at least 44×44pt?" and "Are primary actions in the thumb zone (bottom half of screen)?" The finish's buttons sit in the top half; the playing screen's options fill the lower half.
- craft-floor.md: "A kicker or eyebrow above a heading. This one is a ban, not a default: no brief earns it back." The finish opens with `.ds-eyebrow` "HOT STREAK" over the number.
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system." The toasts open with [lightning emoji]; the rules sheet's button ends in "✓"; the option chips use the text glyphs ✓ and ✗.
- craft-floor.md: "**Motion:** one authored moment, not scattered effects". The finish has a count-up, a pop on `.new-best`, confetti and a toast, and on a right answer the option pops (`optCorrectPop`).
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration." and "Let the strongest color own a deliberate region or role instead of scattering tiny accents."
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position." The timer bar changes green, gold, red; the counter also turns red and bold under 10 s.
- quieter.md: "Remove decorative elements: Gradients, shadows, patterns, textures that don't serve purpose" (the `.new-best` gradient, the number's green glow, the button glow).
- typeset.md: "Can heading, body, label, metadata, and data roles be distinguished at a glance? Are adjacent sizes or weights too close to carry different jobs?" (13 px, 13.5 px and 14 px sit side by side on the finish).
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?" (the long question at 320 x 568, the toast over "Back to Home").

House rules:
- DESIGN.md:206, The One Accent Rule: "Green means 'press this to play' or 'you got it right'."
- DESIGN.md:284: "Spend green on anything that is not Play or correct." (a don't).
- DESIGN.md:167: "No lifted blacks, no gradients, no glows, no grain."
- DESIGN.md:208: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
- DESIGN.md:222 and 228: uppercase only in the 12 px label; "Sentence case everywhere."
- DESIGN.md:230: "Tabular numerals wherever numbers align" (the counter and score here do use them).
- DESIGN.md text ramp (lines 26-87 of its front matter): 46/30 display, 22 section, 20 lead, 18 wordmark, 16 input, 15 title and body, 13.5 caption, 12.5 meta, 12 label. The Profile's own set is 11 / 13.5 / 16 / 24 "and nothing between" (`src/screens/signedProfile.css:16`); this brief's house set is 11 / 13.5 / 16 / 20 / 24.
- One loud thing: "Share is the one loud thing" (`src/components/dailyDone.css:69`), "the card is the one loud thing" (`src/screens/ResultsScreen.jsx:363-365`). The Hot Streak finish was brought into the "same finish as every other mode" on 11 Nov 2026 (ModeResults.jsx:46-51) but still ends on a solid green button, not the card the other finishes moved to on 25 Nov.
- Alex on this screen: "looks really bad and not in our design" about emoji in the header (App.jsx:1283-1285).
- Taps 44 or more: "44 to the thumb" (`src/components/dailyDone.css:235-243`, ResultFoot.jsx:36).

## 5. What is already wrong from the code alone

Facts only.

1. The two best-score callouts on the finish cannot show. `handleComplete` stores the new best (`setHotstreakBest(res.score)`, App.jsx:6643-6647) in the same update that opens the finish, and the finish reads `prevBest={hotstreakBest}` (App.jsx:8690). So on a new best `prevBest` already equals `score`, `isNewBest` (`score > prevBest`, ModeResults.jsx:32) is false, and the line printed is "Personal best: N" with this run's own score (ModeResults.jsx:65). "New Hot Streak best. It was N." (ModeResults.jsx:63) and "First Hot Streak run: N correct" (ModeResults.jsx:64) are never drawn, and the `levelup` haptic (ModeResults.jsx:38) never fires. Seen in `hotstreak-finish-first` (3 right, "Personal best: 3") and `hotstreak-finish-new-best` (9 right on a best of 3, "Personal best: 9").
2. Two stores for one best: `biq_hotstreak_best` (App.jsx:3740-3746, read by the finish) and `stats.bestHotStreak` in `biq_stats` (App.jsx:4906, read by the toast at App.jsx:6429). Both are written in `handleComplete`, so they agree for a real player, but they can drift (a restored or migrated `biq_stats` without the other key).
3. An eyebrow over the number: `.ds-eyebrow` (app.css:180: 11 px, 800, 0.14em, uppercase, `var(--t3)`) at ModeResults.jsx:53. craft-floor.md bans it. DESIGN.md:222 allows a 12 px label as "the eyebrow above an `h1`"; this one is 11 px, not 12.
4. Text under 12 px (DESIGN.md:208): the Why box label "Why?" at 10 px (App.jsx:1334) and "tap to skip →" at 10 px (App.jsx:1339); the rules sheet's step numbers at 11 px (App.jsx:7835); `.q-tag` at 11.5 px (app.css:794); `.ds-eyebrow` at 11 px.
5. Contrast under 4.5:1, computed from the hexes: "tap to skip →" is `#8A8E99` at opacity 0.75 on `#13151C`: 3.68:1 (App.jsx:1339). The cross in a wrong option's chip is white text on `#FF3B30`: 3.55:1 (app.css:839; the glyph is text, 13 px, 800). Everything else checked on these screens passes: `.q-tag` green on its tint 7.46, `.opt.wrong` text `#FF8080` 6.86, `.hs-miss` 5.81, `.results-exit` 5.97, the grey zero 7.55.
6. Sizes outside both scales (the brief's 11 / 13.5 / 16 / 20 / 24 and DESIGN.md's ramp): header label 12 px with `letterSpacing: 1` (App.jsx:1286), score 22 px (App.jsx:1287; 22 is DESIGN.md's Section size, used here for a number), "pts" 13 px (App.jsx:1287), Why hint 13 px (App.jsx:1327), `.q-ctr` 13 px (app.css:756), `.hs-miss` 13 px (app.css:918), `.opt-l` 13 px (app.css:837), `.q-text` 18 px via `!important` (app.css:265, overriding 20 px at app.css:795), finish number 88 px (ModeResults.jsx:55), title 17 px (ModeResults.jsx:61), line 14 px (ModeResults.jsx:62), "Personal best" 13 px (ModeResults.jsx:65), XP 14 px (ModeResults.jsx:67), `.new-best` 14 px (app.css:947), `.results-actions .btn-3d` 15 px (app.css:252), `.results-exit` 14 px (app.css:244), `.toast` 13 px (app.css:1657), rules sheet title 18 px, steps 14 px, button 15 px (App.jsx:7832-7838).
7. Green spent on things that are not Play or a right answer (DESIGN.md:206, 284): the running score "N pts" in `var(--accent)` (App.jsx:1287); `.q-tag`, the category chip, in green text on a green tint, uppercase (app.css:794; `--green-ink` is an alias of `--grn` in `src/design/tokens.css`); the rules sheet's five solid green step discs (App.jsx:7835); the finish number in green from 8 up (ModeResults.jsx:56).
8. Glows and gradients (DESIGN.md:167): the finish number's `textShadow: 0 8px 32px rgba(88,204,2,0.18)` (ModeResults.jsx:57); `.btn-3d`'s `--btn-glow` `0 8px 22px -8px rgba(88,204,2,0.55)` (tokens.css, used at app.css:197); `.new-best`'s `linear-gradient(135deg, rgba(255,204,0,0.15), rgba(255,149,0,0.10))` (app.css:947).
9. Colours outside the tokens in `src/design/tokens.css`: `#FF3B30` and `#FF8080` on a wrong option (app.css:834, 839; the token is `--wrong` `#FF4747`); `#0a1a00` ink on the rules sheet's discs (App.jsx:7835; the token is `--grn-ink` `#06230C`); `rgba(255,204,0,…)` and `rgba(255,149,0,…)` in `.new-best` (app.css:947); the confetti's own colours.
10. Two solid greens on the finish in a browser: "Run it back" (`.btn-3d`, ModeResults.jsx:73) and the site header's "Get app" pill. In the installed app the header is not drawn.
11. Emoji in copy: "[lightning emoji] Hot Streak record: {n}!" and "[lightning emoji] New Hot Streak best: {n}!" (en.js:2166-2167), "[medal emoji] {cat} mastery" (en.js:2169); "Got it ✓" (en.js:179) on the rules sheet.
12. "1 pts": the unit is one fixed string (`hs.pts` = "pts", en.js:1098, App.jsx:1287), so a score of 1 reads "1 pts" (`hotstreak-right`).
13. `fontFamily: "'Inter',sans-serif"` is written inline four times (App.jsx:1286, 1287, 1334, 1339) instead of `var(--font)`. It is still Inter, so nothing renders differently while Inter loads; with Inter missing the fallback is the generic `sans-serif`, not the system stack the token names.
14. Two buttons do not draw in Inter: `.icon-btn` (app.css:275, the "?" at App.jsx:1280) and the rules sheet's "Got it ✓" (App.jsx:7838). Their computed font is the browser default (`-webkit-standard`, measured), which is Times on Apple devices.
15. Taps under 44 (measured): "Run it back" 43 tall (app.css:252 sets `min-height: 0`), "Back to Home" (`.results-exit`, app.css:243-245) 37 tall.
16. At 320 x 568 the fourth option and the whole Why box are below the fold on a normal question (measured, section 3). The mode is a 60-second race and a miss costs 3 seconds.
