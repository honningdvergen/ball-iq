# Batch 5: the Multiplayer tab, join by code and the lobby (groundwork for an Impeccable review)

Source files:
- `src/screens/OnlineHubTab.jsx` and `src/screens/onlineHub.css`: the tab.
- `src/App.jsx`: the tab's props (8161 to 8185), the join handler `hubJoinRoom` (7196 to 7233) and the guest join sheet (8319 to 8360).
- `src/screens/OnlineMultiplayer.jsx`: `OnlineEntry` (33), `MultiplayerLobby` (282), `LobbyView` (570), `LobbyLoading` (948), `LobbyError` (967), `AddFriendRow` (1092), `LobbyEnded` (1298), `MultiplayerGameplay` (2178).
- `src/useMultiplayerRoom.js`: how a room is read.
- `src/multiplayerRpc.js`: the room calls.
- `src/components/LeagueHomeCard.jsx`: the league row, shared with Home.

States script: `lib/batch-5/multiplayer.mjs`, screen names `mp-hub`, `mp-lobby` and `mp-room`, run by `capture-batch-5.mjs`. Pass and play has its own note, `batch-5-pass-and-play.md`.

**Capture status.** Tested in WebKit (Playwright 1.64, Linux) on 2 December 2026, at 393x852 and 320x568: 68 ok, 0 skipped, 0 failed. Every picture was opened and checked.

**What was not captured, and why:**
- **Anything that needs a second player or realtime.** The harness aborts realtime websockets, so this covers:
  - a player arriving in or leaving the lobby while you watch
  - "Host left" (`OnlineMultiplayer.jsx:654`)
  - the host starting the game
  - the reveal after everyone answers
  - "Next question" moving on
  - the ready-up count changing on "Play again"
  - the "taking a while" and "stuck" banners (2673, 2718)

  The lobby, a question and a finished room are drawn from a mocked room row instead (see section 2). That is the real component with test data, not a live game.
- **Survival mode in a room.** Its elimination states need answers from other players.
- **The online entry screen's own code field.** `OnlineEntry`'s choice screen is only reached here through a failed create, because the tab does join on the page itself. The field (`mp.joinWithCode`, then the input at 237 to 241) was not opened.
- **The notifications and settings tiles in the title row.** They only draw when not in a browser: `showSettings={!isWebBrowser}` (`App.jsx:8181`). In a browser the site's app bar carries them instead, and that is what every picture shows.

## 1. States the player can see

### The tab

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Guest | No session, or a guest session (`needsAccount={!user \|\| isGuest}`, `App.jsx:8162`) | OnlineHubTab.jsx:198 to 207; join block after the lists, 351 | `.online-hub`, `.oh-top`, `.oh-h1`, `.oh-pitch`, `.oh-q`, `.oh-line`, `.oh-pod`, `.oh-pod-1/2/3`, `.oh-go`, `.home-section-title`, `.oh-list`, `.oh-join`, `.oh-field`, `.oh-join-btn` | `mp-hub-guest-<w>`, `mp-hub-guest-foot-<w>` |
| Guest, code typed | Any character typed; Join turns solid green (`.is-on`) and the hint shows while focused | 137 to 162 | `.oh-field.is-focus`, `input.is-code` (JetBrains Mono), `.oh-join-btn.is-on`, `.oh-join-note` | `mp-hub-guest-code-typed-<w>` |
| Guest, no such room | `room_lookup` says not found | App.jsx:7208 to 7209; OnlineHubTab.jsx:160 to 161 | `.oh-join-note.is-error` (#FF6B6B) | `mp-hub-guest-code-no-room-<w>` |
| Guest, room full or ended | `room_lookup` found but not joinable | App.jsx:7210 | as above | `mp-hub-guest-code-full-<w>` |
| Guest, room found: join sheet | A joinable code is stored as `pendingJoinCode` and the sheet opens over the tab | App.jsx:7211 to 7212 and 8319 to 8360 | `.modal-overlay`, `.modal-box`, `.modal-grab`, `.modal-title`, `.modal-body`, `.modal-btns`, `.btn-3d.modal-btn` | `mp-hub-guest-join-gate-<w>` |
| Guest, tap "Challenge your friends" | Opens the sign-in wall (batch 4, `signin-online-gate`) | OnlineHubTab.jsx:98, 206 | (batch 4) | not captured here; see `batch-4-sign-in.md` |
| Signed in, no matches | Session, empty `biq_mp_history`, no accepted friends | 210 to 231 | `.oh-vs`, `.oh-vs-side`, `.oh-vs-face`, `.oh-vs-face.is-empty`, `.oh-vs-name.is-empty`, `.oh-vs-mark`, `.oh-line-vs` | `mp-hub-signed-empty-<w>`, `mp-hub-signed-empty-foot-<w>` |
| Signed in, a record | At least one finished room in `biq_mp_history`; streak line from two wins in a row | 233 to 250; recent opponents 263 to 279 | `.oh-streak`, `.oh-rec`, `.oh-rec-cell`, `.mp-row`, `.oh-face`, `.t7s-body`, `.t7s-name`, `.t7s-sub`, `.t7s-cta.oh-pill` | `mp-hub-signed-record-<w>`, `mp-hub-signed-record-foot-<w>` |
| Signed in, long names | Own name and rival 28 characters | 216, 224, 271 | `.oh-vs-name` and `.t7s-name` cut with an ellipsis, by design (one line) | `mp-hub-signed-long-names-<w>` |
| Signed in, friends, no matches | Accepted friends and no history: up to four, each with Challenge | 292 to 323 | `.mp-friend-list`, `.mp-row-open` | `mp-hub-signed-friends-<w>` |
| Signed in, in a league | `biq_league_member=1` and `get_my_leagues` returns a league | 328 to 329; LeagueHomeCard.jsx | `.lg-home`, `.lg-home-ic`, `.lg-home-name`, `.lg-home-line`, `.lg-dots`, `.lg-home-chev` | `mp-hub-signed-league-<w>` |
| Signed in, join error | `join_room` fails (no room, full, wrong state, or the server's own English text) | App.jsx:7217 to 7229 | `.oh-join-note.is-error` | `mp-hub-signed-join-error-<w>` |
| Spanish | `biq_lang=es` | all of the above | as above | `mp-hub-guest-es-<w>`, `mp-hub-signed-record-es-<w>` |
| Large text | Harness zoom 1.3 (a stand-in; the app's sizes are px) | | | `mp-hub-signed-record-large-text-<w>` |
| League row loading | A member before `get_my_leagues` answers: an empty box of the row's height | 113 to 115 | `.lg-home-wait` | not captured (it lasts one answer) |
| Joining (signed in) | While `join_room` is out, Join reads "…" and the field is disabled | 157, 151 | `.oh-join-btn` | not captured |
| 320 wide | The under-360 rules: title 24, pitch side padding 16, question 22, pills a size down | onlineHub.css:116 to 126 | | every `-320` picture |
| Offline | `room_lookup` fails: the guest path is lenient (`found: null`) and goes on to the join sheet; `join_room` failing shows the generic "couldn't join" text | App.jsx:7208 to 7212, 7227 | | not captured separately |
| Empty | Signed in with nothing: "No matches yet. Your record starts here." and a dark disc for the rival | 220 to 231 | | `mp-hub-signed-empty-<w>` |
| Already played | Not applicable: the tab has no daily state | | | |

### Entering a room

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Setting up your room | "Create room" sets `onlineAutoCreate` and opens `OnlineEntry`, which calls `create_room` at once and shows a spinner | OnlineMultiplayer.jsx:180 to 188 | `.screen`, `.avatar-spinner`, inline styles | `mp-lobby-creating-<w>` |
| Create failed | `create_room` returns an error: the entry's choice screen with the error under the buttons | 53 to 69, 190 to 270 (error 268) | `.page-hdr`, `.back-btn`, `.page-title`, `.btn-3d`, `.btn`, inline styles | `mp-lobby-create-failed-<w>` |
| Connecting to room | The room row has not answered | 528, 948 to 960 | `.page-hdr`, `.page-title` (no back button) | `mp-lobby-loading-<w>` |
| Room closed | `game_rooms` has no open row for the code (`errorKind 'gone'`) | 527, 967 to 1035 (wave 1002, Daily 7 door 1012) | `.btn-3d`, inline styles | `mp-lobby-room-gone-<w>` |
| Couldn't load room | `game_rooms` errors (`errorKind 'fetch'`): Try again and Back to Home | 527, 965, 967 to 1035 | as above | `mp-lobby-load-failed-<w>` |

### The lobby

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Host alone | Room `lobby`, one player (you, the host); open seats; Start disabled with "Waiting for at least one more player" | 631 to 945 (needOne 921 to 926) | `.screen`, `.page-hdr`, `.ds-eyebrow`, `.btn-3d`, `.btn`, otherwise inline styles | `mp-lobby-host-alone-<w>`, `mp-lobby-host-alone-foot-<w>` |
| Host, two players | Start enabled; the count turns green at 2 | 759, 915 to 920 | as above | `mp-lobby-host-two-<w>`, `mp-lobby-host-two-foot-<w>` |
| Full room, long names | Eight players, 8 of 8, no open seat | 765 to 795 | as above | `mp-lobby-host-full-long-names-<w>` |
| A member, not the host | No topic, format or Start; "Waiting? Play today's Daily 7" door on top | 691 to 697 | as above | `mp-lobby-member-<w>` |
| Editing your name | "Playing as …" opens a field and a green Save | 804 to 834 | inline styles | not captured |
| Reconnecting | The realtime channel is closed or errored for two seconds: "Reconnecting…" at the top right | 293 to 300, 636 to 640 | inline style, 11px | `mp-lobby-reconnecting-<w>` |
| Host left | Realtime shows the host gone | 642 to 680 (text at 654) | inline styles | not captured (needs realtime) |
| Start failed or roster changed | `start_game` errors or the roster moved | 473 to 513, 930 | inline style `#ef4444` | not captured (needs the start call) |
| Copied | Tap the code or Share invite link (clipboard path in a browser) | 411 to 422, 751 | inline style | not captured |
| Spanish | `biq_lang=es` | | | `mp-lobby-host-two-es-<w>` |
| Large text | zoom 1.3 stand-in | | | `mp-lobby-host-two-large-text-<w>` |

### A room in play and a finished room (mocked rows)

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Question, before answering | Room `playing`, `current_question` 0, every `answered_question` -1 | 530 to 541, 2178 onward; QuestionView 2983; ScoreBar 3191; timer 2886 | `.mp-question` and inline styles | `mp-room-question-<w>` |
| Game over, you won | Room `ended` with scores; confetti | 529, 1298 onward (confetti 1784, emoji 1791, podium 1866 to 1890, chasing pack 1900, AddFriendRow 1092, Play again 1974 onward) | `.mp-go-emoji`, `.mp-go-winner`, `.mp-go-headline`, `.mp-podium`, `.mp-podium-col`, `.mp-podium-who`, `.mp-podium-block`, `.mp-go-actions` | `mp-room-ended-won-<w>` |
| Game over, you lost, long names | Another player won | as above | as above | `mp-room-ended-lost-long-names-<w>` |
| Left before it started | `gameEverStarted` false (`src/lib/mpRoom.js:29`): wave and "nothing scored" | 1791 to 1797 | | not captured |
| Survival draw, head-to-head line | Survival rooms and a two-player history | 1800 onward, 1842 | | not captured |

## 2. How to reach each state

Every state starts from `/play?tab=online` on the production build, with the clock moved back 5 days and analytics consent denied. A guest is the harness default: `ballIQ_guestMode=true`, `biq_onboarded=1`.

**Signed in.** These states remove `ballIQ_guestMode` and write a made-up session under `sb-blcisypmngimqkwxrrdm-auth-token`, once per tab. The session is a JWT-shaped token for user `00000000-0000-4000-8000-000000000001`, refresh token `test-refresh`. Every `/auth/v1/` call is answered by a `page.route` in the module: `/user` returns that user. The recipe is batch 4's; nothing is sent anywhere real. `profiles` answers the user with username "Alex", or "Kristoffer Haugland-Johansen" for long names.

**The record.** It comes from local storage, not the server: `biq_mp_history` holds a JSON list, newest first. Each item is `{ roomId, at, mode: 'race', won, myScore, myMetric, opponents: [{ id, name, avatar, score, m }] }`. The module builds seven, with a 4-win streak at the front.

**The other data:**
- **Friends:** `friendships` returns accepted rows, each with `requester` and `addressee` objects.
- **League:** `rpc/get_my_leagues` returns one league with `members: 6`, `my_rank: 2`, `my_points: 84`, `leader_name` and `gap: 13`, with `biq_league_member=1`.

**Join by code.** Tap the field, type `K7M4QX`, tap Join.
- A guest's code goes to `rpc/room_lookup`:
  - `{ found: false }` gives no such room.
  - `{ found: true, state: 'lobby', players: 8, capacity: 8 }` gives full.
  - `players: 2` gives the join sheet.
- A signed-in code goes to `rpc/join_room`:
  - It returns `{ room_id, code }` to enter the lobby.
  - A 404 with `{ code: 'P0002' }` shows the "no room" text.

**Create.** Tap "Create room". `rpc/create_room` returns `{ code, room_id }`.
- Setting up: the module holds `create_room` unanswered.
- Create failed: it answers 400.

**The lobby.** It reads `game_rooms`, then `room_players`, through REST:
- `game_rooms` answers a room row (`maybeSingle`, so an object when the request asks for one) with `host_id`, `state`, `mode`, `capacity`, `current_question`, `questions` and `started_at`.
- `room_players` answers player rows with `user_id`, `name`, `avatar`, `score`, `streak`, `best_streak`, `ready`, `eliminated_at_q`, `joined_at`, and `answered_question: -1`, which is the column's default. With null, the client takes every player as answered and goes straight to the reveal.
- You are the host when `host_id` is the test user.

**Loading and failure:**
- Loading: `game_rooms` is held unanswered.
- Room closed: `game_rooms` answers no row.
- Couldn't load: it answers 500.
- Reconnecting: wait 3.5 seconds; the harness aborts the realtime socket, so the channel errors and the banner appears after its two-second grace.

**Mocked rooms.** The filter `.neq('state','ended')` is the server's job, so a mocked row can carry any state. A row with `state: 'playing'` and two made-up questions draws the question. A row with `state: 'ended'`, `started_at` and scores draws the finish. The questions are made up for this test, not from the bank and not a daily.

**Spanish:** `biq_lang=es`. **Large text:** the harness `textScale: 1.3` (zoom on html).

## 3. Capture script

`lib/batch-5/multiplayer.mjs` covers 34 states at both widths:
- **Tab (17):** guest, guest-foot, guest-code-typed, guest-code-no-room, guest-code-full, guest-join-gate, guest-es, signed-empty, signed-empty-foot, signed-record, signed-record-foot, signed-long-names, signed-friends, signed-league, signed-join-error, signed-record-es and signed-record-large-text.
- **Lobby (14):** creating, create-failed, host-alone, host-alone-foot, host-two, host-two-foot, host-full-long-names, member, loading, room-gone, load-failed, reconnecting, host-two-es and host-two-large-text.
- **Room (3):** question, ended-won and ended-lost-long-names.

Run it on the Mac with `BIQ_ONLY=mp-hub,mp-lobby,mp-room node docs/impeccable-groundwork/capture-batch-5.mjs`.

What the measurements showed in this run (WebKit on Linux; the Mac run should confirm):
- **Fonts.** Inter everywhere, except JetBrains Mono on the room code in the lobby (`OnlineMultiplayer.jsx:711`), on a typed code in the field (`onlineHub.css:71`) and on the code in the join sheet (`App.jsx:8345`).
- **Taps under 44 (the measurement counts element boxes only):**
  - Lobby "Share invite link": 36 tall.
  - Topic "Change": 82x34.
  - "Back to Home" on the room closed and couldn't load screens: 180x39.
  - "Add friend" on the finish: 96x32.
  - Rematch and Challenge on the tab are 36 to the eye, but an invisible `::after` makes them 44 (`onlineHub.css:98 to 99`). Not a defect.
- **Cut text.** Only the long names on one-line rows, cut with an ellipsis as designed: the VS names, recent opponents, friends, the league name and the score chips in a room.
  - At 320, the league row's grey line drops "· 13 behind Kristoffer" to "2nd", as `LeagueHomeCard` intends.
  - In Spanish the lobby topic "Mixto: todos los temas" is cut at 393.
- **Off the right edge:**
  - At 320, the room's score bar scrolls sideways: the third player's chip starts at x 281 and runs to 362 (`overflowX: auto`, `OnlineMultiplayer.jsx:3197`).
  - Under the large-text stand-in, the site's app bar loses "Profile" past the edge at 393, and in the lobby the topic's Change button runs past the edge at 320.
- **Scroll heights:**
  - Guest tab: 852 at 393 (no scroll), 821 at 320.
  - Signed-in tab with a record: 1084.
  - Lobby with two players: 1073 at 393 and 1100 at 320. Start game is below the first screen at 320 in every lobby state.
- **Font sizes in use:**
  - Lobby: 10.5, 11, 12, 12.5, 13, 13.5, 14, 15, 16, 19, 36 and 46px.
  - Signed-in tab: 11, 12, 12.5, 13, 13.5, 14, 15, 16, 20, 24, 28 and 46px.
  - Finished room: 11, 11.5, 12.5, 13, 14, 14.5, 15, 18, 19, 20, 22, 46 and 48px.

## 4. Impeccable rules that bear on it

- critique-rubric.md: "Fix: Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted."
- critique-rubric.md: "Error messages should use plain language, precisely indicate the problem, and constructively suggest a solution." and "Plain language error messages (no error codes for users)".
- critique-rubric.md: "Are touch targets at least 44×44pt?"
- critique-rubric.md: "Empty states that show nothing useful ("No results" with no guidance)".
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight."
- craft-floor.md: "**States:** hover, disabled, loading, error, empty."
- craft-floor.md: "A kicker or eyebrow above a heading. This one is a ban, not a default".
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- quieter.md: "Remove decorative elements: Gradients, shadows, patterns, textures that don't serve purpose".
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- typeset.md: "Keep repeated roles consistent across screens and states."

House rules:
- **One loud thing.** "one loud thing on the screen: the solid green on the pitch card" (`onlineHub.css:9`; also `OnlineHubTab.jsx:40`).
- **The One Accent Rule.** Green means play or right (DESIGN.md, Colors, "The One Accent Rule").
- **Type sizes.** The house set is 11 / 13.5 / 16 / 20 / 24 (`src/screens/signedProfile.css:16`; the header name at 20, `src/app.css:4100`), and DESIGN.md has its own ramp.
- **Inter only.** "JetBrains Mono, 700, only for numbers a player watches change inside a game" (DESIGN.md, Typography).
- **16px floor for a field.** "Never drop a focusable field below 16" (`OnlineHubTab.jsx:129 to 136`).
- **Contrast.** "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text." (DESIGN.md, Colors).
- **Tokens.** The palette lives in `src/design/tokens.css`.

## 5. What is already wrong from the code alone

Facts, with file:line. No redesigns.

1. **Emoji standing in for icons:**
   - ⚔️ on the entry screen (`OnlineMultiplayer.jsx:198`).
   - 👋 and ⚠️ on room closed and couldn't load (1002).
   - A trophy or wave emoji over the finish headline (1791).
   - 🥇🥈🥉 on the podium blocks (1888).
   - ⚔️ on the head-to-head line (1842).
   - 🔑 in the "Join with Code" string (`src/i18n/en.js:1617`).
   - ⚡ in "+N XP earned" (`en.js:1710`).
2. **More than one solid green on one screen:**
   - Typing a code on the tab turns Join solid green (`onlineHub.css:74`) while "Create room" or "Challenge your friends" (`onlineHub.css:37`) is already solid green. In a browser the site header's "Get app" is a third. After an error Join stays solid green, because `is-on` only checks the code's length (`OnlineHubTab.jsx:156`).
   - In the lobby, the name editor's Save is a solid green pill with a green glow (`OnlineMultiplayer.jsx:823`) above the solid green Start (`.btn-3d`, 915).
   - On the finish every "Add friend" is solid green (1282 to 1283), one per opponent.
3. **The lobby has no back button while it connects.** `LobbyLoading` draws the title and "Connecting to room…" only (948 to 960). A room that never answers leaves only the site's own navigation.
4. **The raw server message shows to English players.** `mpErrorText` returns the error string itself when the language is English (965); the test showed "test: server error" under "Couldn't load room". The signed-in join also shows the server's own English text for an unknown error (`App.jsx:7227`).
5. **Text under 12px** (DESIGN.md's floor):
   - "Room code" and "tap to copy" at 10.5 (`OnlineMultiplayer.jsx:702`, 721).
   - "(you)", "Host" and "Reconnecting…" at 11 (776, 777, 637).
   - The format tile's line at 11.5 (892).
   - The section names on the tab at 11, uppercase (`onlineHub.css:59`).
6. **Sizes outside the house set** (11 / 13.5 / 16 / 20 / 24):
   - On the tab: the title 28 (`onlineHub.css:15`), the question 25 (24), the pitch line 14.5 (25), the podium numbers 30 (34), the join button 15 (72), the pills 13 (98), the code 17 (71), the league name 14 at weight 900 (105), the join note 12 (75).
   - In the lobby: 36 for the code (710), 15, 14, 13, 12.5, 12 and 19, all inline.
   - On the entry screen: 46 for the emoji and 21 for its heading (198 to 199).
7. **Colours outside the tokens:**
   - `#FFD34D` for the podium's first place and the win streak (`onlineHub.css:33`, 35, 50; the token is `--amber` `#FFC107`).
   - `#FF6B6B` for the join error (76).
   - `#8AE042` and `#5E6270` on the league row (107, 109).
   - `rgba(255,170,0,…)` on the league icon (102).
   - The pitch stripes `#092B1B` and `#0B3421` (23).
   - In the lobby: `#5F9E3B` (892), `#0a1a00` (823) and `#ef4444` (268, 930, 2925, 2953).
8. **A gradient as a surface.** The pitch card is a repeating linear gradient (`onlineHub.css:23`). DESIGN.md: "no lifted blacks, no gradients, no glows". The lobby's Save button and Start also carry green glows (`OnlineMultiplayer.jsx:823`; `.btn-3d` with `--btn-glow` in `src/app.css:197`).
9. **Eyebrows over content in the lobby.** "Players", "Topic" and "Format" use `.ds-eyebrow` (758, 857, 875), the uppercase 11px label. The house kit uses the same small spaced capitals for section names on the tab (`onlineHub.css:59`), so this may be the house's own rule; craft-floor.md bans an eyebrow over a heading. Both are cited for the review to rule on.
10. **Taps under 44:**
    - "Change" on the topic: 34 tall (864).
    - "Share invite link": 36 (728 to 749).
    - "Back to Home" on the two lobby error screens: 39 (1022 to 1033).
    - "Add friend": 32 (1277 to 1289).
    - None of these has an invisible hit box, as the tab's pills do.
11. **The lobby is drawn almost entirely in inline styles,** apart from `.page-hdr`, `.ds-eyebrow`, `.btn-3d` and `.btn` (631 to 945). The tab moved to "Home's kit" on 25 Nov 2026 (`OnlineHubTab.jsx:20`), so the two screens a player moves between in one tap use two different systems:
    - The tab has filled cards with no outline. The lobby has outlined cards (`1px solid var(--border)`, 701 onward).
    - The tab's back tiles are 14 radius. The lobby uses `.back-btn`.
12. **A guest's code loses four letters silently.** The field accepts any of A to Z and 0 to 9 (`OnlineHubTab.jsx:141`). The guest path then drops I, O, 0 and 1 before the lookup (`App.jsx:7203`); the signed-in path keeps them (7215). A guest typing one of those four gets a shorter code and the "no room" answer, not "check the code".
13. **"Pass and play" and "Multijugador local" name the same row.** In Spanish the row and the setup screen say "Multijugador local" (`src/i18n/es.js:102`, 1165), which reads as a kind of the online mode beside "Multijugador" in the tab bar. A wording fact for the review, not a defect in itself.

Contrast, computed from the hexes:
- Every text pair on the pitch card passes. The grey line is 8.2 to 8.9, the empty rival's name 5.9 to 6.4, the record labels 7.5 to 8.1 and the VS mark 4.6 to 4.9 (20px, large text).
- The format tile's selected line `#5F9E3B` on its tint is 4.78, passing at 11.5px.
- The league chevron `#5E6270` on the card is 3.0, enough for an icon but not for text.
