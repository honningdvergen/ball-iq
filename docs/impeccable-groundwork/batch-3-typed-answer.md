# Batch 3: Typed answers in the quiz engine (groundwork for an Impeccable review)

**No ruling needed (Alex, 2 December 2026: "we do not use typed answer quiz like this anymore").** No question in the bank is typed, so no player can reach this screen. The pictures exist only because the capture script swaps one question to typed as test data. Skip it in the review. Whether to delete the dead `TypedInput` path from `QuizEngine.jsx` is HQ's call. The notes below stay as a record.

Source: `src/screens/QuizEngine.jsx` (`TypedInput`, lines 102-177; the phone drawing's use of it, 1423-1436; the verdict, 1440-1455), `src/app.css:868-881` (the input, the suggestions, the Submit button, the "Starts with" note), `src/screens/quizQuestion.css`, `checkTyped` and `getACSuggestions` in `src/App.jsx` (764, 797).
States script: `lib/batch-3/quiz-engine.mjs` (screen name `quiz-typed`), run by `capture-batch-3.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 10 ok, 0 skipped. Every typed state is reached with INJECTED test data (see below): the real app cannot show a typed question today.

Read this first. The bank has no typed question: `src/questions.js` holds 9,390 multiple choice rows, 7 true or false rows and 0 typed rows (no `type:"typed"`, no `typed_a` anywhere in it). So the typed input is code that no player can reach in the shipped app. It is documented and captured because the engine still carries it and the brief asks for it. Whether it should stay is a product question, not a design one.

## 1. States the player can see (if a typed row existed)

| State | Trigger | file:line | Classes that draw it | Capture |
|---|---|---|---|---|
| Empty input | a `type:"typed"` row comes up; the input takes focus (`autoFocus`) | QuizEngine.jsx:141-162 | `.typed-outer`, `.typed-inp` (app.css:868-870), placeholder "Type your answer…" (en.js:234) | `quiz-typed-empty` |
| Submit, disabled until something is typed | empty value | QuizEngine.jsx:174 | `.typed-btn:disabled` (app.css:878, 880: opacity 0.25) | in `empty` |
| "Starts with" note | only when the engine gets `diff === "easy"`, hints are on, nothing typed | QuizEngine.jsx:171-173 | `.hint-note` (app.css:881) | never shows: see section 5, item 1 |
| Suggestions | two or more letters typed | QuizEngine.jsx:114-117, 163-169 | `.ac-list`, `.ac-row`, `.ac-hi` (app.css:873-877) | `quiz-typed-suggestions` |
| Right | `checkTyped` accepts the text (exact, surname, or one or two typos) | App.jsx:764-790; QuizEngine.jsx:123-126 | `.typed-inp.correct` (app.css:871), `.feedback.qq-fb.correct` "Correct!" (quizQuestion.css:129-130) | `quiz-typed-right` |
| Wrong | anything else | QuizEngine.jsx:1450 | `.typed-inp.wrong` (app.css:872), `.feedback.qq-fb.wrong` showing the right answer with a cross (quizQuestion.css:131) | `quiz-typed-wrong` |
| "Why?" after answering | the row has a `hint` | QuizEngine.jsx:1460-1465 | `.qq-why` (see batch-3-why-box.md) | in `right` / `wrong` |
| Foot | answered | QuizEngine.jsx:1467-1492 | `.qq-foot`, report row, `.qq-next` | in `right` / `wrong` |
| Time's up | never: the clock skips typed questions (`if (!timed || done || isTyped) return`) | QuizEngine.jsx:701, 1302 | none | not applicable |
| Hard question right | a hard typed row answered right | QuizEngine.jsx:1428-1433 | `.qq-hard` | not captured (moves) |
| Long question or answer | the input is one line; a long typed answer scrolls inside it | app.css:869 | `.typed-inp` | not captured |
| 320 wide | every state | | as above | every `-320` file |
| Large text | not captured for typed (the zoom stand-in is in the true or false and "Why?" files) | | | |
| Spanish | the question in Spanish, Submit "Enviar →" (es.js:221), the answer in the wrong verdict stays `q.typed_a` (English data, QuizEngine.jsx:1450 reads `q`, not `qv`) | | | `quiz-typed-spanish-wrong` |
| Empty, loading, error, offline | engine-wide, see batch-3-last-question.md | | | |
| Signed out, already played | as for true or false: nothing changes, not applicable | | | |

## 2. How to reach each state

The round is steered as in batch-3-true-false.md section 2 (`localStorage["biq_seen_history_v2"]` marks every bank id seen except ten), opened at `/play?game=classic`.

The injection. For the typed states only, the script registers a route on the built bank chunk (`dist/assets/questions-<hash>.js`, not `questions-index-<hash>.js`). It fetches the real file and, in the one row it picked (an easy multiple choice question whose answer is a two-word name), swaps `type:"mcq"` for `type:"typed",typed_a:<that row's own correct option>`. Nothing on disk changes. The row keeps its options, so `TypedInput` can still work out a first letter (QuizEngine.jsx:111). The answer is read at run time and never written down.

- `empty`: walk to the typed row; blur the input so no caret blinks.
- `suggestions`: type the first three letters of the answer's surname, one key at a time. The list offers player names from `getACSuggestions` (App.jsx:797).
- `right`: fill the right answer, tap Submit.
- `wrong`: fill "Nobody Atall", tap Submit.
- `spanish-wrong`: as `wrong` with `biq_lang="es"`.

## 3. Capture script

Covers the 5 states at both sizes. Measured in WebKit on Linux on 2 December 2026 (the Mac run should confirm):

- Fonts: all Inter. Sizes on screen: 20, 13.5, 14 (Submit and suggestion rows), 15 ("Why?" text), 17 (Next), and 16 inside the input (not reported by the measure, which reads text nodes, not input values).
- Small taps: Submit is 43 high (361x43 at 393, 288x43 at 320). A suggestion row is 39 high (359x39, 286x39), and it is a `div` with `onMouseDown`, not a button.
- Gap: the input starts exactly where the card ends (card bottom and input top both at y 241 at 393 wide, 264 at 320): no space between them.
- Duplicate cards: in 3 of the 10 captures (`right-393`, `wrong-393`, `spanish-wrong-393`) the DOM held two `section.qq-card` elements, so the question shows twice above the input. Earlier runs showed three. This is a real app fault, not a screenshot fault (section 5, item 2).
- Cut-off text: none. Nothing off the right edge.
- In the iOS app the keyboard would cover the lower half of the screen while the input has focus; a headless browser shows no keyboard, so these shots do not show that.

## 4. Impeccable rules that bear on it

- craft-floor.md: "States: hover, disabled, loading, error, empty."
- craft-floor.md: "Copy: the product's own language. Controls name their action; errors name the problem and the recovery."
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight."
- layout.md: "Keep touch targets usable even when their visible marks are small." and "Group by meaning. Use proximity before adding containers or decoration."
- critique-rubric.md, Distracted Mobile User: "Are touch targets at least 44×44pt?" and "Can forms use autocomplete and smart defaults?"
- critique-rubric.md, Visibility of System Status: "Form validation feedback (inline, not just on submit)".
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- typeset.md: "Keep repeated roles consistent across screens and states."
- House rules: DESIGN.md:223 the Input step, 16 px, "iOS zooms the page on focus for anything under 16px" (the input is 16, app.css:869); DESIGN.md:206 The One Accent Rule; DESIGN.md:208 the 4.5 floor and "nothing under 12px is user-facing text"; the type set 11 / 13.5 / 16 / 20 / 24 (`src/screens/signedProfile.css:16`) and DESIGN.md's ramp; taps 44 or more.

## 5. What is already wrong from the code alone

1. The "Starts with" note can never show. It needs `diff === "easy"` (QuizEngine.jsx:171), and the app does not pass `diff` to `QuizEngine` at all (the props at src/App.jsx:8631-8650 have no `diff`).
2. Duplicate React keys. The card is `<section key={idx}>` (QuizEngine.jsx:1361) and `<TypedInput key={idx}>` (QuizEngine.jsx:1424) is its sibling in the same parent, with the same key. The wide branch has the same pair (QuizEngine.jsx:1021, 1102). Measured result: two or three copies of the question card stacked above the input.
3. No space between the card and the input: `TypedInput`'s wrapper has no margin in the phone drawing (no `.qq` rule for `.typed-outer`; the answer tiles get `margin-top:16px` from `.qq-os`, quizQuestion.css:112, but the typed input is not inside `.qq-os`).
4. Taps under 44: Submit 43 high (app.css:878, `padding:13px`, 14 px text); a suggestion row 39 high (app.css:874), and it is a `div` with `onMouseDown` (QuizEngine.jsx:166), so it has no button role and no keyboard access.
5. Sizes outside both sets: Submit 14 px (app.css:878), suggestion rows 14 px (app.css:874), Next 17 px (quizQuestion.css:145), the "Starts with" note 12 px italic (app.css:881).
6. A text arrow standing in for an icon: "Submit →" (en.js:236) and "Enviar →" (es.js:221), while Next on the same screen uses lucide's `ArrowRight` (QuizEngine.jsx:1489).
7. Green used four ways on the right state: the input turns green text on a green tint (app.css:871), the verdict is green (quizQuestion.css:130), the disabled Submit stays as a dim solid green pill (app.css:878, 880) and Next is solid green (app.css:1974). DESIGN.md:206 allows green for "you got it right"; the solid Submit green is a second solid-green button shape on the screen.
8. The disabled Submit stays on screen after answering at 1.57 contrast (`#0a1a00` on `--accent`, both at opacity 0.25, app.css:880). WCAG exempts disabled controls; it is noted because it remains visible between the input and the verdict.
9. Colours outside the tokens: `#0a1a00` (app.css:878; the token is `--grn-ink` `#06230C`); `rgba(248,113,113,…)` for the wrong input and the base wrong feedback (app.css:867, 872; the wrong token is `#FF4747`); `#FF8A8A` for the wrong verdict (quizQuestion.css:131). `.typed-inp.correct` paints its text `var(--green-ink)`, which tokens.css maps to `--grn` `#58CC02` (the bright green, not the ink): 7.87 on its tint, so it passes, but the name says ink.
10. In Spanish the wrong verdict prints `q.typed_a` from the English row (QuizEngine.jsx:1450), not a Spanish value.
11. No placeholder colour is set for `.typed-inp` in app.css, so the placeholder is the browser's own grey.
