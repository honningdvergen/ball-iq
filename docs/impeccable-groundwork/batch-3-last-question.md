# Batch 3: The last question of a round (groundwork for an Impeccable review)

Source: `src/screens/QuizEngine.jsx` (`lastQ`, 1269; the Next label, 1489; the step row, 1292-1298; the header line, 221-233; the finish, `doAdvance`, 574-588), `src/screens/quizQuestion.css`, `src/app.css`. Also the engine-wide empty and loading states (QuizEngine.jsx:807-815; `src/App.jsx:7581`).
States script: `lib/batch-3/quiz-engine.mjs` (screen name `quiz-last`), run by `capture-batch-3.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 4 ok, 0 skipped. The empty and loading states below are documented but not captured (see section 2).

What happens after the last Next (the results screen, `ResultsScreen`) is another batch 3 file. This one stops at the button that leads there.

## 1. States the player can see

| State | Trigger | file:line | Classes that draw it | Capture |
|---|---|---|---|---|
| Last question, before answering | question ten of ten: nine steps coloured, the tenth light grey, the header line "Everything · 10 of 10" | QuizEngine.jsx:1292-1298, 228 | `.qq-steps.is-row i.ok/.no/.cur`, `.gh-sub .q-ctr` | `quiz-last-question` |
| Last question, answered | the answer is in: the tenth step takes its colour, the ring goes, Next reads "Results" | QuizEngine.jsx:1269, 1295, 1302, 1489 | `.qq-next` with "Results" (en.js:286), "Resultados" (es.js:270) | `quiz-last-answered` |
| Header line too long for the width | the whole round uses "10/10" when "<topic> · 10 of 10" would not fit; chosen once, from the widest line | QuizEngine.jsx:217-233 (`useFits`) | `.gh-sub`, `.qq-sizer` | not reached with "Everything" (it fits at 320); a long league or theme name would reach it |
| The tap on Results | `doAdvance` ends the round and hands over to the results screen | QuizEngine.jsx:581-585 | | not captured (next screen) |
| Survival | no last question: endless, no steps, no count | QuizEngine.jsx:1292, 577-580 | | not applicable |
| Daily 7 | the last of seven; finishing clears the saved run | QuizEngine.jsx:583 | | not captured (a daily; see batch 1 or the Daily notes) |
| Hard question right on the last one | the badge "HARD · NAILED IT" and confetti over the steps for 1.5 s | QuizEngine.jsx:689-693, 1340; quizQuestion.css:153-154 | `.qq-hard`, `HardRightBurst` | caught by chance in `quiz-last-answered-393` on 2 December |
| Starting (loading) | the bank is fetched when a round starts; a full-screen cover fades in after 260 ms | src/App.jsx:7581; app.css:69 | `.starting-quiz` | not captured |
| Empty or error | the engine gets no question: a football emoji, "Couldn't load questions", "Please try again in a moment.", "Back to Home" | QuizEngine.jsx:808-815; en.js:276-278 | inline styles, `.btn-3d` | not captured: `startMode` shows a toast and never opens an empty round (src/App.jsx:5121-5125) |
| Offline | once the bank chunk has loaded, a round plays offline to the end; a report sent offline goes to Supabase and fails | | | not captured |
| 320 wide, Spanish, large text | as in the other batch 3 files; "10 de 10" and "Resultados" | | | `-320` files |
| Signed out | the capture runs as a guest; the finish differs after Results, not here | | | all |

## 2. How to reach each state

The round is steered as in batch-3-true-false.md section 2 (`localStorage["biq_seen_history_v2"]` marks every bank id seen except ten), opened at `/play?game=classic`. The walker answers questions one to nine (first tile, then Next) until nine steps are coloured.

- `question`: stop on question ten.
- `answered`: answer question ten (the right tile on a true or false row, the first tile on a multiple choice row).

The type of question ten is random within the ten, so the shot shows a true or false question on some runs and a multiple choice one on others, with or without a "Why?" box.

Empty and loading are not captured. Reaching the empty state would need a fault the app guards against (the engine is never mounted with no questions). The loading cover shows only while the bank chunk is in flight; a slow-network route on `dist/assets/questions-*.js` would hold it on screen if the review wants it.

## 3. Capture script

Covers the 2 states at both sizes. Measured in WebKit on Linux on 2 December 2026 (the Mac run should confirm):

- Fonts: all Inter. Sizes: 20, 13.5, 17, 15 when a "Why?" box shows, 13 for the hard-question badge when it shows, 16 in one run (the timer ring's screen-reader text is 1x1 and clipped by design; the measure lists it as cut-off text, which is a false positive).
- Results button: 361x56 at y 770 (393 wide, with a "Why?" box), 288x56 at y 498 (320 wide, true or false, no box).
- Header line: "Everything · 10 of 10" fits at both widths; not cut.
- Small taps: none. Nothing off the right edge.

## 4. Impeccable rules that bear on it

- critique-rubric.md, Visibility of System Status: "Progress indicators for multi-step processes".
- critique-rubric.md, Distracted Mobile User: "Are primary actions in the thumb zone (bottom half of screen)?"
- craft-floor.md: "Copy: the product's own language. Controls name their action".
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system."
- craft-floor.md: "States: hover, disabled, loading, error, empty."
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position."
- House rules: DESIGN.md:230 "Tabular numerals wherever numbers align" (the count is `tabular-nums`, quizQuestion.css:42); DESIGN.md:228 uppercase only in the 12 px label; DESIGN.md:170 Inter only; the type set 11 / 13.5 / 16 / 20 / 24 (`src/screens/signedProfile.css:16`) and DESIGN.md's ramp; one solid green for the one main button.

## 5. What is already wrong from the code alone

1. The empty state uses an emoji as its picture: a football at 36 px (QuizEngine.jsx:810).
2. The empty state's sizes and styles are inline (QuizEngine.jsx:809-813): 16 px title, 13 px line (13 is in neither set), `fontFamily:"'Inter',sans-serif"` written out where the app's `var(--font)` would carry the full fallback list.
3. The hard-question badge on the phone is uppercase text, "HARD · NAILED IT" (en.js:289), at 13 px weight 900 (quizQuestion.css:154): uppercase outside the 12 px label (DESIGN.md:228), and 13 in neither set. Its colours `#FBBF24`, `#F59E0B`, `#1a1a1a` and its glow `0 8px 32px rgba(251,191,36,0.5)` are outside the tokens; DESIGN.md:250 says "There are no glows behind heroes or buttons".
4. The badge's middle sits on the steps (quizQuestion.css:149-153 says so on purpose), so for 1.5 s it covers the step row, including the step that has just changed colour on the last question.
5. Results is 17 px (quizQuestion.css:145), in neither set. The arrow is lucide's (QuizEngine.jsx:1489), as it should be.
6. The steps carry their state by colour alone on screen (quizQuestion.css:78-87); the words are only in the row's `aria-label` (QuizEngine.jsx:1293). An unplayed step is 1.23 against the page.
