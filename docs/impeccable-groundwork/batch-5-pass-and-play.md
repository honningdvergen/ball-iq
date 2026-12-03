# Batch 5: pass and play setup (groundwork for an Impeccable review)

Source files:
- `src/screens/LocalPlay.jsx`: `LocalSetup` (82 to 199), the modes (46 to 56), the hand-over (539 to 566).
- `src/screens/passPlayParts.jsx`: `PlayerDisc` (27), `PickerSheet` (43 to 100), `PlayerTable`.
- `src/screens/passPlay.css`.
- `src/components/TopicPickerSheet.jsx`: the topic sheet, shared with the quiz.
- `src/App.jsx`: the route `screen === "local-setup"` (8421 to 8423), opened by `startMode("local")` (5046).

States script: `lib/batch-5/multiplayer.mjs`, screen name `mp-pass`, run by `capture-batch-5.mjs`.

**Capture status.** Tested in WebKit (Playwright 1.64, Linux) on 2 December 2026, at 393x852 and 320x568: 18 ok, 0 skipped, 0 failed. Every picture was opened and checked.

**Not captured:** the game after the first hand-over. That means the question, the steal, the reveal, the Survival rounds, Top 10 in turns, the Mystery Player race and the end tables. They are one game further in and deserve their own batch. The hand-over screen is captured because it is the setup's one tap away.

## 1. States the player can see

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Setup, two players | Multiplayer tab, the "Pass and play" row (`OnlineHubTab.jsx:338 to 348`), or Home's row | LocalPlay.jsx:101 to 176 | `.pp`, `.pp-page`, `.pp-top`, `.pp-tile`, `.pp-tt`, `.pp-label`, `.pp-seg`, `.pp-card`, `.pp-row.is-name`, `.pp-disc`, `.pp-ch`, `.pp-row.is-tall`, `.pp-ic`, `.pp-rt`, `.pp-tick`, `.pp-row.on`, `.pp-spacer`, `.pp-bar`, `.pp-go` | `mp-pass-setup-<w>` |
| Setup, foot of the page | Scrolled to the bottom: the mode list ends under the sticky Start bar | 159 to 176; passPlay.css:65 to 68 | `.pp-bar` | `mp-pass-setup-foot-<w>` |
| Six players, long names | 6 chosen, three seats named up to the 16-character limit | 110 to 129; passPlayParts.jsx:59 (`maxLength={16}`) | `.pp-seg button.on`, `.pp-row.is-name b` | `mp-pass-six-long-names-<w>` |
| Name, colour and badge sheet | Tap a seat | LocalPlay.jsx:178 to 184; passPlayParts.jsx:43 to 100 | `.pp-sheet-wrap`, `.pp-scrim`, `.pp-sheet`, `.pp-grab`, `.pp-sh-top`, `.pp-sh-in`, `.pp-sws`, `.pp-sw`, `.pp-sw.on`, `.pp-sw.tk`, `.pp-bgs`, `.pp-bg`, `.pp-bg.on`, `.pp-bg.tk`, `.pp-sh-n`, `.pp-sh-done` | `mp-pass-name-sheet-<w>` |
| Topic sheet | Tap the topic row | 144 to 157; TopicPickerSheet.jsx:74 | the quiz's topic sheet | `mp-pass-topic-sheet-<w>` |
| Top 10 in turns chosen | Mode row "Top 10 in turns": the topic row becomes a still "A Top 10 list at random" row | 131 to 142 | `.pp-row.is-tall.is-still` | `mp-pass-mode-top10-<w>` |
| Mystery Player race chosen | As above, its line wraps (`.is-wrap`) | 136 to 139; passPlay.css:52 | `.pp-row.is-wrap` | not captured (same row as Top 10) |
| First hand-over | Tap "Start with N players" | 539 to 566 | `.pp-ho`, `.pp-eye`, `.pp-ho h2`, `.pp-ho p`, `PlayerTable` (`.pp-tbl`, `.pp-tr`, `.is-up`) | `mp-pass-handover-<w>` |
| Questions loading or failed | Before the first hand-over the bank is loaded; on failure, a message with Retry and Back to Home | 400 to 418 | inline styles, `.btn-3d`, `.btn-3d.ghost` | not captured (the bank is local and loads at once) |
| Spanish | `biq_lang=es` | | | `mp-pass-setup-es-<w>` |
| Large text | harness zoom 1.3 | | | `mp-pass-setup-large-text-<w>` |
| 320 wide | Smaller gaps in the sheet only (passPlay.css:182 to 189) | | | every `-320` picture |
| Signed out, offline, already played, empty | Not applicable: the setup needs no account, makes no server call, has no daily, and always has two seats | | | |

## 2. How to reach each state

- **Opening the setup.** Open `/play?tab=online` as a guest, with the clock 5 days back as everywhere in this groundwork. Tap `.online-hub .is-pass .mp-row-open`. Scope the click to `.online-hub`: Home's own pass-and-play row is also in the page.
- **Six players.** Tap the "6" in `.pp-seg`.
- **Naming a seat.** Tap `.pp-row.is-name` number *n*, fill `.pp-sh-in`, then tap `.pp-sh-done`.
- **Name sheet with taken colours.** Choose "4" first, then open seat 2: seats 1, 3 and 4 hold three colours and three badges, which show dimmed.
- **Topic sheet.** Tap the first `.pp-row.is-tall`.
- **Top 10 in turns.** Tap the mode row that reads "Top 10".
- **Hand-over.** Tap `.pp-go` and wait for `.pp-ho`.
- **No seeds or mocks needed.** The setup holds its own state and makes no network call.

## 3. Capture script

`lib/batch-5/multiplayer.mjs`, screen `mp-pass`, has 9 states: setup, setup-foot, six-long-names, name-sheet, topic-sheet, mode-top10, handover, setup-es and setup-large-text.

What the measurements showed in this run (WebKit on Linux; the Mac run should confirm):
- **Fonts.** Inter everywhere.
- **The Start bar runs past both edges.** The sticky Start bar (`.pp-bar`) is 401 wide at 393 and starts at x -4, so it runs 4 past each edge. Its `margin: auto -20px 0` (`passPlay.css:67`) assumes 20 of page padding, and the page has 16. It is a transparent-to-dark fade, so nothing visible is cut, but it is the one thing off the right edge in every picture.
- **Taps under 44:**
  - In the sheet at 320, the colour swatches are 40x40. Six to a row at `gap: 8px` (`passPlay.css:84 to 85`, 185).
  - The topic sheet's Leagues, Clubs and Tournaments tabs are 36 tall at both widths, in the shared `TopicPickerSheet`.
- **No text cut.** At six players with 15-character names, every name fits (16px, one line, `passPlay.css:47`).
- **The Start bar covers rows.** It stays over the bottom of the page. At 393 with two players it covers the last mode row, "Top 10 in turns", until scrolled. At 320 it covers the topic row's lower half on the first screen. This is the bar's purpose (`passPlay.css:65 to 66`).
- **Scroll height.** 1040 at both widths for two players; 1280 for six.
- **Font sizes in use:** 11, 12.5, 13, 13.5, 16, 17 and 24px.

## 4. Impeccable rules that bear on it

- critique-rubric.md: "Are touch targets at least 44×44pt?"
- critique-rubric.md: "Tests edge cases intentionally (empty states, long strings, special characters)".
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "A kicker or eyebrow above a heading. This one is a ban, not a default".
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position." The discs carry a badge as well as a colour, and a taken badge wears its holder's colour dot (`passPlayParts.jsx:91`).
- quieter.md: "Use fewer colors more thoughtfully".
- typeset.md: "Keep repeated roles consistent across screens and states."

House rules:
- **One solid button per screen.** "Filled, not outlined; one solid button per screen." (`passPlay.css:8`).
- **Tokens.** The palette lives in `src/design/tokens.css`. `--t3` is `#8A8E99`; the old value `#7E828C` was lifted on 2026-09-05 because it fell below AA on an inset card (`src/design/tokens.js`, the text comment).
- **Type sizes.** The house set is 11 / 13.5 / 16 / 20 / 24 (`src/screens/signedProfile.css:16`).
- **Taps.** 44 or more.

## 5. What is already wrong from the code alone

Facts, with file:line. No redesigns.

1. **Colours outside the tokens in `passPlay.css`:**
   - The section labels are `#7E828C` (36). That is the retired `--t3` value: on `--bg` it is 5.08:1, but tokens.js records that it falls below AA on an inset card.
   - The row text is `#E4E6EC` (60).
   - The arrows and pencils are `#5E6270` (53), 3.0:1 on the card: enough for an icon, not for text.
   - The sheet is `#171A22` (77), with `#0F1117` for the name field and badge tiles (80, 90). `#0F1117` is the ground from before the 2026-09-04 lift (tokens.js).
   - The grab handle is `#2E3340` (78).
   - The hand-over's eyebrow and the empty seat's name are `#8A8E99` written as a hex (100, 48) rather than `var(--t3)`.
   - The turn tags are `#A9ADBA` (144).
2. **Sizes outside 11 / 13.5 / 16 / 20 / 24:**
   - The players segment at 17 (`passPlay.css:41`).
   - The Start button at 17 (70).
   - The name field at 17 (80).
   - The hand-over name at 28 (101).
   - The club monogram at 9.5 (58).
3. **The Start bar runs 4 past both screen edges** (`passPlay.css:67`). See section 3.
4. **Colour swatches are 40x40 at 320** (`passPlay.css:84 to 85`, 185), under 44.
5. **The topic sheet's tabs are 36 tall** (`TopicPickerSheet.jsx`, shared with the quiz).
6. **The hand-over eyebrow.** "QUESTIONS 1 TO 3" is an uppercase 11px line over the player's name (`.pp-eye`, `passPlay.css:100`; `LocalPlay.jsx:554`). The `.pp-label` section names over each card are the same style (36). craft-floor.md bans an eyebrow over a heading; the house kit uses spaced capitals for section names. Cited for the review to rule on.
7. **Two screen names for one mode in Spanish.** The row on the tab and the setup's heading both say "Multijugador local" (`src/i18n/es.js:102`, 1165). The English is "Pass and play" in both places (`en.js:2329`, 2422).
8. **The race and Top 10 rows say what they are not.** "Never today's daily" and "A Top 10 list at random" (`LocalPlay.jsx:139`). They are reassurance rows with no action, drawn as rows of the same height as the tappable ones; `is-still` only removes the cursor (`passPlay.css:50`). A fact for the review, not a defect in itself.

Contrast, computed from the hexes:
- The placeholder `#8A8E99` on the card is 5.57.
- The segment's selected number (`--grn-soft` on a 0.18 green tint) is 8.0.
- The hand-over's line is 7.55.
- Everything readable on the setup passes 4.5.
