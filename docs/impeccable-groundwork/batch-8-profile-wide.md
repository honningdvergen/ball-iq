# Batch 8: The Profile tab on a wide window (1024 and up)

Nothing has reviewed this layout before. Batches 1 to 7 ran at phone widths only, where it is hidden. This note covers it on current main (origin/main at 300497f7, 3 December 2026).

Source:

- Layout: `src/app.css:3253-3326` (the 1024-and-up grid), base rules at `src/app.css:324-332`, and the standalone switch at `src/app.css:3542-3543`.
- Header and left column: `src/screens/ProfileScreen.jsx:2153-2256`. That is the "Profile" heading (`.pd-hdr`), the rating card (`.pd-rating`) and the league grid (`.pd-leagues`).
- Right column: `ProfileScreen.jsx:2701-2734`, the scouting report (`.pd-scout`) and "Share profile card" (`.pd-share`).
- Below both: `ProfileScreen.jsx:2737` on, the journey ladder, `FriendsSection` (from line 653) and the badge grid (from 2791).
- The league icons: `FACE_ICONS` in `src/lib/ballIqCard.js:86-112`.

At 1024 and up the phone column (`.profile-mobile-identity`) is hidden. The screen becomes a grid: the heading on top, the left and right columns side by side, then one full-width column under both.

States script: `lib/batch-8/profile-wide.mjs` (screen name `profile-wide`), run by `capture-batch-8.mjs`. It borrows the seeds, mates and sign-in helpers from `lib/batch-8/profile.mjs`.

Capture status: WebKit (Playwright 1.64, Linux) on 3 December 2026 at 1024x768 and 1280x800, without WebKit's phone mode and without touch: 32 ok, 2 skipped, 0 failed (17 states). The skipped state is `signed-recal-note` at both sizes: the one-time recalibration note has expired for this clock (`RECAL_NOTE_EXPIRED`, ProfileScreen.jsx:41). Signed-in states use a made-up session; nothing reaches a real server. No daily puzzle is opened.

## 1. States the player can see

| State | Trigger | File:line | Capture name |
|---|---|---|---|
| Guest, new | not signed in, no answers: the heading, an avatar, the name, a cold-start line "Play a game to get your Ball IQ" in place of a number, the six league tiles with dashes, the scouting report, "Share profile card" | ProfileScreen.jsx:2153-2256 (2215 the cold-start line), 2701-2734 | `profile-wide-guest-new-<w>` |
| Guest, part way | 6 answers: the same cold-start line | ProfileScreen.jsx:2215 | `profile-wide-guest-partway-<w>` |
| Guest, rated | 10 or more answers: the number, the tier "GOLD", the league grid with ratings, the strongest one in green | ProfileScreen.jsx:2169-2256 | `profile-wide-guest-rated-<w>` |
| Guest, rated, below | scrolled to the end: the old journey and badges at full width | ProfileScreen.jsx:2737 on | `profile-wide-guest-rated-below-<w>` |
| Signed in, rated | the same top half for a signed-in player, then the ladder, the friends block and the badges | as above; FriendsSection 653 on | `profile-wide-signed-rated-<w>` |
| The ladder | scrolled to `.journey-section` | ProfileScreen.jsx:2747 | `profile-wide-signed-rated-ladder-<w>` |
| The friends block | scrolled to `.friends-section`: search, INCOMING REQUESTS with Accept and Decline, FRIENDS LEADERBOARD with Challenge on each row | ProfileScreen.jsx:653-870 | `profile-wide-signed-rated-friends-<w>` |
| The badges | scrolled to the end: "Badges, 2/12 earned" and the tile grid | ProfileScreen.jsx:2791 on | `profile-wide-signed-rated-badges-<w>` |
| Signed in, new | no games: the cold-start line, empty friends | as above | `profile-wide-signed-new-<w>` |
| Long names | "Kristoffer Haugland-Joh" and a long-named mate | as above | `profile-wide-signed-long-names-<w>` |
| Name being edited | the name tapped: an input with a tick and a cross | ProfileScreen.jsx:2192-2199 | `profile-wide-signed-name-edit-<w>` |
| Friends failed to load | the friendships query fails: a line and "Try again" | FriendsSection | `profile-wide-signed-mates-failed-<w>` |
| Recalibration note | a rated player before the note's end date | ProfileScreen.jsx:2224-2229 | `profile-wide-signed-recal-note-<w>` (skipped: expired) |
| Spanish | `biq_lang=es` | the i18n tables | `profile-wide-signed-rated-es-<w>` |
| Large text | the zoom 1.3 stand-in (main has no text-size setting of its own) | as above | `profile-wide-signed-rated-large-text-<w>` |
| A mate's page | a leaderboard row tapped | ProfileScreen.jsx:875-1270 | `profile-wide-friend-profile-<w>` |
| A mate's page, long name | the same with "Maximilian Oberhausen-W" | ProfileScreen.jsx:1059 | `profile-wide-friend-profile-long-name-<w>` |

Edge states: both sizes for every state. Empty (new guest, new account, no friends), error (friends failing), long names, Spanish and large text are covered. Loading: the name's skeleton (ProfileScreen.jsx:2191) is not reached, for the same reason as on the phone. Offline is not captured at this width. An installed app on a wide window (an iPad or a desktop PWA) gets the standalone rules at app.css:3542-3543, which this harness cannot fake.

## 2. How to reach each state

- Open `/play?tab=profile` at 1024x768 or 1280x800 and wait for `.pd-left`. Signed-in states also wait for `.friends-section`.
- Guests seed `NEW_STATS`, `PARTWAY_STATS` or `RATED_SEEDS` from `profile.mjs`. Signed-in states write the same made-up session and answer `profiles`, `friendships` and the stats reads in the page.
- `RATED_SEEDS` writes the day streak as a record, `{ streak: 4, lastDay: <today minus 5 days>, best: 9 }`. Batch 5's bare `4` read as no streak (`src/lib/streak.js:43`), and the scouting report then showed a dash. With the record it shows a flame emoji and "4".
- `signed-rated-ladder`, `-friends`, `-badges`: scroll to the section, or to the end.
- `signed-name-edit`: click the name button (`.pd-nrow button`).
- `signed-mates-failed`: the friendships read answers an error.
- `signed-recal-note`: remove the dismissal key; the state skips itself when no note draws.
- `friend-profile`, `friend-profile-long-name`: click the first `.friends-section .friends-row-tap`.

## 3. Capture script and harness changes

```bash
BIQ_ONLY=profile-wide node docs/impeccable-groundwork/capture-batch-8.mjs
```

Harness changes in this batch (`lib/harness.mjs`):

- **Two wide sizes:** `1024` (1024x768) and `1280` (1280x800). At 1000 and up the harness drops to device scale 1, turns off touch and turns off WebKit's phone mode, as a desktop browser would.
- **A state can name its own widths** (`widths: [1024, 1280]`). `BIQ_WIDTHS` still narrows the run.
- **A state can set `isMobile`** itself. The Settings reminder states use `isMobile: false`, because phone mode hides Web Push in WebKit.
- **`BIQ_STATES=a,b`** runs only the named states.

What the measurements showed (WebKit on Linux):

- **Fonts:** Inter everywhere.
- **Cut text:**
  - "Kristoffer Haugland-Joh" in the header at 1024 (261 in 258).
  - "Récords y entrenadores" in Spanish at 1024 (163 in 151).
  - A random guest name ("Unused Substitute") at 1024 (198 in 172).
  - Under large text, all six league names at 1024 (each box 108 wide) and "Records & Managers" at 1280.
- **Off the right edge:** none.
- **Small taps (visible boxes; this layout adds no hit areas):**
  - The name button, 26 tall at every width.
  - The name editor's tick and cross, 32 by 32.
  - The friends rows' tap area, 33 tall.
  - Accept and Decline, 36 tall; Challenge, 89 by 36.
  - "Try again", 81 by 29.
  - On a mate's page, the "more" button is 36 by 36 with its invisible hit area.
- **Sizes:** 9 (badge names), 10 (badge heading), 11 and 11.5 (eyebrows), 12, 13, 14, 15, 16, 18 (tier), 20, 22 (league icons), 27 (heading), 46, 60 (the number).
- **Height:** the signed-in page is 1876 tall at both sizes, so about two and a half screens at 1280x800.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:

- craft-floor.md:40: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight."
- craft-floor.md:27: "A kicker or eyebrow above a heading. This one is a ban, not a default"
- craft-floor.md:15: "**Browser surfaces:** the parts you did not draw still carry the design." (the default button border on leaderboard rows)
- critique-rubric.md:183: "Consistent terminology throughout the interface" (friends and mates)
- critique-rubric.md:184: "Same actions produce same results everywhere" (two rankings of the same mates)
- critique-rubric.md:50: "**Visual hierarchy**: Is it immediately clear what's most important on the screen?"
- critique-rubric.md:96-98, The Visual Noise Floor: one primary element, two or three secondary, everything else muted.
- critique-rubric.md:258-267, Aesthetic and minimalist design: purposeful use of colour and emphasis.

House rules:

- DESIGN.md:206: "The One Accent Rule." Green means press this to play, or you got it right.
- DESIGN.md:208: nothing under 12px is user-facing text.
- DESIGN.md:228: "Sentence case everywhere." Uppercase only in the 12px label.
- The 25 Nov 2026 signed-in phone design, and Alex's doubt about the scouting stats (ProfileScreen.jsx:1780-1783): "do they care about their accuracy, daystreak and longest run? I do not really think so".

## 5. What is wrong

All of these are NEW: no earlier batch looked at this width. Facts, with file:line; no redesigns.

1. **Emoji as icons, in four places.**
   - The league grid draws `FACE_ICONS` (ballIqCard.js:86-112) as 22px text (`ProfileScreen.jsx:2247`, `.pd-league-flag`). That is a black flag, a star, a globe, a shield, a scroll and a bar chart.
   - A magnifier emoji heads the scouting report (ProfileScreen.jsx:2716).
   - The day streak value is a flame emoji and the number (ProfileScreen.jsx:2710).
   - The avatar falls back to an emoji.
   - The phone column replaced all of these with Lucide icons on 25 Nov.
2. **Eyebrows:** "BALL IQ RATING" in green at 11.5, then "LEAGUE RATINGS", "SCOUTING REPORT", "FRIENDS LEADERBOARD", "INCOMING REQUESTS", all uppercase at 11 or 12.
3. **Green spent on everything.** There is no Play button on this page, yet green is spent on:
   - the eyebrow, the avatar ring and "GOLD" (18, weight 900);
   - the top league rating (`.pd-league-rating.is-top`) and the outlined "Share profile card";
   - four solid green buttons in the friends block (Accept and three Challenge, app.css:1602-1604);
   - the ladder's current row and its "You are here".
4. **A guest on a wide window loses the way in.** The hidden phone column held "Create free account", the next daily row and the unlock count. The wide header has none of them. The only path to an account is the site header's "Sign in".
5. **The cold-start line is wrong for a part-way guest.** "Play a game to get your Ball IQ" (`pf.cold`, ProfileScreen.jsx:2215) shows after six answers. The phone says "4 answers to unlock your card".
6. **"Share profile card" with nothing to share.** It shows for a new guest and a new account, with no rating (ProfileScreen.jsx:2730).
7. **Two rankings of the same mates.** The phone's MATES ranks by Ball IQ rating (ProfileScreen.jsx:1813). The wide "Friends leaderboard" ranks by total score (ProfileScreen.jsx:657-671). Switch widths and the order changes.
8. **Two words.** "Friends" here (`pf.lb`, `pf.incoming`), "mates" on the phone.
9. **Leaderboard rows draw a browser border.** `button.friends-lb-row` (app.css:1594, ProfileScreen.jsx:858) resets the font but not the border. WebKit draws its default 2px light border on each row; only the player's own row, a `div`, has none.
10. **Two badge counts.** Wide: "Badges", a dash, "2/12 earned" (`pf.badges`) at 10px with 9px tile names. Phone: "2 of 11". The wide grid draws every entry of `BADGE_DEFS` (ProfileScreen.jsx:101, used at 2802). The phone wall draws `PHONE_BADGES`, the same list filtered to badges that can still be earned (ProfileScreen.jsx:1360). So one badge shows on a laptop that a phone hides.
11. **One short name among full ones.** "Champions Lg" (`pf.ucl`, en.js:890) beside "Premier League", "International" and "Clubs worldwide".
12. **Cut text** (section 3): the long player name at 1024, a Spanish league name at 1024, and every league name under large text at 1024. The league name is `nowrap` with an ellipsis in a third of the left column.
13. **Small taps with no hit area** (section 3). On a desktop a mouse copes. But 1024 is also an iPad in landscape, a touch screen:
    - the name button, 26 tall;
    - the tick and cross, 32 by 32 text glyphs with a green glow (ProfileScreen.jsx:2192-2197);
    - friends rows, 33 tall;
    - Accept, Decline and Challenge, 36 tall;
    - "Try again", 29 tall.
14. **A mate's page is the phone page stretched.** The card fills the whole column, so the big number and the area values sit far apart. The stat grid wraps three plus two. The name, 30 at weight 900, has room here and is not cut.
15. **Layout gaps.**
    - The right column ends after the scouting report and one button, leaving a tall empty space beside the league grid.
    - The ladder runs the full width with its pills far to the right.
    - The "Profile" heading sits tight under the app bar.
16. **The scouting report keeps what Alex questioned.** Accuracy, day streak and best run are still the right column's rows (ProfileScreen.jsx:2701-2734). The 25 Nov phone design dropped them for that reason (ProfileScreen.jsx:1780-1783).
17. **Text under 12:** badge names 9, the badge heading 10, eyebrows 11 and 11.5.
18. **The recalibration note** could not be captured; it has expired for this clock (skipped).

## REVIEW

An Impeccable critique of the wide Profile, using `critique-rubric.md`. This is the first look at this layout.

**Cognitive load (critique-rubric.md:43-56).** Four failures:

- single focus: nothing on the page is the thing to do;
- chunking: the six-tile grid, the scouting rows and the five-part lower column;
- visual hierarchy: green on a dozen things, so nothing leads (critique-rubric.md:50, 96-98);
- progressive disclosure: everything is open at once, and the friends block repeats what the phone keeps behind a row.

High.

**Heuristics (critique-rubric.md:112-316).**

| Heuristic | Score | Why |
|---|---|---|
| 1 Visibility of system status | 2 | The cold-start line hides a guest's progress; the unlock count is gone. |
| 2 Match with the real world | 3 | Plain words, but "Champions Lg" and emoji stand in for labels and icons. |
| 3 User control and freedom | 3 | Name edit cancels; a mate's page has a back. |
| 4 Consistency and standards | 1 | Different icons, words, ranking, badge count and button look from the phone; default browser borders. |
| 5 Error prevention | 3 | Little to get wrong. |
| 6 Recognition over recall | 3 | Labels are present. |
| 7 Flexibility and efficiency | 3 | Challenge on every row. |
| 8 Aesthetic and minimalist design | 1 | Emoji, eyebrows, green everywhere, empty columns, a stretched mate page. |
| 9 Recover from errors | 3 | "Try again" on the friends block. |
| 10 Help and documentation | n/a | A profile needs none. |
| Total | 22/36 | 61 percent: Acceptable. |

**Personas.**

- Jordan, the first-timer (critique-rubric.md:354), on a laptop as a guest, sees no way to make an account on the page and a line telling them to play a game they have already played.
- Sam (critique-rubric.md:381-400) meets 9 and 10 point text and cut league names under zoom.
- Alex, the power user (critique-rubric.md:326), finds mates in a different order from the phone.

**Ranked findings, in plain words:**

1. **P1. The wide page is a different product from the phone page.**
   - Emoji icons where the phone has drawn ones.
   - A friends leaderboard ranked by a different number.
   - "Friends" for "mates", and a badge the phone hides.
   - Eyebrows the phone dropped. (1, 2, 7, 8, 10)
   - The 25 Nov phone design is the reference; this layout predates it.
2. **P1. A guest on a laptop cannot see how to keep their progress or how far they are from a card** (4, 5). The phone shows both.
3. **P2. Green has no meaning here.** A dozen green marks and four solid green buttons, none of them Play (3).
4. **P2. Rows draw the browser's default border** (9). One line of CSS.
5. **P2. Cut league names and the long player name** at 1024 and under large text (12); "Champions Lg" (11).
6. **P2. Touch-sized taps on an iPad in landscape:** the name, tick and cross, rows and buttons are under 44 (13).
7. **P3. Layout:** the empty right column, the full-width ladder, a stretched mate page, the cramped heading (14, 15).
8. **P3. The scouting stats Alex doubted are still the right column** (16). A ruling for Alex, not a fix.
