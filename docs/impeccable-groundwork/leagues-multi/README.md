# Leagues: more than one league (drawings for 1.9.3)

Drawings only, no app code. Names and points are fake.

These are the real components (LeagueHomeCard, MultiplayerCard, LeagueJoinSheet, LeagueTableView) rendered with fake data, plus a throwaway fork of LeaguePitchPage for the new parts. Every state is drawn at 393 and 320.

Round 2 folds in the research add-on:
- a switcher on the league name;
- an invite sheet with the code as text;
- Start and Join always in reach;
- an invite row only when you are alone;
- joining by link with no account.

| Sheet | What it shows |
|---|---|
| `leagues-0-today-*.png` | Today in 1.9.3, for comparison |
| `leagues-1-rows-*.png` | Home and Multiplayer rows: one league, one league alone, two or more |
| `leagues-2-league-*.png` | One league: the table, the menu, alone, the invite sheet with a code and with a word |
| `leagues-3-many-*.png` | Two or more leagues: the switcher on the name, the switcher sheet, the menu, Your leagues with two and with ten |
| `leagues-4-week-link-*.png` | The final week and its menu, a mate joining by link, in as a guest, leaving one of two, after leaving |

## The rules this draws

### Home and Multiplayer row

1. **One league:** today's row, unchanged. Tap opens the table.
2. **One league, alone:** today's solo row, unchanged. Its "Invite a mate" pill sits beside the row button, not inside it.
3. **Two or more leagues:** the same row at the same height. It measures 68 on Home and 72 on Multiplayer, the same as the one-league row, at both widths.
   - It shows the trophy, then "Your leagues" with the count in Home's grey number style, one line, your dots and a chevron.
   - It has no pill. Tap opens Your leagues.
4. **The row's one line** is the first of these that applies:
   - an unseen final table: "Final table is in: Family";
   - your best place: "1st in Work lads";
   - "Only you so far".
5. **The dots.** The server counts `my_days` per league, from the day you joined. The Home row lights a day if it counts in any of your leagues. Each row on Your leagues shows that league's own dots; in the drawing, Uni flat 2019 and Cousins were joined mid-week.
6. **"+1 more league" goes.**

### League screen header

7. **Back, name, then two tiles: invite, then ⋯.** The invite tile is today's tile. When you're not alone, it is the only invite on the screen.
8. **Two or more leagues: the name gets a chevron.**
   - Tap the name to open the switcher sheet: "Your leagues", your leagues with the current one in green with a tick, then Start a league and Join a league at the bottom.
   - You never have to go back out to change league.
   - To fit beside the chevron and the two tiles, the name steps down from 20 to 18, 16, then 15px, as FitName does on Multiplayer. Below that it wraps by words. At 320, "Five-a-Side" fits at 15px; at 393 it stays at 20px.
9. **The ⋯ menu:**
   - **One league:** How points work, Start a league, Join with a code or word, then a divider and Leave league in red.
   - **Two or more leagues:** How points work, then Leave league. Start and Join sit at the bottom of the switcher instead.
   - **Final week:** "Share final table" comes first in either case.

### League screen body

10. **The panel keeps one solid button:** Play, Share final or See this week, as leagueCard picks it today.
    - Alone, the button is a solid Play. The invite is the quiet row under you and the header tile, so it is not loud in the panel too.
11. **The table is always there.**
    - **Alone:** you on row 1 with rank 1, then a quiet grey "Invite a mate" row.
    - **Two or more members:** no invite row. The invite is the header tile only.
12. **The pills and the Leave link under the table go.** The captions stay ("Last week: Sam won on 52", "Wooden spoon: Kat").
13. **Guest:** one grey line at the bottom: "Your points live on this phone. Save them", where "Save them" is a green text link with a 44 tap area.

### Invite sheet

The header tile and the alone row both open it.

14. **Title:** "Invite to Five-a-Side".
15. **What it prints:**
    - **League with a word:** "Your league's word", the word in big type, then "Code K7QM2XPR" as text under it.
    - **League without a word:** "Your league's code", with the 8 characters in big type.
16. **Then three things:**
    - the line "Mates type it in Got a code? on Multiplayer.";
    - a grey "Copy word" or "Copy code" button;
    - a solid "Share link" button.

    Share link is the loud one, because the link stays the main way in.
17. **Every member gets the same sheet.** The creator's sheet is no different.

### Your leagues (from Home)

18. **It is a screen, not a sheet.** The header reads "Your leagues" and the line under it "2 leagues".
19. **One card of league rows**, 72 high, with the name, the rank line, the dots under the line and a chevron. With the dots under the line, the name is never cut at 320.
    - Solo leagues go last, showing "Only you so far" and no dots.
    - An unseen final shows its line in gold.
20. **Then a second card:**
    - "Start a league", with "Weekly · Monday to Sunday" under it;
    - "Join a league", with "With a code or word" under it.

    Both are 72 high, the same as the league rows above them, so every row on the screen is one height. The one-line label "Join with a code or word" is cut at 320 in a row, so the row splits it into a title and a line. In the menu it fits as one line.
21. **At ten leagues, Start and Join stay**, greyed and without chevrons, still 72 high, so no row grows at ten:
    - Start reads "10 leagues is the most allowed". The brief's wording, "You're in 10 leagues, the most allowed", is 230px wide and the line has 204px at 320, so it wrapped and made the row taller. The shorter line is 183px and fits on one line at both widths.
    - Join reads "Leave one to join another".
    - The server's `lg.err.too_many` stays as a backstop.
22. **Nothing on this screen is loud.**

### Joining by link

23. **The link stays the main way in.**
    - A mate taps it and gets today's join sheet: "Jo invited you to", the league, the three facts, "Your name in the table", Join league.
    - There is no account step: the sheet starts a guest session.
24. **After Join they are on the table, playing.** They get a toast, "You're in Five-a-Side", and the guest Save line at the bottom, so they save later.

### Leaving

25. **Leave asks in a bottom sheet:** "Leave Work lads?", "Your points stay on this week's table.", then Stay, and Leave with a red outline.
26. **Leaving one of two** lands on Your leagues with the other still there, and a toast: "You left Work lads".
27. **From then on, with one league**, the Home row is the one-league row again, and a tap opens that table straight away.
28. **Leaving your last league** lands on Home, which shows Start a league again.

### Left out, as asked

- movement arrows;
- a big public table centred on you;
- leagues everyone joins automatically.

## New strings (en)

- "Your leagues", "{n} leagues", "1 league"
- "{place} in {name}"
- "Join with a code or word" (menu), "Join a league" and "With a code or word" (rows)
- "10 leagues is the most allowed", "Leave one to join another"
- "Invite to {name}", "Your league's word", "Your league's code", "Code {code}"
- "Mates type it in Got a code? on Multiplayer."
- "Copy word", "Copy code", "Share link"
- "You're in {name}", "You left {name}"
- "Save them". "Your points live on this phone." already exists.
- Screen-reader labels: "League options" for ⋯, and "{name}, switch league" for the name.

## Found on main, not changed here

- **The invite link drops a name's hyphens.** `enc()` in `src/lib/leagues.js` writes spaces as "-", and `parseLeagueInviteToken` turns every "-" back into a space. So "Five-a-Side" arrives in the join sheet as "Five a Side", as the drawing shows. A small fix is to encode a real hyphen differently from a space.
- **The Multiplayer league row cuts at 320:** "Five-a-S…" and "2nd · 7 behi…". The dots stay on the right there, because Home's dots-under rule is Home-only. **Pick:** give the Multiplayer row Home's layout. Not drawn.
- **Multiplayer heights are uneven:** the league row is 72 and Pass and play is 76 (79 at 320).
- **Rank numbers** in the table sit 40px in from the card edge.

## Fantasy Premier League

- **From its help page:**
  - You can be in up to 30 private leagues.
  - Each league has an "Options" link, with Invite Friends behind it.
- **Recalled, not checked on a page:**
  - Your rank sits on the right of each league in the list.
  - Create and join sit at the top. We put them at the bottom, as the brief asks.
