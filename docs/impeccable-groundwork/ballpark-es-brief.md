# Brief: Ballpark questions in Spanish

Written 4 Dec 2026 by the groundwork session, for the question pipeline.
This is a brief only. Nothing here has been built.

## The problem

A Spanish player gets Ballpark's buttons and labels in Spanish (58 `bp.*` keys
in `src/i18n/es.js`), but every question is still in English. That is the
question itself, its unit ("goals", "fans") and the "How we know" line on the
answer card. All 111 questions in `src/data/ballparkQuestions.json` are like
this. So a Spanish screen reads half in one language and half in the other.

The groundwork session did not open the question data. Ballpark is a daily
game, and that session's rule is that it never reads a daily's answers.
Whoever does this work will see the answers. Do it in a session that is
allowed to.

## The pattern to follow

The main bank already solves this (`src/i18n/questionText.js`):

- The Spanish lives in its own table, keyed by question id. The question objects
  the game scores and saves stay English.
- Any id or field the table lacks prints the English.
- Only a Spanish player loads the table.

Ballpark should do the same. The table is small (111 rows), so a plain lazy
import is fine. It does not need the `?url` asset trick the 3 MB bank uses.

## What to translate, per question

| Field | Translate | Notes |
|---|---|---|
| `q` | yes | The question. Keep any date in it ("As of November 2026") exactly. |
| `unit` | yes | Plural noun after a number: "goles", "aficionados". Check it reads right after both 1 and many. |
| `how` | yes | One or two plain sentences. |
| `answer` | no | Never touch a number. |
| `prefix` | no | Currency signs stay as they are. |
| `source` | no | The source name and link stay as they are. |

## Where the screen prints them

`src/screens/Ballpark.jsx`: `q.q` at lines 157, 300 and 417, `q.unit` at 153,
270 and 303, and `q.how` at 326 (line numbers as of `801d3910`). Each should go
through one helper, for example `bpText(q)`, that returns the Spanish fields
when the language is `es` and the English otherwise. Read the language at
render through `useT()`, as the rest of the screen does, so switching language
redraws it.

Numbers are already formatted for the language (`fmtLocale()`), so nothing
changes there.

## Rules for the Spanish

- Neutral Spanish for Spain and Latin America, as in `es.js`.
- Club, player and competition names stay as they are, like the main bank.
- Plain short sentences. No long dashes.
- A Spanish speaker reads all 111 before they ship. The main bank's `es` rows
  were checked by hand after translation, and nine had translator notes left
  in the text. Search for that before shipping.

## Checks before it lands

- A unit test: every id in the Spanish table exists in the English data, and
  each row has `q`, `unit` and `how`, with no English left in them.
- A test that a missing row prints the English.
- A picture of one past day in Spanish at 320 wide, at 100% and Larger Text.
  Spanish runs about a fifth longer than English, and the question is a large
  heading. Use a past day only.
