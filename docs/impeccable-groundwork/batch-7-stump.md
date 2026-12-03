# Batch 7: Stump a mate, the side that opens the link (groundwork for an Impeccable review)

Source: `src/screens/StumpScreen.jsx` (86 lines, `StumpScreen` 11-78), the link handler in `src/App.jsx:5442-5487` (`?stump=q_…`, the bank loaded, the row found, screen `stump`), the screen mount `src/App.jsx:8612-8620`, the copy in `src/i18n/en.js:1133-1140` (`sm.*`) and `src/i18n/es.js:1032-1039`, the share text in `src/lib/stump.js`.

States script: `lib/batch-7/stump.mjs` (screen name `stump`), run by `capture-batch-7.mjs`.

Capture status: see section 3.

Spoiler rule: a stump link carries one bank question. The question used here is one the Daily 7 can never draw (Legends, or before the draw's era, `lib/dailyDraw.js:68-80`), that is in no day of the frozen Daily 7 log, and that no draw from 3 days ago to 400 days on holds. It is picked at run time from the bank (`reviews.mjs` `bank()`); its id lives only in the run's URL. No question or answer is written in this note.

This screen is what a stranger sees first when a friend shares a question: the far end of the app's sharing loop (StumpScreen.jsx:18-23). Nothing earlier in the groundwork covers it.

## 1. States the player can see

The screen is a plain `.screen` with the older page header (`.page-hdr`, `.page-title` 19/700, app.css:677-680), not the shared `GameHeader`. Everything under it is inline styles (StumpScreen.jsx:38-77). There is no back or close control on the screen itself (StumpScreen.jsx:48-50); in a browser the site's header and app bar sit above it, in the app only the system back gesture leaves.

| State | Trigger | File:line | What draws it | Capture name |
|---|---|---|---|---|
| The question | `?stump=q_…` with an id the bank holds as a multiple-choice question | StumpScreen.jsx:46-61 | title "Stump a mate" behind a peanut emoji (`sm.title`), the bet line 13/700 `--t2` with the category in brackets (52), the question 19/800 (54), four option buttons, inline: 15/700, padding 14 16, radius 12, 1.5px border (38-40, 56-60) | `stump-question-<w>` |
| Got it | the right option tapped | 41, 62-64 | the right option green-bordered on a 12% green fill, the rest at 0.55 opacity, "You got it!" behind a football emoji, 17/800 green | `stump-got-it-<w>`, `stump-got-it-foot-<w>` |
| Stumped | a wrong option tapped | 42, 62-64 | the right option green, the pick red-bordered on a 10% red fill, "Stumped!" with a peanut emoji after it, 17/800 red | `stump-stumped-<w>`, `stump-stumped-foot-<w>` |
| The why line | answered, and the question has a hint | 65-69 | a card, 14/1.5 `--t2` | in the answered states |
| The three buttons | answered | 70-75 | "Pass it on" behind a peanut emoji (`.btn-3d`, solid green, 54 tall, with the glow), "Play the full quiz" and "Explore Ball IQ" (`.btn-3d.ghost`, both 54 tall, the same weight) | the `-foot` states |
| A long question | the longest safe question that has a hint | 54 | the question wraps to many lines; the options stay full width | `stump-long-question-<w>`, `stump-long-stumped-foot-<w>` |
| Spanish | `biq_lang` es | `useLiveQuestion` (9, 14) | the question and options in Spanish where the bank has them; the chrome from es.js | `stump-question-es-<w>`, `stump-stumped-es-<w>` |
| Large text | the 1.3 zoom stand-in | | | `stump-question-large-text-<w>`, `stump-stumped-large-text-<w>` |
| Unknown id | `?stump=q_zzzzzz` | App.jsx:5482-5484 | nothing: the row is not found, the link is dropped and Home stays (no toast) | `stump-unknown-id-<w>` |
| Bank failed to load | `loadQuestions()` rejects | App.jsx:5485 | the toast "Couldn't load questions. Check your connection." over Home | not captured |

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| Category in the bet line | `row.cat` is printed raw: "(Legends)", and for other questions "(WorldCup)", "(Ligue1)" and so on, in English and Spanish alike (StumpScreen.jsx:52) | every question state |
| A question with no hint | the why card is not drawn; the buttons move up | not captured (every safe pick has a hint) |
| Offline after landing | nothing on this screen fetches; Pass it on opens the share sheet or copies | not captured |
| Empty | not possible: the screen only mounts with a row (App.jsx:8612) | |

## 2. How to reach each state headless

- `daysBack: 5`, guest seeds from the harness.
- Open `/play?stump=<id>` and wait for `.screen .page-title`. The id is the bank question picked at run time (section intro).
- **Got it or stumped:** click the option by index: `.screen button` nth(`row.a`) for right, nth(`(row.a + 1) % 4`) for wrong.
- **The foot:** scroll to the end of the page.
- **Unknown id:** `?stump=q_zzzzzz`, wait 2.5 s, and check the stump title never appeared.

## 3. Capture script results

The whole batch was run in one go through `capture-batch-7.mjs` on the final build (2 December 2026 UTC, WebKit, 393x852 and 320x568): 128 captures, 126 ok, 0 failed, 2 skipped.

This screen: 12 states, 24 captures, 24 ok, 0 failed, 0 skipped.

Measurement notes: the site's header and app bar show up as small taps in every capture (site chrome, left out below). Inside the screen nothing is cut, nothing is off the edge and no tap is under 44 at either width. The page is 626 px tall at 320 for the question and 986 px once answered; the long question takes it to 1080. No page errors.

## 4. Impeccable rules that apply

- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight."
- critique-rubric.md (heuristic 9): "Error messages should use plain language, precisely indicate the problem, and constructively suggest a solution."
- critique-rubric.md: "Does the screen reader announce state changes (loading, success, errors)?"
- harden.md, error handling: "Show clear error messages", "Explain what happened".
- craft-floor.md: "**States:** hover, disabled, loading, error, empty. Plus real content, working controls, responsive composition, keyboard focus."
- House rules:
  - DESIGN.md: "There are no glows behind heroes or buttons, no gradients on bands, no grain."
  - DESIGN.md, the One Accent Rule: "Green means "press this to play" or "you got it right"."
  - DESIGN.md, components, the answer option: "`card` fill, 1.5px border, 14px radius, 14px padding, a 22–28px letter key on the left; correct turns the key green, wrong turns it red."
  - DESIGN.md, typography: Title is 700 15px for "an answer option"; Caption 13.5px; Section 22px.
  - The kit from round 3 (ReviewScreens.jsx:86-89): "the header every game has (components/GameHeader.jsx) in place of .page-hdr, type on the house set 11 / 13.5 / 16 / 20 / 24".

## 5. What is wrong from the code and captures alone

Facts only. Measurements are from the captures at 393 and 320 unless a line says otherwise.

1. **The raw category is printed.** The bet line prints `row.cat` as stored: "(Legends)", and for other questions "(WorldCup)", "(Ligue1)" and so on, untranslated in Spanish (StumpScreen.jsx:52; `stump-question-<w>`, `stump-question-es-<w>`). Class: bug.
2. **An unknown or removed question id fails in silence.** `?stump=q_zzzzzz` drops the link and leaves the player on Home with no message (App.jsx:5482-5484; `stump-unknown-id-<w>`). The friend who tapped the link is not told the question is gone. Class: bug.
3. **Emoji stand in for icons.** The title, both result lines and the main button carry emoji (`sm.title`, `sm.got`, `sm.stumped`, `sm.pass`, en.js:1133-1140, es.js:1032-1039; seen in every capture). craft-floor.md bans this. Class: changes the look.
4. **The screen is outside the round 3 kit.** It uses the old `.page-hdr` and inline styles (StumpScreen.jsx:38-77), not `GameHeader`, and has no back or close control (48-50). Before the player answers, only the system back gesture leaves it in the app; after, "Explore Ball IQ" does. Its sizes (19, 17, 15, 14 px) are off the house set of 11 / 13.5 / 16 / 20 / 24. Class: changes the look.
5. **The main button has a glow.** "Pass it on" is `.btn-3d` with `var(--btn-glow)` (app.css:202); the green halo is visible under it in `stump-stumped-foot-<w>`. DESIGN.md: no glows behind buttons. Class: changes the look.
6. **The answer options are not the house answer option.** They have no letter key, a 12 px radius against DESIGN's 14, and no shape for right or wrong besides the border colour (StumpScreen.jsx:38-42, 56-60). Class: changes the look.
7. **The result is not announced.** "You got it!" or "Stumped!" appears in a plain element, not a live region (StumpScreen.jsx:62-64), and every option is disabled at once. A screen reader user hears nothing after tapping. Class: invisible at 100%.
8. **Two secondary buttons of the same weight.** "Play the full quiz" and "Explore Ball IQ" are both full-width 54 px ghost buttons under the green one (StumpScreen.jsx:70-75; `stump-got-it-foot-<w>`), so the way into the app has three equal stacked choices. Class: changes the look.
