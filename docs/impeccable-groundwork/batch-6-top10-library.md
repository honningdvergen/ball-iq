# Batch 6: Top 10 library (groundwork for an Impeccable review)

Source: `src/screens/Top10Library.jsx` (211 lines), its rules in `src/screens/top10.css:310-350` (every rule starts `.t10lib`), the grouping in `src/lib/top10Library.js` (`groupTop10Lists`, line 36; the starred club `biq_top10_club`, line 19; `listStatus`, line 61), and the mount in `src/App.jsx:8572-8577`. A list opened from here is the Top 10 screen (`src/screens/Top10.jsx`, covered in batch 2) with `listId` and `top10From = "lib"` (App.jsx:8536, 8575).
States script: `lib/batch-6/top10-library.mjs` (screen name `top10lib`), run by `capture-batch-6.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 22 ok, 0 skipped (11 states).

Spoiler rule: the page's clock is 5 days back. The library shows titles and notes only, never a list's names. Saved progress is seeded with placeholder picks (`x`), and only for club lists whose daily is already past for the page. The list opened from the library is one of those, opened at its start with nothing found. Locked rows show the titles of coming dailies by design (section 5, item 9); their titles are not written here.

The club used is picked by the script, not by hand: the club with the most past club lists, ties broken by slug. Today that is `arsenal` (exported as `PICKED`).

## 1. States the player can see

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Header | always | Top10Library.jsx:159-165 | `.t10-head`, `.back-btn`, `GameTitle.t10-head-title` "Top 10 lists", `.t10-head-sub` "Your club’s lists, and every past daily" (en.js:1887) | every state |
| No club starred | `biq_top10_club` empty | Top10Library.jsx:174-184 | `.t10lib-h` "YOUR CLUB" (uppercase in CSS), `.t10lib-empty` "Tap the [star icon] on your club below and its lists sit here, first, every time." (en.js:1891) | `top10lib-first-visit-<w>` |
| Every club, folded | always | Top10Library.jsx:186-192, 113-127 | `.t10lib-h` "EVERY CLUB", `.t10lib-card`, per club `.t10lib-group-row`: `.t10lib-group-head` (56 tall) with `.t10lib-mark` (club colour, abbreviation), `.t10lib-group-name`, `.t10lib-group-count` "4 lists" or "1 of 4 done", `.t10lib-chev`; `.t10lib-star` (44x44) beside it | `top10lib-first-visit-<w>` |
| The foot | scroll down | Top10Library.jsx:194-206 | the last clubs, then `.t10lib-h` "PAST DAILIES" and one group "Every past Top 10" with a `#` mark (`.t10lib-mark.is-daily`) | `top10lib-first-visit-foot-<w>` |
| A club opened | tap its row | Top10Library.jsx:125, 65-82 | `.t10lib-group.is-open`, `.t10lib-group-lists`, per list `.t10lib-list` (60 tall): `.t10lib-list-title`, `.t10lib-list-sub` (the list's note, "Name all ten", "In progress" or "Finished"), `.t10lib-pill` `.is-new` "Play", `.is-open` "3/10", `.is-done` "7/10" (green) | `top10lib-club-open-<w>` |
| A coming daily, locked | a club list whose daily is still to come | Top10Library.jsx:41-63; top10Library.js:51-55 | `.t10lib-list.is-locked`, sub "The daily on {date}" (en.js:1876), `.t10lib-pill.is-locked` with a lucide `Lock` and the date | `top10lib-club-open-<w>` |
| Today's daily, locked | the club list that is today's daily | Top10Library.jsx:44-52 | sub "Today’s daily", pill "Today" | not reached: no club list is the page's today in the data |
| Club starred | tap a star | Top10Library.jsx:139-144, 176-181 | `.t10lib-card.is-mine` (club-coloured border and a gradient wash), `.t10lib-card-head` with the mark, the name (16/800), the count and a lit `.t10lib-star.is-on`; the club leaves "Every club" | `top10lib-club-starred-<w>` |
| Past dailies opened | tap "Every past Top 10" | Top10Library.jsx:202-203 | the past lists, newest first, each with its note | `top10lib-past-open-<w>` |
| A list opened | tap a playable row | App.jsx:8575; Top10.jsx | the Top 10 screen with its own `GameHeader`, the list's title, the empty board and the entry field | `top10lib-list-opened-<w>` |
| Back from a list | the Top 10 back tile | App.jsx:7463, 8536; Top10Library.jsx:146-155 | the library again, with the same group open and the same scroll (`biq_top10lib_place`, Top10Library.jsx:28) | `top10lib-back-from-list-<w>` |
| Chunk loading | the screen's own chunk not yet in | App.jsx:8573 | the shared `ScreenLoading`: "Loading Top 10 lists…" (en.js:2046) | not captured separately |
| Data loading | the lists' data chunk not yet in | Top10Library.jsx:168 | the header, then `.t10lib-empty` "Loading the lists…" (en.js:1889) | `top10lib-loading-<w>` |
| Data failed | the lists' data chunk fails | Top10Library.jsx:167 | the header, then `.t10lib-empty` "The lists did not load. Check your connection and try again." (en.js:1888) | `top10lib-load-failed-<w>` |
| Error | the screen throws | App.jsx:8573 (`TabErrorBoundary name="top10lib"`) | the shared tab error card | not captured: no way to throw without changing the app |

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| 320 wide | rows fit; notes end in an ellipsis sooner | every `-320` picture |
| Long names | club names are short pack names ("Man City"); list titles wrap; list notes are cut to one line with an ellipsis (top10.css:327) | `top10lib-past-open-<w>`, `top10lib-back-from-list-<w>` |
| Spanish | the UI words are Spanish ("TU CLUB", "Jugar"); list titles and notes stay English, as they are data | `top10lib-club-starred-es-<w>` |
| Large text | zoom stand-in (harness `textScale` 1.3) | `top10lib-club-starred-large-text-<w>` |
| Empty | no club starred: the tap-the-star line | `top10lib-first-visit-<w>` |
| Offline | the data chunk fails: the failure line | `top10lib-load-failed-<w>` |
| Signed out | the default (guest); the starred club and progress live on the phone only | all |
| Already played | a list finished (green "7/10", "Finished") and one begun ("3/10", "In progress") | `top10lib-club-open-<w>`, `top10lib-club-starred-<w>` |

## 2. How to reach each state

Common setup: `daysBack: 5`, clock at 12:00 Europe/Oslo, guest seeds from the harness, open `/play?game=top10lists` (App.jsx:5452) and wait for `.t10lib-h` or `.t10lib-empty`. In the app the doors are Home's "Top 10 lists" row in More modes (HomeScreen.jsx:798-812) and the Top 10 screen's "More Top 10 lists" (App.jsx:8536, en.js:518).

Saved progress uses `biq_top10_list_<id>`: `{ id, status: "done" | "playing", score, picks: [{ k, n: "x" }], gaveUp, hints: [] }` (read by `listStatus`). The starred club is `biq_top10_club` = the club's slug.

- **first-visit**: no seeds. **first-visit-foot** scrolls to the bottom.
- **club-open**: seed progress on the picked club's first two past lists (one done on 7, one begun on 3), tap the club's row.
- **club-starred**: the same progress, plus `biq_top10_club` = the picked club.
- **past-open**: tap the group with `.t10lib-mark.is-daily` and scroll it to the top.
- **list-opened**: star the club with no progress, tap the first row of `.t10lib-card.is-mine` (a past list not yet begun).
- **back-from-list**: list-opened, then the Top 10 back tile.
- **loading**: hold back `/assets/top10Lists-*.js` for 25 s.
- **load-failed**: spend the chunk reload guard first, then abort `top10Lists-*.js`.
- **club-starred-es**: club-starred with `lang: 'es'`. **club-starred-large-text**: with `textScale: 1.3`.

## 3. Capture script

`lib/batch-6/top10-library.mjs` holds 11 states. Run: `BIQ_ONLY=top10lib node docs/impeccable-groundwork/capture-batch-6.mjs`. Measured in WebKit on Linux on 2 December 2026; the Mac run should confirm:

- **Fonts:** every visible text is Inter in every state.
- **Cut-off text:** the list notes in `.t10lib-list-sub` end in an ellipsis in past-open (4 rows at both widths) and back-from-list (2 rows). This is by design (top10.css:327), but the cut part is often the rule ("Ties go to...").
- **Under large text at 393:** a locked row's date line ("The daily on Wed 1…") is cut, "4 lists" wraps, and 2 items run off the right edge. At 320 nothing is cut.
- **Off the right edge:** none at normal size.
- **Small taps:** none on the library itself. The stars are 44x44 and the rows 56 and 60 tall. The small taps listed are the website's own app bar. On the opened list, "About this list" measures 26x26; it belongs to the Top 10 screen (batch 2).
- **Back from a list:** the same group is open and the scroll is kept.

## 4. Impeccable rules that bear on it

- critique-rubric.md, heuristic 4 (Consistency and Standards): "Visual consistency (colors, typography, spacing, components)".
- critique-rubric.md: "**Fix**: Always show current location (breadcrumbs, active states, progress indicators)." (The Hidden Navigation)
- critique-rubric.md: "Error messages should use plain language, precisely indicate the problem, and constructively suggest a solution." and "Actionable recovery suggestions".
- critique-rubric.md: "**Chunking**: Is information presented in digestible groups (≤4 items per group)?"
- craft-floor.md: "**States:** hover, disabled, loading, error, empty."
- craft-floor.md: "A kicker or eyebrow above a heading. This one is a ban, not a default". The three uppercase labels sit above cards, not headings; the review decides whether they count.
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight." (the `#` mark)
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."
- House rules:
  - DESIGN.md:167: "No lifted blacks, no gradients, no glows, no grain."
  - DESIGN.md:203: a club's colour "appears as a 12px dot on a club card and as the badge on a club page. It never colours a button."
  - DESIGN.md:206: "**The One Accent Rule.** Green means "press this to play" or "you got it right"."
  - DESIGN.md:208: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
  - DESIGN.md:222: Label is "700, 12px, 0.06em, uppercase". DESIGN.md:228: "Sentence case everywhere. Uppercase exists only in the 12px label."
  - Tokens only: `src/design/tokens.js` (emitted as `src/design/tokens.css`).
  - Top10Library.jsx:196-199: no "No. N" before past titles, because the numbers skipped and "read as missing lists (Alex, 23 Oct)".

## 5. What is already wrong from the code alone

Facts only.

1. **The header is the old one.** `.t10-head` with a `.back-btn` (Top10Library.jsx:159-160), while the Top 10 screen it opens uses `GameHeader` (Top10.jsx), as do Trail, Mystery, Draft, Ballpark and the quiz. Going from library to list, the back control moves and changes shape.
2. **Back from the library always goes Home**, even when it was opened from the Top 10 screen's "More Top 10 lists": `onBack={goHome}` (App.jsx:8574), `onMoreLists={() => setScreen("top10lib")}` (App.jsx:8536). A list opened from the library comes back to the library (App.jsx:7463), so the two directions do not match.
3. **The section labels are uppercase 13 px at 0.12em** (top10.css:311). DESIGN.md's only uppercase is the 12 px label at 0.06em.
4. **Club colours fill badges and wash a card.** `.t10lib-mark` is a 36x26 block in the club's colour (Top10Library.jsx:96; top10.css:313), and the starred card has a club-coloured border and a gradient (top10.css:319). DESIGN.md:203 keeps a club's colour to a 12 px dot on a card, and DESIGN.md:167 bans gradients.
5. **Text under 12 px:** the club abbreviation in `.t10lib-mark` is 11 px (top10.css:313).
6. **Colours outside the tokens:** `#fff` and `#14161c` on the marks (top10.css:313-314), and `rgba(88,204,2,…)` written out for the done pill (top10.css:331) instead of the accent token.
7. **Green spent on a finished score.** The done pill "7/10" is green (top10.css:331). The One Accent Rule keeps green for Play or right; here Play is the coral Top 10 pill, and a finished list, however it went, is the green one.
8. **The failure line says "try again" with nothing to tap** (en.js:1888; Top10Library.jsx:167). There is no retry button; the player must leave and come back.
9. **Locked rows show the titles of coming dailies** (top10Library.js:12, Top10Library.jsx:54-62), with "The daily on {date}". This is a deliberate choice; it tells a fan what the theme of a coming daily is (never its names). Worth a conscious yes in the review.
10. **The list notes are cut to one line** (top10.css:327, `white-space:nowrap; text-overflow:ellipsis`). The cut part is often the rule that decides ties.
11. **Two loading lines for one wait:** the chunk says "Loading Top 10 lists…" (App.jsx:8573) and the data then says "Loading the lists…" (en.js:1889). Neither has a slow state like the start overlay's.
12. **The `#` mark** for "Every past Top 10" is a text glyph standing in for an icon (Top10Library.jsx:202), beside lucide icons for the star, the lock and the chevron.
13. **Spanish mixes languages on one row:** Spanish UI words with English titles and notes, because the lists have no translations (data in `src/data/top10Lists.json`).
