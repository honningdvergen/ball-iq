# Batch 6: Stadiums, "Name the Stadium" (groundwork for an Impeccable review)

Source: `src/screens/StadiumGame.jsx` (the league picker, lines 106 to 158; the board, lines 314 to 513). Every style on this screen is inline; there is no stylesheet of its own. The data is `src/data/stadiums.js` (`STADIUM_LEAGUES`: Premier League 20 clubs, LaLiga 20, Serie A 20, Bundesliga 18, Ligue 1 18, season 2026-27). The copy is the `sg.*` keys in `src/i18n/en.js:1898-1926`.
States script: `lib/batch-6/stadiums.mjs` (screen name `stadiums`), run by `capture-batch-6.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 36 ok, 0 skipped (18 states). Every picture was opened and checked.

Spoiler rule: Stadiums is not a daily. The set changes once a season (StadiumGame.jsx:21), so there is no day to protect and the clock is not moved. Still, no stadium name is written in the script: the two it types are read at run time from `src/data/stadiums.js`, and the seeds name clubs only.

## 1. States the player can see

The screen sits under the website's header in a browser tab, or under no header in the installed app. Opened by `/play?game=stadiums`, it lands on the league picker.

| State | Trigger | File:line | What draws it | Capture name |
|---|---|---|---|---|
| League picker | open the game | StadiumGame.jsx:106-158 | title "Name the Stadium" (20/900, line 112), sub "Pick a league, name every ground" (12.5, line 113), one button per league with a gradient tint and border in the league's colour (131-136), a 44x44 badge (13/900, 140-142), name (15.5/800, 146), season (12, 147), count `numeric-mono` (13.5/700, 149-150) | `stadiums-picker-<w>` |
| Picker with progress | a saved run per league | StadiumGame.jsx:118-121, 149-150 | the count reads "7/20"; a finished league reads "20/20" in green after a text tick mark (U+2713) (`done`, line 120); a given-up league reads "20/20" in grey | `stadiums-picker-progress-<w>` |
| Board, nothing named | open a league | StadiumGame.jsx:314-429 | header (20/900, 319; league and season 12.5, 320; counter 16 `numeric-mono` with `aria-live`, 322-323), text input (16/600, radius 13, 334-343), "Hide the clubs" toggle with a Lightbulb icon (13/700, 348-352), "Start over" (12.5, 370-380), "No hints yet" (12, 382), then every club as a row (clubs shown by default, `showClubs = !clubsHidden`, line 190) | `stadiums-board-start-<w>` |
| Right | the input matches a ground on the keystroke that completes it | StadiumGame.jsx:255-266 | the row turns green and flashes for 900 ms (263); haptic and sound; the input clears; the counter moves | `stadiums-right-<w>` |
| Wrong | Enter with text that matches nothing | StadiumGame.jsx:268-273, 342 | the input moves 4 px left for 420 ms (`shake`), with a haptic and a sound. No text, no colour change, no announcement | `stadiums-wrong-<w>` (looks the same as the board with text typed) |
| Letter hints spent | "Hint" on a row reveals one more letter | StadiumGame.jsx:276-279, 472-490 | per-row "Hint" button (padding 6px 10px, 12px, Lightbulb 11, 484-488); the counter under the input reads "3 hints" (382) | `stadiums-hints-reset-confirm-<w>` |
| Start over, asked once | first tap on "Start over" | StadiumGame.jsx:370-380 | the label turns to "Tap again to clear" in red `#ef4444` on a red wash (375-377) | `stadiums-hints-reset-confirm-<w>` |
| Hard mode, nothing named | "Hide the clubs" | StadiumGame.jsx:419-429 | a dashed card: "20 grounds to name" (14.5/800, 423) and "Type any Premier League ground, they land here as you get them. Stuck? Show the clubs." (13, 426-427); no rows | `stadiums-hard-empty-<w>` |
| Hard mode, some named | clubs hidden, three named | StadiumGame.jsx:432 | only the named rows show (`rows.filter`) | `stadiums-hard-some-<w>` |
| A row | each club | StadiumGame.jsx:433-491 | min height 44 (453), club chip 28x28 at 10.5/800 (459-465), club name `flex: 0 0 34%`, 13.5/700 with an ellipsis (467), ground 14/800 with an ellipsis (470) | every board state |
| "Show me the answers" | at least one ground named | StadiumGame.jsx:507-512 | a centred link, 13px, `--t3`, underlined, under the last row | no picture of its own: it sits below the fold under twenty rows |
| Given up | "Show me the answers" | StadiumGame.jsx:280-284, 386-407 | a grey card: "The full list, for next time" (19/900, 390-391) and "It stays on the board below…" (13.5, 393-395); "Run it again" only (no Share); every row filled in, all on `--s2` with the club's colour as the border, the ones you named and the ones revealed alike; the counter reads 20/20 in green | `stadiums-given-up-<w>` |
| Finished, no hints | every ground named, no letter spent | StadiumGame.jsx:386-407 | confetti (389), "Clean sweep, no hints!" after the stadium emoji (U+1F3DF) (19/900), "All 20 Premier League grounds." (13.5), solid green "Share result" pill with a green glow (400), "Run it again" (404) | `stadiums-finish-clean-<w>` |
| Finished with hints | every ground named, letters spent | same | "Every ground named!" after the stadium emoji and "All 20 … grounds · 3 hints." | `stadiums-finish-hints-<w>` |
| Finished, the foot | scrolled to the end | same | the last rows | `stadiums-finish-foot-<w>` |
| Loading | the screen's chunk not yet arrived | App.jsx:8586 (`React.Suspense` with `ScreenLoading`) | the shared spinner and "Loading Stadiums" | `stadiums-loading-<w>` |
| Error | the screen throws | App.jsx:8586 (`TabErrorBoundary name="stadiums"`) | not captured: no reliable way to throw without changing the app |

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| 320 wide | the club column is 89 px wide; long club and ground names end in an ellipsis | every `-320` picture |
| Long names | the Bundesliga holds the longest club name, "Eintracht Frankfurt" (Premier League: "Nottingham Forest") | `stadiums-long-names-<w>` |
| Spanish | the copy is translated; club and ground names stay as they are | `stadiums-picker-es-<w>`, `stadiums-board-es-<w>` |
| Large text | zoom stand-in (harness `textScale` 1.3) | `stadiums-board-large-text-<w>` |
| Installed app | no website header above the board | `stadiums-board-installed-<w>` |
| Empty | the hard-mode card | `stadiums-hard-empty-<w>` |
| Offline | the game reads only `src/data/stadiums.js` and localStorage once loaded, so it plays the same offline | not captured separately |
| Signed out | the default (guest); progress is on the phone only | every state |
| Already played | a finished league opens on its finish card | `stadiums-finish-clean-<w>` |

## 2. How to reach each state

Common setup: guest seeds from the harness, clock not moved, open `/play?game=stadiums` and wait for the league buttons. A league opens with a click on its button.

Progress is saved per league in localStorage:

- `biq_stadiums_v1_<leagueId>`: `{ "solved": [club names], "clubsHidden": false, "letters": { "<club>": 2 }, "gaveUp": false }`
- league ids: `premier-league`, `la-liga`, `serie-a`, `bundesliga`, `ligue-1`.

Recipes:

- **Picker with progress:** seven Premier League clubs solved; every LaLiga club solved; every Serie A club solved with `gaveUp: true`.
- **Right:** open the Premier League and type the ground of the third club (sorted by name), read from the data. Shot 120 ms after the last key, inside the 900 ms flash.
- **Wrong:** type a made-up ground and press Enter. Shot 60 ms later, inside the 420 ms shake.
- **Hints and Start over:** five clubs solved, `letters` on two clubs (2 and 4), then one tap on "Start over".
- **Hard mode:** `clubsHidden: true` with no club solved, or three.
- **Given up:** type the first ground, wait 950 ms, then "Show me the answers"; scroll back to the top.
- **Finished:** every club solved, `letters` empty (clean) or one club with 3 (hints). Reduced motion keeps the confetti still.
- **Installed:** `matchMedia('(display-mode: standalone)')` and `navigator.standalone` faked true before load.
- **Loading:** the `StadiumGame-*.js` chunk is held and never answered.

## 3. Capture script and what it measured

`lib/batch-6/stadiums.mjs` holds 18 states. Run: `BIQ_ONLY=stadiums node docs/impeccable-groundwork/capture-batch-6.mjs`. Measured in WebKit on Linux on 2 December 2026; the Mac run should confirm:

- **Fonts:** every visible text is Inter in every state.
- **Text sizes used:** 10.5, 12, 12.5, 13, 13.5, 14, 14.5, 15.5, 16, 19 and 20. Eleven sizes.
- **Cut-off text, at 100%:**
  - Club names at 320 (column 89 px): Bournemouth (90 of 89), Ipswich Town (90.5), Coventry City (91.3), Bayern Munich (99). The first three miss by a pixel or two.
  - Eintracht Frankfurt: 124 wide in a 114 column at 393, and in 89 at 320. Nottingham Forest: 122 in 114 at 393.
  - Ground names, once shown: Gtech Community Stadium (186 in 173 at 393, in 125 at 320), Tottenham Hotspur Stadium (194 in 173, in 125), Coventry Building Society Arena (225 in 173).
- **Cut-off text, large text stand-in:** Bournemouth, Coventry City, Crystal Palace and Aston Villa at both widths.
- **Spill and off the right edge:** none.
- **Small taps (under 44 in one direction):**
  - each row's "Hint": 62x29 (80x37 under the stand-in)
  - "Hide the clubs" 140x36, "Show the clubs" 146x36
  - "Start over" 86x35, "Tap again to clear" 134x35
  - "Show me the answers" 155x32
  - "Share result" 128x43, "Run it again" 118x43
- **Height:** the picker is 900 tall at 393 and 616 at 320, so at 393 the last league sits just under the fold.
- **The installed app:** the board starts at the top with no website header.

## 4. Impeccable rules that bear on it

- critique-rubric.md: "Keep users informed about what's happening through timely, appropriate feedback." A miss is a 420 ms shake and a sound (section 5).
- critique-rubric.md: "Meaning conveyed by color alone (red = error, green = success)". A named ground is a green row; after giving up every row is grey.
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system." The finish titles open with the stadium emoji (U+1F3DF); the done count opens with a text tick mark (U+2713).
- layout.md: "Keep touch targets usable even when their visible marks are small."
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position."
- quieter.md: "Never gray on color: If you have gray text on a colored background, use a darker shade of that color instead".
- House rules:
  - DESIGN.md: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
  - DESIGN.md: surfaces are flat; no glow shadows.
  - DESIGN.md: green means "press this to play" or "you got it right".
  - signedProfile.css:16 (the kit): type at 11 / 13.5 / 16 / 20 / 24 and nothing between.
  - The house rule from the earlier batches: one loud thing per screen, taps of 44 or more, names never cut.

## 5. What is already wrong from the code alone

Facts only. Contrast is computed from the hex values.

1. **A given-up league reads as a full score.** Giving up sets `solved` to every club (StadiumGame.jsx:281). The picker then shows "20/20" (line 150: `{saved.gaveUp ? solvedN : solvedN}`, both branches the same), and the board's counter shows "20/20" too (line 323), in green, the colour of a full set (line 322). On the picker only the missing tick and the grey colour tell it apart; on the board nothing does. How many grounds the player really named is not kept anywhere on the phone (only the exit event at line 231 carries it).
2. **After giving up, the board does not show which grounds the player named.** Once `gaveUp` is set every row is `--s2` with its club's colour as the border (445-447), named or revealed alike.
3. **A miss gives no text and no visual mark beyond the shake** (272). Nothing is announced to a screen reader. With sound off and on the web (no haptics), a 4 px move for 420 ms is the only sign that Enter did anything.
4. **Names are cut at 100%:** the club column is a fixed 34% with an ellipsis (467) and the ground column ends in an ellipsis too (470). Measured cuts in section 3.
5. **Taps under 44:** "Hint" 29 tall (484-488), "Hide the clubs" 36 (349), "Start over" 35 (374), "Show me the answers" 32 (509), "Share result" and "Run it again" 43 (400, 404).
6. **The club chip is 10.5px** (462), under DESIGN.md's 12px floor and under the kit's 11.
7. **Eleven text sizes, most off the kit's scale:** 10.5, 12, 12.5, 13, 14, 14.5, 15.5 and 19 are not in 11 / 13.5 / 16 / 20 / 24.
8. **Weight 900 on three titles** (112, 319, 390) and on the league badge (142).
9. **Colours outside the tokens:**
   - `#ef4444` and `rgba(239,68,68,…)` for "Tap again to clear" (375-377). The token is `--wrong #FF4747`.
   - `#0a1a00` ink on the Share pill (400).
   - `rgba(88,204,2,…)` for the solved rows and the Share glow (400, 445), written out instead of the accent token.
10. **A green glow on "Share result":** `boxShadow: 0 8px 22px -8px rgba(88,204,2,0.55)` (400), against DESIGN.md's flat rule.
11. **The same Lightbulb icon means two things.** On "Hide the clubs" it is hard mode, and the code says so: "Hard mode, not a hint" (346-347, 350). On each row it is a letter hint (486).
12. **Copy:**
    - Em dashes in eight `sg.*` lines: `sg.pick`, `sg.shareGaveUp`, `sg.shareAll`, `sg.copied`, `sg.fullList`, `sg.clean`, `sg.staysBelow`, `sg.typeAny` (en.js:1899-1923).
    - The stadium emoji (U+1F3DF) in `sg.shareGaveUp`, `sg.shareAll`, `sg.clean` and `sg.every` (en.js:1900, 1901, 1916, 1917). Two of them are on screen, in the finish titles.
    - Title Case: "Name the Stadium" (en.js:1898).
    - `sg.shareGaveUp` ("I got {n}/{total}") is never shown: the Share button is hidden once given up (399). If it ever were, `n` would be the full count (point 1).
13. **Every style is inline.** Nothing here uses the kit's classes, so a change to the kit does not reach this screen.
14. **The picker's league rows use each league's colour as a gradient tint and border** (131-136), five colours on one screen next to the green ticks.
