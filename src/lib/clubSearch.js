// The clubs in the Quiz picker (screens/QuizScreen.jsx): which three it shows,
// and the search. Pure, and imported by that lazy screen only, so none of it is
// on Home's eager path.

// The three clubs' standing order: Home's old chips, in 30-day play order when
// they were drawn (Arsenal 113 … Man Utd 11, September 2026).
export const PICKER_CLUBS = [
  "Arsenal", "Liverpool", "Barcelona", "Chelsea", "ManCity", "RealMadrid", "Tottenham", "ManUtd",
];

/**
 * The three clubs under the search field: `recent` first (newest first), filled
 * up from the standing order. No club twice, none without a quiz.
 *
 * ⚠️ THE PHONE KEEPS NO LIST OF THE CLUB QUIZZES PLAYED (checked 30 Nov 2026):
 * History reads the dailies, the club of a round goes to the server only
 * (scores.game_mode, "club:<key>"), and biq_seen_history_v2 holds question ids,
 * not rounds. The approved brief says to add no storage for it, so `recent` is
 * at most the one club chosen in this session, and a fresh start shows
 * Arsenal, Liverpool, Barcelona.
 */
export function pickerClubs(packs, recent = []) {
  return [...new Set([...recent, ...PICKER_CLUBS])].filter((k) => packs[k]).slice(0, 3);
}

const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * The matches for `q`, best first. This is the rule Home's club finder had
 * (3 Sep to 30 Nov 2026), moved here unchanged: the name or the short code,
 * whatever the case or the accents, with a match at the start before one
 * further in, then by name.
 */
export function findClubs(packs, abbrs, q, limit = 6) {
  const nq = norm(String(q || "").trim());
  if (!nq) return [];
  return Object.entries(packs).map(([key, pack]) => {
    const name = norm(pack.name), abbr = norm(abbrs?.[key]);
    if (name.startsWith(nq) || abbr === nq) return { key, pack, rank: 0 };
    if (name.includes(nq) || abbr.startsWith(nq)) return { key, pack, rank: 1 };
    return null;
  }).filter(Boolean).sort((a, b) => a.rank - b.rank || a.pack.name.localeCompare(b.pack.name)).slice(0, limit).map((m) => m.key);
}
