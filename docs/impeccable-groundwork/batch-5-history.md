# Batch 5: History tab (groundwork for an Impeccable review)

Source: `src/screens/DailyScreen.jsx` (`DailyTabScreenImpl`, from line 616; the phone layout is the `.daily-col-mobile.hs` block, lines 1061 to 1220), `src/screens/history.css` (every phone rule starts at `.hs`), and the shared kit classes it reuses (`.gp-list`, `.todays-seven-secondary`, `.t7s-*`, `.home-section-title`). Props come from `src/App.jsx:8130-8152`.
States script: `lib/batch-5/history.mjs` (screen name `history`), run by `capture-batch-5.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 34 ok, 0 skipped (17 states). The streak-repair state is reached with the app's own finish event, not by playing a game (see section 2). The wide window (1024 and up, `.daily-desktop`) is not captured; it is a separate layout and noted only in section 5.

Spoiler rule: the clock is moved back 4 days, so the tab's "Today" is a past day, and every seeded result is 4 or more days back in real time. The tab never shows an answer: a day is ticks, crosses and scores. The seeds hold placeholder guesses, never a word. The only game screen opened is yesterday's archive Footle, opened and left unplayed.

## 1. States the player can see

All phone states sit under the website's header in a browser tab (`body.biq-web`), or under no header in the installed app.

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Title's row | always | DailyScreen.jsx:1083-1100; history.css:36-47 | `.hs-top`, `.hs-id`, `.hs-title` ("History", 24/800), `.hs-count` ("New puzzles in" + `b` countdown, 13.5/500), `.hs-tools`, `.icon-btn.hs-btn` | every state |
| Gear tile on the title's row | not a browser tab (`showSettings = !isWebBrowser`, App.jsx:8148) | DailyScreen.jsx:1089-1098 | `.hs-tools`, `.icon-btn.hdr-ic.hs-btn` | `history-app-gear-<w>` |
| Bell before the gear | signed in (`onOpenNotifs` only with a user, App.jsx:8150); a dot when `notifCount > 0` | DailyScreen.jsx:1090-1095 | `.hs-btn`, `.notif-dot` | `history-app-signed-in-<w>` |
| Streak card, zero | `loginStreak` 0 | DailyScreen.jsx:1117-1136, 444-447 (`streakNoteKey`) | `.gp-list.hs-streak`, `.todays-seven-secondary.is-still`, `.t7s-icon`, `.t7s-title.hs-num` ("0 day streak"), `.t7s-sub` ("Play one puzzle to light it") | `history-new-player-<w>`, `history-streak-broken-<w>` |
| Streak card, alive and counted today | streak > 0 and a daily finished today (`countedToday`, DailyScreen.jsx:1051) | same | same; sub "Come back tomorrow to keep it" | `history-regular-<w>` |
| Streak card, alive, today not yet counted | streak > 0, nothing finished today | same | sub "Play today to keep it" | `history-missed-yesterday-<w>` |
| Streak card, long | a three-digit streak | same | `.t7s-title` "128 day streak" | `history-long-streak-shields-<w>` |
| Fourteen squares | always | DailyScreen.jsx:1125-1135 (`form14`, 834) ; history.css:76-81 | `.hs-sq span`: `.is-on` played (green), `.is-on.is-late` caught up later (green at 0.55), `.is-due` today not yet played (gold outline), bare = missed or before the first day; `.hs-ends` ("2 weeks ago", "Today", 11/500) | every state with history; `.is-late` in `history-regular-<w>` |
| Label "RECENT DAYS" | always | DailyScreen.jsx:1139; history.css:84 | `.home-section-title` (11/700, uppercase, 0.12em) | every state |
| Column heads | always | DailyScreen.jsx:1145-1149, 215-224 (`HeadTile`) ; history.css:92-94 | `.hs-heads`, `.hs-tile` (28 square, the game's colour), Footle's `b` "F", the rest lucide icons | every state |
| Five columns or four | Mystery Player and Top 10 columns show when today has the game or any listed day has a result (`listCols`, DailyScreen.jsx:328) | history.css:140-183 | `.hs-list.is-five` | every capture here has five |
| Today row, games to play | a game not finished today (`todayCells`, DailyScreen.jsx:413) | DailyScreen.jsx:1150-1157, 188-196 (`DayCell`) ; history.css:123-129 | `.hs-row`, `.hs-day`, `.hs-play` (48 tall, column wide) with a 36 round well in the game's wash | `history-new-player-<w>`, `history-regular-<w>` |
| Today row, all finished | every game today finished | same | `.hs-c` marks only, no play button | `history-today-all-done-<w>` |
| A past day | a saved result for that day | DailyScreen.jsx:1180-1198, 353-390 (`rowCells`), 175-182 (`cellMark`) | `.hs-row` (52 tall), `.hs-day`, `.hs-c` with: `svg.hs-ok` green tick (solved), `svg.hs-x` red cross (not solved or given up), `b` + `i` score ("6" and "/7", "8" and "/10"), `u` grey dot (begun, not finished), `s` grey dash (not played), empty (no game that day) | `history-regular-<w>` |
| Yesterday's play arrows | yesterday not played and its game replayable (DailyScreen.jsx:1186-1195) | same; history.css:127 | `.hs-play.is-bare` (the arrow alone, 0.7 opacity); Daily 7's is the catch-up | `history-missed-yesterday-<w>` |
| A run of days off | past days with nothing played, folded (`foldUnplayed`, DailyScreen.jsx:342) | DailyScreen.jsx:1162-1179 ; history.css:132 | `.hs-gap` ("3 days off", "A day off", 11/500) with `.sr-only` dates | `history-regular-<w>`, `history-streak-broken-<w>` |
| New player's list | no past day | DailyScreen.jsx:1158-1161 ; history.css:133 | `.hs-gap.hs-first` ("Each day you play gets a row here", 13.5) | `history-new-player-<w>` |
| Shield card | `shieldCount > 0` (one per 200 XP, up to 3, App.jsx:7387) | DailyScreen.jsx:1203-1213 | `.gp-list`, `.todays-seven-secondary.is-still`, lucide `Shield` | `history-long-streak-shields-<w>`, `history-missed-yesterday-<w>` |
| Streak repair card | an unshielded break found today by the tick (App.jsx:4042; `tickStreakLocally`, lib/streak.js:71-88) | DailyScreen.jsx:566-591 (`kit`), 1103 | `.gp-list`, `.todays-seven-secondary.is-still` (`--mode:#FF6B6B`), lucide `HeartCrack`, `.hs-pills`, `.t7s-cta` per open game of yesterday (36 tall, 44 with its `::after`) | `history-streak-repair-<w>` |
| Where yesterday's arrow leads | tap a bare arrow | DailyScreen.jsx:1190-1194 (`playArchive`) | the game's own screen, "From the archive" under its name | `history-archive-footle-open-<w>` |
| Loading | the tab's chunk not yet arrived | App.jsx:125 (`withSuspense`, "Loading history") | the shared Suspense fallback: spinner and "Loading history…" | `history-loading-<w>` |
| Error | the tab throws | App.jsx `TabErrorBoundary` around the tab (8128-8153) | the shared tab error card | not captured: no reliable way to throw inside the tab without changing the app |

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| 320 wide | five 44 columns; older days show the date alone (history.css:149-151); "Yesterday" shows its short date under 360 (history.css:152-155); cells move 8 right under 370 (history.css:165-168) | every `-320` picture |
| Long names | the only names are day names and game names. A Norwegian phone's dates ("man. 23. nov.") are long: `longDayNames` (DailyScreen.jsx:254) sets `.is-long`, and under 390 every older day is its date alone | `history-long-dates-<w>` |
| US date order | "Nov 27" instead of "27 Nov" | `history-us-dates-<w>` |
| Spanish | "Historial", "Hoy", "Ayer", "Días", "27 nov" | `history-regular-es-<w>` |
| Large text | zoom stand-in (harness `textScale` 1.3) | `history-regular-large-text-<w>` |
| Empty | the new player's list | `history-new-player-<w>` |
| Offline | the tab reads only localStorage, so it renders the same offline. A signed-in streak may lag the account until the phone is back (App.jsx tick comments) | not captured separately: identical picture |
| Signed out | the default (guest). Guests get the same streak, worked out on the phone | every state but `app-signed-in` |
| Already played | today all finished | `history-today-all-done-<w>` |

## 2. How to reach each state

Common setup: `daysBack: 4` (the page's today is 4 days back), clock at 12:00 Europe/Oslo, guest seeds from the harness, then open `/play?tab=daily` and wait for `.hs .hs-list`.

The tab reads saved results from these localStorage keys, with `<ymd>` the page's local date:

- `biq_daily_<ymd>`: `{ "score": 5 }` (Daily 7)
- `biq_wordle_<ymd>`: `{ "status": "won" | "lost" | "playing", "guesses": [...] }` (Footle; only the length is read)
- `biq_trail_<ymd>`: `{ "status": "won" | "lost" | "playing", "attempts": [...] }`
- `biq_mystery_<ymd>`: `{ "won": true | false, "gaveUp": true?, "guesses": [...] }`
- `biq_top10_<ymd>`: `{ "status": "done" | "playing", "score": 8, "picks": [...] }`
- any of these with `"arc": true` marks a day caught up later (the dimmer square)
- `biq_login_streak`: `{ "streak": 6, "lastDay": <days since epoch of the local date>, "best": 14 }`
- `biq_xp`: `"640"` gives three shields

The seeds put placeholder strings ("x") in guesses, attempts and picks. No answer is needed and none is written.

Per state (all in `lib/batch-5/history.mjs`):

- **new-player**: no seeds.
- **regular**: 14 days: Today with Footle won and Daily 7 5/7; then mixed days with ticks, crosses, scores, a begun Top 10 and a begun Mystery Player; days 6 to 8 empty (one folded line); day 10 caught up later (`arc`); streak 6 counted today, best 14. **regular-foot** scrolls to the bottom.
- **today-all-done**: regular, plus all five of today's games finished and won.
- **long-streak-shields**: 30 played days, streak 128, `biq_xp` 640 (three shields). **long-streak-foot** scrolls to the shield card.
- **missed-yesterday**: nothing yesterday or today; streak 3 last counted 2 days ago; `biq_xp` 220 (one shield, which keeps the streak alive).
- **streak-broken**: last counted a week ago, best 21.
- **streak-repair**: a 12-day streak last counted 3 days ago and no shields, plus `biq_rate_shown: "1"`. After the tab opens, the state sends the app's own `biq:daily-completed` event with `{ game: "trail", won: true }`. That runs the guest tick, which finds the break and opens the repair card. Footle's event is not used because it schedules the web rating ask over the card. Approximate: no Trail board is saved, so Today still offers Trail beside a "1 day streak". In real play the finished game would show its tick.
- **archive-footle-open**: missed-yesterday, then tap the first bare arrow (Footle). The archive board of that day opens, unplayed.
- **app-gear**: regular, plus an init script that makes `matchMedia('(display-mode: standalone)')` and `navigator.standalone` true (the batch 4 fake). CSS standalone rules are not faked, so the app's bottom tab bar is drawn as the browser draws it.
- **app-signed-in**: as app-gear, plus a made-up stored session (`sb-blcisypmngimqkwxrrdm-auth-token`, `ballIQ_guestMode` removed) and `/auth/v1/user` answered with a test user inside the page. Nothing reaches a real server; every other Supabase call gets an empty answer.
- **regular-es**: regular with `lang: 'es'`.
- **long-dates** and **us-dates**: regular, with `Date.prototype.toLocaleDateString` defaulting to `nb-NO` or `en-US` when the app passes no locale (it passes none in English: `fmtLocaleEnglish`, i18n/index.js:104).
- **regular-large-text**: regular with `textScale: 1.3`.
- **loading**: the `DailyScreen-*.js` chunk held back 20 seconds.

## 3. Capture script

`lib/batch-5/history.mjs` holds 17 states. Run: `BIQ_ONLY=history node docs/impeccable-groundwork/capture-batch-5.mjs`. Measured in WebKit on Linux on 2 December 2026; the Mac run should confirm:

- **Fonts:** every visible text is Inter in every state.
- **Cut-off text:** none at either width, in any language or date format.
- **Off the right edge:** none, except under large text at 320: the fifth column (Mystery Player) runs past the screen (cells at x 276, 57 wide, on a 320 screen), and "Today" collides with Footle's tick. At 393 under large text only the website's own app bar spills.
- **Small taps:** none on the History screen itself. The repair pills measure 36 tall but carry a 44 `::after` (history.css:69). The Today and Yesterday play buttons are 44 or 45 wide and 48 tall. The only small taps listed are on the archive Footle screen (the "right spot / wrong spot" legend and the keys at 320), which belong to the Footle notes.
- **Positions at 393 (regular):** the list card starts at y 347; the column heads are 48 tall; Today's play buttons are 45x48 at y 397. At 320 they are 44x48.
- **The installed app:** the app's own floating tab bar stands over the bottom of the list at both widths, as on every tab; at 320 three past days show above it before a scroll.

## 4. Impeccable rules that bear on it

- critique-rubric.md: "Meaning conveyed by color alone (red = error, green = success)". The ticks and crosses differ in shape too; the fourteen squares do not (played green, missed a square of `--s2` on `--s1`).
- critique-rubric.md: "Empty states that show nothing useful ("No results" with no guidance)". The new player's list says "Each day you play gets a row here" under Today's play buttons.
- critique-rubric.md: "Keep users informed about what's happening through timely, appropriate feedback." The countdown and the streak line carry this.
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system." The phone layout uses lucide icons throughout; the wide window does not (section 5).
- craft-floor.md: "A kicker or eyebrow above a heading. This one is a ban". "RECENT DAYS" stands alone above its card, not above a heading.
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- layout.md: "Keep touch targets usable even when their visible marks are small."
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position."
- quieter.md: "Never gray on color: If you have gray text on a colored background, use a darker shade of that color instead".
- House rules:
  - history.css:17-19: "one scale: 11, 13.5 and 16 under a title of 24; one rhythm: 20 between sections, 10 from a label to its card, 16 inside a card".
  - history.css:10-12 and DailyScreen.jsx:184: Today's round play buttons are "the one loud thing" in the list; "The game colours are on the head tiles and the play buttons only."
  - DESIGN.md: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text." and "Uppercase exists only in the 12px label."
  - DESIGN.md: green means "press this to play" or "you got it right". Here green is the tick and the played square, which is "right".
  - signedProfile.css:16 (the kit): type at 11 / 13.5 / 16 / 24 and nothing between.

## 5. What is already wrong from the code alone

Facts only. Contrast is computed from the hex values.

1. **Colours outside the tokens on the phone layout:**
   - `#C9CCD6` for every day's name and the countdown's time (history.css:101, 42). Not in tokens.css (the nearest are `--tx2 #E8EAF0` and `--tx3 #9BA0B8`).
   - `#FF6B6B` for the red cross (history.css:111) and the repair card's well (DailyScreen.jsx:572). The token is `--wrong #FF4747`.
   - `#2E3340` for the "not played" dash (history.css:113).
2. **The "not played" dash is 1.44:1** on the card (`#2E3340` on `#13151C`, history.css:113). It is the only mark for a game skipped that day.
3. **A missed day's square is 1.1:1** on the card (`--s2 #1B1E27` on `--s1 #13151C`, history.css:77). Played against missed is told by colour only (green or near-invisible), with no shape. The squares carry a `title` and an `aria-label` per day.
4. **The streak card's two colour values disagree:** `--mode: "#FF9B5A"` with `--mode-rgb: "255,138,60"`, which is `#FF8A3C` (DailyScreen.jsx:1118). The well's wash and its icon are two different oranges.
5. **Text at 11px**, below DESIGN.md's 12px floor but on the kit's own 11 step: "RECENT DAYS" (history.css:84), "2 weeks ago" and "Today" under the squares (history.css:81), the "/7" and "/10" (history.css:106), the days-off line (history.css:132).
6. **"RECENT DAYS" is uppercase 11px with 0.12em tracking** (history.css:84). DESIGN.md's only uppercase is the 12px label at 0.06em.
7. **An em dash in the shield card's copy:** "Auto-protects your streak if you miss a day — earn one every 200 XP" (en.js:790). The Spanish line uses a full stop (es.js:683).
8. **Large text (zoom stand-in) breaks the list at 320:** the fifth column runs off the screen and "Today" meets its first mark. The columns are fixed at 44 or more and the name's room is what is left (history.css:140-141). Every size is in px, so iOS Larger Text may not reach the screen at all; confirm on a phone.
9. **The repair card shows the broken count and the new one together:** "Your 12-day streak broke" over "1 day streak, Come back tomorrow to keep it" (DailyScreen.jsx:1103 then 1117-1123). Seen in the approximate repair state; in real play the same two cards stand together after the first game of the day.
10. **The wide window (not captured, 1024 and up) still draws its own older parts:**
    - a text "✓" in a green well and "↺" before each replay label as icons (DailyScreen.jsx:528, 547)
    - the "💔" emoji in the repair banner (DailyScreen.jsx:594)
    - inline sizes 11.5 and 13 (DailyScreen.jsx:117, 122, 153)
    - colours `#FF6B6B` and `#3E4150` inline (DailyScreen.jsx:119, 122)
    The phone layout replaced all of these with lucide icons and history.css.
11. **The History tab's dot:** the website's app bar puts a green dot on "History" whenever today's Daily 7 is not done (`!dailyDone`, components/AppBar.jsx:40), whatever else was played. It shows in the new-player, missed-yesterday, streak-broken and loading pictures. It is the app bar's rule, not this screen's; noted because it points at History for a game that is played from Home.
