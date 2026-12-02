# Ball IQ — Partnership & Outreach Target List
**Compiled 2026-09-01. Verdicts below come from live-web verification passes run 2026-08-31/09-01; the FotMob sitemap sweep and the Sports Mole contact decode were re-run by me in this task (see §5).**

---

## 1. State of play — read this before writing a single email

**The FotMob × fcQuiz mechanic is DEAD, and the pitch currently cites it as live.** I re-verified this myself in this task, not from the handoff: I pulled all 33 FotMob EN news sitemaps and parsed them. They contain **exactly 32 URLs matching "quiz", the newest published 2024-04-27**, while the same sitemaps are current to **2026-08-30** — i.e. FotMob has published zero quizzes in 28 months, on a site that publishes daily. The collaboration itself was real (two plain dofollow links per article, syndicated across ~20 locale paths, hub still live at fcquiz.app) but it was **five quizzes across three weeks in April 2024**, not a perpetual weekly engine. Anyone Alex pitches can find the same dead hub in ninety seconds, so the sentence "FotMob runs a weekly quiz built free by an outside partner" must be rewritten as "FotMob ran one in 2024, it worked, and nobody is running it now — the slot is open." Beyond that, the second finding of this whole exercise is that **most big score-aggregators do not link out at all**: Flashscore (six articles, three domains, zero external editorial links), BeSoccer (won't even link Fabrizio Romano when quoting him), Bola.net (hyperlinks "Fabrizio Romano" to its *own* tag page), Placar de Futebol (no articles exist — 6,095 machine-generated URLs) and Sofascore (two articles enumerated, zero third-party links) all fail the only test that matters. What survived is a tier down: **mid-size and single-club editorial sites that demonstrably emit dofollow credit links in body copy, several of which have a dead quiz franchise of their own to revive.** The honest expected value of this campaign is therefore not "a dozen linking URLs a week from a top-tier domain, forever" — it is roughly one dofollow link per week per publisher, from domains of unmeasured authority, from a shortlist of thirteen. That is still worth doing, but it should be resourced as one weekly build reused across several publishers, not as bespoke content per partner.

---

## 2. Ranked targets

Ranked by **P(yes) × link value**. Note explicitly: **ranks 6 and 10 are trivial-effort near-certain wins and should be executed FIRST**, before any of the higher-ranked pitches — a ten-minute directory submission that lands beats a Tier 1 long shot that never gets a reply. Conversely **rank 13 (Sofascore) is the only Tier 1 name left standing and it is last**, because the evidence says it pays in audience, not link equity.

| # | Target | Tier | Why them | Contact route | Effort | Evidence URL |
|---|---|---|---|---|---|---|
| 1 | **The Peoples Person** (Man Utd) | T3 club | **The only target with the exact trade already running.** Every article embeds a free third-party widget (EasyPolls) and pays for it with a dofollow in-body credit: `<a href="https://www.easypolls.net">online polls</a>`, no rel attribute. Editorial outbound links to The Sun, Goal, Di Marzio all `rel="noopener"` only. No quiz anywhere on the site. | redbilly@mymanunited.com (4× mailto on /contact-us/, repeated on the live author page) | Low pitch / Med weekly | https://thepeoplesperson.com/contact-us/ |
| 2 | **Grand Old Team** (Everton) | T3 club | Empty quiz taxonomy already wired (`/everton/quiz/` returns 200, renders nothing; last quiz 2017). 8 of 25 recent posts carry third-party body links, **all with no rel attribute** — including a dofollow descriptive anchor to matchdayfinance.com, a one-person indie site. Proven appetite for recurring fan formats (annual Fan Survey, 3,000+ responses). | hello@grandoldteam.com (page states "we aim to reply within 48 working hours" and "Want to write for us? Get in touch") | Low / Med | https://www.grandoldteam.com/about/contact/ |
| 3 | **The Celtic Star** | T3 club | Ran a **Friday Quiz** (2018) and David Potter's 20-question era quizzes (to 2021), then stopped — a lapsed franchise to revive, not a new format to sell. 11 of 17 articles carry external editorial links; every one `rel="noopener"`, zero nofollow. They link competitors (Celtic Shorts, Celtic Way) and nationals (BBC, Herald, Scottish Sun). | editor@thecelticstar.co.uk (decoded from Cloudflare tokens on /about/, /contact-form/, /authors/; live Google Workspace MX confirmed) | Low / Med | https://thecelticstar.com/about/ |
| 4 | **The Football Faithful** | T2 | Their **"Friday Quiz" / "Monday Quiz"** franchise ran on Sporcle iframes and died 2021-02-12 — 21 posts in a live /quiz/ category, slot vacant 5.5 years. They publish 12+ posts/day. Decisive tell: they **consciously discriminate** — gambling links get `rel="...nofollow"`, editorial source credits (The Athletic, chelseafc.com) get dofollow. | Contact form at /contact-us/ with a "Partnership Opportunities" and "Content Submission & Publication" dropdown (verified live). Email commercial@moveup.media is JS-rendered — treat as unconfirmed. | Low / Med | https://thefootballfaithful.com/quiz/ |
| 5 | **Sports Mole** | T2 | Biggest domain in the qualified set. **Zero quizzes anywhere**, including their lighter "Off the Pitch" vertical. Dofollow source-crediting is already house style: 11 of 14 swept transfer articles link out, all bare `<a>` with no rel (Standard, Sport Witness, TEAMtalk, Athletic). Limit: single locale (`en-gb` + `x-default` only) — one linking URL per quiz. | contact@sportsmole.co.uk — **re-decoded by me in this task** from the live page's Cloudflare tokens; the page routes "Business/Commercial - non advertising" there. Do NOT use advertising@. | Med / Med | https://www.sportsmole.co.uk/about/information/contact-us_1963.html |
| 6 | **PWA Directory** ⚡*do first* | T4 directory | Not a partnership — a free listing. Their editorial listing pages carry a genuine outbound link to the app's own domain, and I have 33 sampled anchors all `rel="noopener noreferrer"`, **zero nofollow**, on obviously-unpaid entries (Bitwarden, Excalidraw, Lichess). Ball IQ already passes their stated criteria (manifest, SW, HTTPS). | Free "Standard" queue at /submit, or submit@pwa.directory (decoded from their own obfuscation). **Do not buy the $49 Pro tier.** | ~10 min | https://pwa.directory/submit |
| 7 | **Bluemoon-MCFC** (Man City) | T3 club | A standing **"By Guest writer"** byline slot already exists and is used weekly — the mechanism for outside-authored content with a body link is live. 51 dofollow external links vs 8 nofollow across 35 articles. Fan demand proven: their forum is full of hand-made City quiz threads; the main site has none. | ric@bluemoon-mcfc.co.uk (site's single published route). **Never** info@snack-media.com. | Low / Med | https://bluemoon-mcfc.co.uk/About/ContactUs.aspx |
| 8 | **The Gooner / Online Gooner** | T3 club | Quiz section exists with six quizzes, dark since 19 July 2025, nav slot and URL structure wasted. Zero `nofollow`/`sponsored` across ~20 pages sampled; outbound editorial links (BBC, Sky, Amazon) all `rel="noopener"`. CMS already renders third-party embeds. | goonerfanzineeditor@gmail.com — the page explicitly routes "articles, suggestions or content" there. **Never** tom@snack-media.com. | Low / Med | https://www.onlinegooner.com/contact |
| 9 | **Arseblog** | T3 club | The best-known Arsenal blog; publishes 2–3× daily with named columnist slots (so hosting an outside contributor is structurally normal). Editorial outbound links (Transfermarkt, arsenal.com, Bluesky, a *rival* podcast's Patreon) are all `rel="noopener"` — genuine dofollow. No quiz product. | Contact Form 7 at /contact/ (HTTP 200, live). On-page fallback published anti-scrape as "thearseblog at arseblog dot com". Note the site's own arsebiz subdomain does not resolve. | Med / Med | https://arseblog.com/contact/ |
| 10 | **LikeWordle** ⚡*do first* | T4 directory | Free self-serve game submission. Listing pages carry a dofollow "Visit Game" anchor (no rel attribute at all; page declares `<meta name="robots" content="follow">`). Footle is exactly their category. **Their blog is permanently empty** — so pitch the listing, never the weekly-quiz partnership. | Free form at /submit-app, or admin@likewordle.com | ~10 min | https://likewordle.com/submit-app |
| 11 | **Suburban Gooners** | T3 club | Heaviest outbound linker on the list: 58 external editorial links across 30 articles, 23 of 30 posts carrying at least one, **every single one `rel="noopener"` only**. They already link small indies (footballanalytics.ai, le-grove, bleap.finance). No quiz. Prize is small (one-man blog, no locale tree). | Ninja Forms contact form at /contact-us/ (verified; no mailto anywhere on the site) | Low / Low | https://www.suburbangooners.com/contact-us/ |
| 12 | **The Blizzard** | T2 | ⚠️ **Two passes disagree on this target — see §5.** In its favour: they have a documented dofollow credit to an external quiz partner (`<a href="https://fcquiz.app/">fcQuiz</a>`, 28 June 2023), their own quizzes have always been third-party embeds, and /quizzes/ has been dormant since. Against it: that partner is fcQuiz, our direct competitor, it produced exactly one post, and the site is a quarterly with no locale tree. | Gravity Forms at /contact/ (verified live). Role email info@theblizzard.co.uk could **not** be confirmed in raw HTML. | Med / Low | https://theblizzard.co.uk/play-the-quizzard-with-fcquiz/quiz/ |
| 13 | **Sofascore** | **T1** | The only Tier 1 name still alive, and last on purpose. Genuinely no quiz (homepage 1,354 anchors: zero "quiz"; Play Store description Aug-31-2026: no game; only quiz articles ever are two from 2016). Newsroom publishes hourly across **30 hreflang locales**, and they run a formal media-partnership programme — whose inventory is infographics and widgets, with no game format at all. **But:** two articles enumerated end-to-end contained zero third-party links; the only externals were their own shop and their own socials, all nofollow. | corporate.sofascore.com/contact → Partnerships → Collaborations (verified live by me in this task: the page carries both strings). Their embedded privacy text maps B2B → partnerships@sofascore.com. | High / High | https://corporate.sofascore.com/b2b/media-partnerships |

*No target on this list lacks a verified contact route.* If any is later added without one, the first step is finding one — do not invent a name.

---

## 3. Bespoke pitch angle — top 5, one line each

1. **The Peoples Person** — "You already run a free third-party widget on every article and credit it with a link; I'm offering the same deal one level up: a weekly Manchester United quiz, hand-written and fact-checked, built and run by me, published under your byline, for the same credit link EasyPolls gets."
2. **Grand Old Team** — "Your `/everton/quiz/` tag is wired and empty and your last quiz was 2017 — I'll fill it every week for free, in the same recurring-fan-format style as your annual Fan Survey; you keep the content and the audience, I take one text credit link in the body." *(Insist on a text link — their 2017 precedent was a Sporcle iframe with a prose name-check and no anchor, which passes nothing.)*
3. **The Celtic Star** — "I'm not asking you to start something new — I want to restart the Friday Quiz you ran in 2018 and David Potter's 20-question era quizzes, weekly, free, forever, and you never touch it." *(Lead with the dormant franchise; do not say the word "link" in the opening paragraph — the parent network sells link inventory.)*
4. **The Football Faithful** — "Your Friday Quiz and Monday Quiz died on 12 February 2021 when the Sporcle embeds stopped; I'll revive that exact slot every week with hand-written fact-checked questions instead of user-generated ones, free, in exchange for a dofollow text credit — not an embed."
5. **Sports Mole** — "You run an entire Off the Pitch section for lighter fan content and have zero quizzes or games anywhere on the site; I'll fill that hole with a free weekly Premier League quiz, and the credit link is already your own house style — you dofollow-credit Sport Witness and TEAMtalk by name in body copy every day."

**One term that must appear in all five emails:** the credit is *a dofollow text link in the article body, not an iframe embed*. Three of the five targets' only prior precedent (Sporcle at The Football Faithful, Sporcle at Grand Old Team, fcQuiz at The Blizzard) was an embed that passed zero equity. If that term is raised after the content starts flowing, it will lose.

---

## 4. DO NOT SEND

**Killed on the link test — they emit no external editorial links, so there is nothing to be paid in:**
- **Flashscore / Livesport** — six articles across three domains, 2023–2026, zero external editorial links; their own ad page states "We don't sell text links". Also writes quizzes in-house, so a "you have no quiz" opener is factually wrong.
- **BeSoccer** — names Romano, Sky, Marca, Mundo Deportivo, The Athletic in a live blog and hyperlinks none of them. Separately, they are a paid B2B data/content supplier: our offer *is* their product, sold for money.
- **Bola.net** — links "Fabrizio Romano" to its own tag page; names BBC and City AM as sources and links neither. Policy, not oversight.
- **Placar de Futebol** — no articles exist. All 6,095 sitemap URLs are machine-generated; /noticias, /blog, /artigos all 404. Only outbound links are undisclosed Amazon/Shopee affiliate tags.
- **Nutmeg Magazine** — exactly one hand-authored outbound editorial link in a ten-year, 32-article sample, and it points at a YouTube Short. Quarterly print magazine, ~5 web pieces per issue, mostly paywall teasers.

**Killed because they already have the product:**
- **Football League World** (Valnet) — shipped an in-house interactive quiz engine with score persistence and per-quiz telemetry in April–May 2026.
- **365Scores** — 10+ in-house quizzes 2025–2026 under their own interns' bylines, including a World Cup 2026 group-stage quiz on 28/06/2026.
- **Mackolik** — has already built clones of **all three** Ball IQ modes in-house (Bul Beni! = Footle, Ben Kimim? = Mystery Player, Kariyer Yolu = Career Trail), plus a multiplayer knowledge grid.
- **Balls.ie** — ran a football-first weekly office quiz in Feb 2026 and deliberately replaced it with a broader mixed-topic format; the slot is sponsor-monetised and owned by a named staff writer.
- **Forza Football** — built, subscription-gated and then retired their own Live Quiz; v7.0 shipped a Prediction Game; the free daily editorial slot is held by Sports Illustrated.

**Killed on brand safety / link quality — the link would be worth little and sit in bad company:**
- **World Football Index** — 7 undisclosed dofollow links to offshore casinos across 26 recent posts (27%), while correctly nofollowing their own NewsNow widget. They know how; they chose not to.
- **LiveScore Group** — licensed gambling operator (LiveScore Bet, Virgin Bet); free games are sportsbook acquisition funnels. Wrong neighbourhood for a store-rated football app, and their news is licensed PA/Stats Perform wire, so there is no editorial desk to pitch.

**Killed as structurally impossible:**
- **These Football Times** — published nothing since 06 April 2023; operating company dissolved 17 June 2025 (Companies House 14701914); support@ is currently the address customers are using to chase undelivered magazines.
- **The Football Ramble** — has no website. footballramble.com 301s to a domain that fails TLS and dead-ends on an unrelated retailer's 404. Also makes its own "ULTIMATE … Quiz" series on YouTube.
- **FotMob** — do not pitch. They ran this exact deal and walked away inside a month; pitching them re-opens a decision they already made.

---

## 5. What I could not verify — gaps, stated plainly

**Verified by me directly in this task (2026-09-01):** the FotMob quiz sweep (33 sitemaps, 32 quiz URLs, latest publication date 2024-04-27, sitemaps current to 2026-08-30); the Sports Mole contact address, re-decoded from the live page's Cloudflare tokens rather than trusted from the handoff; the presence of "Partnerships"/"Collaborations" on the live Sofascore corporate contact page; and that the fcQuiz FotMob hub still returns HTTP 200.

**Everything else in this report is inherited from the verification passes dated 2026-08-31/09-01 and was NOT independently re-fetched by me in this synthesis step.** Those passes recorded raw-HTML anchor and `rel` enumeration, which is the right method; but a claim is only as fresh as its fetch, and sites change.

Specific unresolved gaps:

- **No authority metric exists for any target on this list.** Ahrefs, Similarweb and Moz were unauthenticated in every pass. There is no DR, no traffic figure, no referring-domain count for a single one of the thirteen. The ranking is therefore ordered by *observed linking behaviour and likelihood of a yes*, not by measured link value. Sports Mole is ranked 5th on the assumption it is the largest domain in the qualified set — that assumption is unmeasured.
- **The Blizzard has two contradictory verdicts on file** (SEND from the link-out pass; DEAD from an earlier adversarial pass). Both are factually correct about the same evidence — they *do* pay dofollow credit to an external quiz partner, and that partner *is* fcQuiz. I have ranked it 12 rather than resolving the conflict, because the disagreement is a judgment call about competitive positioning, not a factual dispute. Alex should make that call.
- **Sofascore's dormant in-app "Sofa Quiz"** may still exist buried in the current mobile app; the store description is not an exhaustive feature list and nobody installed the app. Likewise, whether Sofascore has *ever* granted an outbound dofollow link is unproven — the sample was two articles.
- **Contact-inbox monitoring is unverified everywhere.** No form was submitted and no mail was sent. Deliverability for The Celtic Star is inferred from live MX records only. The Football Faithful's commercial@moveup.media is JS-rendered and could not be confirmed by curl this pass. The Blizzard's info@ address does not appear in raw HTML at all.
- **Two targets have a paid-link footprint that may cause the pitch to be priced rather than accepted** — Online Gooner (undisclosed dofollow casino links in Arsenal articles) and Bluemoon-MCFC (a "Guest writer" slot dominated by gambling destinations). No rate card is published on either site, so "the guest slot is sold" is a strong inference from the link pattern, not a confirmed fact. It also means their outbound equity may be discounted by Google.
- **Nobody was identified by name at any target, and nobody should be.** Every route above is public and role-based.
- **Quiz-absence findings rest on nav, sitemap and site: search.** Several targets' internal search was broken or JS-gated (Arseblog, Grand Old Team). "No quiz product" is well-evidenced but is an absence-of-evidence claim in each case.
- **Whether any of this converts is entirely unmeasured.** Per the standing lesson that shipping is not delivering: thirteen sends producing thirteen dofollow links from unmeasured mid-tier domains has no established relationship to moving "football quiz" off position 41. Treat this list as a cheap experiment with a defined weekly cost, and instrument the outcome before scaling it.
---

## 6. The higher tier — verified live on 2 December 2026

Every page below was opened on 2 Dec 2026 and searched for "balliq", "ball iq"
and "footle". None mentions Ball IQ. Every address was printed on the page
named; none is guessed. Full notes are in the 2 Dec cloud session.

**What the search found first:** the "big football publication runs a roundup of
other people's football Wordle games" tier barely exists in 2025-26. FourFourTwo,
Planet Football, Goal, BBC Sport and the Guardian all push their own games. The
realistic higher tier is two big tech roundups, plus writers who covered a solo
developer's football game this year.

**Name clash:** another game called Footle lives at footle.club (ten guesses,
attributes). Sporting News Brasil links to that one. Always write "Footle by
Ball IQ" and give the URL.

### A. Ask to be added to a maintained roundup (a link)

| # | Page | Last updated | Who | Contact shown on the page | Why it fits |
|---|---|---|---|---|---|
| 1 | PC Gamer, "Games like Wordle" https://www.pcgamer.com/best-games-like-wordle/ | 6 Jul 2026 | Christopher Livingston | clivingston@pcgamer.com | Each entry is "Wordle, but X"; no footballer game on it; followed links |
| 2 | Tom's Guide, "Best Wordle alternatives" https://www.tomsguide.com/news/wordle-alternatives | 12 May 2025 | Marc McLaren | marc.mclaren@futurenet.com | Has a football slot (Who Are Ya?) whose link points at a dead address that redirects; followed links. **Alex thinks this was emailed on 1 Dec: confirm before sending.** |
| 3 | Sporting News Brasil, football games roundup | 10 Jun 2026 | Vinícius Perazzini | author page only | A true football daily-games roundup with followed links, but in Portuguese for Brazil |

### B. Pitch a story (coverage)

| # | Outlet | Their piece | Who | Contact shown | Angle |
|---|---|---|---|---|---|
| 4 | digi.no | 4 Jan 2026: a Norwegian hobby developer's daily game, "400 play every day" | Heidi Sævold | tips@digi.no | Same story shape: Oslo developer, daily football games, iOS and Android |
| 5 | kode24.no | 2 Jun 2026: a developer's own write-up of a football side project | (developers write their own) | hei@kode24.no | Alex writes the piece himself |
| 6 | mobilegamer.biz | 11 Jun and 17 Nov 2026: solo-made football games and whether they earn | Neil Long | neil@mobilegamer.biz | Trade outlet: the build and the real numbers |
| 7 | Balls.ie | 12 Jun 2026 (updated 30 Oct): "Football's version of Wordle?" on the 38-0 game | Daniel Humphreys | form at balls.ie/contact | An actual football Wordle is the follow-up |
| 8 | The Observer | 21 Jun 2026: feature on the 24-year-old maker of 38-0-0 | Jessica Hayden | no personal address; letters@ and readers@observer.co.uk | Needs its own angle; long shot |
| 9 | DW | 12 Aug 2026: amateur-built football games | Jonathan Harding | feedback form on the article | Follow-up to a trend piece; long shot |
| 10 | Sportico | 28 May 2026: a solo-made sports trivia game | Justin Birnbaum | author page, no address | US business outlet; only with real traction numbers |

### C. Likely yes, lower reach

| # | Outlet | Note |
|---|---|---|
| 11 | Fix Gaming Channel, "Fix Stories" (contact@fixgamingchannel.com) | Ran exactly this story for Futbolle, a rival, on 23 Sep 2026. The submission page was not opened, so whether it is free is unconfirmed. |
| 12 | Football Park (Socials@footballpark.com) | Harry Pascoe's 24 Sep 2026 piece lists small fan-made trivia games with followed links. ⚠️ It is a betting-tips site: Alex decides whether he wants that association. |

**Fetched and left out:** TechRadar, Gfinity, ClutchPoints, Popular Science,
Mental Floss (not updated since 2022-23); Beebom, Pocket Tactics, The Week
(current, but no sport entry); Goal.com and Sporting Life (commercial pages).

**Not verified:** no newsletter or podcast with a confirmed slot for
recommending other people's football games was found. The Guardian and HITC
pieces could not be opened.
