# Batch 2: Top 10 perfect (groundwork for an Impeccable review)

Source files:
- `src/screens/Top10.jsx` (the screen, the finish at lines 664 to 711)
- `src/screens/top10.css` (the screen's own rules; the finish adds only `.t10-result` and `.t10-about`)
- `src/components/ResultCard.jsx` and `src/components/resultCard.css` (the green pitch card with the ten)
- `src/components/DailyDone.jsx` and `src/components/dailyDone.css` (layout "one": card, Today list, XP card)
- `src/components/ResultFoot.jsx` (the two pills under the panel, and the Report link)
- `src/components/GameHeader.jsx` and `src/app.css:4104` onward (`.gh-*`, the header)
- `src/components/StreakChip.jsx` (the chip in the header's right slot once done)
- `src/lib/top10.js` (grading, saved state, streak), `src/data/top10Lists.json` (the lists)

Capture status: tested in WebKit (Playwright 1.64.1, WebKit 2370) on Linux here on 2 Dec 2026, against a `vite build` of HEAD made with a dummy Supabase key. 24 ok, 0 skipped (12 states at 393x852 and 320x568). One state needs a workaround to be reachable at all (`load-failed`, see section 2). The Mac run should confirm every number below.

## 1. States the player can see

Every state below is the finish with all ten found, unless it says otherwise. "Perfect" is `g.perfect` in `src/lib/top10.js:115` (score equals the number of slots).

| State | Trigger | Where in code | Classes that draw it | Capture name |
|---|---|---|---|---|
| Perfect, just won | The tenth hit is judged after the 380 ms beat (`BEAT_MS`, Top10.jsx:59); `g.done` turns true and the board, guess box and help pills unmount | Top10.jsx:525 (confetti), 533 (streak chip), 664 to 711 (finish) | `.t10-result`; card `.rc`, `.rc-hero`, `.rc-num`, `.rc-v`, `.rc-pic`, `.rc-q`, `.rc-ten li i/b/em`, `.rc-note`, `.rc-act`; panel `.dd-one`, `.dd-cap`, `.dd-cap-day`, `.dd-cap-r`, `.dd-list`, `.dd-li`, `.dd-li-ic`, `.dd-li-n`, `.dd-li-h`, `.dd-li-go`, `.dd-xpc`, `.dd-xpc-n`, `.dd-xpc-to`, `.dd-xpc-bar`, `.dd-xpc-go`; header `.gh`, `.gh-tile`, `.gh-name`, `.gh-sub`, `.gh-p`, `.dd-stk` | `top10-perfect-just-won-<w>` |
| Header line on the finish | `sub` becomes `top10.perfect` ("Perfect ten") | Top10.jsx:521, en.js:509 | `.gh-sub .gh-p` | all finish captures |
| Streak chip in the header | `g.done`; the app's streak or Top 10's own | Top10.jsx:516, 533; StreakChip.jsx:60 | `.dd-stk-slot`, `.dd-stk`, `.dd-stk-w`, `.dd-stk-n` (the word `.dd-stk-w` is hidden at 320) | all finish captures |
| Verdict and note, clean | Perfect with three lives: verdict `rc.t10All` ("All ten"), note `rc.t10Clean` ("Without a single miss") | Top10.jsx:495, 505 | `.rc-v`, `.rc-note` | `top10-perfect-just-won-<w>` |
| Verdict and note, a life spent | Perfect after one or two wrong picks: note `rc.t10Spare` ("With N lives to spare"); the wrong names are struck through under the ten | Top10.jsx:484 to 489, 505 | `.rc-tried span s`, `.rc-note` | `top10-perfect-spare-life-<w>` |
| Hints used | Perfect after hints: the note adds `top10.hintsOne` or `top10.hintsN` | Top10.jsx:506 | `.rc-note` | `top10-perfect-with-hints-<w>` |
| A near miss on the card | A pick that is 11th or 12th (free, no life): yellow place word beside it | Top10.jsx:487 | `.rc-tried span.is-close em` (`#FFD34D`) | not captured (needs a near key; same row as above) |
| Finish foot | Scrolled down: "More Top 10 lists" and "Back to Home" pills, the as-of line, "List looks wrong? Tell us" | Top10.jsx:691 to 709; ResultFoot.jsx:66 to 75 | `.rf-pill`, `.t10-about`, the ReportButton (inline styles) | `top10-perfect-foot-<w>` |
| Already played | The day's saved state is `status: "done"`; opening it again draws the same finish and sends `biq:daily-reviewed`, not `biq:daily-completed` | Top10.jsx:276 to 282 | as the finish; confetti runs again (Top10.jsx:525 has no "first time" check) | `top10-perfect-already-played-<w>` |
| Long names | A list whose names wrap (a 24-letter club name in the past day used) | resultCard.css:124 (`overflow-wrap:anywhere`), 136 (320 sizes) | `.rc-ten li b` | `top10-perfect-long-names-<w>` |
| 320 wide | Under 360: card padding 18/16, score 60px, name 13.5px, number 11.5px, title 14px | resultCard.css:69, 136 | as above | every `-320` capture |
| Large text | Root font size at 130 percent plus `zoom: 1.3` on html (harness stand-in) | a bigger root size alone changes nothing because every size is in px; under zoom nothing is cut | | `top10-perfect-large-text-<w>` |
| Spanish | `biq_lang=es`: chrome and verdict translate ("Los diez", "Diez de diez", "N.º 47"); the list title, the clue units and the as-of note stay English, because `top10Lists.json` has no Spanish fields (keys: id, kind, title, clueLabel, asOf, source, checked, slots, near) | Top10.jsx:477 to 481 print `list.title` and `s.clue` as stored | `.rc-q`, `.rc-ten li em`, `.t10-about` | `top10-perfect-es-<w>` |
| Archive list (from the library) | `?game=top10&list=<id>` or a library row: no number in the header, no XP, saved as `biq_top10_list_<id>` with `arc: 1`. Same DailyDone finish component with `isArchive` | Top10.jsx:181, 224 to 225, 513 | as the finish, no `.rc` tag line, no XP | `top10-perfect-archive-list-<w>` |
| Loading | The lists chunk has not arrived: header and ten skeleton cells | Top10.jsx:186 to 197 | `.t10-board.is-l`, `.t10-cell.is-open.is-skeleton`, `.t10-rank` | `top10-loading-<w>` |
| Load failed | The lists chunk fails: `top10.loadFail` | Top10.jsx:200 to 210 (inline styles) | `.back-btn`, inline `div` styles | `top10-load-failed-<w>` |
| No list yet | Before Top 10 No. 1, or past the schedule the build carries: `top10.soon` | Top10.jsx:200 to 210 | same inline block | `top10-not-yet-<w>` |
| Offline | The lists are in the bundle on the web, so offline after load is the same as online. The finish's only network use is `rpc/get_daily_distribution` (DailyDone.jsx:308), and layout "one" does not draw the crowd block at all (DailyDone.jsx:953, `card ? null`) | | | not captured separately |
| Signed out | The harness is a guest (`ballIQ_guestMode=true`): the XP card ends in "Keep it with a free account" (`.dd-xpc-go`). Signed in is out of reach here (no auth backend) | DailyDone.jsx:576 to 586 | `.dd-xpc.is-guest`, `.dd-xpc-go` | all finish captures (guest only) |
| Empty | Not applicable: a perfect finish always has ten rows | | | |
| Error during play | Not applicable to the finish | | | |

## 2. How to reach each state

All states run on the local production build with the shared harness (`lib/harness.mjs`): every request off localhost is answered (Supabase gets an empty answer, other hosts are aborted), the page clock is moved back `daysBack` days and pinned to 12:00 Europe/Oslo, and these keys are seeded before the app boots:

- `ballIQ_guestMode` = `true`
- `biq_onboarded` = `1`
- `biq_consent_analytics` = `denied`
- `biq_lang` = `es` (Spanish states only)

The way in is `/play?game=top10` (App.jsx:5447). With the clock moved back, the app's own "today" is the past day, so the finish is the daily finish with its number and XP, not an archive play.

Which past day: the module picks, at run time, the first past day from 4 back whose list is a player list (`PLAYER_DAY`, used by most states) and the first with a name of 20 letters or more (`LONG_DAY`). On 2 Dec 2026 these were 5 and 4 days back (No. 47 and No. 48). The names are read from `src/data/top10Lists.json` when the script runs and are never written to any file.

- **perfect-just-won**: open the game, tap the guess box, then for each of the ten: fill the box with the name and tap the suggestion row whose `.t10-opt-name` matches exactly. Wait 520 ms after each tap (the beat is 380 ms). The finish appears after the tenth.
- **perfect-already-played, perfect-foot, perfect-es, perfect-large-text**: seed the day's saved state and open the game. Key `biq_top10_<YYYY-MM-DD>` (the page's local date), value `{"id": <list id>, "status": "done", "score": 10, "picks": [{"k": <slot key>, "n": <slot name>} x10], "gaveUp": false, "hints": []}`, built from the list at run time. `perfect-foot` then scrolls to the bottom. `perfect-large-text` sets `html { font-size: 130%; zoom: 1.3 }` through the harness's `textScale` option.
- **perfect-spare-life**: as above with one extra pick inserted second: a key from another list of the same kind that is neither in this list nor a near miss. The grader counts it as a wrong pick, so the finish has two lives left.
- **perfect-with-hints**: as above with `"hints": [8, 9]`.
- **perfect-long-names**: as above on `LONG_DAY`.
- **perfect-archive-list**: a list id that is in `lists` but not in `log` (never a daily). Key `biq_top10_list_<id>` with `"arc": 1`; open `/play?game=top10&list=<id>`.
- **loading**: the request for `/assets/top10Lists-*.js` is held for 6 s; the capture is taken while the skeleton shows.
- **load-failed**: the same request is aborted. Workaround needed: `main.jsx:204 to 233` answers a failed chunk with one reload per ten minutes, and the reload lands on bare `/play` (the `?game=` was already stripped by App.jsx:5435), which a browser sends to the front door (main.jsx:299 to 300). So a web player whose lists chunk fails sees the website's home page, not this message. The script pre-spends the guard (`sessionStorage.biq_chunk_reload` = now) to show the screen's own text. An installed app (no front door) or a second failure inside ten minutes reaches the text for real.
- **not-yet**: the clock is moved back to before Top 10 No. 1 (anchor day 20738 in `src/data/top10Meta.js`, 12 Oct 2026).

## 3. Capture script

`lib/batch-2/top10.mjs`, run through `capture-batch-2.mjs` (`BIQ_ONLY=top10` for this screen alone). 12 states, both widths. Measurements written to `out/batch-2/measurements-batch-2.json`.

What this run measured (WebKit on Linux; the Mac run should confirm):

- **Fonts:** Inter only on every capture; Inter loaded from `/fonts/` in every run. The one off-host request was `fonts.googleapis.com` (the Anton stylesheet in `index.html:82 to 90`), aborted, and nothing on these screens uses Anton.
- **Font sizes in use on the finish at 393:** 72, 27, 20, 17, 16, 15, 14.5, 14, 13.5, 13, 12.5, 12, 11.88. At 320: 60, 23, 20, 18, 16, 14, 13.5, 13, 12.5, 12, 11.5.
- **Small taps:** the two `.rf-pill` buttons measure 159x40 and 138x40. Each carries an invisible `::after` that adds 2 above and 2 below (`dailyDone.css:243`), so the hit area is 44 tall; the box itself is 40. Nothing else on the finish was under 44 (back tile 44x44, Share 317x50, Today rows 333x60, the save row 325x49, the Report link 192x44).
- **Cut-off text:** none on the 393 finish. At 320 the harness flags `.dd-stk-w` (the streak chip's word) as 1x1: it is hidden on purpose at that width; only the number shows.
- **Off the right edge:** nothing.
- **Page height:** the finish is 1407 tall at 393 and 1450 at 320 (1440 and 1483 with a struck name), so the Share button sits at y 634 to 684 at 393 (in the first view of 852) and below the fold at 320 (568 tall). The Today list starts at y 774 at 393, so the first view at that width ends on its first row.
- **Large text:** the 130 percent root size alone changed nothing (identical page height and positions), because every size here is in px. With the harness's zoom stand-in (rerun 2 Dec 2026) nothing is cut and nothing runs off the right edge at either width; the page grows to 1957 tall at 393 and 2111 at 320.
- **Network:** `POST rpc/get_daily_distribution` was answered with `null`; nothing on layout "one" uses it.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:

- critique-rubric.md:47: "**Single focus**: Can the user complete their primary task without distraction from competing elements?"
- critique-rubric.md:98: "one primary element, 2–3 secondary, everything else muted."
- critique-rubric.md:402: "Meaning conveyed by color alone (red = error, green = success)"
- critique-rubric.md:452: "Are touch targets at least 44×44pt?"
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- colorize.md: "Operate + Read: color primarily encodes action, selection, status, wayfinding, and reading hierarchy. Rarity gives an accent force."
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "**Motion:** one authored moment, not scattered effects"
- quieter.md: "**Remove decorative animations**: Keep functional motion, remove flourishes"
- layout.md: "Long text, empty states, localization, zoom, and dynamic content do not break the structure."
- typeset.md: "Is there a deliberate role scale, or a collection of arbitrary values?"
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."

House rules in the code and DESIGN.md:

- One loud thing: "His rules that bind here: one loud thing a screen, and it is the card (nothing lime and large under it); filled, never outlined; no frame inside a frame." (`src/components/DailyDone.jsx:508 to 510`)
- One accent: "Green means \"press this to play\" or \"you got it right\"." (`DESIGN.md:206`)
- Text floor: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text." (`DESIGN.md:208`)
- Type set: "type at 11 / 13.5 / 16 / 24 and nothing between" (`src/screens/signedProfile.css:16`, written for the Profile; the brief's set adds 20). DESIGN.md's ramp is 46/22/20/18/16/15/13.5/12.5/12 (`DESIGN.md:21 to 82`).
- Inter only for what a person reads; JetBrains Mono only for in-game counters (`DESIGN.md:213`).
- Tokens: `src/design/tokens.css:5` (`--bg #0B0C10`, `--card #13151C`, `--card2 #1B1E27`, `--grn #58CC02`, `--grn-ink #06230C`, `--amber #FFC107`, `--wrong #FF4747`, `--tx #F0F1F5`, `--tx3 #9BA0B8`, `--tx4 #8A8E99`). Mode accents (Top 10 `#FF9B7A`) live in `src/lib/accents.js:33 to 40`.
- Taps 44 or more: `.rf-pill` comment, "44 to the thumb: .rf-pill (dailyDone.css) lays an invisible box over it." (`src/components/ResultFoot.jsx:36`)
- The card's own rule: the score "is the one loud thing on this card" (`src/components/resultCard.css:38`).

## 5. What is already wrong from the code alone

Facts only. Contrast figures are computed from the hexes and alphas in the CSS, over both pitch stripes (`#092B1B`, `#0B3421`).

1. **Ten solid green fills on the finish.** Every rank chip on the card is solid `#58CC02` with `#06230C` ink (`resultCard.css:123`). The house rule keeps solid bright green for the one main button (`DESIGN.md:206`); here Share (`.rc-act`) is a white 14 percent fill and the ten chips are the solid green.
2. **Colours outside the tokens on the card.** `#092B1B` and `#0B3421` (the pitch, `resultCard.css:7`), `#FFD34D` (near-miss place word and note emphasis, `resultCard.css:55`, `133`), white at alphas 0.5 to 0.86 (`resultCard.css:15`, `120`, `125`, `131`) rather than `--tx` tokens. In the panel, `.dd-xpc-to` is `#9AA0B4` (`dailyDone.css:287`), one step off `--tx3 #9BA0B8`.
3. **Sizes outside the set (11/13.5/16/20/24) and outside DESIGN.md's ramp.** `72px` and `60px` (score, `resultCard.css:14`, `69`), `27px` and `23px` (out-of, `resultCard.css:15`, `69`), `14.5px` (names, `resultCard.css:124`), `12.5px` (clue numbers, `resultCard.css:125`; tried names, `131`), `12px` (rank chips, `resultCard.css:123`; as-of line, `top10.css:293`), `11.5px` at 320 (clue numbers, `resultCard.css:136`), `14px` at 320 (title, `resultCard.css:136`), `17px` (XP, `dailyDone.css:286`), `14px` (XP target, `dailyDone.css:287`; pills, `ResultFoot.jsx:40 to 43`), `13px` (note, `resultCard.css:79`; Today hooks, `dailyDone.css:204`; countdown, `dailyDone.css:191`), `11.88px` (the Footle mini tile in the Today list, measured). The ramp has 12.5 and 13.5 but not 14.5, 14, 13, 17 or 11.5.
4. **Text under 12px.** The clue numbers drop to 11.5px at 320 (`resultCard.css:136`) and the Footle tile letter is 11.88px (measured). `DESIGN.md:208` says nothing under 12px is user-facing.
5. **Confetti on every open of a perfect finish.** `Top10.jsx:525` renders `<Confetti />` whenever `g.perfect`, with no check that the finish is new. The already-played capture shows it again. (It does respect Reduce Motion: `Confetti.jsx:6 to 8`.)
6. **The Spanish finish is half English.** The list title, each clue's unit ("goals", "seasons") and the as-of note come from `top10Lists.json` untranslated (`Top10.jsx:477 to 481`, `697`).
7. **Large text does nothing.** Every size on the finish is in px (resultCard.css, dailyDone.css, top10.css, ResultFoot.jsx inline styles), so browser text scaling and the 130 percent root size leave it unchanged (measured: identical layout). Under the zoom stand-in it holds without cuts.
8. **The two pills are 40 tall.** `ResultFoot.jsx:40` sets `height: 40`; the hit area reaches 44 only through `.rf-pill::after` (`dailyDone.css:243`).
9. **Load and "soon" states use a different header.** `Top10.jsx:200 to 210` draws `.back-btn` and inline-styled text (`marginTop 60`, `fontSize 20`, `fontSize 14`) instead of `GameHeader`: the back tile sits at x 40, y 24 there and at x 16, y 8 on every other Top 10 state (measured). `14px` is outside the set.
10. **A failed lists chunk on the web lands on the front door.** See section 2, `load-failed` (`main.jsx:204 to 233`, `299 to 300`; App.jsx:5435).
11. **A near miss on the card would be 3.7:1.** Not on a perfect card, but the same component: a missed row's number is white at 0.4 on a 0.26 black row (`resultCard.css:126`, `129`): 3.76:1 and 3.68:1. Everything on the perfect card passes: names 10.5:1 and up, numbers 7.3:1, struck names 6.6:1, the out-of figure 4.6:1 (large text), the note 7.8:1.
