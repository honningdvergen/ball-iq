# Batch 7: mates' leagues (groundwork for an Impeccable review)

Source:

- `src/screens/LeagueScreen.jsx` (892 lines): `ScoringTable` 63-100, `RulesSheet` 159-200, `LeagueScreen` 224-266, `LeagueTableView` 268-378 (the leave check 351-358), `LeagueMissing` 381-388, `LeagueLoading` 482-490, `LeaguePitchPage` 495-636, `Sheet` 639-750, `LeagueCreateSheet` 752-829, `LeagueJoinSheet` 832-892.
- `src/screens/league.css`; the page's own block is `.lg-pg` (league.css:100-235).
- `src/lib/leagueCard.js` (what the green card says: `leagueCard` 96 onward, `headerLine` 190-198), `src/lib/leagues.js` (the RPCs 310-357, error copy 228-239, local keys), `src/lib/leagueWeeks.js` (this week or last week's final, 36-78).
- Home's card: `src/components/LeagueHomeCard.jsx` (the solo card 89-101, the league row 103-120), placed by `src/screens/HomeScreen.jsx:155-171`; the same card on the Multiplayer tab (`src/screens/OnlineHubTab.jsx:100-115, 325-330`).
- Routing: `src/App.jsx:8585-8594` (the screen, fallback "Loading the table"), `src/App.jsx:5367-5380` (`?league=`, `?leaguenew=`), `src/App.jsx:7953-7966` (the two sheets).

States script: `lib/batch-7/leagues.mjs` (screen name `leagues`), run by `capture-batch-7.mjs`.

Capture status: see section 3.

Test data: every league, player name, code and score is made up and served by routing the league RPCs (`get_my_leagues`, `get_league_table`, `join_league`, `create_league`). The signed-in session is the batch-5 recipe (`lib/batch-5/multiplayer.mjs:33-66`); the guest account adds `is_anonymous`. No daily puzzle is opened and no league row holds a daily answer. The page's clock is 5 days back as everywhere in this groundwork; the league's "today" and week are worked out from the same page day, and the Sunday states set `meta.today` to the week's last day instead of moving the clock, so the weekday a run falls on does not change what is drawn. The captures were made on 2 December 2026 (UTC), before Mystery Player starts scoring (Monday 7 December, `leagueResults.js` `mysteryScoresOn`): the four-game copy is what is captured ("Up to four daily games", "Mystery Player from 7 Dec").

## What earlier batches already cover

- `batch-5-multiplayer.md:46` captured the league row on the Multiplayer tab (`mp-hub-signed-league-<w>`, the same `LeagueHomeCard`), and its colour findings are at `batch-5-multiplayer.md:218-219, 239`. Not captured again.
- `batch-5-multiplayer.md:50` left the row's waiting box (`.lg-home-wait`) uncaptured. It is captured here (`leagues-home-wait-<w>`).
- Home's league of one card (`.lg-solo`) was in no batch. It is captured here.

## 1. States the player can see

### The league page

The page (`.lg-screen.lg-pg`) is one layout for every league since build 208: the shared `GameHeader` with the league's name (`.lg-h1`, wraps) and the week line under it (`.lg-hl.lg-week`, 13.5/500 `--t2`, long and short forms), the invite tile on the right (`.gh-tile`, 44), the green pitch card (`.lg-pitch`: the headline `.lg-hd` 24/800, one or two facts `.lg-small` 13.5, one action), the table (`.lg-tb`, rows `.lg-r` at least 44 tall, name 16/600, points 16/700, place 13.5 `--t2`, column labels `.lg-lab` 11/700 `--t3`), captions (`.lg-cap`), the pills (`.lg-pl2`, 44 tall), "Leave league" (`.lg-lv`) and, for a guest account, the save row.

| State | Trigger | File:line | What draws it | Capture name |
|---|---|---|---|---|
| This week, mid-week | 8 members, this phone joint 2nd, today's column on | LeagueScreen.jsx:495-636; leagueCard.js:96 onward | headline "Level with {name}", facts "Joint 2nd of 8 · Up to 10 points in Footle", solid "Play Footle"; the Today column (`.lg-td`, "+16", a grey "0") | `leagues-table-mid-week-<w>` |
| The foot | scrolled down | 595-635 | "Last week: {name} won on 131" (`.lg-cap`), the "How points work" pill, "Leave league" | `leagues-table-foot-<w>` |
| How points work | the pill | 159-200, 63-100 | a sheet: title, close tile (`.lg-rs-x`, 44), the intro, the scoring table (`.lg-st`, game icons, "5 to 10"), Mystery Player "from 7 Dec", "On the table" notes; the chevron pill at the foot (`.lg-rs-more`) while it scrolls | `leagues-rules-sheet-<w>`, `leagues-rules-sheet-end-<w>` |
| Leave check | "Leave league" | 351-358 | `.lg-confirm`: "Leave {league}?" with "Stay" and a red-outlined "Leave" (`.lg-pill`, `.is-danger`) | `leagues-leave-confirm-<w>` |
| A week nobody has scored in | Monday, all on 0 | leagueCard.js | places show "–", no Today column (the page day is not the league's day) | `leagues-week-zero-<w>` |
| A league of one | one member | 538-546, 566-573; leagueCard.js:107-113 | "Just you so far", "23 points this week · Up to 10 points in Footle", the solid "Invite a mate" and a quiet "Play Footle" under it; how points work laid out where the table would be (`.lg-rc`); no pills | `leagues-solo-<w>`, `leagues-solo-scoring-<w>` |
| Last week's final, won | a new week with last week's final not yet seen (leagueWeeks.js:61-70) | 509-513, 603-613 | the week line "Final table · week of 16 Nov", headline "You won the week" in yellow, "8 points ahead of {name}", "Share final table"; "Final points" column; "Wooden spoon: Jo"; pills "See this week" and "How points work" | `leagues-final-last-week-won-<w>` |
| This week's final, early on Sunday | `is_final` on the week's own Sunday | 511, 601 | "Final table" week line, the winner's headline, spoon caption, "A new week starts tomorrow" style caption (`lg.newWeek`), "Share final table" pill | `leagues-final-early-sunday-<w>`, `-foot` |
| Loading | the table not answered yet | 482-490 | `GameHeader` "Mates' league" with a grey bar, a pitch-shaped skeleton (`.lg-skb`), six grey bars (`.lg-sk`); `aria-busy` | `leagues-loading-<w>` |
| Cannot load | the table call fails | 381-388; 256-262 | `GameHeader` "Mates' league", "This table isn't available right now." 16/500, a "Try again" pill | `leagues-missing-<w>` |
| Guest account | signed in anonymously | 621-631 | `.lg-save`: "Your points live on this phone" and a "Save" pill | `leagues-guest-save-row-<w>` |
| Mobile web | a phone browser, not the app | 629 | "Playing in the app? League points arrive in the next update." | not captured: `isMobileWeb()` reads the user agent, and the harness keeps WebKit's own |

### The join and create sheets

| State | Trigger | File:line | What draws it | Capture name |
|---|---|---|---|---|
| Join | `?league=CODE.Name.Inviter` | 832-892 | full-height sheet: the trophy well, "{inviter} invited you to", the league name 30/800, three facts in a bordered box, "Your name in the table" field (16/600, 22 max), "Join league", "Not now" | `leagues-join-sheet-<w>`, `leagues-join-sheet-es-<w>` |
| Join, failed | `join_league` answers `{ error: 'full' }` | 851-853; leagues.js:228-239 | "This league is full: twenty players." 13/700 red, centred, `role="alert"` | `leagues-join-error-full-<w>` |
| A bad link | a token that does not parse | 860-868 | "This invite link doesn't work" style title, the sub line, "Back to the app" | `leagues-join-bad-link-<w>` |
| Create | `?leaguenew=manual` (also from Home, the Daily tab and Multiplayer) | 752-813 | bottom sheet opened "calm" (no keyboard): trophy well, "Start a league", the name field (32 max, prefilled "Mates' league"), the rules line, "Create league", "Not now" | `leagues-create-sheet-<w>` |
| Create, failed | `create_league` answers `{ error: 'rate_limited' }` | 773-778 | "Too many tries for now. Have another go in a bit." red under the rules line | `leagues-create-error-<w>` |
| Created | `create_league` answers the league | 814-829 | "{name} is ready", the link in a read-only field with a copy tile, the rules line, "Share invite", then "Send on WhatsApp · Open the table" | `leagues-create-made-<w>` |

### Home's card

| State | Trigger | File:line | What draws it | Capture name |
|---|---|---|---|---|
| A league of one on Home | `get_my_leagues` answers one league with one member | LeagueHomeCard.jsx:89-101 | `.lg-solo`: the trophy, the name, "Just you so far" style line, and the "Invite a mate" pill (`.lg-solo-invite`, 36 tall with a 44 px hit area, app.css:3952-3953) | `leagues-home-solo-card-<w>` |
| The row waiting | a member whose last answer is remembered, the card's chunk not here yet | HomeScreen.jsx:169-171 | `.lg-home-wait`: an empty box the row's height | `leagues-home-wait-<w>` |
| The league row | a league with mates | LeagueHomeCard.jsx:103-120 | as on the Multiplayer tab | batch 5, `mp-hub-signed-league-<w>` |

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| Long names | the league name is 31 of 32 characters; four players have 16 to 28 character names. Names wrap on the page; on Home's card the name and its second line end in an ellipsis | every table state |
| Spanish | `biq_lang` es | `leagues-table-es-<w>`, `leagues-rules-sheet-es-<w>`, `leagues-join-sheet-es-<w>` |
| Large text | the 1.3 zoom stand-in | `leagues-table-large-text-<w>`, `leagues-solo-large-text-<w>` |
| Offline | the table call fails the same way as a server error: "Cannot load" | `leagues-missing-<w>` |
| Ties | "=2" in the place column; "Joint 2nd of 8" | `leagues-table-mid-week-<w>` |
| A final nobody scored in | "Nobody scored" headline (leagueCard.js:116) | not captured |
| Twenty members | the table grows; nothing else changes | not captured |

## 2. How to reach each state headless

- `daysBack: 5`, guest seeds from the harness, then `ballIQ_guestMode` removed and `biq_league_member = '1'`.
- Sign in with the made-up session (`signIn`, leagues.mjs). For the guest account the user carries `is_anonymous: true`.
- Route `rpc/get_my_leagues` to one row built from the table (`homeRow`), and `rpc/get_league_table` to a function of the request body: `p_week_start` null gives this week's table; last week's Monday gives last week's final (only in the final state), anything else gives this week again, which `leagueWeeks.js:28` rejects as not a final.
- **Open the page:** `/play?tab=home`, wait for `.lg-home` or `.lg-solo`, click it (`.lg-home` or `.lg-solo-open`), wait for `.lg-pg` or `.lg-miss`.
- **Rules sheet:** click the "How points work" pill, wait for `.lg-rs-b`; for its end set `.lg-rs-b`'s `scrollTop` to its height.
- **Leave check:** click `.lg-lv`.
- **Loading:** a page route on `get_league_table` that waits 9 s, then click the card and wait for `.lg-sk`.
- **Cannot load:** a page route on `get_league_table` answering 500.
- **Join:** `/play?league=K7QM2XPA.The-Lads.Kristoffer` (a code of the right shape, `LEAGUE_CODE_RE`); failure: `rpc/join_league` answers `{ error: 'full' }`, click "Join league". Bad link: `?league=NOPE`.
- **Create:** `/play?leaguenew=manual`; failure: `rpc/create_league` answers `{ error: 'rate_limited' }`; made: it answers `{ id, code, name }` after the name is filled.
- **Home's waiting box:** `biq_league_home` seeded with the cached row and the `LeagueHomeCard-*.js` chunk held for 9 s.

## 3. Capture script results

The whole batch was run in one go through `capture-batch-7.mjs` on the final build (2 December 2026 UTC, WebKit, 393x852 and 320x568): 128 captures, 126 ok, 0 failed, 2 skipped.

This screen: 27 states, 54 captures, 54 ok, 0 failed, 0 skipped.

Measurement notes:

- Every capture lists the site's own header and app bar as small taps (the logo 26x26, "Get app" 74x34, the app bar icons 26x44). That is site chrome in a browser, not this screen, and it is left out below.
- The join and create sheets are measured over Home, so their cut-off lines are Home's league row behind the sheet.
- The large-text captures put the app bar's last tab past the right edge at 393. That is the site chrome too.

## 4. Impeccable rules that apply

- critique-rubric.md: "Keep users informed about what's happening through timely, appropriate feedback."
- critique-rubric.md (heuristic 9): "Error messages should use plain language, precisely indicate the problem, and constructively suggest a solution."
- critique-rubric.md: "Does the screen reader announce state changes (loading, success, errors)?"
- harden.md, network errors: "Show clear error messages", "Provide retry button".
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "A modal for a task that needs neither interruption nor protected focus."
- layout.md: "Keep touch targets usable even when their visible marks are small."
- audit.md: "**Touch targets**: Interactive elements < 44x44px."
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."
- House rules:
  - DESIGN.md: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
  - DESIGN.md, the One Accent Rule: "A page with more than one green control per screen is a page that has stopped ranking its own actions."
  - DESIGN.md: "**Tabular numerals wherever numbers align**: countdowns, "N of 4", entry counts, stat strips."
  - The house rule from the earlier batches: one loud thing per screen, taps of 44 or more, names never cut.

## 5. What is wrong from the code and captures alone

Facts only. Measurements are from the captures at 393 and 320 unless a line says otherwise.

1. **The join sheet takes focus into the name field on open.** The join sheet is a `Sheet` without `calm` (LeagueScreen.jsx:873), so `useModalA11y` focuses the first field (643). The capture shows the field with its green border, which is the `:focus` style (league.css:52), before anything is tapped (`leagues-join-sheet-<w>`). On a phone that raises the keyboard over the facts box and the "Join league" button, on the first screen a stranger sees. The create sheet was made calm on 17 Nov for this reason (791-797). Class: bug (behaviour).
2. **Names are cut at large text.** Each word of a name in the pitch headline is a nowrap span with an ellipsis (`.lg-nw`, league.css:113, LeagueScreen.jsx:407). At the 1.3 stand-in the long surname is cut: a 195 px box against 275 px of text at 320, and 268 against 275 at 393 (`leagues-table-large-text-<w>`). The same capture cuts the league name in the page header after three lines ("Five-a-…" at 320). The house rule is that names are never cut. Class: changes the look.
3. **Home's league row cuts the league name and the race line.** On Home at 393 the name box is 169 px against 223 px of text, and the second line ("· 13 behind" and a name) is 169 against 252 (app.css:3915, 3918; seen behind the join and create sheets). On the league of one card it is 153 px at 393 and 110 px at 320 against 223 (`leagues-home-solo-card-<w>`). Class: changes the look.
4. **The table's column labels are 11 px in `--t3`** ("Today", "Points", "Final points", league.css:132). DESIGN.md puts the floor at 12 px for user-facing text. Class: changes the look.
5. **The chevron pill in the rules sheet looks like a button and does nothing.** `.lg-rs-more` is a 44x28 pill on `--s2` with a chevron (league.css:229-230), shown while the sheet can scroll (`leagues-rules-sheet-<w>`). It is `aria-hidden` with no handler (LeagueScreen.jsx:199). A tap on it does nothing. Class: changes the look.
6. **Two empty column headers.** The label row has two `role="columnheader"` spans with no text for the place and name columns (LeagueScreen.jsx:578-579). A screen reader reads the table with two unnamed columns. Class: invisible at 100%.
7. **Small taps on the page.** The guest "Save" pill is 60x34 (`.lg-pill` min-height 34, league.css:32; LeagueScreen.jsx:626). In the made sheet, "Send on WhatsApp" is 116x32 and "Open the table" 112x32 (`.lg-link` min-height 32, league.css:19); unlike "Not now" (`.lg-link-c`, league.css:22-23) they get no larger hit area. "Stay" and "Leave" are 46 tall (league.css:29) and pass. Class: invisible at 100%.
8. **The two links in the made sheet sit on different lines.** "Open the table" sits about 4 px lower than "Send on WhatsApp" with the dot between them (`leagues-create-made-<w>`). The dot is the second link's `::before` (league.css:18) on inline-block links with 4 px padding (19). Class: changes the look.
9. **The invite link field cuts the address mid-letter** with no ellipsis or fade (`.lg-linkbox .lg-input`, league.css:54; LeagueScreen.jsx:817; `leagues-create-made-<w>`). Class: changes the look.
10. **The league name breaks at its own hyphen.** At 320 the 31-character name wraps as "Five-a-" over "Side" in the page header (`leagues-table-mid-week-320`; `.lg-h1`, league.css:100, sets no hyphen or break rule). Class: changes the look.
11. **Home's waiting box is a blank card.** While the card's chunk loads, a member sees an empty 68 px box (`.lg-home-wait`, app.css:2474; HomeScreen.jsx:169), with no skeleton lines and `aria-hidden` (`leagues-home-wait-<w>`). This is by design (the comment at HomeScreen.jsx:158-167 explains the jump it prevents); it is recorded here as what the player sees. Class: changes the look.

No page errors in any capture. Nothing else on the page itself is cut or off the edge at 393 or 320.
