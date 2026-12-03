# Batch 3: True or false questions in the quiz engine (groundwork for an Impeccable review)

Source: `src/screens/QuizEngine.jsx` (the phone drawing, under 1024 wide, from line 1263), `src/screens/quizQuestion.css`, `src/app.css`, the strings in `src/i18n/en.js` and `src/i18n/es.js`.
States script: `lib/batch-3/quiz-engine.mjs` (screen name `quiz-tf`), run by `capture-batch-3.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 12 ok, 2 skipped. Skipped: `timesup` at both widths, because a true or false question has no clock (see below), so that state does not exist.

Scope. This is the quiz engine's own true or false question, a bank row with `type:"tf"`. It is not the separate True or False mode (`TrueFalseEngine`, `src/App.jsx:1349`), which nothing in the app opens today: no Home row, no `?game=` door (the list at `src/App.jsx:3240` has no `truefalse`). The multiple choice reveal is batch 1.

Where a player meets one. The bank has 7 true or false rows (`src/questions.js:2976` to `2982`, all tagged `wc2026`) against 9,390 multiple choice rows. They can be drawn by Classic and by any Quiz topic that draws through `getQs` (`src/App.jsx:600` and `626` let `tf` through), and by Survival. Daily 7 (`src/lib/dailyDraw.js:53`, `103`, `156`), the league draw (`src/App.jsx:5255`), club quizzes and Hot Streak (`src/App.jsx:5067`) take multiple choice only. So a player meets one rarely. None of the 7 rows has a `hint`, so a true or false question never shows the "Why?" box.

## 1. States the player can see

| State | Trigger | file:line | Classes that draw it | Capture |
|---|---|---|---|---|
| Question, before answering | a `tf` row comes up | QuizEngine.jsx:1373-1393 | `.qq-card.has-k`, `.qq-q`, `.qq-os`, `.qq-o`, `.qq-w` (letter well with "A" / "B"), `.qq-ot` | `quiz-tf-question` |
| Right | tap the true tile on a true row, or false on a false row | QuizEngine.jsx:1382 (`is-ok`), 1388 (tick) | `.qq-o.is-ok` (green gradient, tick), the other `.qq-o.is-dim` (half opacity) | `quiz-tf-right` |
| Wrong | tap the other tile | QuizEngine.jsx:1382 (`is-no` on the pick, `is-ok` on the answer) | `.qq-o.is-no` (red gradient, cross) and `.qq-o.is-ok` | `quiz-tf-wrong` |
| Verdict line | always rendered after answering, but hidden for true or false | QuizEngine.jsx:1440-1455 (`sr-only` unless timed out or typed) | `.feedback.qq-fb.sr-only` | (screen reader only) |
| Foot after answering | answered | QuizEngine.jsx:1467-1492 | `.q-sticky-foot.qq-foot`, ReportButton (inline styles, 1477-1482), `.next-btn-primary.qq-next` | in `right` / `wrong` |
| Time's up | never: `timed = roundTimed && q?.type !== "tf"` | QuizEngine.jsx:466 | none | `timesup` (documented SKIP) |
| No clock ring | a timed round keeps the ring's empty slot on a `tf` question | QuizEngine.jsx:1302, 1346 (`.qq-slot`) | `.qq-slot` (38 px, empty) | in `question` |
| Hard question right | the one hard row answered right: a badge over the steps for 1.5 s | QuizEngine.jsx:689-693, 1340 | `.qq-hard`, `HardRightBurst` | not captured (moves) |
| Streak beat | third or fifth right in a row | QuizEngine.jsx:615-620, 1314-1316 | `.streak-beat` | not captured (moves) |
| Long statement | the longest `tf` row (102 characters) | data | `.qq-q` wraps | `quiz-tf-long-wrong` |
| 320 wide | every state | quizQuestion.css:157-160 narrows the card padding | as above | every `-320` file |
| Large text | browser zoom 130 percent as a stand-in (see section 3) | n/a | as above | `quiz-tf-large-text-right` |
| Spanish | `biq_lang=es`; the statement from `questions.es.json` (all 7 are translated), tiles "VERDADERO" / "FALSO" | es.js:245-246 | as above | `quiz-tf-spanish-wrong` |
| Wide window (1024 and up) | a separate markup | QuizEngine.jsx:1036-1065 | `.opt`, `.q-card` | not captured (out of the two phone sizes) |
| Empty, loading, error, offline | engine-wide, see batch-3-last-question.md | QuizEngine.jsx:808-815 | | |
| Signed out | the capture runs as a guest; nothing on this screen changes when signed in | | | all |
| Already played | not applicable: Classic and Survival are not once a day | | | |

## 2. How to reach each state

All states open `/play?game=classic` on the built app, which starts a ten-question Classic round straight away (`src/App.jsx:5119`).

Steering the round. Classic's draw hides any question seen in the last 14 days when at least ten unseen ones remain (`applySeenFilter`, `src/App.jsx:454`). The script seeds `localStorage["biq_seen_history_v2"]` with every bank id (`"q:<id>": <timestamp two days ago>`) except ten: the 7 true or false rows, one easy multiple choice row (used for the typed states), the multiple choice row with the longest explanation and one with a typical explanation. The round is then exactly those ten, in a random order. The script reads the question on screen, looks it up in `src/questions.js` and answers whatever is not the one it wants (first tile, then Next) until the wanted one is up. The right answer is read at run time; it is never written to a file.

Other seeds, from the harness: `ballIQ_guestMode="true"`, `biq_onboarded="1"`, `biq_consent_analytics="denied"`; `biq_lang="es"` for Spanish. Clock: today at 12:00 Oslo time (no daily is involved). Network: every Supabase call answered with empty test data, every other host aborted.

- `question`: walk to the first `tf` row; do not tap.
- `right`: tap tile 0 (True) on a true row, tile 1 (False) on a false row. The tiles are always drawn True then False (QuizEngine.jsx:1376).
- `wrong`: tap the other tile.
- `long-wrong`: walk to the longest `tf` row, tap the wrong tile.
- `spanish-wrong`: as `wrong` with `biq_lang="es"`.
- `large-text-right`: as `right` with `document.documentElement.style.zoom = 1.3` after the app loads.
- `timesup`: SKIP, not applicable.

## 3. Capture script

Covers the 7 states above at both sizes. Measured in WebKit on Linux on 2 December 2026 (the Mac run should confirm):

- Fonts: every visible text node is Inter; the Inter file loaded.
- Font sizes on screen: 20 (header name, question), 13.5 (header line, letter wells, report row) and 17 (the tiles' words, the Next button).
- Small taps: none. Tiles are 62 high or more, the back tile 44x44, the report row 44, Next 56.
- Cut-off text: none, except under the 130 percent zoom at 320, where the header line "Everything · 1 of 10" measured 146 wide in a 128 box (the line's own fit test, `useFits`, did not switch to "1/10" under CSS zoom; this may be an artefact of the zoom stand-in).
- Nothing runs off the right edge.
- Next sits at y 485 to 514 (393 wide) and 479 to 498 (320 wide): the foot follows the content on a short page, so Next is in the middle of the screen, not at its foot.
- Large text: the harness's `textScale` sets the root font size, which changes nothing here because every size on this screen is in px. The script uses CSS `zoom` instead, which is closer to browser zoom than to iOS Dynamic Type. Treat those two shots as a rough stress test.

## 4. Impeccable rules that bear on it

- craft-floor.md: "Contrast: body and placeholder text ≥4.5:1, large text ≥3:1." The tiles' words are 17 px at weight 600, which is not large text.
- craft-floor.md: "A bar down one side of a rounded box (a one-sided border, inset shadow or pseudo-element), any colour or state." Against it: quizQuestion.css:7, Alex's ruling "the coloured edge down the card's left stays".
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration." and "Information conveyed by color also needs text, shape, iconography, or position." (the tick and cross do that here).
- critique-rubric.md, The Inconsistent Pattern: "Same type of action = same type of UI."
- critique-rubric.md, Distracted Mobile User: "Are primary actions in the thumb zone (bottom half of screen)?"
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- typeset.md: "Keep repeated roles consistent across screens and states."
- quieter.md: "Hierarchy through subtlety: Use weight, size, and space instead of color and boldness".
- House rules: DESIGN.md:170 "Inter for everything a person reads"; DESIGN.md:206 The One Accent Rule, green means "press this to play" or "you got it right"; DESIGN.md:228 "Uppercase exists only in the 12px label"; DESIGN.md:208 nothing readable under 4.5:1; type set 11 / 13.5 / 16 / 20 / 24 (named for the signed-in Profile in `src/screens/signedProfile.css:16`; the brief applies it app-wide) and DESIGN.md's ramp (12, 12.5, 13.5, 15, 16, 18, 20, 22); quizQuestion.css:7-10 records Alex's rulings for this screen (the edge stays, "Why?" stays yellow, the question at 20/700, "the answer states are the strong ones"); quizQuestion.css:84-85 "the anser i think is correct today as it is" (the tiles' green and red are not to change).

## 5. What is already wrong from the code alone

Facts only. Where an Alex ruling covers the point, it is named.

1. Contrast under 4.5. The right tile's words are white on `linear-gradient(180deg,#3C9A1E,#2E7C15)` (quizQuestion.css:120): 3.60 at the top, 4.32 at the middle, 5.24 at the bottom. The text is 17/600, not large. The same rule draws the multiple choice right answer (batch 1). Alex ruled the tile colours stay (quizQuestion.css:84-85).
2. Contrast under 4.5. On the dimmed tile (`opacity:.5`, quizQuestion.css:124) the letter well's "B" is `#9BA0B8` on `#1E222C` (quizQuestion.css:115) at half opacity: 2.46. The dimmed word itself is 4.76.
3. Size outside both sets: the tile words at 17 px (quizQuestion.css:113) and Next at 17 px (quizQuestion.css:145). Neither 11/13.5/16/20/24 nor DESIGN.md's ramp has 17.
4. Uppercase at 17 px: "TRUE" / "FALSE" (en.js:259-260) and "VERDADERO" / "FALSO" (es.js:245-246). DESIGN.md:228 allows uppercase only in the 12 px label.
5. Letter keys on a two-choice answer: the tiles carry "A" and "B" (`LETTERS[k]`, QuizEngine.jsx:1388) beside the words true and false.
6. Colours outside the tokens in `src/design/tokens.css`: `#1E222C` (quizQuestion.css:78, 115), `#F2F3F6` (113, 124), `#fff` (108), `#3C9A1E` / `#2E7C15` (120), `#B8343A` / `#8C2228` (121), `#66E61A` / `#FF3232` for the steps (86-87, an Alex ruling, "go strongest", quizQuestion.css:81), `#E4E6EC` (91). In the hard-question badge `#FBBF24`, `#F59E0B`, `#1a1a1a` (154).
7. Two greens on the right state: the right tile's green gradient and the solid green Next (quizQuestion.css:120, 145; app.css:1974). DESIGN.md:206 allows green for "you got it right", so this is within the rule's words; it is noted for the one-loud-thing check. Alex ruled the tiles stay.
8. Inconsistent tap on an answered tile: an answered true or false tile is `disabled` and does nothing (QuizEngine.jsx:1384), while an answered multiple choice tile moves to the next question (QuizEngine.jsx:1407-1411).
9. Empty clock slot: in a timed round the header keeps a 38 px empty `.qq-slot` on a true or false question, which has no clock (QuizEngine.jsx:1346, quizQuestion.css:38). Deliberate per QuizEngine.jsx:463-464, so nothing beside it moves.
10. Steps with no contrast: an unplayed step is `#1E222C` on the page `#0B0C10`, 1.23 (quizQuestion.css:78). The row is `role="img"` with a spoken label (QuizEngine.jsx:1293), so this is a non-text contrast fact only.
11. No "Why?" on any true or false question: none of the 7 rows has a `hint` (src/questions.js:2976-2982), and the box needs one (QuizEngine.jsx:1460).
12. The one-sided coloured bar on the card (`.qq-card.has-k::before`, quizQuestion.css:99) is on craft-floor.md's refuse list. Alex ruled it stays (quizQuestion.css:7).
