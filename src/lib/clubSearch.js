// The clubs in the Quiz picker (screens/QuizScreen.jsx): which three it shows,
// and the search, which the all-clubs screen (ClubQuizScreen.jsx) shares.
// Imported by those two lazy screens only, so none of it is on Home's eager path.
import { CLUB_COLOUR_ALIASES } from "./clubColour.js";
import { CLUB_SEARCH_NICKNAMES } from "../data/clubPacks.js";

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

// What a fan may type instead of our name for a club, and that name: "spurs",
// "manchester united", "juve". Two tables, read as one list so that neither can
// hide the other; an alias whose target has no quiz simply finds nothing.
export const CLUB_NICKNAMES = [...Object.entries(CLUB_COLOUR_ALIASES), ...Object.entries(CLUB_SEARCH_NICKNAMES)]
  .map(([typed, name]) => [norm(typed), norm(name)]);
// From here on the START of a nickname counts too: "manchester" finds both
// clubs while it is being typed, and one or two letters never bring up noise.
const NICKNAME_START = 3;

/**
 * The matches for `q`, best first, whatever the case or the accents: the start
 * of a name, a short code or a whole nickname, then anything further in and the
 * start of a nickname; by name within each. One rule for both club searches
 * since 30 Nov 2026, when "Manchester United" and "Spurs" found nothing here
 * and the all-clubs screen needed a nickname typed to its last letter.
 */
export function findClubs(packs, abbrs, q, limit = 6) {
  const nq = norm(String(q || "").trim());
  if (!nq) return [];
  const whole = new Set(), started = new Set();
  for (const [typed, name] of CLUB_NICKNAMES) {
    if (typed === nq) whole.add(name);
    else if (nq.length >= NICKNAME_START && typed.startsWith(nq)) started.add(name);
  }
  return Object.entries(packs).map(([key, pack]) => {
    const name = norm(pack.name), abbr = norm(abbrs?.[key]);
    if (name.startsWith(nq) || abbr === nq || whole.has(name)) return { key, pack, rank: 0 };
    if (name.includes(nq) || abbr.startsWith(nq) || started.has(name)) return { key, pack, rank: 1 };
    return null;
  }).filter(Boolean).sort((a, b) => a.rank - b.rank || a.pack.name.localeCompare(b.pack.name)).slice(0, limit).map((m) => m.key);
}
