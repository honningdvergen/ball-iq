# Batch 2: Draft finish (groundwork for an Impeccable review)

Source files:
- `src/screens/Draft.jsx` (the `Season` component at lines 418 to 521; the pitch, `Pitch`, at 382 to 409; the header, `Head`, at 349 to 363; the load states at 138 to 148)
- `src/screens/draft.css` (every `.dr-*` rule; the finish at 177 to 222)
- `src/components/GameHeader.jsx` and `src/app.css:4104` onward (`.gh-*`)
- `src/lib/draftModel.js` (the season, par, short names, numbering), `src/lib/accents.js:40` (the Draft colour `#FF8FB8`)

Capture status: tested in WebKit (Playwright 1.64.1, WebKit 2370) on Linux here on 2 Dec 2026, against a `vite build` of HEAD made with a dummy Supabase key. 26 ok, 0 skipped (13 states at 393x852 and 320x568). One state needs a workaround (`load-failed`, section 2). One state is not captured: the 90-point finish with confetti, because the points depend on the picks and the script picks by a fixed rule (section 1). The Mac run should confirm every number below.

Draft is not one of the four dailies (Draft.jsx:18 to 23): it sends `biq:draft-completed`, not `biq:daily-completed`, so its finish has no Today list, no XP card and no streak chip. It does not use DailyDone or ResultCard.

## 1. States the player can see

| State | Trigger | Where in code | Classes that draw it | Capture name |
|---|---|---|---|---|
| Season ticking | The eleventh man is taken (`done`, Draft.jsx:179); the season plays one match every 85 ms after a 500 ms wait (`TICK_MS`, Draft.jsx:49; effect at 208 to 212) | Draft.jsx:451 to 466 | `.dr-season`, `.dr-record`, `.dr-record-n` (with `i` dashes), `.dr-record-l`, `.dr-ticker` (button, 38 `i`, `.is-w`/`.is-d`/`.is-l`), `.dr-tick-note`; the finished pitch `.dr.is-done .dr-pitch`, `.dr-pitch-row`, `.dr-slot.is-on b/i` | `draft-season-ticking-<w>` |
| Skip the season | Tap the ticker: all 38 at once (`onSkip`, Draft.jsx:456) | Draft.jsx:337 | `.dr-ticker` | used inside `finish-already-played` |
| Season played, top | `shown >= 38` (`played`, Draft.jsx:217): points, goals line, par, verdict, why, Share | Draft.jsx:469 to 491 | `.dr-final`, `.dr-points` (`small`), `.dr-goals`, `.dr-par`, `.dr-verdict`, `.dr-why`, `.dr-cta.dr-share` | `draft-finish-top-<w>` |
| Header on the finish | `sub` is `dr.today` ("Today's board") or `dr.practice`; the Re-spin tile goes, (i) stays | Draft.jsx:264 to 274 | `.gh`, `.gh-tile`, `.gh-name`, `.gh-sub .gh-p`, `.dr-tiles`, `.dr-info-btn` | every finish capture |
| The list of eleven | Under Share: position, name, short season and club with the club's place, games and goals | Draft.jsx:493 to 510 | `.dr-xi-h`, `.dr-xi`, `.dr-xi-row`, `.dr-xi-pos`, `.dr-xi-who b/i`, `.dr-xi-num span/small` | `draft-finish-eleven-<w>` |
| Finish foot | "Play another board (practice)", "Back to Home", the source and licence line | Draft.jsx:513 to 518 | `.dr-quiet`, `.dr-source`, `.dr-source a` | `draft-finish-foot-<w>` |
| Info panel open | The (i) tile, on the finish too | Draft.jsx:367 to 377 | `.dr-info`, `.dr-info-close` | not captured (not a finish state; reachable by one tap) |
| 90 points or more | `played && result.se.pts >= 90` adds confetti | Draft.jsx:263 | `Confetti` canvas | not captured (depends on the picks; see section 2) |
| Hard mode | The opening card's "hard" box ticked: no numbers while picking; the finish adds `dr.hardNote` | Draft.jsx:244 to 247, 511 | `.dr-source.dr-hard-note` | `draft-finish-hard-<w>` |
| Practice board | "Play another board" after a finish: another day's board, unsaved, no number; par line `dr.parPractice` | Draft.jsx:136, 152, 474, 513 | as the finish; header sub `dr.practice` | `draft-finish-practice-<w>` |
| Already played | The day's board saved with `seen: true`: reopening shows all 38 at once (Draft.jsx:207) | Draft.jsx:162, 207 | as the finish, no tick animation | `draft-finish-already-played-<w>` |
| Long names | Picks with the longest names the board offers | draft.css:102 (pitch: one line, ellipsis), 203 to 219 (list: two balanced lines, never cut) | `.dr-slot.is-on b`, `.dr-xi-who b` | `draft-finish-long-names-<w>` |
| 320 wide | The finished pitch shares each row (draft.css:112 to 114); rows of four chips are 64 wide at 320 | draft.css:95 to 114 | `.dr-slot` | every `-320` capture |
| Large text | Root font size at 130 percent plus `zoom: 1.3` on html (harness stand-in) | a bigger root size alone changes nothing because every size is in px; under zoom the record wraps to two lines and pitch names cut | | `draft-finish-large-text-<w>` |
| Spanish | `biq_lang=es`: "Tablero de hoy", "ganados · empatados · perdidos", "Tu once", positions DEL/MED/DEF/POR (es.js:1289 to 1292), "Compartir la temporada" | i18n `dr.*` keys | as above | `draft-finish-es-<w>`, `draft-finish-eleven-es-<w>` |
| Loading | The squads chunk not yet in: "Loading the squads…" | Draft.jsx:138 to 148 (inline styles) | `.screen.dr[aria-busy="true"]`, `.back-btn` | `draft-loading-<w>` |
| Load failed | The squads chunk fails: `dr.loadFail` | Draft.jsx:138 to 148 | same | `draft-load-failed-<w>` |
| Offline | The squads are in the bundle and the finish makes no request at all (network log empty apart from the aborted Anton stylesheet), so offline after load is the same as online | | | not captured separately |
| Signed out | No difference: Draft never asks who the player is | | | every capture is a guest |
| Empty, error during play | Not applicable to the finish | | | |

## 2. How to reach each state

All states use the shared harness (`lib/harness.mjs`): the local production build, every request off localhost answered or aborted, the clock moved back 4 days and pinned to 12:00 Europe/Oslo, and these seeds:

- `ballIQ_guestMode` = `true`
- `biq_onboarded` = `1`
- `biq_consent_analytics` = `denied`
- `biq_lang` = `es` (Spanish states only)

The way in is `/play?game=draft` (App.jsx:5449). With the clock moved back, the app's "today" is the past day, so the header says "Today's board" and the number is that day's (No. 44 on 2 Dec 2026). The board is saved by the game itself under `biq_draft_<day index>` (Draft.jsx:100 to 102); boards older than 7 days are cleared (`KEEP_DAYS`, Draft.jsx:50), so a seeded board would have to be recent. The script plays rather than seeds.

The play loop (`playEleven` in `lib/batch-2/draft.mjs`): tap `.dr-intro .dr-cta` (Spin), then eleven times: wait for `.dr-line.dr-in .dr-row:not([disabled])` (the spin has landed), mark the chosen row, tap it, tap `.dr-take .dr-cta`. The rule is "the first man who can be taken", or "the longest name" for the long-names state. No name is written in the script.

- **season-ticking**: full motion; the capture is taken about 1.2 s after the last pick, so roughly the first dozen matches are drawn. The exact match differs from run to run.
- **finish-top, finish-eleven, finish-foot, finish-long-names, finish-hard, finish-practice, finish-es, finish-eleven-es, finish-large-text**: `reducedMotion: 'reduce'`, which the app honours by showing all 38 at once (`isCalm`, Draft.jsx:51 and 207). That keeps the capture steady. It also turns off confetti (`Confetti.jsx:6 to 8`). The eleven and foot states scroll to `.dr-xi-h` or the bottom.
- **finish-hard**: ticks `.dr-hard input` on the opening card first.
- **finish-practice**: after a finish, taps the first `.dr-quiet` ("Play another board (practice)") and plays the practice board through.
- **finish-already-played**: full motion; after the last pick taps the ticker to skip, then opens `/play?game=draft` again.
- **loading**: the request for `/assets/draftSquads-*.js` is held 6 s.
- **load-failed**: the same request is aborted. As with Top 10, `main.jsx:204 to 233` would answer the failed chunk with a reload to bare `/play`, which a browser sends to the front door (`main.jsx:299 to 300`). The script pre-spends that guard (`sessionStorage.biq_chunk_reload` = now) so the screen's own text shows.
- **90 points (not captured)**: would need a pick rule that reaches 90 on a given board. Par for the board is the regulars-only score (`parPoints`, draftModel.js:458); on No. 44 par was 73, so even par does not reach 90.

## 3. Capture script

`lib/batch-2/draft.mjs`, run through `capture-batch-2.mjs` (`BIQ_ONLY=draft`). 13 states, both widths.

What this run measured (WebKit on Linux; the Mac run should confirm):

- **Fonts:** Inter everywhere, except the four position labels' column in the list of eleven, which is JetBrains Mono (`.dr-xi-pos`, draft.css:216). Inter loaded in every run.
- **Font sizes in use:** 52 (record), 30 (points), 20 (header name), 16 (verdict, Share, points' "points"), 14 (names in the list, quiet buttons), 13.5 (header line, why), 13 (goals line, list numbers), 12.5 (record label, par, list heading), 12 (tick note), 11.5 (pitch surnames, list season line, source line), 11 (pitch seasons, position labels, "played"/"goals").
- **Small taps:** the "CC BY-SA 4.0" link in the source line, 76x14 (Draft.jsx:516). Nothing else on the finish is under 44: back and (i) tiles 44x44, the ticker button full width and 44 tall (draft.css:183), Share 52 tall (draft.css:60), quiet buttons 46 tall (draft.css:67).
- **Cut-off text:** the harness reported only the screen-reader copies of each season line (`.sr-only`, 1x1 on purpose): ignore those. It did **not** catch a real cut on the pitch: at 320 the surname "Andersen" shows as "Anders…" in a four-chip row (seen in `draft-finish-top-320`, `draft-season-ticking-320`, `draft-finish-es-320`). Measured by hand: the text needs 56.03 px and the box has 55.50 (`.dr-slot b`, ellipsis, draft.css:102). WebKit reports `scrollWidth` equal to `clientWidth` for this half-pixel overflow, so the harness's scrollWidth test misses it. Which name is cut depends on the board.
- **Off the right edge:** nothing.
- **Page height:** about 1690 at 393 and 1720 at 320 (1860 with long names at 320). At 393 the Share button sits at y 590 to 642, inside the first view of 852; at 320 (568 tall) it is below the fold, and the first view is the pitch, the record, the ticker and the start of the points block.
- **Large text:** a 130 percent root font size alone changed nothing (identical page heights), because every size is in px. With the harness's zoom stand-in (rerun 2 Dec 2026): at 393, "Andersen" and "Bednarek" are cut on the pitch; at 320, "McArthur" is cut too, and the season record wraps to two lines ("17-9-" then "12"). Small-tap counts are not meaningful under zoom, because zoom scales the boxes up.
- **Network:** no request from the Draft finish at all.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:

- critique-rubric.md:50: "**Visual hierarchy**: Is it immediately clear what's most important on the screen?"
- critique-rubric.md:98: "one primary element, 2–3 secondary, everything else muted."
- critique-rubric.md:402: "Meaning conveyed by color alone (red = error, green = success)"
- critique-rubric.md:448: "Are primary actions in the thumb zone (bottom half of screen)?"
- critique-rubric.md:452: "Are touch targets at least 44×44pt?"
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position."
- colorize.md: "Let the strongest color own a deliberate region or role instead of scattering tiny accents."
- craft-floor.md: "Monospace as a costume for \"technical\" rather than for code, data, or measurement."
- craft-floor.md: "**Type:** ... obvious scale and weight steps. Run the real copy at every breakpoint and fix what overflows."
- quieter.md: "**Hierarchy through subtlety**: Use weight, size, and space instead of color and boldness"
- layout.md: "The squint test still reveals the primary, secondary, and major groups in order."
- typeset.md: "Is there a deliberate role scale, or a collection of arbitrary values?"
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."

House rules in the code and DESIGN.md:

- Names: "Names are never cut. A long one takes two balanced lines." (`src/screens/draft.css:207`, written for the list of eleven).
- One loud thing a screen (`src/components/DailyDone.jsx:508`; `src/screens/onlineHub.css:9`).
- Green only for Play and a right answer (`DESIGN.md:206`); a mode's colour comes from `MODE_ACCENT` (`src/lib/accents.js:33 to 40`, Draft `#FF8FB8`).
- "JetBrains Mono, 700, only for numbers a player watches change inside a game ... Never in chrome, breadcrumbs, eyebrows or stat strips." (`DESIGN.md:213`)
- "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text." (`DESIGN.md:208`)
- Type set: "type at 11 / 13.5 / 16 / 24 and nothing between" (`src/screens/signedProfile.css:16`; the brief's set adds 20). DESIGN.md's ramp: 46/22/20/18/16/15/13.5/12.5/12 (`DESIGN.md:21 to 82`).
- "Tabular numerals wherever numbers align" (`DESIGN.md:230`): the finish follows it (draft.css:179, 192, 194, 195, 221).
- Tokens: `src/design/tokens.css:5`.

## 5. What is already wrong from the code alone

Facts only. Contrast is computed from the hexes in the CSS.

1. **A name is cut on the finished pitch at 320.** `.dr-slot b, .dr-slot i { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }` (draft.css:102) with rows of four chips 64 wide at 320 (draft.css:95, 112 to 114). Measured: "Andersen" needs 56.03 px, has 55.50, and draws as "Anders…". The list below says names are never cut (draft.css:207); the pitch does not follow it.
2. **Monospace outside a counter.** The position labels in the list of eleven are `font: 700 11px/1 'JetBrains Mono'` (draft.css:216). They are labels, not numbers that change (`DESIGN.md:213`).
3. **Text under 12px.** Pitch surnames 11.5px and seasons 11px (draft.css:104, 105), position labels 11px (216), the list's season line 11.5px (219), "played"/"goals" 11px (222), the source and licence line 11.5px (71). `DESIGN.md:208` sets 12px as the floor.
4. **Sizes outside the set (11/13.5/16/20/24).** 52px (draft.css:179), 30px (192), 14px (68, 218), 13px (194, 221), 12.5px (181, 195, 200), 12px (190), 11.5px (71, 104, 219). Of these, DESIGN.md's ramp has only 12.5 and 12.
5. **Colours outside the tokens.** Share ink `#2A0B18` (draft.css:61), the draw square `#8A8F9C` (draft.css:188; `--tx4` is `#8A8E99`), the pitch turf `rgba(46, 125, 50, ...)` (draft.css:88) and border `rgba(88, 204, 2, 0.16)` (draft.css:84), the slot fill `rgba(8, 12, 10, 0.35)` (draft.css:98). The fallbacks `#58CC02` and `#FF4747` at draft.css:187 and 189 match tokens.
6. **The season is told in colour.** The 38 squares are green, grey or red with no mark of their own (draft.css:186 to 189). Green `#58CC02` against red `#FF4747` is 1.61:1. The record above ("17–9–12") gives the totals in text; the order of results is colour only.
7. **Several loud things at once.** On the first view of the finish: the record at 52px/900 (draft.css:179), 38 coloured squares, the points at 30px/900 in the Draft pink (draft.css:192), and a full-width solid pink Share 52 tall (draft.css:59 to 62). Facts for the "one loud thing" ruling; no verdict here.
8. **Large text does not reach this screen.** Every size is in px, so a 130 percent root size left the layout identical (measured). Under the zoom stand-in the record wraps and three pitch names are cut at 320; confirm with iOS Larger Text on a phone.
9. **The licence link is 76x14.** `<a>` inside `.dr-source` (Draft.jsx:516), no padding or hit area.
10. **Load states use a different header.** Draft.jsx:138 to 148 draws `.back-btn` and inline styles (`marginTop 60`, `fontSize 20`, `fontSize 14`) instead of `GameHeader`: the back tile is at x 40, y 24 there and x 16, y 8 on the game (seen in `draft-load-failed-320`). `14px` is outside the set.
11. **A failed squads chunk on the web lands on the front door.** See section 2, `load-failed` (`main.jsx:204 to 233`, `299 to 300`; the `?game=` is stripped at App.jsx:5435).
12. **Contrast passes everywhere else on the finish:** `--t3 #8A8E99` on `--bg` 5.97:1 and on `--s1` 5.57:1 (season lines, par, source), Share ink on pink 8.51:1, pink points on the page 9.19:1.
