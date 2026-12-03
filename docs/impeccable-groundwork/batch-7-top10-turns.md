# Batch 7: Top 10 in turns (groundwork for an Impeccable review)

Source: `src/screens/Top10Turns.jsx` (644 lines): `useTurnsData` 61-78, `Head` 80-91, `Top10Turns` 93-136 (the list drawn, the wait and fail block), `TurnsBoard` 138-644 (the chips 425-454, the rows 456-475, the end 477-536, the board 538-643). The rules are pure functions in `src/lib/top10Turns.js` (`turnsBank` 35-43, `pickTurnsList` 50-56). Styles: `src/screens/top10Turns.css` (164 lines) on top of `src/screens/passPlay.css`. It is opened from pass and play's setup (`src/screens/LocalPlay.jsx:50-57, 226-232`).

States script: `lib/batch-7/top10-turns.mjs` (screen name `top10-turns`), run by `capture-batch-7.mjs`.

Capture status: see section 3.

## What earlier batches already cover

- `batch-5-pass-and-play.md:14, 25` captured the setup with "Top 10 in turns" chosen (`mp-pass-mode-top10-<w>`) and the first hand-over. It left the game itself out (`batch-5-pass-and-play.md:12`). That game is this note.
- `batch-6-mystery-race.md:92-93, 104` measured the chips and the wait block that the Mystery Player race borrows from `top10Turns.css`: the chip's `#13151C` fill, the 0.72 opacity of a chip that is not up, and the `.tt` ancestor the wait block needs. Those findings stand here too and are cited, not repeated.

## Spoiler rule

The screen draws its list at random from the daily Top 10's lists, barring yesterday's, today's and every list scheduled later (`turnsBank`, top10Turns.js:35-43). That leaves lists never scheduled (the likeliest next dailies), and a player list can hold a later Mystery Player, Transfer Trail or Footle answer. So every state plays a list chosen at run time:

- it was a daily before yesterday at every place the schedule holds it, it is in the real day's bank, and it has been scheduled at least once;
- for a player list, no name on it is a Trail or Mystery answer from 3 days ago on (`batch-6/stitch-up.mjs` `lib()`) or a Footle answer from 3 days ago to 30 days on (`reviews.mjs` `bank()`);
- the page is made to draw it: `Math.random` returns a set value only while Start is pressed, then the title on screen is checked against the chosen list. A mismatch skips the state.

Wrong names typed are safe Trail names (player lists) or clubs from the lists' own pool (club lists). An open dropdown has any unsafe name swapped in the page before the picture (`maskNames`). The round that ends and shows all ten is a club list. No list, name or answer is written in this note.

## 1. States the player can see

| State | Trigger | File:line | What draws it | Capture name |
|---|---|---|---|---|
| Loading the lists | the lists' chunk on its way | Top10Turns.jsx:117-134 | `.pp.pp-page.tt`, `Head` with no list name, `.tt-wait` (a lucide loader, "Loading the lists…" 13.5 `--t2`, `role="status"`) | `top10-turns-loading-<w>` |
| Lists failed | the chunk fails | same; 76 | `.tt-wait` with a lucide alert and "Couldn't load the lists." Nothing else: no retry | `top10-turns-load-failed-<w>` |
| No list | the bank is empty | same | "No list to play yet." | not captured: the bank is never empty with this build's lists |
| The board, first turn | a list drawn | 538-643 | `Head` (`.pp-top`: the 44 px back tile, "Top 10 in turns" 24/800, the list's title 13.5 `--t2`), the pinned block `.tt-pin`: one chip per player (`.tt-sc`: disc, name 15/700, three strike rings, the found count 26/800 in the player's colour), the field (`.tt-in`, 16/600, "Player 1, name one"), the missed line (`.tt-ms`, "Not on the list: None yet"), then the ten rows (`.tt-r`: number tile, the clue 16/500 `#7E828C`) and the rule line | `top10-turns-board-start-<w>` |
| Typing | letters in the field | 600-612 | `.tt-drop` of `.tt-opt` rows (48 tall): the name and a grey birth year (player lists) | `top10-turns-board-typing-<w>` |
| A right name | picked from the dropdown | 328-352, 456-475 | the name lands on its row in the player's colour with their disc and the clue on the right; the chip's count goes up | `top10-turns-board-after-hit-<w>` |
| A wrong name | picked from the dropdown | same | struck through in red, then added to "Not on the list"; a strike ring fills red | `top10-turns-board-after-miss-<w>` |
| Mid game | one right, three wrong | | both chips with strikes, three names on the missed line | `top10-turns-board-mid-game-<w>`, `-foot` |
| Six players | 6 chosen in setup | 425-454; top10Turns.css:27 | `.tt-scs.is-many`: chips 172 wide in a row that scrolls sideways | `top10-turns-board-six-players-<w>` |
| A club list | the drawn list is clubs | 189-196 | the same board; the dropdown lists clubs, no year | `top10-turns-club-list-start-<w>` |
| Everyone out | every player has three strikes | 477-536 | `.pp-end.tt.is-end`: the win or draw card (`.pp-win`, discs, "N found"; the capture is a 0-0 draw), "Play another list" (`.pp-go`), "Same list, swap who starts" (`.pp-again`), the chips, and all ten rows shown (`.tt-r.got` or `.tt-r.miss`) | `top10-turns-end-all-out-<w>`, `-foot` |
| All ten found | the last row filled | same | the same end card | not captured: ten right names in a row from one safe list is long and adds nothing to the end card already captured |
| Spanish | `biq_lang` es | | the chrome in Spanish; the list's title and clues stay in English (`list.title`, `s.clue` are data) | `top10-turns-board-es-<w>` |
| Large text | the 1.3 zoom stand-in | | | `top10-turns-board-large-text-<w>`, `top10-turns-end-large-text-<w>` |

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| A name found or tried already | "Found already" or "Tried already" in the field, no strike (595-598) | not captured |
| Enter with no match | "Pick a name from the list" for 1.4 s, no strike (566-575) | not captured |
| More than six misses | "and N more" after six names (`MISSED_SHOWN`, 52, 634-636) | not captured |
| Reduced motion | the name is shown in the field and nothing travels (`isCalm`, 54-56; top10Turns.css:140-143) | not captured |
| Long player names on a row | `.tt-r b` is one line with an ellipsis (top10Turns.css:110) | see section 3 (cut-off text) |
| Offline | nothing fetches once the lists are in; the player pool for the search is a local chunk | not captured |

## 2. How to reach each state headless

- `daysBack: 5`, guest seeds from the harness.
- Before the page loads, wrap `Math.random` so it returns `window.__tt` while that is set.
- Open `/play?tab=online`, click the pass and play row (`.online-hub .is-pass .mp-row-open`), pick the player count (`.pp-seg button`), pick the "Top 10 in turns" mode row (`.pp-row.is-tall`).
- Set `window.__tt` to `(index + 0.5) / bank length` for the chosen list (the bank worked out in Node with the app's own `turnsBank` for the page's day), press Start (`.pp-go`), wait for the list title (`.tt .pp-tt p`), unset `__tt`, and compare the title.
- **A name:** fill `.tt-in input`, wait, click the `.tt-opt` whose `.tt-opt-n` is exactly that name, wait 1.6 s for the landing.
- **Everyone out:** six wrong names with two players (three strikes each), then wait for `.pp-win`.
- **Loading:** hold the `top10Lists-*.js` chunk for 9 s. **Failed:** abort it, and mark `biq_chunk_reload` in sessionStorage first so the app does not reload the page (as `batch-2/top10.mjs` does).

## 3. Capture script results

The whole batch was run in one go through `capture-batch-7.mjs` on the final build (2 December 2026 UTC, WebKit, 393x852 and 320x568): 128 captures, 126 ok, 0 failed, 2 skipped.

This screen: 15 states, 30 captures, 30 ok, 0 failed, 0 skipped. Every state drew the list it asked for; no title check failed.

Measurement notes: the game is full screen, with no site header. The pinned block (`.tt-pin`) is 4 px wider than the screen on each side (x -4, 401 wide at 393; 328 at 320) because of `margin: 0 -20px` (top10Turns.css:16); the page does not scroll sideways, so nothing shows. With six players the chips row scrolls sideways by design. No page errors. Cut-off text is in section 5.

## 4. Impeccable rules that apply

- harden.md, network errors: "Show clear error messages", "Provide retry button", "Explain what happened".
- craft-floor.md: "**States:** hover, disabled, loading, error, empty. Plus real content, working controls, responsive composition, keyboard focus."
- craft-floor.md: "**Browser surfaces:** the parts you did not draw still carry the design. Text selection, the caret, custom scrollbars, focus rings, underline offset, and the numerals in tabular data all ship with browser defaults that belong to no design system."
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- layout.md: "Keep touch targets usable even when their visible marks are small."
- audit.md: "**Touch targets**: Interactive elements < 44x44px."
- House rules:
  - DESIGN.md: "The palette is the app's, defined once in `src/design/tokens.js`".
  - DESIGN.md: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
  - The house rule from the earlier batches: taps of 44 or more, names never cut.

## 5. What is wrong from the code and captures alone

Facts only. Measurements are from the captures at 393 and 320 unless a line says otherwise.

1. **A failed load has no way forward.** "Couldn't load the lists." with an alert icon is all there is (Top10Turns.jsx:117-134; `top10-turns-load-failed-<w>`). No retry, no reason, only the back tile. harden.md asks for a retry button. Class: bug.
2. **Names on the list are cut.** A row's name is one line with an ellipsis (`.tt-r b`, top10Turns.css:110). At 320 the end table cuts 3 of the 10 names (a 133 px box against 135 to 147 px of text, `top10-turns-end-all-out-320`, `-foot`). At the 1.3 stand-in a found name on the board is cut at 320 (51 px box, 118 px of text) and an end row at 393 (150 against 189). The house rule is that names are never cut. Class: changes the look.
3. **Player names in the chips are cut.** In Spanish at 320, "Jugador 1" and "Jugador 2" get 67 px against 71 and 74 px of text (`top10-turns-board-es-320`). At the 1.3 stand-in "Player 1" gets 52 px against 73 at 393 and 39 against 73 at 320 (`top10-turns-board-large-text-<w>`, `top10-turns-end-large-text-393`). The chip's name column is `minmax(0, 1fr)` beside the count (top10Turns.css:28). Class: changes the look.
4. **The field's focus ring is removed.** `.pp .tt-in input:focus-visible { outline: none; }` (top10Turns.css:57), with nothing in its place for a keyboard user. Class: invisible at 100%.
5. **The colours are hard-coded, not tokens.** The file holds 34 hex colour values (14 distinct). A strike is `#E5484D` (top10Turns.css:39) where the wrong token is `#FF4747`; the clue, the empty missed line and the rule line are `#7E828C` (48, 98, 111, 112, 133), about 4.66:1 on the `#13151C` chip and field fill. DESIGN.md: the palette is defined once in `tokens.js`. Class: changes the look.
6. **"Same list, swap who starts" is a 32 px tap.** It measures 190x32 at both widths (`.pp-again`, passPlay.css:168; `top10-turns-end-all-out-<w>`). Class: invisible at 100%.
7. **The end card's label is 11 px uppercase** ("IT'S A DRAW", `.pp-eye`, passPlay.css:107, Top10Turns.jsx:497; `top10-turns-end-all-out-<w>`), under DESIGN's 12 px label. Class: changes the look.
