# Batch 3: Results screen (groundwork for an Impeccable review)

The finish of every multiple-choice round that is not Hot Streak or True or False: Classic (the "Quiz"), a club or league quiz, Survival, Legends, Chaos and the Daily 7.

Source files:
- `src/screens/ResultsScreen.jsx` (all of it, 494 lines): `Results`, `CardDeltaRow` (36-92), the phone layout (`.rd-mobile`, 292-388), the wide layout (`.rd-desktop`, 393-488, shown only from 1024 wide, out of scope here).
- `src/components/ResultCard.jsx` and `src/components/resultCard.css` (the green pitch card).
- `src/components/dailyDone.css` (`.dd-hd` 273-275, `.dd-one` 181, `.dd-list` 197, `.dd-li` 198-216, `.rs-list` 222-223, `.rf-pill` 241-243, `.dd-xpc` 283-290).
- `src/components/ResultFoot.jsx` ("Back to Home" pill), `src/components/WrongAnswersReview.jsx` (the missed list; styles `src/app.css:1727` `.wr-head` and 1746-1757 `.wm-*`).
- `src/components/DailyDone.jsx` (the Daily 7's finish panel, `layout="one"`, 513 on; shared with the other dailies' finishes in batch 2), `src/components/StreakChip.jsx`, `src/components/GameTitle.jsx`.
- `src/App.jsx`: where it mounts (8708-8776), how a round ends (`handleComplete`, the card delta at 4909-4921, the toasts at 6421-6455, the stored result at 6665), the level-up overlay (8017-8029), `ScreenLoading` (2516-2560), the Daily 7 "already done" guard (5050-5053).
- `src/screens/ModeResults.jsx:83-129`, `TrueFalseResults`: a separate, older finish for True or False. It has no door of its own (`?game=` does not list it), so it is not captured here; noted for completeness.

Capture status: tested in WebKit (Playwright 1.64.1, WebKit 2370) on Linux on 2 December 2026 against a `vite build` of HEAD with a dummy Supabase key: 20 states at 393 and 320 wide, 40 of 40 ok, none skipped. Signed-in states are not captured (see the table). The runs were split over three passes while the harness changed (the review scroll, the stalled-loading state and the larger-text states came later); every state now runs from `capture-batch-3.mjs` in one go.

## 1. States the player can see

All rows below are the phone layout. In a browser the site header (logo, club search, solid green "Get app", menu, then the app bar) sits above everything; in the installed app it does not.

| State | Trigger | file:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Classic, perfect | 10 of 10; confetti (80% or more), a `levelup` haptic | ResultsScreen.jsx:104-112, 207-224 | back arrow (`.dd-hd .back-btn`), the card `.rc` (`.rc-eye` "Quiz" and "balliq.app", `.rc-hero` > `.rc-num` + `.rc-say` > `.rc-v` verdict + `.rc-xp`), ten marks `.rc-kicks.is-many` > `.rc-k.is-in`, "Personal best" in `.rc-note`, `.rc-act` "Share my 10/10"; under it `.results-card-delta`, `.dd-list.rs-list` of `.dd-li` rows (next daily, "Play again" `.dd-li.is-quiet`, "Pass and play"), `.rf-pill` "Back to Home" | `results-classic-perfect-<w>` |
| Classic, middling | 6 of 10 with a run of 4 | ResultsScreen.jsx:142, 211, 222 | as above; `.rc-note` "Best run 4 in a row"; then "4 you missed" (`.wr-head`) and one `.wm-card` per miss | `results-classic-middling-<w>` |
| Classic, new best | 6 of 10 on a stored best of 4 | ResultsScreen.jsx:130-134, 208-210 | `.rc-note` > `strong` "Personal best — was 4" in gold (`#FFD34D`), plus the best run | `results-classic-new-best-<w>` |
| Classic, zero | 0 of 10 | ResultsScreen.jsx:144, 183 | ten red marks, verdict "Tough round.", "Share my result" (30% or under), ten missed cards | `results-classic-zero-<w>` |
| The rating line, three forms | under 10 answers ever: "N more answers to get your Ball IQ rating"; the round that crosses 10: "Rated N — your card is live"; after that: "Ball IQ a → b" and up to two faces that moved | ResultsScreen.jsx:36-92, App.jsx:4910-4921, scoring.js:6 (`MIN_RATED_ANSWERS = 10`) | `.results-card-delta` (app.css:234-242), `.rd-num`, `.rd-face`, `.rd-dot` | unrated in `results-survival-*`; just rated in most; moving in `results-classic-rated-delta-<w>` |
| Missed list | any miss; a question left to time out has no "Your answer" line | WrongAnswersReview.jsx:34-95 | `.wr-head`, `.wm-list` > `.wm-card` > `.wm-top` (`.wm-n` + report flag 44 x 44), `.wm-q`, `.wm-a` (tick, green), `.wm-u` (cross, red), `.wm-why` | `results-classic-review-<w>` (scrolled to the list) |
| Foot of a long list | a second "Back to Home" under the last miss | ResultsScreen.jsx:383-385 | `.rf-pill` | `results-classic-review-end-<w>` |
| Survival, out on the first | score 0; "Go again" leads the list | ResultsScreen.jsx:137-138, 217-222, 284-286 | no denominator, no marks, verdict "Run over", `.rc-note` "One wrong answer ends a run…", "Share my result" | `results-survival-zero-<w>` |
| Survival, a run | 5 in a row on a best of 3 | ResultsScreen.jsx:133, 208-210 | "5" then "in a row", "Personal best — was 3" | `results-survival-run-<w>` |
| Legends, Chaos | `?game=legends`, `?game=chaos` | ResultsScreen.jsx:150, 213 | as Classic, the card's top line says the mode | `results-legends-<w>`, `results-chaos-<w>` |
| Club quiz, longest name | `?club=borussia-monchengladbach` (the longest club name in `src/data/clubPacks.js:118`) | ResultsScreen.jsx:213-215, App.jsx:8754-8756 | `.rc-badge` (club colour, 9 px letters) + "Quiz · Borussia Mönchengladbach" in `.rc-eye span:first-child`, which ellipsizes | `results-club-long-name-<w>` |
| League quiz | `?quiz=champions-league` | as above | `.rc-badge` "UCL" + "Quiz · Champions League" | `results-league-<w>` |
| Spanish | `biq_lang` = `es` | i18n | same classes; the pass-and-play row reads "Multijugador local" with a two-line sub; the list head "Repasa tus fallos (4)" | `results-classic-middling-es-<w>` |
| Larger text | `textScale: 1.3` (page zoom 130%, the stand-in for Larger Text; every size here is px) | | same classes | `results-classic-middling-large-text-<w>`, `results-club-long-name-large-text-<w>` |
| Daily 7 finish | the Daily 7 played to the end, on a past day | ResultsScreen.jsx:164-182, 298-307, 335-353 | `.dd-hd` with `GameTitle` "Daily 7 28 Nov", `.dd-hd-sub` "7 questions", `StreakChip` (`.dd-stk`) on the right; `.rc.is-bare` (no top line) with seven marks; then `DailyDone` `layout="one"`: `.dd-cap` "Today 1 of 5 / New puzzles in …", `.dd-list` of the other dailies, `.dd-xpc` XP card (gold "+40 XP", grey "60 to Non-League", bar), `.rf-pill`, the missed list | `results-daily7-finish-<w>` |
| Daily 7, already played | opening the Daily 7 again the same day: the app stays on Home and shows a toast | App.jsx:5050-5053, en.js:2149 | `.toast` "[calendar emoji] Already done today — 4/7, come back tomorrow"; Home's Daily 7 row reads "Done · 4/7" with "Review" | `results-daily7-already-played-<w>` |
| Daily 7, an archive day | a past day opened from History | ResultsScreen.jsx:159, 306, 336 (`isArchive`) | the streak chip and panel in their archive form | not captured: needs the History tab, which is out of this batch |
| Toasts over the finish | 1.4 s after: a first classic score ("First score: N/10!"), a new classic best ("New personal best: N/10!"), a Survival best of 10+, a comeback; at 1.6 s a mastery toast | App.jsx:6421-6455, en.js:2164-2170 | `.toast` (app.css:1657, fixed, 28 px from the bottom, `white-space: nowrap`) | visible in most captures |
| Level-up overlay | the round's XP crosses a rung of `LEVELS` (scoring.js:53-69); up from about 1.6 s to 5.1 s | App.jsx:5864-5865, 8017-8029 | full-screen inline overlay: confetti, an 80 px gold icon, "Promoted to" 14 px gold, the level 32 px white, a 14 px line, a solid green "Let's go" | `results-level-up-overlay-<w>` (the only state that starts from 0 XP; every other state starts at 1000 XP so no overlay covers it) |
| Loading, stalled | the results code (`ResultsScreen-*.js`, a lazy chunk) never arrives | App.jsx:141, 2501 (`SCREEN_SLOW_MS = 8000`), 2516-2560 | spinner, "Loading results…", after 8 s "This is taking longer than it should. It may need a connection. Your score is saved." and a solid green "Back to Home" | `results-loading-stalled-<w>` |
| Signed in, no photo | the photo nudge under the list: a 44 px avatar, title, line, "Add", "Later" | App.jsx:8723-8749 | inline styles | not captured: the harness signs nobody in (Supabase auth answers 401). Hidden when offline (App.jsx:8723). |
| Pass and play winner line | a result with `winner` | ResultsScreen.jsx:326-328 | inline, 15 px gold with a trophy | not captured: local play ends on its own screen (`LocalResults`), so this line looks unused here |
| 320 wide | every state above at 320 x 568; under 360 wide the card steps down (resultCard.css:69, :136) and the list too (dailyDone.css:223) | | | every `-320` capture |
| Offline | no visible change on this screen except the photo nudge (signed in only); offline before the code arrives is the stalled loading state | App.jsx:8723 | | covered by `loading-stalled` |
| Empty | not applicable: the screen only exists with a result | | | none |
| Signed out | every capture is a guest | | | all |

## 2. How to reach each state

Every state starts a fresh WebKit page on the local build, guest mode (`ballIQ_guestMode` = `true`), past onboarding (`biq_onboarded` = `1`), analytics consent denied, and `biq_xp` = `1000` (between the 700 and 1500 rungs, so no round crosses a level). Supabase gets empty answers; every other host is aborted.

How a round is played on purpose: the script reads the question on screen (`.qq-q` and `.qq-os .qq-o .qq-ot` on the phone quiz, QuizEngine.jsx:1370 and 1395-1418), looks it up in `src/questions.js` (and `src/i18n/questions.es.json`) in memory, taps the right or a wrong option, then taps "Next" or "See results" (`.next-btn-primary`). Nothing is written down. A "timeout" step waits for the 20 s clock instead.

- Classic perfect: `/play?game=classic`, all right.
- Classic middling: seed `biq_stats` = `{"gamesPlayed":4,"bestScore":9,"bestStreak":0}`, then wrong, right x4, wrong, right, wrong, right, wrong.
- Classic new best: as middling with `"bestScore":4`.
- Classic zero: all wrong.
- Rated delta: middling, then "Play again" (`.dd-li.is-quiet`), all right.
- Review: the first question left to time out, then as middling; scroll the list head to just under the site header.
- Review end: all wrong, scroll to the bottom.
- Survival zero: `/play?game=survival`, wrong. Survival run: seed `biq_stats` with `"bestSurvival":3`, right x5, then wrong.
- Legends, Chaos: `/play?game=legends`, `/play?game=chaos`, as middling.
- Club: `/play?club=borussia-monchengladbach`, as middling (the club clock is 15 s). League: `/play?quiz=champions-league`.
- Spanish: `biq_lang` = `es`. Larger text: `textScale: 1.3`.
- Daily 7: clock moved back 4 days (`daysBack: 4`, so the run is on 28 Nov 2026, a past day), `/play?game=daily`, alternate right and wrong. Already played: the same, then open `/play?game=daily` again. Spoiler rule: never run this at `daysBack: 0`. This note prints no question or answer.
- Level-up overlay: no `biq_xp` seed, a perfect classic round, wait 1.5 s more.
- Loading stalled: the request for `/assets/ResultsScreen-*.js` is held and never answered (`context.route`), ten answers, then wait 8.8 s.
- Screenshots are taken about 1.3 s after the card appears (the number counts up for 900 ms after 200 ms), so the 1.4 s toasts sometimes show and sometimes do not.

## 3. Capture script

`capture-batch-3.mjs` runs `lib/batch-3/results.mjs`. One screen only: `BIQ_ONLY=results node docs/impeccable-groundwork/capture-batch-3.mjs`. 20 states at two widths, 40 pictures. A full run takes about 20 minutes (every state plays a real round).

What this run measured (WebKit on Linux; the Mac run should confirm the numbers):
- Fonts: all visible text is Inter, except one element on the level-up overlay whose computed font is the browser default (`-webkit-standard`); by the code it is "Let's go", the overlay's only button without a font set (App.jsx:8028).
- Text cut off: the club and league names on the card's top line. "Quiz · Borussia Mönchengladbach" needs 254 px and gets 241 at 393, 180 at 320, 195 at 393 with larger text and 138 at 320 with larger text (there it reads "Quiz · B…"). "Quiz · Champions League" needs 196 and gets 180 at 320. The rule that cuts it is `.rc-eye span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}` (resultCard.css:10).
- Off the right edge: the Daily 7 "already done" toast at 320 ("… come back tom", seen in the picture; `.toast` is `white-space: nowrap`, app.css:1657). The harness's box check does not see it because the toast's box is 288 wide and only its text overflows. With larger text the site header's app bar runs off the right at 393.
- Taps under 44 on this screen: "Back to Home" (`.rf-pill`) is 138 x 40; an invisible `::after` box makes it 44 to the thumb (dailyDone.css:241-243), which the measurement cannot see. "Let's go" on the level-up overlay is 121 x 43. The site header's controls are the header's own (see the Hot Streak note). The `.dd-li-go` pills are 34 tall but the whole 60 px row is the button. The back arrow, the report flags and "Share" (50 tall) pass.
- Font sizes in use (393): 72 and 27 (score), 20 (verdict), 16, 15, 14, 13.5, 13, 12.5, 9 (club badge); under 360 wide the score is 60 and 23 and the verdict 18. The Daily 7 finish adds 17 (XP card) and 11.88 (streak chip). Larger text multiplies all of these by 1.3.
- Positions at 393 x 852 (Classic middling, in a browser): back arrow (16, 112); card from y 170, 300 tall (score at y 233, marks y 320, share y 398 to 448); rating line y 506; list y 534 to 722, rows 60 tall; "Back to Home" y 740; "4 you missed" y 804. The card plus the list fill the first screen; the missed list starts below it.
- At 320 x 568: the card ends near y 464, the rating line y 500, the list starts at y 528, so only the top of the first row shows and "Back to Home" is below the fold. The first row's name takes two lines there ("Today's Transfer Trail", row 70 tall).
- At 130% (larger text): at 393 the verdict takes two lines and the list rows are 91 tall; at 320 the card alone fills the screen down to the Share button (y 503 to 568).
- The toasts land over the list: at 393 near y 786 (over "Back to Home" or the missed list head), at 320 at y 502 (over the rating line and the first row).
- Daily 7 finish (393): header title at (72, 114); card y 170 to 435; list from y 499, four rows.
- Loading stalled: the spinner and note sit in the middle of the screen; "Back to Home" is solid green.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:
- critique-rubric.md: "**Single focus**: Can the user complete their primary task without distraction from competing elements?" and "**Minimal choices**: Are decisions simplified (≤4 visible options at any decision point)?" The finish offers Share, three list rows, Back to Home, the back arrow, a report flag per miss, and in a browser the header.
- critique-rubric.md: "Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted."
- critique-rubric.md: "Are touch targets at least 44×44pt?"
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?" (the toasts over the list; the review under a sticky header; ten missed cards).
- layout.md: "Create rhythm through deliberate contrast between tight and generous intervals."
- typeset.md: "What happens with long headings, localization expansion, zoom, narrow containers, missing weights, and font fallback?" (the club name, Spanish rows, 130%).
- typeset.md: "Are adjacent sizes or weights too close to carry different jobs?" (12.5, 13, 13.5, 14 and 15 px all appear under the card).
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "**Motion:** one authored moment". The card slides in (`rc-in`), the number counts up, confetti at 80%+, a toast at 1.4 s, and sometimes the level-up overlay at 1.6 s.
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system." (the [calendar emoji] toast; the comeback and mastery toasts).
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position." The ten marks are green and red discs only; the card's `aria-label` says "N of 10" (ResultCard.jsx:171) but the order of right and wrong is colour alone on screen.
- quieter.md: "Neutral dominance: Let neutrals do more work, use color as accent (10% rule)." The card is a full-width green pitch, with green and red marks, a gold XP line and a gold note, then three coloured Play pills.

House rules:
- "One caption line, then one filled list: what to play next. Nothing here is outlined and nothing is solid green: the card is the one loud thing." (ResultsScreen.jsx:363-365).
- "The score, which is the one loud thing on this card" (resultCard.css:38).
- "Everything on the card means something. Do not add ornament to it" (ResultCard.jsx:35-36).
- DESIGN.md:206, The One Accent Rule; DESIGN.md:284 "Spend green on anything that is not Play or correct." (a don't).
- DESIGN.md:167: "no gradients, no glows". DESIGN.md:250: "Flat. Depth is expressed by surface tone, not by shadow".
- DESIGN.md:208: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
- DESIGN.md:230: "Tabular numerals wherever numbers align" (the card does: `.rc-num`, `.rc-xp`).
- Type scales: DESIGN.md's ramp (22 section, 20 lead, 18 wordmark, 16 input, 15 title and body, 13.5 caption, 12.5 meta, 12 label); the brief's house set 11 / 13.5 / 16 / 20 / 24, which is the Profile's set (`src/screens/signedProfile.css:16`, "11 / 13.5 / 16 / 24 and nothing between") plus 20.
- Names never cut: Transfer Trail's card says "A long name takes a second line; it is never cut off." (resultCard.css:100-101).
- Taps 44: "44 TO THE THUMB, THE SAME TO THE EYE" (dailyDone.css:234).

## 5. What is already wrong from the code alone

Facts only.

1. A club's or league's name is cut on the card's top line: `.rc-eye span:first-child` ellipsizes (resultCard.css:10). Measured on "Borussia Mönchengladbach" at both widths and "Champions League" at 320 (section 3). The same file says of Transfer Trail's clubs that a long name "is never cut off" (resultCard.css:100-101).
2. The "already done" toast runs off the right edge at 320: `.toast` has `white-space: nowrap` and no max width (app.css:1657); the string is "[calendar emoji] Already done today — {n}/7, come back tomorrow" (en.js:2149).
3. Emoji in toasts on and around this screen: [calendar emoji] (en.js:2149), [arrows emoji] (en.js:2168, the comeback toast), [medal emoji] (en.js:2169).
4. Text under 12 px (DESIGN.md:208): `.rc-badge` 9 px (resultCard.css:90); `.rc-k em` 11.5 px, 10.5 px under 360 (resultCard.css:51, 69; drawn only for a hard question on the Daily 7).
5. Sizes outside DESIGN.md's ramp: `.rc-eye` 13 (resultCard.css:9), `.rc-num b` 72 and 60, `.rc-num > span` 27 and 23 (resultCard.css:14-15, 69), `.rc-sub` 13 (:22), `.rc-note` 14 (:54), `.dd-li-h` 13 (dailyDone.css:204), `.wm-u` 14 (app.css:1753), ResultFoot's pill 14 (ResultFoot.jsx:42), `.toast` 13 (app.css:1657), `.dd-xpc-n` 17 and `.dd-xpc-to` 14 (dailyDone.css:286-287), the winner line 15 is on the ramp; the level-up overlay 14 / 32 / 14 / 15 (App.jsx:8024-8028); `ScreenLoading`'s button 14.5 (App.jsx:2556-2557). Against the brief's 11 / 13.5 / 16 / 20 / 24 set, 12.5 (`.dd-hd-sub`, `.wm-n`), 13, 14 and 15 (`.wr-head`, `.wm-a`) are also outside it.
6. Colours outside the tokens in `src/design/tokens.css`: the pitch `#092B1B` and `#0B3421` (resultCard.css:7); the marks `#66E61A` and `#FF3232` (resultCard.css:43-44; the tokens are `--grn` `#58CC02` and `--wrong` `#FF4747`); `#FFD34D` for XP, the gold ring and the note (resultCard.css:27, 50, 55); pass and play's `#B994F5` and `168,120,240` (ResultsScreen.jsx:275); `#9AA0B4` and `#262A36` in the XP card (dailyDone.css:287-288); `#FF3232` for the cross in the missed list (app.css:1755). The card is drawn in literal white with alpha (`rgba(255,255,255,…)`) throughout, not `--tx`.
7. Green spent on a number that is neither Play nor a right answer (DESIGN.md:206, 284): the rating in "Rated N" and a rating that went up print in `--grn-soft` (ResultsScreen.jsx:40, 67).
8. Two solid greens with glow on the overlays that sit on this screen: the level-up "Let's go" (`background: var(--accent)`, `boxShadow: 0 8px 22px -8px rgba(88,204,2,0.55)`, App.jsx:8028) and the stalled loader's "Back to Home" (App.jsx:2556). In a browser each sits under the header's solid green "Get app" as a second solid green. The results screen itself has none, as its comment says.
9. Shadows on a flat system (DESIGN.md:250): `.rc` has `box-shadow: 0 22px 44px -24px rgba(0,0,0,0.95)` (resultCard.css:7); `.toast` uses `--sh-lg` (app.css:1657).
10. Taps under 44 by the box: "Let's go" 43 tall (App.jsx:8028, `padding: 12px 32px`, 15 px); "Back to Home" 40 tall, made 44 by an invisible `::after` (dailyDone.css:243). From the code, not captured: the photo nudge's "Add" (`padding: 8px 14px`, 13 px, about 31 tall) and "Later" (`padding: 9px 6px`, 13 px, about 33 tall and about 40 wide) (App.jsx:8734, 8742).
11. One button not in Inter: the level-up overlay's "Let's go" sets no `fontFamily` (App.jsx:8028) and measures as `-webkit-standard`, which is Times on Apple devices.
12. Contrast, computed from the hexes (all on the darker stripe `#0B3421`): the "/10" after the score and the 11.5 px "Hard" labels are white at 50% alpha: 4.60:1 (resultCard.css:15, 51), just over 4.5. The red mark `#FF3232` on the pitch is 3.77:1 (a graphic, over the 3:1 floor). The pass-and-play pill text `#B994F5` on its tint 6.00:1 and Transfer Trail's `#7CC3F0` 6.90:1 pass. The club badge for Gladbach is club green `#18A05A` behind the letters; white on it would be 3.38:1 and green-ink 4.96:1 (which the app picks is `clubReadableText`, App.jsx:8754, and was not measured).
13. Motion stacks at the same moment: `rc-in` 420 ms, `CountUp` 900 ms after 200 ms, confetti from 80% (ResultsScreen.jsx:112, 291), a toast at 1.4 s, the level-up overlay from about 1.6 s (App.jsx:6403-6407). The toast lands over the list (section 3).
14. The ten marks say right and wrong by colour only on screen (resultCard.css:43-44); `.rd-desktop`'s dots at 1024 and up carry ✓ and ✗ (ResultsScreen.jsx:433).
