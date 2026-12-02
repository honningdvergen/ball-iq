# Batch 5: The Profile tab (groundwork for an Impeccable review)

Source: `src/screens/ProfileScreen.jsx` (`ProfileScreenImpl` from line 1529, `signedPhone` 2035 to 2132, the three screens behind its rows 1951 to 2033, `MatesManage` 1400, `FriendProfileScreenImpl` 875, `BlockedUsersScreenImpl` 1273), `src/screens/signedProfile.css`, `src/screens/guestProfile.css`, `src/components/BallIqCardFace.jsx`, the shared rows in `src/app.css` (`.todays-seven-secondary`, `.t7s-*`, `.journey-*`, `.badge-*`).
States script: `lib/batch-5/profile.mjs` (screen name `profile`), run by `capture-batch-5.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 54 ok, 0 skipped (27 states). Signed-in states use a made-up session and test data; nothing reaches a real server. Not captured, with the reason: the photo crop sheet (needs a real file pick), the league picker sheet (a tap on the card's first row; easy to add), the scouting report rows for a signed-in player on a wide window (the >=1024 layout is out of scope here), the blocked-users screen (it opens from Settings; see the Settings note), and the app-store rating line (native only).

The Profile was redesigned on 25 Nov 2026 with Alex's approval of two drawings: the not-signed-in column ("good, build when ready please", `ProfileScreen.jsx:1537-1567`) and the signed-in phone column ("Yes, build it", `signedProfile.css:1-6`). This note does not reopen those rulings; it lists every state so the ones never looked at can be ruled on.

## 1. States the player can see

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Not signed in, new | a guest with under 10 answers and none yet; the card in gold "not yet unlocked", six areas ending in two dots, "10 answers to unlock your card", ten segments; one row for today's next open daily; "Create free account"; "Keeps your card on any phone · Sign in" | ProfileScreen.jsx:2366-2410 (card), 2536-2557 (daily row, account) | `.gp-card`, `.gp-eye`, `.gp-hero`, `.gp-name`, `.gp-sub`, `.gp-face`, `.gp-areas`, `.gp-area`, `.gp-unlock`, `.gp-seg`, `.gp-list`, `.gp-cta`, `.gp-alt` | `profile-guest-new-<w>` |
| Not signed in, part way | the same with 6 answers in: "4 answers to unlock your card", six segments lit | ProfileScreen.jsx:2367-2368, 2402-2404 | `.gp-seg i.is-on` | `profile-guest-partway-<w>` |
| Not signed in, rated | 10 or more answers: the real card (`BallIqCardFace`, not the kit) in its tier's colours, then the daily row, the account button, a quiet "Share card", the old scouting report, the old journey and badges | ProfileScreen.jsx:2458-2506, 2554, 2580-2583, 2651-2700, 2747, 2779 | `BallIqCardFace` inline styles, `.card-actions`, `.card-action-primary`, `.scouting-report`, `.ds-eyebrow`, `.journey-row`, `.journey-badge`, `.badges-section`, `.badge-tile`, `.badge-name` | `profile-guest-rated-<w>`, `profile-guest-rated-foot-<w>` |
| Signed in, rated | the kit card (`kit`) with the number, face, name with a pencil, one line ("Continental · Premier League Specialist"), six areas, "Share my card" inside the card; MATES (own row among mates, best rating first, then the "Add a mate" seat with Invite); NEXT UP (next rank, the weakest rated area with Play); Badges "n of m" | ProfileScreen.jsx:2035-2132, 2441-2507 | `.sp`, `.sp-face`, `.sp-share`, `.home-section-title`, `.sp-mates`, `.sp-mate`, `.is-me`, `.sp-pos`, `.sp-av`, `.sp-mate-name`, `.sp-val`, `.sp-seat`, `.sp-seat-open`, `.sp-invite`, `.gp-list`, `.todays-seven-secondary`, `.t7s-*`, `.mp-row-chev` | `profile-signed-rated-<w>`, `profile-signed-rated-foot-<w>` |
| A mate's request waiting | an incoming pending friendship: the seat's note turns green, "1 request waiting" | ProfileScreen.jsx:2045, 2063, 2096 | `.sp-seat-body i` | in `profile-signed-rated-<w>` |
| No mates | no friendships: the own row (place 1) and the seat | ProfileScreen.jsx:2042, 2092-2099 | as above | `profile-signed-no-mates-<w>` |
| New account | signed in, no games: the card shows "?" over "ANSWER 10 TO GET RATED", dashes for the areas, NEXT UP has the first rank and "Badges 1 of 11" | BallIqCardFace.jsx:155-180; ProfileScreen.jsx:2101-2117 | `BallIqCardFace` | `profile-signed-new-<w>` |
| The example card | the first visit of an account with no games: a pop-up "EXAMPLE" gold card, a close button, "Play today's 7 to start mine" | ProfileScreen.jsx:2273-2345 | `.modal-overlay` and inline styles | `profile-signed-example-card-<w>` |
| Long names | the player named "Kristoffer Haugland-Joh" (the 24-character limit, `slice(0, 24)` at ProfileScreen.jsx:2378 and 2432) and a mate "Maximilian Oberhausen-W" | signedProfile.css:75-91 | `.sp-mate-name` | `profile-signed-long-names-<w>` |
| Name being edited | the pencil tapped: an input with a green tick and a grey cross | ProfileScreen.jsx (kitName, the `editingName` branch), guestProfile.css:30-38 | `.gp-name-edit`, `.profile-name-input`, `.gp-name-ok`, `.gp-name-no` | `profile-signed-name-edit-<w>` |
| Mates failed to load | the friendships query fails: the seat says "Could not load" in grey | ProfileScreen.jsx:2048, 2063 | `.sp-seat-body i.is-fail` | `profile-signed-mates-failed-<w>` |
| Offline | as above, then the phone goes offline: the app's orange banner "You're offline. Your progress will sync when you're back." The seat's note should read "Back when you're online" (ProfileScreen.jsx:2052-2063); in this capture it still said "Could not load" (see 5.12) | app.css:1793 | `.offline-banner` | `profile-signed-offline-<w>` |
| Own row still loading | the player's profile row held back 20 s: looks the same as loaded. The card's "Loading" look (`pf.loading`, ProfileScreen.jsx:2471) is not reached, because `useAuth` sets a stand-in profile at once (useAuth.jsx:531-533) | ProfileScreen.jsx:1700 | as signed in | `profile-signed-own-row-pending-<w>` |
| Spanish | `biq_lang=es`, signed in and not signed in | the i18n tables | as above | `profile-signed-rated-es-<w>`, `profile-guest-new-es-<w>` |
| Large text | the harness's zoom 1.3 stand-in | as above | as above | `profile-signed-rated-large-text-<w>`, `profile-guest-new-large-text-<w>` |
| The ladder | NEXT UP's rank row tapped: a back arrow in the strip, a gold card "YOUR JOURNEY / Continental / 2,350 XP / bar / 650 XP to Cult Hero", then every rank with a dot, "You are here" on the current one | ProfileScreen.jsx:1960-1987; signedProfile.css:100-124 | `.sp-sub`, `.sp-top`, `.sp-jy`, `.sp-bar`, `.sp-bar-note`, `.sp-ladder`, `.sp-rung`, `.sp-dot`, `.sp-rung-body` | `profile-sub-ladder-<w>` |
| The badge wall | the Badges row tapped: "BADGES · 2 OF 11", a grid of tiles, earned ones in their colour | ProfileScreen.jsx:1989-2027; signedProfile.css:126-140 | `.sp-wall`, `.sp-badge`, `.is-earned`, `.sp-badge-ic`, `.sp-badge-name` | `profile-sub-badges-<w>` |
| A badge opened | a locked tile tapped: a row under the wall with its name, what earns it and "Locked" | ProfileScreen.jsx:2013-2024 | `.sp-badge.is-open`, `.sp-badge-detail`, `.sp-tag` | `profile-sub-badge-open-<w>` |
| The mates screen | the seat tapped: a search field, INCOMING REQUESTS (Accept, a round cross), YOUR MATES · 3 (Challenge) | ProfileScreen.jsx:1400-1527, 2028-2033 | `.sp-field`, `.sp-note`, `.mp-row`, `.t7s-cta`, `.sp-quiet`, `.sp-no` | `profile-sub-mates-<w>` |
| Search results | "jon" typed: rows with "Add" | ProfileScreen.jsx:1416-1435 | `.sp-gap`, `.mp-row` | `profile-sub-mates-search-<w>` |
| No results | "zzq" typed: "No players found, try a different username" and a tip | ProfileScreen.jsx:1423 | `.sp-note` | `profile-sub-mates-no-results-<w>` |
| Mates screen, load failed | the friendships query fails: "Couldn't load your friends, check your connection." and "Try again" | ProfileScreen.jsx:1488-1496 | `.sp-fail` | `profile-sub-mates-failed-<w>` |
| A mate's page | a mate's row tapped: a back tile and a "more" button, the mate's card (not the kit), a five-tile stat grid, "<name>'s Journey" | ProfileScreen.jsx:875-1270, 1050-1066 | `.page-hdr`, `BallIqCardFace`, `.journey-row` | `profile-friend-profile-<w>` |
| A mate's page, long name | "Maximilian Oberhausen-W" | ProfileScreen.jsx:1058 | inline style | `profile-friend-profile-long-name-<w>` |

Edge states:

- **320 wide:** every state above is captured at 320.
- **Large text:** two states; see section 3.
- **Spanish:** two states.
- **Empty:** no mates, a new account, no search results, the guest card before any answer.
- **Loading:** not reachable on a normal load (see "Own row still loading").
- **Error:** the mates load failing, on the page and on the mates screen.
- **Offline:** one state.
- **Signed out:** the three guest states.
- **Already played:** not applicable to this tab.
- **Recalibration note:** the one-time "pd-recal" note for a player rated before 10 Sep 2026 (ProfileScreen.jsx:2069-2075) is seeded away (`biq_card_recal_2026_09_10=1`). `RECAL_NOTE_EXPIRED` (line 41) may hide it by date anyway.

## 2. How to reach each state

Common setup:

- Open `/play?tab=profile` and wait for `.profile-screen`.
- The clock is moved back 5 days and Supabase is mocked, as in every batch.

Not signed in (the harness default, `ballIQ_guestMode=true`):

- **New:** `biq_stats` = `{"gamesPlayed":0,"totalAnswered":0,...}`.
- **Part way:** `totalAnswered: 6` and a little `catStats`.
- **Rated:** a full record, `totalAnswered: 169` with `catStats` for the six faces in the card's own shape `{ s, n, c, a }`, plus `biq_xp=2350` and `biq_login_streak=4`.

Signed in:

1. Remove `ballIQ_guestMode` (seed `null`).
2. Store a made-up session under `sb-blcisypmngimqkwxrrdm-auth-token` with an init script.
3. Answer `auth/v1/user` with a fake user.
4. Answer `profiles` (one object for `maybeSingle`, a list for a search), `user_game_state`, `friendships` (rows with `requester` and `addressee` objects, statuses `accepted` or `pending`), `user_blocks` and `rpc/get_block_mask` from the module's `signedData()`.

The helpers are `signIn()` and `signedData()` in `lib/batch-5/profile.mjs`, adapted from `lib/batch-4/sign-in.mjs`. `biq_sample_card_dismissed=1` keeps the example pop-up away, except in its own state, which removes that key and seeds a record with no games.

State by state:

- **Mates failed:** a `page.route` answers `rest/v1/friendships` with a 500.
- **Offline:** the same as mates failed, then the harness's `offline` flag after the page has loaded.
- **Own row pending:** a `page.route` holds the player's `profiles` row back 20 s.
- **Sub-screens:**
  - Ladder: the first `.todays-seven-secondary` in `.sp .gp-list`.
  - Badges: the last row, in `.gp-list.sp-gap`.
  - Mates: `.sp-seat-open`.
  - A badge opened: the first `.sp-badge:not(.is-earned)`.
  - Search: fill the field in `.sp-sub`.
- **A mate's page:** the first `button.sp-mate`. The mates' profile rows come from the same `profiles` mock, by id.

## 3. Capture script

`lib/batch-5/profile.mjs` covers the 27 states in the table at both widths. Measured in WebKit on Linux on 2 December 2026, which the Mac run should confirm:

- **Fonts:** Inter everywhere except two glyph buttons that set no font: the "more" button on a mate's page and the example card's close (see 5.6).
- **Cut text at default size, 320:**
  - Not signed in, rated: "NATIONS", "LEGENDS", "RECORDS" end in an ellipsis on the card (text 66.9 to 69.8 in a 59.9 box).
  - A mate's page: the same three, and "Maximilian Ob…".
  - Mates screen: "Jonas B…" in the request row (97.0 in 83.3).
- **Cut text at default size, 393:** "Maximilian Oberhausen-W" on a mate's page.
- **Large text** (zoom 1.3):
  - Not signed in, 393: "NATIO…", "LEGEN…", "RECOR…".
  - Not signed in, 320: also "CLUBS" and the guest name ("Hoofball Enjoyer").
  - Signed in: the same three labels at both widths.
  - The site header's search field shows one letter at 320.
- **Off the right edge:** nothing at the default size. Two to three elements under zoom: the header strip and the mate's page card.
- **Small taps:**
  - "Edit your name" (the name button): 28 tall signed in, 24 to 28 guest.
  - The card's first row, "Premier League, change your league": 40 to 42 tall.
  - The name editor's tick and cross: 36 by 36.
  - The mate page's "more": 36 by 36.
  - The guest scouting report's "Play" pill: 51 by 29.
  - Invite, Accept, Challenge and Add measure 36 tall but have an invisible box to 44 (signedProfile.css:72, 94). The round cross is 36 wide.
- **Text under 12:**
  - The kit card's labels and section names: 11, inside the house set.
  - The guest and friend card's eyebrow "BALL IQ · GOLD": 10.
  - The example's "EXAMPLE": 10.
  - The old journey's pills: 10.
  - "Badges · 1/12 earned": 10.
  - The old badge tile names: 9.
- **Sizes in use:**
  - Kit card: 92 and 46.
  - Guest and friend card: 86 and 72.
  - Example card: 64.
  - Mate's page: 30, 26, 21, 20 and 19.
  - Others: 17, 15, 14.5, 14, 13, 12.5, 12, 11.5, 10 and 9, beside 11, 13.5, 16 and 24.

## 4. Impeccable rules that bear on it

- craft-floor.md: "A kicker or eyebrow above a heading. This one is a ban, not a default: no brief earns it back." (The guest scouting report's "SCOUTING REPORT", the cards' "BALL IQ · GOLD", the ladder's "YOUR JOURNEY".)
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight."
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "**States:** hover, disabled, loading, error, empty."
- critique-rubric.md: "Are touch targets at least 44×44pt?"
- critique-rubric.md: "Empty states that show nothing useful (\"No results\" with no guidance)."
- critique-rubric.md: "Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted."
- typeset.md: "Keep repeated roles consistent across screens and states." (The same card at three sizes: the kit card, the guest card and the mate's card.)
- typeset.md: "Stress: What happens with long headings, localization expansion, zoom, narrow containers".
- layout.md: "Keep touch targets usable even when their visible marks are small."
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- quieter.md: "Never gray on color: If you have gray text on a colored background, use a darker shade of that color instead".

House rules:

- `signedProfile.css:8`: "One loud thing: the card."
- `signedProfile.css:15-16`: "type at 11 / 13.5 / 16 / 24 and nothing between".
- `ProfileScreen.jsx:1548-1553`: the guest column is the gear, the card, one daily row, and "one solid green button and one line with 'Sign in' in it".
- `DESIGN.md`:
  - "nothing under 12px is user-facing text"
  - "Uppercase exists only in the 12px label"
  - "Spend green on anything that is not Play or correct" (a Don't)
  - "Inter for everything a person reads".
- `draft.css:211` and the brief: names are never cut.

## 5. What is already wrong from the code alone

1. **Card area labels cut at 320 on the guest card and a mate's card.** `BallIqCardFace.jsx:226` sets the non-kit labels with `faceLabelType(r.abbr, 13)`. That keeps 13px for any label under 8 letters (`ballIqCard.js:239-244`), so "NATIONS", "LEGENDS" and "RECORDS" (7 letters) end in an ellipsis (`BallIqCardFace.jsx:256`). The comment two lines above says "long names ... are set smaller rather than truncated". The kit card (signed in) sets 11 and fits.
2. **A mate's name is cut on their page.** `ProfileScreen.jsx:1058` sets the name at 30 with `nowrap` and an ellipsis: "Maximilian Ob…" at 320, "Maximilian Oberhausen-W" cut at 393. The kit card's own name wraps instead.
3. **A requester's name is cut on the mates screen at 320.** `.t7s-name` has an ellipsis (`guestProfile.css:68`). Beside Accept and the cross it leaves 83 for "Jonas Bakke" (97).
4. **An emoji as an icon in the guest scouting report.** `ProfileScreen.jsx:2657` falls back to `r.icon`, which for Records is "📊" (`ballIqCard.js:112`). The other rows draw a Lucide icon.
5. **Banned eyebrows:**
   - "SCOUTING REPORT" (`ProfileScreen.jsx:2652`, `.ds-eyebrow`, app.css:180: 11px, 0.14em, uppercase).
   - "BALL IQ · GOLD" / "BALL IQ · YOUR CARD" (`BallIqCardFace.jsx:117`, `guestProfile.css:25`).
   - "YOUR JOURNEY" on the ladder.
   - The sections' "MATES", "NEXT UP", "INCOMING REQUESTS" are uppercase too (`signedProfile.css:47`). DESIGN.md allows uppercase only in a 12px field label; these are 11.
6. **Two glyph buttons not in Inter:**
   - The mate page's "more" button draws "⋮" as text with no font (`ProfileScreen.jsx:1011-1021`, 36 by 36).
   - The example card's close sets no font-family (`ProfileScreen.jsx:2304-2305`).
   - Both measured as `-webkit-standard`.
7. **Taps under 44:**
   - The name button, 24 to 28 tall (`guestProfile.css:30`, 24px text, no padding).
   - The card's first row, the league picker, 40 tall (`BallIqCardFace.jsx:246`, `k(42, 40)`).
   - The name editor's tick and cross, 36 by 36 (`guestProfile.css:36`).
   - The mate page's "more", 36 by 36 (`ProfileScreen.jsx:1014-1015`).
   - The decline cross, 36 wide (`signedProfile.css:72` lifts it to 44 tall only).
8. **Text under 12:**
   - `.badge-name` 9px (app.css:1622).
   - `.journey-badge` 10px uppercase (app.css:1550).
   - `.badges-title` 10px (app.css:1557).
   - The non-kit card's eyebrow 10 (`BallIqCardFace.jsx:117`, `k(10, 11)`).
   - "EXAMPLE" 10 (`ProfileScreen.jsx:2303`).
   - The guest scouting report's sub-line 11.5 (`ProfileScreen.jsx:2661`).
   - These are on the guest "rated" page and a mate's page, which the 25 Nov redesign did not reach.
9. **Contrast:**
   - "YOU ARE HERE" on the old journey is white on `#58CC02`, 2.09:1 (app.css:1551).
   - The guest card's placeholder dots are `rgba(255,211,77,0.55)` on the gold gradient: 3.97:1 at the light corner (`guestProfile.css:50`, `#3A2D0A`). They are marks, not text, so the 3:1 floor for graphics applies; they pass it.
10. **Colours outside `tokens.css`:**
    - The guest card's gradient `#3A2D0A`, `#231C0A`, `#14120C` (`guestProfile.css:24`) and `#FFD34D` (`guestProfile.css:53`).
    - `signedProfile.css`: `#262A36` (111, 135), `#2E3340` (113), `#3A3F4E` (88), `#15120B` (113), `#8C6E10` (114), `#C9CCD6` (119).
    - `#8AE042` and `#FFC107` written as hex rather than `--grn-soft` and `--amber`.
    - The example card's button ink `#241B00` (`ProfileScreen.jsx:2339`).
    - The offline banner `#F97316` on `#1A0F05` (app.css:1793), an orange used nowhere else.
11. **Sizes outside 11 / 13.5 / 16 / 20 / 24** (measured above, the main ones):
    - Kit card number 92 and the 46 beside it.
    - Guest and friend number 86.
    - "?" 72 (`BallIqCardFace.jsx:155`).
    - Example 64.
    - Friend name 30 (`ProfileScreen.jsx:1058`).
    - The rating values 21 (`BallIqCardFace.jsx:260`, `k(21, 16)`).
    - `.gp-unlock b` 15 (`guestProfile.css:55`).
    - `.gp-cta` 16 (in the set), `.gp-sub` 14 (`guestProfile.css:39`).
    - The friend's subline 12.5 (`ProfileScreen.jsx:1061`).
    - `.gp-alt` 13 (`guestProfile.css:77`).
    - The guest scouting report's values 15 (`ProfileScreen.jsx:2662`).
12. **The offline note on the Mates seat did not appear in the capture.** `offlineNow` is read from `navigator.onLine` at render (`ProfileScreen.jsx:2052`). After the phone went offline the page re-rendered the app's banner but the seat still said "Could not load". It changes only on the Profile's next render, so a player who loses the connection while on this page sees the failure wording. Confirm on a phone.
13. **The card's "Loading" look cannot show on a normal load.** `authLoading` is `!!user && !authProfile` (`ProfileScreen.jsx:1700`). `useAuth` sets a stand-in profile before its fetch (useAuth.jsx:531-533), so it is never empty. With a slow profile row the page draws at once from the stand-in and local stats. Not a defect, but the skeleton styles at 2471 are unreachable in practice.
14. **The guest "rated" page is the pre-redesign kit below the account button.** "Share card" is a quiet outlined button (`.card-action-primary`, ProfileScreen.jsx:2581), the scouting report has an eyebrow and an emoji, the journey has white-on-green pills, and the badges have 9px names. The signed-in column replaced all of these on 25 Nov 2026 (`signedProfile.css:7-10`).
15. **Green used for numbers on a mate's page.** "122 CORRECT" and "72% ACCURACY" are green in the five-tile grid (`profile-friend-profile-393.png`). DESIGN.md's Don't: "Spend green on anything that is not Play or correct". The guest scouting report's "67%" accuracy is green too.
