# Batch 3: The "Why?" box in the quiz engine (groundwork for an Impeccable review)

Source: `src/screens/QuizEngine.jsx` (the box, 1457-1465; the scroll that brings it into view, 487-546; the scroll back to the top on the next question, 548-556), `src/screens/quizQuestion.css:133-138` (the box) and `140-146` (the foot under it), `src/app.css:1977-1981` (`.q-sticky-foot`).
States script: `lib/batch-3/quiz-engine.mjs` (screen name `quiz-why`), run by `capture-batch-3.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 10 ok, 0 skipped.

The box follows a multiple choice reveal, which is batch 1. These shots show the reveal tiles too; judge only the box and the foot here.

## 1. States the player can see

| State | Trigger | file:line | Classes that draw it | Capture |
|---|---|---|---|---|
| Box shown | any answered question whose row has a `hint` (8,868 of the 9,390 multiple choice rows; none of the 7 true or false rows) | QuizEngine.jsx:1460 | `.qq-why`, `.qq-why-h` (lucide bulb and "Why?"), `.qq-why p` | `quiz-why-typical` |
| No box | the row has no `hint` (522 multiple choice rows, every true or false row) | QuizEngine.jsx:1460 | none; the foot follows the tiles | see batch-3-true-false.md shots |
| Fade in | on reveal, 0.4 s opacity | quizQuestion.css:136 (`animation:fadeIn 0.4s`), app.css:1868 | | not captured (moves) |
| Brought into view | after answering, the page scrolls just far enough that the box's bottom clears the foot | QuizEngine.jsx:502-546 | measures `.q-sticky-foot` (QuizEngine.jsx:536-539) | every answered shot |
| Longest explanation | the longest English `hint` that also has a Spanish one (the bank's longest is 384 characters; median 110) | data | `.qq-why p` wraps | `quiz-why-longest` |
| Box taller than the free space | a long explanation on a small or zoomed screen: the effect aligns the box's bottom, so its top and the word "Why?" go above the screen | QuizEngine.jsx:540-542 | | `quiz-why-longest-large-text-320` |
| Scrolled to the end | the player scrolls down past the box | | the foot is sticky (app.css:1977) | `quiz-why-longest-scrolled-end` |
| Spanish | `biq_lang=es`: "¿Por qué?" (es.js:249) and the Spanish `hint` from `questions.es.json` (longest 443 characters) | QuizEngine.jsx:454, 1463 (`qv.hint`) | | `quiz-why-longest-spanish` |
| Large text | CSS zoom 130 percent as a stand-in | | | `quiz-why-longest-large-text` |
| 320 wide | every state | | | every `-320` file |
| Report a problem | the quiet row above Next, in the foot | QuizEngine.jsx:1470-1484 | ReportButton with inline styles (1477-1482) | in every answered shot |
| Empty, loading, error, offline | the text is in the bank chunk, already loaded; nothing to load | | | not applicable |
| Signed out, already played | nothing changes; not applicable | | | |

## 2. How to reach each state

The round is steered as in batch-3-true-false.md section 2 (`localStorage["biq_seen_history_v2"]` marks every bank id seen except ten), opened at `/play?game=classic`. Two of the ten are chosen for this box: the row with the longest English explanation that has a Spanish one, and a medium row whose explanation is the median length.

- `typical`: walk to the median-length row, tap the first tile.
- `longest`: walk to the longest row, tap the first tile.
- `longest-spanish`: as `longest` with `biq_lang="es"`.
- `longest-large-text`: as `longest` with `document.documentElement.style.zoom = 1.3`.
- `longest-scrolled-end`: as `longest`, then `window.scrollTo(0, document.documentElement.scrollHeight)`.

Which tile is first is random, so the reveal behind the box is sometimes right and sometimes wrong. If the chosen row is the tenth question, Next reads "Results" in that shot; that is the last-question state, covered in batch-3-last-question.md.

## 3. Capture script

Covers the 5 states at both sizes. Measured in WebKit on Linux on 2 December 2026 (the Mac run should confirm):

- Fonts: all Inter. Sizes: 13.5 ("Why?" and the report row), 15 (the explanation), 17 (tiles, Next), 20 (header, question when on screen).
- Box size: typical 361x125 at 393 and 288x147 at 320; longest 361x278 and 288x343; longest in Spanish 361x299 and 288x343; longest at 130 percent zoom 351x445 and 278x587.
- After the scroll: at 320 the longest box's top sits at y 56, so the header, the steps and the question are off the top of the screen. At 320 with the zoom stand-in the box's top is at y -233: the word "Why?" and the first lines of the explanation are above the screen and the player lands mid-paragraph.
- The foot (report row and Next) stays on screen in every shot; Next is 56 high.
- Small taps: none. Cut-off text: none. Nothing off the right edge.
- The text measure at 393 is about 329 px of 15 px Inter, roughly 50 characters a line.

## 4. Impeccable rules that bear on it

- typeset.md: "Keep prose in the 45–75ch range." and "Set `text-wrap: balance` on headings and short centered blocks, and `text-wrap: pretty` on body copy."
- typeset.md: "Use 1rem / 16px as the ordinary web body floor unless a dense role, platform convention, or user setting justifies otherwise." (the explanation is 15)
- typeset.md, Stress: "What happens with long headings, localization expansion, zoom, narrow containers".
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- craft-floor.md: "Motion: one authored moment, not scattered effects".
- quieter.md: "Never gray on color".
- colorize.md: "Every color has a stable role".
- critique-rubric.md, Visibility of System Status: "Keep users informed about what's happening through timely, appropriate feedback."
- House rules: quizQuestion.css:7-8 Alex's ruling "'Why?' stays yellow" and QuizEngine.jsx:1457-1458 ("why in yellow is good"); DESIGN.md:219 Body is 15 px at 1.5; DESIGN.md:208 body copy at 7.1:1 on a card; the type set 11 / 13.5 / 16 / 20 / 24 (`src/screens/signedProfile.css:16`) and DESIGN.md's ramp; DESIGN.md:170 Inter only.

## 5. What is already wrong from the code alone

1. A long box loses its top. The scroll effect only makes sure the box's bottom clears the foot (QuizEngine.jsx:540-542), so when the box is taller than the space between the screen's top and the foot, its heading and first lines go above the screen. Measured at y -233 at 320 under the zoom stand-in.
2. The explanation's size, 15 px (quizQuestion.css:138), is on DESIGN.md's ramp (Body) but not in the 11 / 13.5 / 16 / 20 / 24 set. Its weight is 500 and its line height 1.45; DESIGN.md:219 says Body is 400 at 1.5.
3. Colour outside the tokens: the explanation is `#C9CCD6` (quizQuestion.css:138). The tokens have `--tx2` `#E8EAF0` and `--tx3` `#9BA0B8`, nothing between. Contrast is fine: 11.37 on `--s1`.
4. No `text-wrap: pretty` on the explanation (quizQuestion.css:138), where the question above has it (quizQuestion.css:108).
5. "Why?" is gold `var(--gold)` (quizQuestion.css:137), which is the amber token. DESIGN.md:199 says amber is for "a streak, a near state, the Daily 7's tint". Alex ruled it stays yellow (quizQuestion.css:7-8).
6. The report row is drawn with inline styles (QuizEngine.jsx:1477-1482: 13.5 px, weight 500, `var(--t3)`), not a class, so it cannot be themed with the rest of the foot. Its contrast is 5.97 on the page.
7. Motion at the reveal: this box fades in over 0.4 s (quizQuestion.css:136) while the right tile pops and a wrong tile shakes (app.css, as quizQuestion.css:119 notes); the next question's card then fades in over 0.26 s with a different curve (app.css:1872-1873).
