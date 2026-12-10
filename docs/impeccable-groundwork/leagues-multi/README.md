# Leagues: more than one league (drawings for 1.9.3)

Drawings only. No app code. Fake names and points.

The drawings were made by rendering the real components (LeagueHomeCard, MultiplayerCard, LeagueTableView) with fake data. The new parts were a throwaway fork of LeaguePitchPage. Every state is drawn at 393 and at 320.

| Sheet | What it shows |
|---|---|
| `leagues-0-today-*.png` | Today in 1.9.3: "+1 more" opens nothing, pills and Leave under the table, no table when alone |
| `leagues-1-rows-*.png` | Home and Multiplayer rows: one league, one league alone, two or more |
| `leagues-2-league-*.png` | League screen: one league, the ⋯ menu, guest |
| `leagues-2b-alone-final-*.png` | Alone (my pick and the other option), the final week, the final week's menu |
| `leagues-3-list-*.png` | Your leagues: two, ten, leaving one of two, after leaving |

## What I decided where the brief is silent

### Home and Multiplayer row

1. **One league:** the row stays as it is today, and a tap opens its table.
2. **One league, alone:** today's solo row stays. Its "Invite a mate" pill sits beside the row button, not inside it.
3. **Two or more:** the same row at the same height, measured at 68 on Home and 72 on Multiplayer, the same as the one-league row at both widths. It has:
   - the trophy;
   - the title "Your leagues" with the count after it, in the grey number style Home already uses for "No. 412";
   - one line;
   - your dots;
   - a chevron.

   It has no pill. A tap opens Your leagues.
4. **The line shows one thing**, the first of these that applies:
   - a final table you have not opened: "Final table is in: Family";
   - otherwise your best place: "1st in Work lads";
   - otherwise "Only you so far".
5. **The dots show every day you scored in any of your leagues.**
   - The server counts `my_days` per league, from the day you joined, so a league you joined on Thursday has fewer dots.
   - Home shows the union: a day is on if it counts in any league.
   - On Your leagues each row shows that league's own dots. In the drawing, "Uni flat 2019" and "Cousins" were joined mid-week.
6. **"+1 more league" goes.**

### Your leagues

7. **It is a screen, not a sheet.** Ten rows do not fit in a sheet at 320.
8. **Header:** "Your leagues". The line under it reads "2 leagues".
9. **One card of rows.** Each row has:
   - the name;
   - the same rank line Home uses;
   - the dots under that line;
   - a chevron.

   There are no icons, so the names line up. With the dots under the line, the name and line get the full width, so nothing is cut at 320. Home already moved its dots under for the same reason. Every row is 72 high, the solo row included.
10. **Order:** the order the server gives, with solo leagues last. That is the same rule Home uses to pick its one league.
11. **A solo league** shows "Only you so far" and no dots.
12. **An unseen final table** shows its line in gold. Nothing else on the screen has colour.
13. **A second card sits below** with two rows, 64 high:
    - "Start a league", with "Weekly · Monday to Sunday" under it (today's Start row line). It opens today's create sheet.
    - "Join a league", with "With a code or word" under it. It opens a sheet with the same box as "Got a code?" on Multiplayer, which already takes league codes and words.

    The brief's label "Join with a code or word" is cut at 320 on one line, so it is split into a title and a line.
14. **At ten leagues** both rows are replaced by one grey line: "Ten is the most. Leave one to start or join another." The server's own error text stays as a backstop.
15. **Nothing on this screen is loud.** The rows are the content.

### League screen

16. **The header's right tile becomes ⋯.** Today it is the invite tile. The menu holds:
    - How points work;
    - Start or join a league;
    - a divider, then Leave league in red.
17. **"Start or join a league" opens Your leagues.** That is how someone in one league starts a second without leaving the first. This fixes what happened to Alex.
18. **The panel keeps its one solid button from leagueCard:** Play, Share final or See this week. The `invite` action no longer puts a button in the panel, because the invite row on the table covers it.
19. **The table is always there.** The invite is the last row of the table card: "Invite mates" in green, as tall as the player rows.
20. **Alone:**
    - You are on row 1, ranked 1.
    - Then comes a grey row: "Invite mates to fill your table".
    - The panel keeps its solid "Invite a mate" with a quiet Play under it, because most new leagues never get a second player.
    - That makes two invites on one screen. The panel one is the loud one, and the row is quiet, as the brief asks.
    - **Pick:** keep both.
    - **Other option, drawn beside it:** the panel has a solid Play only, and the invite lives only in the quiet row.
21. **The pills under the table go** (How points work, Share final, See this week). On a final week the panel already carries Share final, if you won, or See this week.
    - One gap: if you did not win, Share final has no home.
    - **Pick:** on a final week, "Share final table" becomes the first item of the ⋯ menu. This is drawn.
22. **The captions stay under the table** ("Last week: Sam won on 52", "Wooden spoon: Kat").
23. **Guest:** one grey line at the bottom: "Your points live on this phone. Save them". "Save them" is a green text link with a 44 tap area. It replaces the box with the pill.

### Leaving

24. **Leave asks in a bottom sheet.**
    - Title: "Leave Work lads?"
    - Body: "Your points stay on this week's table." That is today's `lg.leaveBody` wording.
    - Buttons: Stay, and Leave in a red outline.
    - This replaces today's inline check.
25. **After leaving, with leagues left:** you land on Your leagues, the league is gone, and a toast says "You left Work lads".
    - With one league left, Home goes back to the one-league row.
    - With none left, you land on Home, which shows "Start a league" again.

## New strings (en)

- "Your leagues"
- "{n} leagues" and "1 league"
- "{place} in {name}"
- "Start or join a league"
- "Join a league" and "With a code or word"
- "Ten is the most. Leave one to start or join another."
- "Invite mates to fill your table"
- "Your points live on this phone." already exists. "Save them" is new.
- "You left {name}"
- ⋯ button label for screen readers: "League options"

## For HQ to know

- **Multiplayer heights:** the league row is 72 and Pass and play is 76 (79 at 320). Main is already like this and these drawings do not change it, but the rows are uneven, which Alex dislikes.
- **The Multiplayer row cuts at 320**, on main today: "Five-a-S…" and "2nd · 7 behi…". The dots stay to the right there, because Home's rule that moves them under the line is Home-only. The two-league row would cut the same way ("Your lea…"). **Pick:** give the Multiplayer row Home's dots-under layout. This is not drawn.
- **Rank numbers** in the table sit 40px in from the card edge. These drawings do not move them.
- **Fantasy Premier League**, from its own help page:
  - You can be in up to 30 private leagues.
  - Each league has an "Options" link, and Invite Friends sits behind it, like our ⋯.
- **Fantasy Premier League**, recalled and not checked on a page:
  - The list shows your rank on the right of each league.
  - Create and join sit at the top. We put them at the bottom, as the brief asks.
- **Server cap:** 10 leagues (`lg.err.too_many`). Hitting it is now handled before the server is asked.
