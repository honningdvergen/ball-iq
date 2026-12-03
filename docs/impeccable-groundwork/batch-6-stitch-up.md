# Batch 6: Stitch-up (groundwork for an Impeccable review)

Source: `src/screens/StitchUp.jsx` (builder, share, play, broken link), `src/screens/stitch.css`, the receiver's board in `src/screens/TransferTrail.jsx` (the `stitch` prop), `src/lib/stitch.js` (which careers may be picked), `src/lib/stitchToken.js` (the link), and the mount in `src/App.jsx:8548-8559` (web only, `LEAGUES_WEB`).
States script: `lib/batch-6/stitch-up.mjs` (screen name `stitch`), run by `capture-batch-6.mjs`.

Capture status: tested in WebKit (Playwright, Linux) on 2 December 2026, in one run of `capture-batch-6.mjs`. 28 states at 393x852 and 320x568: 56 ok, 0 skipped.

**Spoiler rule, and how it is kept.**
- **What counts as unsafe,** worked out at run time from the app's own source (`dailyAnswerNames`, `mysterySchedule.json`):
  - every Trail or Mystery Player answer from 3 days ago to 30 days ahead;
  - every Mystery Player answer from 3 days ago to the end of its schedule. That schedule is one list of 400 days and does not come round again, so all of it can be barred.
- **Why the Trail gets only a month:** its schedule comes round again. Over 400 days every one of the 203 careers is some later day's answer (measured 2 December 2026). A month is the same bar the app's own Mystery race uses.
- **The player picked and played** is a Transfer Trail answer from 10 to 60 days back. It is also checked against the unsafe set, with the Trail window stretched to 120 days.
- **Lists of names on screen** (the five random ideas, search results, the builder after "Send one back") are random. With every future Mystery answer barred, only 74 of the 203 Trail careers are safe, so five safe ideas in a row are rare. So each unsafe name in such a list is swapped, in the page only, for a safe Trail name of about the same length before the picture (`maskNames`). The layout is the app's own. A list that cannot be made safe skips the state.
- **No name is written in this note or the script.**

The app's modules load through Vite's SSR loader in Node, because `lib/stitch.js` imports JSON. The loader is closed as soon as the modules are in.

## 1. States the player can see

| State | Trigger | File:line | Classes | Capture |
|---|---|---|---|---|
| Builder, ideas | `/play?stitch=new` (the Trail finish's "Stitch up a mate") | StitchUp.jsx:90-129 | `.st-screen`, `.st-top`, `.st-back`, `.st-head`, `.st-title`, `.st-sub`, `.st-search`, `.st-input`, `.st-label`, `.st-list`, `.st-pick`, `.st-pick-name`, `.st-pick-meta`, `.st-quiet` | `stitch-build-ideas` |
| Builder, search results | two or more letters typed | StitchUp.jsx:103-111 | `.st-list`, `.st-pick` | `stitch-build-search` |
| Builder, no results | a search that matches nobody | StitchUp.jsx:111 | `.st-empty` | `stitch-build-no-results` |
| Builder, a player picked | a row tapped | StitchUp.jsx:131-189 | `.st-career`, `.st-club`, `.st-club-n`, `.st-crest`, `.st-club-name`, `.st-club-tag`, `.st-cut`, `.st-step`, `.st-step-tx`, `.st-round`, `.st-taunts`, `.st-taunt`, `#st-name`, `.st-actions`, `.st-solid` | `stitch-build-picked`, `-picked-foot` |
| More clubs shown | the + stepper to its maximum | StitchUp.jsx:159-165 | `.st-round:disabled` | `stitch-build-more-shown` |
| A name refused | a word from the app's own list as the name | StitchUp.jsx:83, 183 | `.st-err` | `stitch-build-bad-name` |
| Long sender name | 20 characters (the field allows 22) | StitchUp.jsx:181 | `#st-name` | `stitch-build-long-name` |
| Share | "Get the link" | StitchUp.jsx:194-229 | `.st-card`, `.st-card-line`, `.st-card-taunt`, `.st-card-meta`, `.st-url`, `.st-solid`, `.st-links`, `.st-link` | `stitch-share` |
| Share, copied | "Copy link" | StitchUp.jsx:203-205, 220 | the solid button above changes to "Link copied"; the link tapped does not change | `stitch-share-copied` |
| Receive, first look | `/play?stitch=TOKEN` | StitchUp.jsx:250-296; TransferTrail.jsx:448-467 | `.gh` (title "Stitch-up", line "NAME stitched you up"), `.st-taunt-in` | `stitch-receive` |
| Receive, a running score | a token with a tally (a send-back) | StitchUp.jsx:268 (`su.soFar`) | `.st-taunt-in span` | `stitch-receive-tally` |
| Receive, no sender name | a token with an empty name | StitchUp.jsx:254-255 (`su.yourMate`) | as above | `stitch-receive-no-name` |
| Won | the player named | StitchUp.jsx:271-292 | `.st-h2h.is-win`, `.st-h2h-score`, `.st-h2h-line`, `.st-solid` ("Play today's Transfer Trail") | `stitch-won`, `stitch-won-foot` |
| Won, today's Trail already played | `biq_trail_<page day>` with `status: "won"` | StitchUp.jsx:283-284, 321 | `.st-solid` ("Back to Ball IQ") | `stitch-won-trail-done` |
| Lost | five misses | StitchUp.jsx:275-279 | `.st-h2h.is-loss` | `stitch-lost` |
| Reopened | the same link again after finishing | StitchUp.jsx:232-241 (`biq_stitch_play`) | the finish, as above | `stitch-reopened` |
| Send one back | "Send one back" on the finish | StitchUp.jsx:286, 330 | the builder, title "Send one back to NAME" | `stitch-send-back` |
| Broken link | a token that does not parse | StitchUp.jsx:299-313, 348 | `.st-title`, `.st-solid`, `.st-link` | `stitch-broken` |
| Unknown player | a well-formed token whose player is in no list | StitchUp.jsx:325-326, 348 | the same broken screen | `stitch-unknown-player` |
| Expired | none: a link has no date and never expires (`lib/stitchToken.js` makeStitchToken, parseStitchToken). It goes bad only when its player leaves the list, which is the row above | | | not applicable |
| Signed out | `ballIQ_guestMode` removed | none of its own: the screen does not read the account | as Receive | `stitch-signed-out` |
| Spanish | `biq_lang=es` | the `su.*` keys | as above | `stitch-build-es`, `stitch-receive-es` |
| Large text | the harness's `textScale: 1.3` | | | `stitch-build-large-text`, `stitch-receive-large-text` |
| Loading | the screen's chunk held back | App.jsx:8549 (`ScreenLoading`, App.jsx:2516) | | `stitch-loading` |
| Error | the screen's chunk fails | App.jsx:2615-2640 (`TabErrorBoundary`) | inline styles | `stitch-chunk-error` |
| Native app | the screen draws nothing | StitchUp.jsx:346 | none: App.jsx never routes here in the native shell | not captured (not reachable) |
| Offline | the screen needs no network: a token is read on the phone, the careers are bundled | | | not captured |
| Empty | a builder always has its 404 careers | | | not applicable |

## 2. How to reach each state

- **Seeds:** the harness defaults (`ballIQ_guestMode: "true"`, `biq_onboarded: "1"`, `biq_consent_analytics: "denied"`). The page's clock is 5 days back.
- **Builder:** open `/play?stitch=new`. Type the picked player's full name into `.st-search .st-input` and tap the row.
- **Share:** in the builder, choose the fourth taunt, fill "Alex" into `#st-name`, and tap `.st-solid`.
- **Receive:** open `/play?stitch=TOKEN`. The token comes from the app's own `makeStitchToken({ hash: stitchHashOf(player), shown: 2, taunt: 3, name, tally })`, computed in Node. No link is ever sent anywhere.
- **Won:** type the player's name into the Trail's box and press Enter.
- **Lost:** press "Skip a guess and show the next club" (`.screen > button`, last) until the finish shows.
- **Reopened:** win, then open the same link again. The attempts are kept under `biq_stitch_play`.
- **Won, today's Trail already played:** seed `biq_trail_<page day>` as `{"status":"won","attempts":[]}`. It is a status only and holds no answer.
- **Bad name:** a term read at run time from `src/lib/profanity.js` and checked with `isProfaneUsername`. It is never written in a file, but the picture shows it typed in the field.
- **Unknown player:** a token made with the app's own `makeStitchToken` for a made-up hash, checked first to match no player.
- **Loading:** route `/assets/StitchUp-*.js` to a request that never answers.
- **Error:**
  1. Set `sessionStorage.biq_chunk_reload` first, so `main.jsx`'s reload guard is already spent (as in batch 2).
  2. Abort the chunk.

## 3. Capture script

`lib/batch-6/stitch-up.mjs` covers the 28 states above. Measured in WebKit on Linux at 393x852 and 320x568 (the Mac run should confirm):

- **Fonts:** every visible text element is Inter.
- **Taps under 44:**
  - Every taunt chip is 38 tall (`.st-taunt`, stitch.css:53, `min-height:38px`).
  - The text links are 32 tall ("Copy link" 78x32, "Stitch up someone else" 148x32, "Send one back" 113x32, "Back to Ball IQ" 90x32; `.st-link`, stitch.css:62).
  - On the error screen, "Try again" is 38 and "Back to Home" 40.
- **Cut-off text:**
  - Whether a name is cut depends on the player picked, which the spoiler rule chooses at run time.
  - In this run, at the default size: one name in the search results at 320 (`.st-pick-name`, stitch.css:27: 141 shown of 144). That list may hold swapped-in names of about the same length.
  - Under large text, a club name in the builder's career is cut at both widths (`.st-club-name`, stitch.css:38, `nowrap` with an ellipsis: 86 of 112 at 393, 101 of 131 at 320).
  - Under large text at 320, the receiver's header title is cut to "Stitch..." (`.gh-name`, app.css:4118, the shared game header).
  - An earlier run on the same day, with a different player, also cut a club name at 320 at the default size (65 of 99) and in Spanish (54 of 99).
  - The name field's label (`.st-label`) counts as a 16 tall tap, because a label focuses its field.
- **Off the right edge:** none at the default size. Under large text, the website's app bar tabs run past it (outside this screen).
- **Spill:** only the website's own header (`.fd-head-app`), on every state. That belongs to the site header, not this screen.

## 4. Impeccable rules that bear on it

- critique-rubric.md: "Consistent interaction patterns (same gesture = same behavior)". The receiver plays in the Trail's own engine, which is a strength.
- craft-floor.md: "Contrast: body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "Gradient text. Emphasis comes from weight or size." (The share card has a gradient fill, not gradient text, but see DESIGN.md below.)
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system."
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- quieter.md: "Reduce font weights (900 → 600, 700 → 500)".
- layout.md: "Keep touch targets usable even when their visible marks are small."
- typeset.md: "Keep repeated roles consistent across screens and states."
- House rules in the code:
  - "One solid button per view; everything else is a hairline, a tint or a link. Lucide icons only, sentence case, no eyebrows." (StitchUp.jsx:14-16, stitch.css:1-3).
  - "One loud thing" (signedProfile.css:8).
  - Type at 11 / 13.5 / 16 / 20 / 24 (signedProfile.css:16, app.css:4100).
  - DESIGN.md:212: weights 400 / 600 / 700 / 800.
  - DESIGN.md:250: "Flat. Depth is expressed by surface tone, not by shadow" and "no gradients on bands".

## 5. What is already wrong from the code alone

Facts, with file:line. No redesigns.

1. **Taps under 44:**
   - The taunt chips are 38 tall (stitch.css:53).
   - The text links are 32 tall (stitch.css:62).
   - Neither has an invisible hit area.
2. **The hidden clubs fall under 4.5:1.** `.st-club.is-hidden` sets `opacity:0.42` on the whole row (stitch.css:35). On `--bg`:
   - The club name is 3.73:1 (15px, not large text).
   - The "hidden" tag is 1.97:1.
   - The "loan" tag is 2.89:1.
3. **Weight 900,** outside DESIGN.md's 400 / 600 / 700 / 800: `.st-title` (stitch.css:12), `.st-card-line` (stitch.css:68) and `.st-h2h-score` (stitch.css:81).
4. **Sizes outside 11 / 13.5 / 16 / 20 / 24:**
   - 26 (`.st-title`), 18 (`.st-card-line`), 15.5 (`.st-solid`), 15 (`.st-pick-name`, `.st-club-name`).
   - 14.5 (`.st-card-taunt`), 14 (`.st-step-tx`), 13 (`.st-label`, `.st-empty`, `.st-taunt`, `.st-link`, `.st-url`, `.st-h2h-line`).
   - 12.5 (`.st-note`, `.st-err`, `.st-card-meta`), 12 (`.st-pick-meta`), 11.5 (`.st-cut`), 10.5 (`.st-crest`, under DESIGN.md's 12px floor).
5. **A gradient on the share card:** `.st-card` has `linear-gradient(135deg, ...)` (stitch.css:67). DESIGN.md:250 says "Flat" and "no gradients on bands".
6. **Colours outside the tokens:**
   - The loss tint `rgba(255,82,82,...)` (stitch.css:80) is not `--wrong` (255,71,71).
   - The mode colour `#7CC3F0` (stitch.css:7) is MODE_ACCENT.trail, defined in the stylesheet itself.
   - The loan tag sets `var(--gold)` inline (StitchUp.jsx:151).
7. **Names and clubs can be cut:**
   - `.st-pick-name` (stitch.css:27) and `.st-club-name` (stitch.css:38) are `nowrap` with an ellipsis.
   - Measured: a club name is cut at both widths under large text, and at 320 at the default size for a long enough name.
   - The house rule is "Names are never cut. A long one takes two balanced lines." (draft.css:207).
8. **The error screen behind it uses an emoji as its icon** (a football, App.jsx:2623) and an em dash in its copy (`ap.snagSub`, en.js:2040). Its sizes are inline 40 / 17 / 13.5 (App.jsx:2623-2627). It is shared by every lazy screen, not only this one.
9. **An inline margin on the career count** (StitchUp.jsx:125, `style={{ marginTop: 10 }}`): the only inline spacing on the builder.
10. **"Copy link" confirms on another button.** Tapping it changes the solid "Send it" button above to "Link copied" (StitchUp.jsx:203-205, 220); the link tapped keeps its label. Measured in the `share-copied` picture.
11. **Two greens on the won finish:** the head-to-head is tinted green (stitch.css:79) and sits directly above the solid green button (StitchUp.jsx:283). The tint is not solid, so it fits the one-solid rule, but they are two greens a thumb apart.
12. **The unknown-player screen blames the link.** A well-formed link whose player has left the list shows "The link is broken or cut short" (`su.brokenSub`, en.js:1430), the same as a damaged one.
