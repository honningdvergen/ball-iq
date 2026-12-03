# Batch 6: Mystery Player race (groundwork for an Impeccable review)

Source: `src/screens/MysteryRace.jsx`, `src/screens/mysteryRace.css`, and the kits it imports as they are: `passPlay.css` (page, discs, end card), `top10Turns.css` (chips, pinned top), `mystery.css` (header tiles, pitch card, guess rows, reveal). The rules are in `src/lib/mysteryRace.js`. It opens from pass and play, `src/screens/LocalPlay.jsx:55` (the mode row), `:58` (the lazy import) and `:236-239` (the mount).
States script: `lib/batch-6/mystery-race.mjs` (screen name `mrace`), run by `capture-batch-6.mjs`.

**Reachable without a second live player: yes.** The race is a pass and play mode. Two to six players share one phone, so one browser reaches every state.

Capture status: tested in WebKit (Playwright, Linux) on 2 December 2026, in one run of `capture-batch-6.mjs`. 15 states at 393x852 and 320x568: 30 ok, 0 skipped.

**Spoiler rule, and how it is kept.**
- The race's secret is drawn from the Mystery Player daily's own schedule (`src/data/mysterySchedule.json`, 400 days in one list). The app bars only yesterday's to a month ahead's answers (`lib/mysteryRace.js` `barredDailyIds`).
- Counted on 2 December 2026: today is entry 121 of the 400. So 118 entries are from before 3 days ago, 34 fall from 3 days ago to a month ahead, and 248 are later than a month ahead. Those 248 can be drawn.
- So the reveal at the end must be one of the 118 past answers. A race that reveals anything else is played again (up to 20 races), or the state is skipped.
- Every other name on screen (the guesses typed, an open dropdown) must be no daily answer from 3 days ago to 30 days ahead and no Mystery answer from 3 days ago to the schedule's end. The check is the same set as `stitch-up.mjs` and uses the app's own `dailyAnswerNames` and `normaliseGuess`. The guesses are chosen to pass it. An unsafe name in an open dropdown is swapped, in the page only, for a safe one of about the same length.
- The tiles on a guess row compare it with the secret (same club, nation and so on). They give hints about an unnamed secret, never its name.
- No name is written in this note or the script.

## 1. States the player can see

| State | Trigger | File:line | Classes | Capture |
|---|---|---|---|---|
| First turn | setup, 3 players, Start | MysteryRace.jsx:393-470 | `.mq-top`, `.mpr-top`, `.mq-tile`, `.mpr-h1`, `.mpr-p`, `.tt-pin`, `.mpr-cap`, `.tt-scs`, `.mpr-sc`, `.mq-card`, `.mpr-card`, `.mq-who`, `.mpr-search`, `.mpr-first` | `mrace-first-turn` |
| Two players | setup, 2 players (the default) | MysteryRace.jsx:405-420; mysteryRace.css:98-102 | `.tt-scs` without `.is-many` | `mrace-two-players` |
| Three guesses | three names picked in turn | MysteryRace.jsx:318-338, 460-467 | `.mq-label`, `.mq-key`, `.mq-list`, `.mpr-by`, `.mq-give` | `mrace-three-guesses` |
| Dropdown open | four letters typed | MysteryRace.jsx:443-455 | `.tt-drop`, `.mpr-drop`, `.tt-opt`, `.tt-opt-n`, `.tt-opt-s` | `mrace-dropdown` |
| Refusal, no match | text that names nobody, then Enter | MysteryRace.jsx:287-299, 439-441 (`t10t.pick`) | `.mpr-search.is-note`, `.mpr-say` | `mrace-note-pick` |
| Refusal, already guessed | the same player again on the next turn | MysteryRace.jsx:247-253, 439-441 (`race.already`) | as above | `mrace-note-repeat` |
| Rules open | the help tile | MysteryRace.jsx:71, 396 | `.mq-rules`, `.mpr-rules` | `mrace-rules-open` |
| Give up armed | "Give up and reveal" once | MysteryRace.jsx:462-466 | `.mq-give.is-armed` | `mrace-give-up-armed` |
| Ended, nobody got it | "Give up" twice | MysteryRace.jsx:347-385 | `.pp-win`, `.mpr-win`, `.mpr-reveal`, `.mq-fin-face`, `.mpr-fin-name`, `.mq-fin-meta`, `.mq-fin-career`, `.pp-go`, `.pp-again` | `mrace-ended-nobody`, `-ended-foot` |
| Six players | 6 in the setup | MysteryRace.jsx:405-420 | `.tt-scs.is-many` | `mrace-six-players` |
| Spanish | `biq_lang=es` | the `race.*` keys | as above | `mrace-es` |
| Large text | the harness's `textScale: 1.3` | | | `mrace-large-text` |
| Loading | the player pool's chunk held back | MysteryRace.jsx:128-138 (`mp.loadingPlayers`) | `.tt-wait`, `.mpr-wait` | `mrace-loading` |
| Load failed | the pool's chunk aborted | MysteryRace.jsx:128-138 (`race.loadFail`) | as above | `mrace-load-fail` |
| Won by a player | a player names the secret | MysteryRace.jsx:353-358 (`race.namedOn`, the winner's disc) | `.pp-hero` | not captured: it needs the secret typed in, which the spoiler rule forbids |
| Photo credits sheet | "Photo credits" | MysteryRace.jsx:339-343 | `CreditsSheet` | not captured: shared with Mystery Player |
| Keyboard up, short screen | `is-kb`, `is-short` | MysteryRace.jsx:394; mysteryRace.css:75-82 | | not captured: needs a real keyboard |

## 2. How to reach each state

- **Seeds:** the harness defaults. The page's clock is 5 days back.
- **Setup:**
  1. Open `/play?tab=online`.
  2. Tap the pass and play row (`.online-hub .is-pass .mp-row-open`).
  3. Pick the player count in `.pp-seg`.
  4. Tap the "Mystery Player race" row (`.pp-row.is-tall`), then Start (`.pp-go`).
- **A guess:** fill `.mpr-search input`, then tap the matching `.tt-opt`.
- **Give up:** tap `.mq-give` twice. The first tap arms it.
- **Loading:** route `/assets/mysteryPool-*.js` and `/assets/mysteryCareers-*.js` to a request that never answers. Vite turns the pool's JSON into these chunks.
- **Load failed:**
  1. Set `sessionStorage.biq_chunk_reload` first, so `main.jsx`'s one-time reload is already spent.
  2. Abort the same two chunks.

## 3. Capture script

`lib/batch-6/mystery-race.mjs` covers the 15 states above. Measured in WebKit on Linux at 393x852 and 320x568 (the Mac run should confirm):

- **Fonts:** every visible text element is Inter.
- **Taps under 44:** "Change topic or mode" on the finish is 160x32 at both widths (`.pp-again`, passPlay.css:161).
- **Cut-off text:**
  - In Spanish at 393, the title "Carrera de Mystery Player" is cut: it needs 254 and has 249 (`.mpr-h1`).
  - Under large text at 393, the English title is cut to "Mystery Play...".
  - At 320 the title wraps instead (mysteryRace.css:104).
  - At 320 the refused name in the field is cut in both refusals: 30 of 44 for the made-up text, 79 of 91 for a footballer's name (`.mpr-say b`).
- **Off the right edge:**
  - The chip strip scrolls sideways. With three players at 393 the third chip starts at 380, so 13 of its 172 show. Under large text the second chip is already cut by the edge at both widths, and at 320 the field's prompt is cut ("Player 1, you...").
  - That is by design ("three to six scroll sideways", MysteryRace.jsx:402-404).
  - The pinned top (`.tt-pin`) is 401 wide at 393 and starts at -4, so it runs 4 past each edge.
- **Spill:** none.
- **Loading and load failed:** the wait line sits at the top left under the header, in 16px text, not centred (see section 5, item 1).
- **Refusals:** the line shows for 1.4 seconds (`wait.note`, MysteryRace.jsx:55), so these two pictures are taken at once.

## 4. Impeccable rules that bear on it

- critique-rubric.md: "Consistent interaction patterns (same gesture = same behavior)". The race reuses Mystery Player's board and Top 10 in turns' chips, which is a strength.
- craft-floor.md: "Contrast: body and placeholder text ≥4.5:1, large text ≥3:1."
- layout.md: "Keep touch targets usable even when their visible marks are small."
- typeset.md: "Keep repeated roles consistent across screens and states."
- harden.md, under "Network errors": "Show clear error messages" and "Provide retry button".
- House rules in the code:
  - "Names are never cut. A long one takes two balanced lines." (draft.css:207). Mystery Player's own reveal name wraps (mystery.css:283).
  - Type at 11 / 13.5 / 16 / 20 / 24 (signedProfile.css:16, app.css:4100).
  - DESIGN.md:212: weights 400 / 600 / 700 / 800.
  - DESIGN.md:250: "Flat. Depth is expressed by surface tone, not by shadow" and "no gradients on bands".

## 5. What is already wrong from the code alone

Facts, with file:line. No redesigns.

1. **The loading and error lines are unstyled.**
   - The wait block is `.tt-wait.mpr-wait` (MysteryRace.jsx:132).
   - Its centring and type live in `.tt .tt-wait` and `.tt .tt-wait p` (top10Turns.css:10-11). Both need a `.tt` ancestor.
   - The race's wrapper is `pp pp-page mq mpr` (MysteryRace.jsx:130), with no `.tt`. So only `.mpr .mpr-wait { min-height: 50vh }` applies (mysteryRace.css:14).
   - Measured: the icon and line sit at the top left, right under the header, in 16px text, not the 13.5px the Top 10 rule sets.
2. **The load error has no retry.** "Couldn't load the players." shows with only the back arrow (MysteryRace.jsx:128-138). The help tile is gone too, because `Head` gets no `onHelp` there.
3. **The title is cut in Spanish at 393,** and in English under large text. `.mpr-h1` only wraps under 360 wide (mysteryRace.css:104). The Spanish name also keeps "Mystery Player" in English.
4. **"Change topic or mode" is 32 tall** (passPlay.css:161, `min-height: 32px`), with no invisible hit area.
5. **Gradients on the board:**
   - The pitch card has stripes over `linear-gradient(180deg, #123A24, #0C2A1A)` (mystery.css:49).
   - The "same" and "close" tiles are vertical gradients (mystery.css:215, 218).
   - DESIGN.md:250 says "Flat" and "no gradients on bands". These are shared with Mystery Player.
6. **Colours outside the tokens:**
   - `.mpr-sc-n.is-none` is `#5E6270` (mysteryRace.css:35). On the chip's `#13151C` (top10Turns.css:28) it is 3.0:1, and 2.1:1 on a chip that is not up (opacity .72). It is a dash, not words.
   - `.mpr-by` is `#9BA0B8` (mysteryRace.css:59).
   - `.mpr-say i` is `rgba(255,255,255,.72)` (mysteryRace.css:51).
7. **Sizes outside 11 / 13.5 / 16 / 20 / 24:**
   - 34 (`.mq-who`, mystery.css:51), 22 (`.mq-gr b`, the rank, mystery.css:198), 17 (`.mq-gn b`, a guess's name, mystery.css:195; `.pp-go`, passPlay.css:70), 15 (`.tt-sc-t b`, a chip's name, top10Turns.css:33; `.mq-t-v`, mystery.css:211) and 12.5 (`.mpr-by`, mysteryRace.css:59).
8. **Uppercase captions:** "Closest guess so far" and "Guesses · 3" use `.mq-label` (mystery.css:182-184, `text-transform: uppercase`), and the band word ("cold") is uppercase at 11px (mystery.css:199). These are shared with Mystery Player.
9. **The refusal line cuts the footballer's name** (`.mpr-say b`, mysteryRace.css:50, `nowrap` with an ellipsis). It shows the name refused, then "Already guessed" or "Pick a name from the list" (MysteryRace.jsx:439-441), for 1.4 seconds.
10. **The finish scrolls under the end card.** At 393 the "nobody got it" card is 749 tall, so the board below it needs a scroll. This is measured, not a fault in itself.
11. **A club name in the data looks broken.** One reveal in this run listed a club as "gil paja", in lower case, as the last club after a run of Brazilian ones. The string is in the club tables of `src/data/mysteryCareers.json` and `src/data/stitchCareers.json` (both one-line files; once in each). It is a data fault, not a layout one, and it shows wherever that career does.
