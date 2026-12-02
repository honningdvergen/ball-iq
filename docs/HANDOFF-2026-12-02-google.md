# Google drop: cloud session read, 2 December 2026

For Ball IQ HQ (the local chat on Alex's Mac). Written by a cloud session that has the Search Console API but no Chrome and no access to the Mac. Everything below was measured on 2 Dec unless it says otherwise. It follows docs/HANDOFF-2026-10-26.md.

## 1. Where things stand

- Clicks are still about 10 a day against about 100 before 20 October. Impressions went from 4,380 on 19 Oct to 196 on 20 Oct (corrected later on 2 Dec: the first version of this file said 2,807 to 41, which came from a per-country export cut off at 1,000 rows; the per-device split and HQ's own read both give 4,380 and 196), in every country and on mobile and desktop alike.
- Manual actions: "No issues detected". Security issues: "No issues detected". Alex opened both pages on 2 Dec. The demotion is algorithmic.
- Nothing is broken in what the site serves. `/`, `/quiz/`, `/quiz/arsenal/`, `/quiz/liverpool/` and `/football-wordle/` are "Submitted and indexed", Google's canonical is ours, last crawls 27 Nov to 1 Dec. Rendered as Googlebot smartphone, the Arsenal page has the same title, canonical and content as for a visitor, with no redirect.
- A crawl of every linked URL on the live site found 647 pages: 86 indexable, 561 noindex. The 86 are exactly the 86 in sitemap.xml.
- Crawl stats (Alex's screenshot, data to 30 Nov): 13.1k requests in 90 days, rising since October, host status fine, 96% answered 200. Google is not starved of crawl.
- "arsenal quiz" (UK, mobile) is outside Google's top 100. It averaged 6.6 before the drop.
- What still ranks: brand searches ("ball iq" is up), `/it/quiz/juventus/` and `/it/quiz/ac-milan/` at about a quarter of their old impressions, and a few long "quiz with answers" searches.
- Search Engine Roundtable reported unconfirmed Google ranking updates on 16 Oct and 20 to 21 Oct. Google's confirmed September spam update ended on 8 Oct.
- Links: the domain was first seen in March 2026 and has 73 referring domains, a fair share of them `.shop`, `.xyz`, `.site` and `.cyou` sites (Manifold backlink summary, data of 28 Nov).

## 2. What Google still holds

A site-level filter judges the copies Google has stored, not what we serve today. URL inspection of 67 URLs on 2 Dec:

- Of 32 pruned pages Google knows, 26 were still "Submitted and indexed", 5 showed "Excluded by noindex" and 1 "Crawled, currently not indexed".
- Four of those 26 were last crawled on 18 or 20 Oct and still carry the old education quiz markup in Google's copy: `/quiz/football-records/`, `/quiz/newells-old-boys/`, `/quiz/al-ittihad/`, `/quiz/rc-lens/`.
- `/questions/liverpool-quiz-questions-and-answers/` is still indexed as its own page from an 18 Oct crawl. Six of the other seven old `/questions/` URLs sampled show "Page with redirect".
- Most of the 26 belong to the 28 Nov deep cut, which is four days old, so that part is expected.
- Search Console's Pages report (data to 27 Nov, so before the deep cut): 330 indexed, 274 not indexed. Under sitemap-moved.xml: 21 indexed, 192 not. The first prune has mostly been read.

## 3. What this branch changes

- `sitemap-moved.xml` gave all 389 URLs a last-modified date of 26 Oct. The 176 pages of the 28 Nov deep cut now carry 28 Nov, so Google sees a change newer than its last crawl (`prunedOn()` in scripts/seo/prune.mjs).
- `robots.txt` lists `sitemap-moved.xml` as a second sitemap until the block that writes it is removed in January 2027.
- `npm run build` passes with these changes (254 test files, Home JS 871 of 909 KB).

This is a clean-up of the clean-up. It should make Google read the deep cut sooner. It is not a cause of the drop and will not by itself bring the traffic back.

## 4. For HQ to do (needs Chrome or the Mac)

1. Land this branch on main by the usual landing steps and check the deploy. Then confirm https://balliq.app/sitemap-moved.xml shows 176 lines dated 2026-11-28 and https://balliq.app/robots.txt has the second Sitemap line.
2. In Search Console, Sitemaps: resubmit `sitemap-moved.xml` after the deploy.
3. In Search Console, URL inspection, "Request indexing" for the five stale URLs in section 2 (the four club pages and the Liverpool `/questions/` URL). That uses half a day's quota.
4. Read the notification bell. It showed 27 unread in the morning and 29 by 13:00; nobody has read them in this session.
5. Read the "Spørsmål om utdanning" (Education Q&A) report under Forbedringer and write down how many pages Google still counts. That number is how much of the old markup Google still holds. It should fall to zero.
6. Weekly: the Pages report's indexed count should fall from 330 towards 86. If it has not moved by mid-December, the noindex tags are not being read and that needs a closer look.
7. The Manifold connector in cloud sessions is signed in to a different Manifold workspace than the one Alex connected Google to (Alex's shows 250 credits and one Google account, the cloud one showed about 35 credits and "not connected"). The AdvisorPPC connector works for Search Console on `https://balliq.app/`.
8. Alex's Mac lists `ball-iq`, `shithousery-hq` and `youtube-channel` for Remote Control but does not offer them to cloud sessions.
9. `npm ci` fails in a cloud container (npm 10.9.9: "Missing: esbuild@0.28.2 from lock file"). `npm ci --legacy-peer-deps` works. The lockfile and package.json are out of step.

## 5. What not to do

- No more noindexing. The deep cut went live four days after the November core update finished, so Google has not yet rated the 86-page site.
- No template changes to the 86 pages while this settles.

## 6. "Footle"

Alex wants position 1 for "footle". Two facts:

- Before the drop the site averaged position 7.4 for "footle" (2,198 impressions and 41 clicks in the week of 13 to 19 Oct). It has never been near first.
- Google's results for "footle" (UK, mobile, 2 Dec) are almost all about "Footdle", an older footballer-guessing game: wordle2game.com, food-le.io, weaverwordle.com, the @Footdle_ account, YouTube videos from 2022. Google reads "footle" as that name.

So this is a naming contest with an established game, on top of the site-wide demotion. On-page changes will not win it. What would: people searching "footle ball iq", links and mentions that say "Footle" and point at /football-wordle/, and the store listing and socials using the name consistently.

## 7. The lever that is left

With no manual action there is no reconsideration request to file. Google's spam documentation says a site that has fixed things can take months to be re-rated. The things still in our hands are the ones in section 4 and authority: real links and mentions from football sites, and more people searching for Ball IQ by name. The social accounts are the fastest route to both.
