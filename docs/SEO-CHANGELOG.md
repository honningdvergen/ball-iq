# SEO changelog

One line per production change that touches what Google sees, so a move in
Search Console can be traced to a date. Agreed by Alex, ChatGPT and HQ on
19 Dec 2026, when the blanket freeze ended: indexable pages change one at a
time, a few days apart; pages Google does not index may change freely, with a
line here. Times are Oslo.

## 2026-12-19

- **4987824b**, about 10:11, deploy green: website fixes 1-14 from the 19 Dec
  coordination brief (layout, menu, skip links, header search prompt, footer,
  quiz tiles, club quiz scroll, Football Grid hub dead links, /get tags).
  No titles, H1s, meta descriptions, canonicals or robots changed.
  - Indexable pages whose HTML changed (shared header, menu and footer):
    /about/, /contact/, /football-games/, /lists/, /lists/ballon-dor-winners/,
    /lists/eredivisie-top-scorers/, /lists/la-liga-top-scorers/,
    /lists/serie-a-top-scorers/, /lists/super-lig-champions/,
    /mystery-player/, /terms/, /transfer-trail/. The front door (/) got
    layout fixes only (club names on two lines, /#clubs lands on clubs).
  - /football-grid/: 84 links to club grids that no longer exist removed.
  - Internal links: the footer no longer repeats "Football quiz" and
    "Clubs by league".
  - FROZEN, byte-identical to 19 Dec before the push (checked live):
    /it/quiz/juventus/ and /it/quiz/ac-milan/ (scripts/seo/frozen/).
  - NOT shipped: /football-quiz/ noindex (held for a separate decision).
- **0d6476ca** and **261c280e** (QA build flag; league moderation): app code
  only, no indexable page changed.
- **3d4bdeaf**, about 11:43, deploy and CI green: /football-wordle/ title and
  meta description only (Alex + ChatGPT). H1, URL, canonical and body unchanged.
  - Before: "Footle: The Free Daily Football Wordle | Ball IQ" / "Footle by Ball
    IQ is the football Wordle — guess the footballer's surname in 6 tries. A new
    player every day. Free, in your browser, no sign-up."
  - After: "Footle: Guess Today's Footballer in 6 Tries | Ball IQ" / "Play
    Footle, the free daily football Wordle. Guess the footballer's surname in
    six tries. A new player every day. No download or sign-up needed."
  - Baseline, Search Console 21 Nov to 19 Dec (28 days): the page 13 clicks,
    197 impressions, CTR 6.6%, average position 4.3. Query "footle wordle":
    106 impressions, position 3.7, CTR about 10%. Read again after 28 days
    (16 Jan 2027), page and query, same window length.
