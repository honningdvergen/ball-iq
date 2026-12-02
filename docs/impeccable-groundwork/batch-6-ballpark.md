# Batch 6: Ballpark (groundwork for an Impeccable review)

**A web-only prototype. Nothing in the app links to it yet.** It opens only from `/play?ballpark=1` in a browser tab (App.jsx:5396-5404, read only when `LEAGUES_WEB` is true, App.jsx:1065), and `&day=N` opens one of its frozen days as a test play. The route is drawn at App.jsx:8540 (`LEAGUES_WEB || BALLPARK_PREVIEW`). `BALLPARK_LIVE` is the build flag `VITE_BALLPARK_PREVIEW` (lib/ballparkPreview.js:23, 37) and is false in every normal build, so a finished day ends on Ballpark's own card, not on the dailies' `DailyDone` panel, and Home shows no Ballpark row (App.jsx:5669-5674).

Source: `src/screens/Ballpark.jsx` (`Ask` 121-175, `Track` 197-250, `Reveal` 257-345, `DayCard` 355-404, `DayReview` 406-432, `BallparkDay` 437-560), `src/screens/ballpark.css`, `src/lib/ballpark.js` (tiers, colours, share text), `src/lib/ballparkSave.js` (day index and save). The questions are `src/data/ballparkQuestions.json`: 37 frozen days of three numbers each. The copy is the `bp.*` keys in `src/i18n/en.js:2015-2044` and `2460-2519`.
States script: `lib/batch-6/ballpark.mjs` (screen name `ballpark`), run by `capture-batch-6.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 36 ok, 0 skipped (18 states). Every picture was opened and checked.

Spoiler rule: Ballpark has a day, so every state plays the day five days back (the harness moves the clock to 12:00 Europe/Oslo, five days ago). The script works the three answers out at run time from the app's own data and only ever multiplies them (a guess at 1.6 times the answer, and so on). No answer is written in the script or in this note.

## 1. States the player can see

The screen sits under the website's header (it is web only). `GameHeader` (Ballpark.jsx:514-517) carries the name "Ballpark" and, while playing, three pips (`Pips`, 110-119; `.bp-pip` 20x4, teal when done, white for the current one).

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Ask, empty | a question not yet answered | Ballpark.jsx:121-175 | `.bp-q` (the question, 24/800, ballpark.css:28), `.bp-fig` with `.bp-fig-n.is-empty` (34 to 44/900) and `.bp-fig-u` (unit, 14), `.bp-pad` of `.bp-key` (56 tall, 23px; 44 and 21 on short phones), `.bp-solid` "Lock it in" disabled at opacity 0.4 (ballpark.css:48), `.bp-rule` "One guess. No looking it up." (12.5, first question only) | `ballpark-ask-empty-<w>` |
| Ask, typed | digits pressed | Ballpark.jsx:157-171 | the figure grouped with spaces or commas and the scale word under it ("3.6 million"); "Lock it in" turns solid green | `ballpark-ask-typed-<w>` |
| Ask, a long figure | twelve characters or more | ballpark.css:37 | `.bp-fig-n.is-long` (25 to 33) | `ballpark-ask-long-<w>` |
| Ask, the second question | one locked in | Ballpark.jsx:110-119 | first pip teal, second white | `ballpark-ask-second-<w>` |
| Reveal, spot on | within 5% (`BALLPARK_TIER_AT`, lib/ballpark.js:75) | Ballpark.jsx:257-345 | `.bp-q.is-asked` (14), `.bp-card` (a striped pitch, `#0F4A2C` and `#125231`, ballpark.css:60), `.bp-truth-n` (46 to 64/900), `.bp-truth-u`, `Track` (the dot on the line), `.bp-miss` "Exact" (27/800) in its tier colour, `.bp-band` "Spot on" (15), `.bp-said` "You said …" (15), `.bp-why-t` (14.5), `.bp-src` link (44 tall, 13, teal), `.bp-solid` "Next number" | `ballpark-reveal-spot-on-<w>` |
| Reveal, in the ballpark | within a factor of 2 | same | `.bp-miss` "60% too high" in soft green, band "In the ballpark" | `ballpark-reveal-ballpark-<w>` |
| Reveal, miles off | over a factor of 5 | same | `.bp-miss` "20 times too high" in red on the pitch (`#FF6E6E`), band "Miles off" | `ballpark-reveal-miles-off-<w>` |
| Reveal, over a thousand times | 1/2000 of the answer | Ballpark.jsx:181-195 (`missText`) | "Over 1,000 times too low", the one miss that takes two lines | `ballpark-reveal-over-1000-<w>` |
| Reveal, the foot | scrolled to the end | Ballpark.jsx:325-336 | "How to get near it:", the source link, "Next number" | `ballpark-reveal-foot-<w>` |
| The crowd line | the answer's standing among other players (`ballpark_guess` rpc) | Ballpark.jsx:320 | `.bp-crowd` (16/700, `aria-live`), fades in | not captured (section 3) |
| Day done, some in the ballpark | three locked in, `BALLPARK_LIVE` off | Ballpark.jsx:545-554, 355-404, 406-432 | `DayCard`: `.bp-card.is-score` with "In the ballpark", the count, the three dots on one track, Share (`rc-act bp-share`); `DayReview`: "The three numbers" and three `.bp-row` (a white number disc, the question clamped to two lines, "You …" and "Answer …", the miss in its colour); then "Three new numbers at midnight." | `ballpark-done-three-<w>` |
| Day done, none | no guess within a factor of 2 | same | the title reads "None in the ballpark" (`bp.dayNone`) | `ballpark-done-none-<w>` |
| Day done, the foot | scrolled to the end | same | the review rows and the closing line | `ballpark-done-foot-<w>` |
| Day done, live | `BALLPARK_LIVE` on | Ballpark.jsx:519-540 | `DailyDone` with the day card inside, `ResultFoot`, then the review | not captured: needs a `VITE_BALLPARK_PREVIEW=1` build |
| No numbers | no questions for the slot | Ballpark.jsx:497-499 | `.bp-rule` "No numbers for today yet." alone | not captured: the 37 days loop, so every day has a slot |
| Loading | the screen's chunk not yet arrived | App.jsx:8541 | the shared spinner and "Loading Ballpark" | `ballpark-loading-<w>` |
| Error | the screen throws | App.jsx:8541 (`TabErrorBoundary name="ballpark"`) | the shared tab error card | not captured |

Tier colours (lib/ballpark.js:138-150): green `#66E61A` (Spot on and Very close), soft green `#B4F08A` (In the ballpark), amber `#FFC107`, red `#FF3232`, and red on the pitch `#FF6E6E` (`ballparkTierInk`).

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| 320 wide | the keys stay 56 tall; the figure and the truth shrink with `clamp` | every `-320` picture |
| A frozen day by number | `?ballpark=1&day=N`: a test play, saved apart, never announced (Ballpark.jsx:435-437, 563-572) | `ballpark-forced-day-<w>` |
| Spanish | the interface is translated; the questions, units and "how" lines are English only (the JSON has one language) | `ballpark-ask-es-<w>`, `ballpark-reveal-es-<w>` |
| Large text | zoom stand-in (harness `textScale` 1.3) | `ballpark-ask-large-text-<w>`, `ballpark-reveal-large-text-<w>` |
| Long figure | see above | `ballpark-ask-long-<w>` |
| Offline | plays from the bundled JSON; only the crowd lines go missing | not captured separately |
| Signed out | the default (guest) | every state |
| Already played | the day-done states | `ballpark-done-*` |
| Installed app | does not apply: the route is web only | none |

## 2. How to reach each state

Common setup: `daysBack: 5`, guest seeds from the harness, reduced motion on (so the count-up and the dot's slide land at once), open `/play?ballpark=1` and wait for `.bp-screen`.

Progress is saved in localStorage:

- `biq_ballpark`: `{ "d<dayIndex>": { "g": [guesses], "s": seen, "c": count } }`
- `dayIndex` is days since 1970-01-01 of the local date (`localDayIndex`, lib/ballparkSave.js). The slot is `((dayIndex - 20778) mod 37) + 1`.
- `s` is how many reveals the player has moved past. `g` longer than `s` means the last guess is on its reveal.

Recipes:

- **Ask, typed:** press the keys by their `aria-label` (each digit key's label is its digit, Ballpark.jsx:165).
- **Ask, second:** `{ g: [one guess], s: 1 }`.
- **A reveal:** `{ g: [answer × f], s: 0 }`, with f = 1, 1.6, 20 or 1/2000, the answer read from the JSON at run time.
- **Day done:** `{ g: [three guesses], s: 3, c: count }`, with factors [1, 1.15, 1.6] or [20, 1/30, 8].
- **A frozen day:** `?ballpark=1&day=<slot>`, the slot of the same past day.
- **Loading:** the `Ballpark-*.js` chunk is held and never answered.
- **The crowd lines:** `src/lib/dailyResults.js:34-41` (`synthetic`) skips every call when `navigator.webdriver` is set or the host is `localhost`, `127.0.0.1` or ends in `.local`, so no automated capture can show them. To see them: build, serve the build on a LAN address, and open it in a real browser.
- **Day done, live:** `VITE_BALLPARK_PREVIEW=1 npm run build` on the command line only (never in an env file, lib/ballparkPreview.js:16-18).

## 3. Capture script and what it measured

`lib/batch-6/ballpark.mjs` holds 18 states. Run: `BIQ_ONLY=ballpark node docs/impeccable-groundwork/capture-batch-6.mjs`. Measured in WebKit on Linux on 2 December 2026; the Mac run should confirm:

- **Fonts:** every visible text is Inter in every state.
- **Text sizes used:** 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 16, 17, 18, 20, 21, 23, 24, 25, 27, 29, 34, 39, 46, 55, 60 and 72. Twenty-five sizes (the large ones come from `clamp`, the rest include the website's header).
- **Cut-off text:** only the review's questions, which are clamped to two lines on purpose (`.bp-row-q`, ballpark.css:135), at both widths. Under the large text stand-in at 320, the header's name reads "Ballp…" (104 wide in 99).
- **Spill:** only the website header's "Get app" (34 in 39). Nothing of Ballpark's own.
- **Off the right edge:** only under the large text stand-in at 393, the website's app bar.
- **Small taps:** none on Ballpark itself. The keys are 56 tall, "Lock it in" and "Next number" 52, the source link 44.
- **Two solid greens:** on the web the site header's "Get app" is solid green beside "Lock it in" or "Next number".
- **Contrast on the pitch** (computed from the hex values):
  - white at 0.7 for the track's side labels: 5.96 on `#0F4A2C`, 5.42 on `#125231`
  - green `#66E61A` 5.66; amber 5.66
  - red on the pitch `#FF6E6E` on `#125231`: 3.38. It is the 27/800 miss line, large text, so 3:1 applies and it passes; it would fail at body size.
  - teal `#56DCC8` on the page: 11.6. Red `#FF3232` on the page: 5.36.

## 4. Impeccable rules that bear on it

- critique-rubric.md: "Keep users informed about what's happening through timely, appropriate feedback." The reveal has the miss, the band, the dot on the line and a spoken line (`bp.spokenMiss`, Ballpark.jsx:303).
- critique-rubric.md: "Meaning conveyed by color alone (red = error, green = success)". Each miss has its band in words beside the colour.
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system." The interface uses lucide; the share text uses emoji squares (section 5).
- layout.md: "Keep touch targets usable even when their visible marks are small."
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position."
- quieter.md: "Never gray on color: If you have gray text on a colored background, use a darker shade of that color instead".
- House rules:
  - DESIGN.md: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
  - DESIGN.md: surfaces are flat; green means "press this to play" or "you got it right".
  - signedProfile.css:16 (the kit): type at 11 / 13.5 / 16 / 20 / 24 and nothing between.
  - The house rule from the earlier batches: one loud thing per screen, taps of 44 or more, names never cut.

## 5. What is already wrong from the code alone

Facts only.

1. **It is unreachable.** No link in the app or on the site opens it, and `BALLPARK_LIVE` is off in every normal build. Anyone reviewing it should know they are looking at a prototype (App.jsx:5396-5397).
2. **Colours outside the tokens:**
   - the teal `--bp: #56DCC8` (ballpark.css:17), used for done pips, focus rings and the source link
   - the pitch stripes `#0F4A2C` and `#125231` (ballpark.css:60)
   - the five tier colours `#66E61A`, `#B4F08A`, `#FFC107`, `#FF3232`, `#FF6E6E` (lib/ballpark.js:138-141, 149). The tokens have `--accent` and `--wrong #FF4747`.
   - `#0B1206` for the dot's edge and number (ballpark.css:79, 81) and `#0B3B22` for the review's number disc (ballpark.css:133)
3. **A drop shadow on the pitch card:** `0 18px 40px -22px rgba(0,0,0,0.9)` (ballpark.css:60), against DESIGN.md's flat rule.
4. **Text sizes off the kit's scale:** 11.5 (track labels, the review's band word), 12.5 (`.bp-rule`, `.bp-row-nums`, the number disc), 14.5 (`.bp-truth-u`, `.bp-why-t`), 15 (`.bp-band`, `.bp-said`), 23 (keys), 27 (`.bp-miss`). The big figures use `clamp`, which is fine for figures but adds more sizes.
5. **11.5px text** (the track's "too low" and "too high", the review's band word) is under DESIGN.md's 12px floor.
6. **Weight 900** on the figure, the truth and the number disc (three rules in ballpark.css).
7. **The questions are English only.** In Spanish the interface is translated and the question, unit and "how" line are not, so a reveal reads "3,6 millones seconds" (a Spanish number with an English unit).
8. **The review clamps each question to two lines** (`.bp-row-q`, ballpark.css:135), so a long question is cut in the one place the player reads all three together.
9. **Under the large text stand-in the header's name is cut at 320** ("Ballp…").
10. **Two solid greens on the web:** the website header's "Get app" and Ballpark's own "Lock it in" or "Next number". The header is not Ballpark's, but it is always beside it because the route is web only.
11. **The share text uses emoji squares**, green, yellow and red (U+1F7E9, U+1F7E8, U+1F7E5; lib/ballpark.js:272-278). This is share content, not interface, and the code says it was chosen on purpose (29 Nov 2026). Noted only because the house copy rule bans emoji.
12. **"Lock it in" is disabled by opacity 0.4** (ballpark.css:48), a dimmed green, until a number is typed. It gives no reason why it is off.
13. **The crowd lines and the live finish panel cannot be checked by the capture harness** (section 2), so the two parts most likely to change when Ballpark goes live are unreviewed here.
