# Batch 8: The Profile tab on a phone, refreshed on current main

This note refreshes `batch-5-profile.md` on current main (origin/main at 300497f7, 3 December 2026). The wide-window Profile is in its own note, `batch-8-profile-wide.md`.

Source: `src/screens/ProfileScreen.jsx` (`ProfileScreenImpl` from line 1530, `signedPhone` from 2047, the three screens behind its rows 1975 to 2045, `MatesManage` 1401, `FriendProfileScreenImpl` 875), `src/screens/signedProfile.css`, `src/screens/guestProfile.css`, `src/components/BallIqCardFace.jsx`, `src/lib/ballIqCard.js`, and the shared rows in `src/app.css`.

States script: `lib/batch-8/profile.mjs` (screen name `profile`), run by `capture-batch-8.mjs`.

Capture status: WebKit (Playwright 1.64, Linux) on 3 December 2026 at 393x852 and 320x568: 56 ok, 0 skipped, 0 failed (28 states). Signed-in states use a made-up session and test data; nothing reaches a real server. No daily puzzle is opened, so the spoiler rule does not bite. The clock is moved back 5 days as everywhere in this groundwork.

What changed on main since batch 5 that touches this tab (all 2 December 2026):

- 4987dfb8: the card's league row (`.bq-pick`) gets a 44 point hit area.
- 6aa01759: the name button (`.gp-name`) gets a 44 point hit area.
- faeca9c7: "You are here" on the old journey uses `--grn-ink` on green.
- 7f5b3533: the mates seat's offline note now changes when the phone goes offline.
- 0b29f8e8: `hit44` on the name editor's tick and cross, the mate page's "more" button and the decline cross.
- 338f56d9: two Profile buttons draw in Inter.
- 829764ab: no badge under Next up.

## 1. States the player can see

Line numbers are on main. The 25 Nov 2026 redesign rulings (the not-signed-in column and the signed-in phone column) still stand; this note does not reopen them.

| State | Trigger | File:line | Capture name |
|---|---|---|---|
| Not signed in, new | a guest with no answers: the gold "not yet unlocked" card, "10 answers to unlock your card", the next open daily row, "Create free account" | ProfileScreen.jsx:2382-2420 (card), 2556-2570 (daily row, account) | `profile-guest-new-<w>` |
| Not signed in, part way | 6 answers in: "4 answers to unlock your card", six segments lit | ProfileScreen.jsx:2413 | `profile-guest-partway-<w>` |
| Not signed in, rated | 10 or more answers: the real card (`BallIqCardFace`), the daily row, the account button, a quiet "Share card", the old scouting report, the old journey and badges | ProfileScreen.jsx:2593, 2663, 2747, 2791 | `profile-guest-rated-<w>`, `profile-guest-rated-foot-<w>` |
| Signed in, rated | the kit card, MATES (own row, mates by rating, the "Add a mate" seat), NEXT UP, Badges | ProfileScreen.jsx:2047-2140 | `profile-signed-rated-<w>`, `profile-signed-rated-foot-<w>` |
| No mates | no friendships | ProfileScreen.jsx:2108 | `profile-signed-no-mates-<w>` |
| New account | signed in, no games: "?" on the card, dashes for the areas | BallIqCardFace.jsx:155-180 | `profile-signed-new-<w>` |
| The example card | the first visit of an account with no games: a pop-up gold card marked EXAMPLE | ProfileScreen.jsx:2277-2350 | `profile-signed-example-card-<w>` |
| Long names | the player "Kristoffer Haugland-Joh" and a mate "Maximilian Oberhausen-W" | signedProfile.css:81 (`.sp-mate-name`) | `profile-signed-long-names-<w>` |
| Name being edited | the name tapped: an input with a tick and a cross | ProfileScreen.jsx:2442 on; guestProfile.css:30-41 | `profile-signed-name-edit-<w>` |
| Mates failed to load | the friendships query fails: the seat says "Could not load" | ProfileScreen.jsx:2065-2066 | `profile-signed-mates-failed-<w>` |
| Offline | the same, then the phone goes offline: the orange banner, and the seat now says "Back when you're online" | ProfileScreen.jsx:2065-2066; app.css:1811 | `profile-signed-offline-<w>` |
| Own row still loading | the profile row held back: looks the same as loaded | ProfileScreen.jsx:2441 (unreached skeleton) | `profile-signed-own-row-pending-<w>` |
| Spanish | `biq_lang=es` | the i18n tables | `profile-signed-rated-es-<w>`, `profile-guest-new-es-<w>` |
| Large text | the harness's zoom 1.3 stand-in (main has no text-size setting of its own) | as above | `profile-signed-rated-large-text-<w>`, `profile-guest-new-large-text-<w>` |
| The ladder | NEXT UP's rank row tapped | ProfileScreen.jsx:1977-1995; signedProfile.css:101-125 | `profile-sub-ladder-<w>` |
| The badge wall | the Badges row tapped | ProfileScreen.jsx:2009-2040; signedProfile.css:126-140 | `profile-sub-badges-<w>` |
| A badge opened | a locked tile tapped | ProfileScreen.jsx:2025-2036 | `profile-sub-badge-open-<w>` |
| The mates screen | the seat tapped: search, INCOMING REQUESTS, YOUR MATES | ProfileScreen.jsx:1401-1528 | `profile-sub-mates-<w>` |
| Search results / no results | "jon" or "zzq" typed | ProfileScreen.jsx:1418-1436 | `profile-sub-mates-search-<w>`, `profile-sub-mates-no-results-<w>` |
| Mates screen, load failed | "Couldn't load your friends" and "Try again" | ProfileScreen.jsx:1490-1497 | `profile-sub-mates-failed-<w>` |
| A mate's page | a mate's row tapped: their card, the stat grid, their journey | ProfileScreen.jsx:875-1270; stat grid 1080-1090 | `profile-friend-profile-<w>` |
| A mate's page, stat grid | the same, scrolled to the first stat tile (new in batch 8) | ProfileScreen.jsx:1080-1090; app.css:1719-1727 | `profile-friend-profile-stats-<w>` |
| A mate's page, long name | "Maximilian Oberhausen-W" | ProfileScreen.jsx:1059 | `profile-friend-profile-long-name-<w>` |

Edge states: every state runs at 320. Large text, Spanish, empty (no mates, new account, no results), error (mates failing, twice) and offline are covered. Loading is not reachable on a normal load (see 5.13). The recalibration note (`RECAL_NOTE_EXPIRED`, ProfileScreen.jsx:41) is seeded away here; the wide note tries it and finds it expired for this clock.

Not captured, with the reason: the photo crop sheet (needs a real file pick) and the league picker sheet, as in batch 5.

## 2. How to reach each state

The same recipes as batch 5 (`batch-5-profile.md`, section 2), with two changes:

- **The day streak seed.** Batch 5 wrote `biq_login_streak` as a bare `4`. `liveStreak` (`src/lib/streak.js:43`) wants a record of `streak`, `lastDay` (a day number) and `best`, so a bare number reads as no streak and the screens drew a dash. `RATED_SEEDS` in `lib/batch-8/profile.mjs` now writes `{ streak: 4, lastDay: <today minus 5 days>, best: 9 }`. The phone column does not show the day streak, so the phone pictures do not change; the wide scouting report does (see `batch-8-profile-wide.md`).
- **friend-profile-stats (new):** sign in with three mates, open the first mate's page, and scroll to the first `.stat-tile`.

Every other state: open `/play?tab=profile` and wait for `.profile-screen`. Signed-in states write a made-up session before the app boots and answer `/auth/v1/*`, `profiles`, `friendships` and the stats reads in the page.

## 3. Capture script

```bash
BIQ_ONLY=profile node docs/impeccable-groundwork/capture-batch-8.mjs
```

`BIQ_STATES=friend-profile-stats,signed-rated` (new in this batch) runs only the named states. The harness changes for this batch are listed in `batch-8-profile-wide.md`, section 3.

What the measurements showed (WebKit on Linux, to be confirmed on the Mac):

- **Fonts:** every text run on every state is Inter. In batch 5 the mate page's "more" button and the example card's close drew in WebKit's default face.
- **Cut text:**
  - "NATIONS", "LEGENDS" and "RECORDS" on the guest card and a mate's card at 320: 66.9 to 69.8 wide in a 59 box.
  - A mate's name on their page: "Maximilian Oberhausen-W" is 391 wide in a 318 box at 393 and a 245 box at 320.
  - "Jonas Bakke" on the mates screen at 320: 97 in 83.
  - Under large text: the same three labels at both widths on the guest card and on the signed-in kit card, and "CLUBS" too on the guest card at 320.
- **Off the right edge:**
  - A mate's stat grid at 320: the third tile ("BEST SCORE") starts at 233 and is 100 wide, so it ends at 333 on a 320 screen. The grid is three equal columns (`app.css:1719`), and the key under each value does not wrap (`app.css:1727`). Seen in `profile-friend-profile-stats-320.png`.
  - Under large text at 393, the app bar's last tab and its label start at 316 and 349 and run past the edge (the app bar, not this tab).
- **Small taps (visible boxes; the check does not count invisible hit areas):**
  - Signed in: the name button 145 by 28 and the league row 149 by 40, each with a 44 point area (`guestProfile.css:34`, `app.css:4174`). The tick and cross and the "more" button, 36 by 36, carry `.hit44` (app.css:2264). Invite, Accept and Challenge, 36 tall, reach 44 through `signedProfile.css:74`.
  - Not signed in, rated (the old kit): the name is `.profile-name`, 181 by 24 (app.css:1520), with no hit area. The scouting report's "Play a Records & Managers quiz" button is 51 by 29 (ProfileScreen.jsx:2676), with none either.
- **Sizes under 12:** `.badge-name` 9, `.journey-badge` 10, `.badges-title` 10, the card eyebrow 10, EXAMPLE 10, the scouting sub-line 11.5, the section labels 11.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:

- craft-floor.md:9, Contrast: body text at 4.5:1 or more, large text at 3:1 or more.
- craft-floor.md:40: "Unicode glyphs or emoji standing in for an icon system."
- craft-floor.md:27: "A kicker or eyebrow above a heading. This one is a ban, not a default"
- critique-rubric.md:183: "Consistent terminology throughout the interface" (mates and friends)
- critique-rubric.md:48, Chunking: information in digestible groups of four or fewer.
- critique-rubric.md:50: "**Visual hierarchy**: Is it immediately clear what's most important on the screen?"
- critique-rubric.md:100-102, The Inconsistent Pattern: similar actions work differently in different places.
- critique-rubric.md:414: the stress tester "Tests edge cases intentionally (empty states, long strings, special characters)"
- critique-rubric.md:452, Casey: touch targets at least 44 by 44 points.

House rules:

- DESIGN.md:170: "Inter for everything a person reads."
- DESIGN.md:206: "The One Accent Rule." Green means press this to play, or you got it right.
- DESIGN.md:208: "nothing under 12px is user-facing text."
- `src/screens/signedProfile.css:16`: "type at 11 / 13.5 / 16 / 24 and nothing between".

## 5. What is wrong, against batch 5

Batch 5's fifteen findings, marked on current main, then the new ones.

1. **Card area labels cut at 320.** STILL OPEN. `BallIqCardFace.jsx:226` still sets the non-kit labels with `faceLabelType(r.abbr, 13)`. Measured: NATIONS 66.9, LEGENDS 67.9, RECORDS 69.8 in a 59 box, on the guest card and on a mate's card at 320. Under large text the kit card cuts them too, at both widths.
2. **A mate's name cut on their page.** STILL OPEN. `ProfileScreen.jsx:1059` keeps 30 with `nowrap` and an ellipsis: 391 wide in 318 at 393, and in 245 at 320.
3. **A requester's name cut on the mates screen at 320.** STILL OPEN. "Jonas Bakke" 97 in 83 (`guestProfile.css:72`).
4. **An emoji as an icon in the guest scouting report.** STILL OPEN. The Records row still falls back to `r.icon`, a bar-chart emoji (`ballIqCard.js:112`).
5. **Eyebrows.** STILL OPEN. "BALL IQ · GOLD", "BALL IQ · YOUR CARD", "SCOUTING REPORT", "YOUR JOURNEY", and the 11px uppercase MATES and NEXT UP.
6. **Glyph buttons not in Inter.** FIXED by 338f56d9: every measured run is Inter. The "more" button is still a vertical-ellipsis text glyph rather than a drawn icon (see 10 in the new list).
7. **Taps under 44.** FIXED by invisible hit areas in the signed-in column: the name button (6aa01759), the league row (4987dfb8), the tick, cross, "more" and decline (0b29f8e8). The visible marks are unchanged. STILL OPEN on the guest rated page, whose name button is the old `.profile-name`, 24 tall with no hit area (app.css:1520).
8. **Text under 12.** STILL OPEN. `.badge-name` 9 (app.css:1640), `.journey-badge` 10 (app.css:1568), `.badges-title` 10 (app.css:1575), the card eyebrow 10, EXAMPLE 10.
9. **"You are here" contrast.** FIXED by faeca9c7: `.journey-badge.current` is now `--grn-ink` on green (app.css:1569). The placeholder dots still pass the 3:1 floor for marks.
10. **Colours outside `tokens.css`.** STILL OPEN. `guestProfile.css` still has 4 lines with a raw six-digit hex colour and `signedProfile.css` 16. The offline banner is still `#F97316` (app.css:1811).
11. **Sizes outside the house set.** STILL OPEN. 92, 46, 86, 72, 64, 30 and 21 are all still drawn.
12. **The offline note on the mates seat.** FIXED by 7f5b3533. `profile-signed-offline-<w>` now shows "Back when you're online" under the seat.
13. **The card's Loading look cannot show.** STILL OPEN (unchanged, not a defect).
14. **The guest "rated" page is the pre-redesign kit.** STILL OPEN. Quiet "Share card", the old scouting report with its eyebrow and emoji, the old journey pills, 9px badge names.
15. **Green numbers on a mate's page.** STILL OPEN. "122 CORRECT" and "72% ACCURACY" are green (`ProfileScreen.jsx:1082, 1085`), and the guest scouting report's accuracy is green.

New in batch 8:

16. **NEW. A mate's stat grid runs off the screen at 320.** The third tile ends at x 333 (`profile-friend-profile-stats-320.png`). The grid is `1fr 1fr 1fr` (app.css:1719) with a no-wrap key (app.css:1727); the tile's content is wider than a third of 288.
17. **NEW. Large text at 320, signed in: the avatar overlaps the rating number** on the kit card (`profile-signed-rated-large-text-320.png`).
18. **NEW. Large text at 320, not signed in: the guest name breaks mid-word** and CLUBS is cut as well as the other three labels. The guest name is random per run, so the exact word changes.
19. **NEW. Two words for one thing.** The tab says "mates" (MATES, "Add a mate", YOUR MATES), but the same screen's empty and error lines say "No friends yet" and "Couldn't load your friends" (`pf.loadFail`, ProfileScreen.jsx:1493). The wide window says "friends" throughout.
20. **NEW. The offline banner sits over the rows.** It is fixed 92 points above the bottom (app.css:1811), so it covers whatever row is there. At 320 it covers "Share my card".
21. **NEW. While the own row is pending, the stand-in avatar is a different colour,** and a tie with a mate changes order once the real row lands (`profile-signed-own-row-pending-<w>` against `profile-signed-rated-<w>`).
22. **NEW. The guest part-way page offers "Share card" and a scouting report at 6 answers,** before the card is unlocked at 10 (`profile-guest-partway-<w>`).
23. **NEW (not listed in batch 5). A small play button in the guest scouting report.** "Play a Records & Managers quiz" is 51 by 29 with no hit area (ProfileScreen.jsx:2676).

## REVIEW

An Impeccable critique of the phone Profile as it stands on main, using `critique-rubric.md`. Scores are for the whole tab including the screens behind its rows.

**Cognitive load (critique-rubric.md:43-56).** Two failures: chunking (the guest rated page stacks card, daily row, account, share, report, journey and badges; critique-rubric.md:48) and visual hierarchy on the guest rated page and a mate's page, where several green numbers compete (critique-rubric.md:50). Moderate.

**Heuristics (critique-rubric.md:112-316).**

| Heuristic | Score | Why |
|---|---|---|
| 1 Visibility of system status | 3 | The offline seat note now changes; the pending own row gives no sign. |
| 2 Match with the real world | 3 | Plain words. "Scouting report" and "Ball IQ" need no explaining to this audience. |
| 3 User control and freedom | 3 | Every sub-screen has a back tile; the name edit has a cancel. |
| 4 Consistency and standards | 2 | Mates and friends; the guest rated page and a mate's page use the old kit while the signed-in column uses the new one. |
| 5 Error prevention | 3 | Little to get wrong here. |
| 6 Recognition over recall | 3 | Rows say what they open. |
| 7 Flexibility and efficiency | 3 | Challenge and Invite sit on the rows. |
| 8 Aesthetic and minimalist design | 2 | The signed-in column is clean; the old kit below the guest card and on a mate's page is noisy. |
| 9 Recover from errors | 3 | "Try again" on the mates screen; the seat explains itself. |
| 10 Help and documentation | n/a | A profile needs none. |
| Total | 25/36 | 69 percent: Acceptable, close to Good. |

**Personas.** Sam (critique-rubric.md:381-400) meets labels under 12 and a cut mate name, and under large text the card labels cut on every card. Casey (critique-rubric.md:436-452) is served by the new hit areas, but the offline banner sits over the row their thumb is on.

**Ranked findings, in plain words:**

1. **P1. A mate's page does not fit a small phone.** The stat grid runs off the right edge at 320, and the mate's long name is cut at both widths (16, 2).
2. **P1. The card cuts its own area names at 320** on the guest card and a mate's card, and on every card under large text (1, 17). The card is the thing people share.
3. **P2. The old kit still shows to guests with a rating and on every mate's page** (14, 15, 5, 8, 7, 23): eyebrows, 9 and 10 point text, an emoji icon, green numbers, and two small taps with no hit area. This is the part of the tab the 25 Nov redesign did not reach.
4. **P2. One word for one thing.** Pick mates or friends and use it on every line (19).
5. **P2. The offline banner covers a row** (20).
6. **P3. Small leftovers:** part-way guests offered sharing and a report before the unlock (22), the pending avatar colour (21), raw hex colours and off-set sizes (10, 11).

What got better since batch 5: fonts, the signed-in column's taps, "You are here" contrast and the offline note are fixed.
