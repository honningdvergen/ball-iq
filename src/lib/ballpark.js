// Ballpark (prototype, web only, 20 Nov 2026): three football numbers a day,
// one guess each, told how close you got.
//
// Alex, 20 Nov 2026: "maybe fermi gg for example into a gamemode". The mechanic
// (estimate a number, see the truth and how far off you were) is the genre's;
// the name, the look, the bands and every question are ours.
//
// Pure logic only: nothing here touches the DOM, so the judging is testable and
// the screen (screens/Ballpark.jsx) stays a thin view over it.
//
// ⚠️ ZERO ERROR applies to the DATA, not just this code. Every number in
// data/ballparkQuestions.json was checked against two sources by an independent
// verifier before it went in (~/ball-iq-audit/2026-11-20/ballpark/verdicts.json).
// A question whose figure is contested between reputable sources is cut, not
// "picked". Do not add a number here on one source.
import DATA from "../data/ballparkQuestions.json";
// The day and the save live in lib/ballparkSave.js, which has no question
// bank in it, so Home and History can read a day without loading this file.
import { localDayIndex, BALLPARK_ANCHOR_DAY } from "./ballparkSave.js";
export { DAY_MS, localDayIndex, ballparkSaveKey, loadBallpark, saveBallpark, BALLPARK_ANCHOR_DAY } from "./ballparkSave.js";

export const BALLPARK_PER_DAY = 3;
// The largest value the keypad will build: twelve whole digits. Football's
// biggest honest numbers are television audiences in the billions.
export const BALLPARK_VALUE_CAP = 1e12;

// ── The schedule ───────────────────────────────────────────────────────────
// PROTOTYPE: a short frozen list of days that repeats. Before this leaves the
// prototype it needs what Footle and the Trail have: an append-only answer log
// keyed by day number, so adding a question can never rewrite a past day, and
// "Ballpark #N" is a real edition number instead of a slot. Questions pinned to
// a date ("As of November 2026") must not come round again once it has passed.
export const BALLPARK_DAYS = DATA.days;

const byId = new Map(DATA.questions.map((q) => [q.id, q]));
export const ballparkQuestion = (id) => byId.get(id) || null;

// 1-based slot in the frozen list. `force` (the prototype's ?day=N) wins when
// it names a real day.
export function ballparkSlot(date = new Date(), force = null, days = BALLPARK_DAYS) {
  const n = days.length;
  const f = Number(force);
  if (Number.isInteger(f) && f >= 1 && f <= n) return f;
  const off = localDayIndex(date) - BALLPARK_ANCHOR_DAY;
  return (((off % n) + n) % n) + 1;
}

export function ballparkDay(slot, days = BALLPARK_DAYS) {
  const ids = days[slot - 1] || [];
  return ids.map(ballparkQuestion).filter(Boolean);
}

// ── How far out ───────────────────────────────────────────────────────────
// How many times out you were, always >= 1: 2 means double or half.
export function ballparkFactor(guess, answer) {
  const g = Number(guess), a = Number(answer);
  if (!(g > 0) || !(a > 0)) return Infinity;
  return g >= a ? g / a : a / g;
}

// Exact means exact (to float error), never "near enough". The first draft
// called anything inside half a percent "spot on" and rounded anything inside
// about one percent up to 100: 212 against 211 was told it was right. A player
// is never told that unless it is true.
export function ballparkExact(guess, answer) {
  const g = Number(guess), a = Number(answer);
  return g > 0 && a > 0 && Math.abs(g - a) <= a * 1e-9;
}

// The band a guess falls in, by how many times out it was (28 Nov 2026: the
// goal's words went with the goal and the points):
// 0 Spot on · 1 Very close · 2 In the ballpark · 3 Well off · 4 Miles off.
// Each edge belongs to the better band: a factor of exactly 2 is in the ballpark.
export const BALLPARK_TIER_AT = [1.05, 1.25, 2, 5];
export function ballparkTier(guess, answer) {
  const f = ballparkFactor(guess, answer);
  const i = BALLPARK_TIER_AT.findIndex((edge) => f <= edge);
  return i === -1 ? BALLPARK_TIER_AT.length : i;
}

// -1 too low, 0 exact, 1 too high.
export function ballparkSide(guess, answer) {
  if (ballparkExact(guess, answer)) return 0;
  return Number(guess) < Number(answer) ? -1 : 1;
}

// "1.42", "2.6", "8", "36", "1,000": the factor as the player reads it. A
// whole number loses its ".0" (29 Nov 2026: "8 times too low", never "8.0×");
// from a thousand times it is "1,000" and the words say "Over" (ballparkMiss).
export const BALLPARK_OVER = 1000;
// A thousand times to float error (2.72 against 2,720 is 999.9999...): over.
const isOver = (f) => !Number.isFinite(f) || f >= BALLPARK_OVER * (1 - 1e-9);
export function factorLabel(f, locale) {
  if (isOver(f)) return BALLPARK_OVER.toLocaleString(locale);
  if (f >= 10) return Math.round(f).toLocaleString(locale);
  if (f >= 2) return f.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  return f.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// The miss as a person would say it. Under a factor of two a percentage is the
// natural way ("8% too low"); past it, plain words ("2.6 times too high"; from
// a thousand, "Over 1,000 times too low"). No "×" sign anywhere (29 Nov 2026).
// { side: 0 } for spot on, else { side, pct } or { side, x } (with over: true
// from a thousand times).
export function ballparkMiss(guess, answer, locale) {
  const side = ballparkSide(guess, answer);
  if (side === 0) return { side };
  const f = ballparkFactor(guess, answer);
  if (f < 2) return { side, pct: Math.max(1, Math.round((Math.abs(Number(guess) - Number(answer)) / Number(answer)) * 100)) };
  return isOver(f) ? { side, x: factorLabel(f, locale), over: true } : { side, x: factorLabel(f, locale) };
}

// Which words print a miss: an i18n key and its numbers. `short` is the end
// rows' form ("8 times low"), else the reveal's ("8 times too low"). The view
// passes the result to t(); the tests read the same keys from en.js and es.js.
export function ballparkMissKey(m, short = false) {
  if (!m || m.side === 0) return { key: 'bp.missExact', vars: {} };
  const end = short ? 'Short' : '';
  if (m.pct) return { key: `bp.${m.side < 0 ? 'low' : 'high'}Pct${end}`, vars: { p: m.pct } };
  return { key: `bp.${m.over ? 'over' : 'times'}${m.side < 0 ? 'Low' : 'High'}${end}`, vars: { x: m.x } };
}

// ── The colour scale ───────────────────────────────────────────────────────
// One scale of four steps, used everywhere in the mode (the reveal's headline,
// the marker's ring, the end rows' miss, the numbered dots): green to 25% out,
// soft green to double or half, yellow to five times, red beyond. Five words,
// four colours: Spot on is green, like Very close (Alex's to overrule, 28 Nov
// 2026). 29 Nov 2026 ("i trust you here", on the drawn fix): a guess that
// scores looks like a win, so In the ballpark went from yellow to soft green
// and Well off from orange to yellow; orange left the mode. The band edges
// (BALLPARK_TIER_AT) did not move.
export const BALLPARK_GREEN = "#66E61A";
export const BALLPARK_SOFT = "#B4F08A";
export const BALLPARK_YELLOW = "#FFC107";
export const BALLPARK_RED = "#FF3232";
const TIER_COLOUR = [BALLPARK_GREEN, BALLPARK_GREEN, BALLPARK_SOFT, BALLPARK_YELLOW, BALLPARK_RED];
export const ballparkTierColour = (tier) => TIER_COLOUR[tier] ?? BALLPARK_RED;
// The same colour as TEXT ON THE PITCH CARD. The scale's red measures 2.53 to
// 2.83:1 on the card's two greens (#0F4A2C, #125231), under the 3:1 a large
// headline needs; this lighter red measures 3.38 to 3.79. Only the headline on
// the card uses it: the track, the dots and the rows on the dark page keep the
// scale's own red. (HQ, 28 Nov 2026; the builder measured the failure.)
export const BALLPARK_RED_ON_PITCH = "#FF6E6E";
export const ballparkTierInk = (tier) => (ballparkTierColour(tier) === BALLPARK_RED ? BALLPARK_RED_ON_PITCH : ballparkTierColour(tier));

// ── The track ──────────────────────────────────────────────────────────────
// One horizontal bar in place of the goal (Alex, 28 Nov 2026: "i liked the
// colored horiziontal bar thing you did though"). The answer is its middle;
// too low runs left, too high right, painted in the scale above (one blend since
// 29 Nov: BALLPARK_BLEND), mirrored. Each band is given room rather than drawn to scale: from the middle
// Very close runs 0 to 40 units, In the ballpark to 86, Well off to 128, Miles off the last 8, to 136.
// Inside its own band a guess is placed by its factor on a log scale
// (~/ball-iq-audit/2026-11-24/finish/bp-draw4.cjs, the drawing Alex approved).
// Anything past five times out sits in the middle of the red end cap (132),
// however far out it was, so a dot never leaves the track. Exactly five times
// is still Well off, and lands on its edge, 128.
export const TRACK_HALF = 136;
export const TRACK_EDGES = [[1, 0], [1.25, 40], [2, 86], [5, 128]];
export const TRACK_CAP = 132;
export function trackReach(factor) {
  const f = Number(factor);
  if (!(f >= 1)) return 0;
  if (f > 5) return TRACK_CAP;
  let k = 1;
  while (f > TRACK_EDGES[k][0]) k++;
  const [f0, d0] = TRACK_EDGES[k - 1], [f1, d1] = TRACK_EDGES[k];
  return d0 + (Math.log(f / f0) / Math.log(f1 / f0)) * (d1 - d0);
}
// Where a guess sits, in track units from the middle: negative too low,
// positive too high, 0 exact. Between -132 and 132.
export function ballparkTrackX(guess, answer) {
  const side = ballparkSide(guess, answer);
  return side === 0 ? 0 : side * trackReach(ballparkFactor(guess, answer));
}

// THE BAR IS ONE BLEND (29 Nov 2026). Alex: "the red, yellow and green looks
// really sectioned off one another now, and the colors could blend in the
// line instead"; shown the drawing, "Yes, blended", and for the day's end too.
// Each colour sits at the middle of its old zone, in the drawing's own units
// (the track runs x 24 to 296, the answer at 160), green held flat across the
// centre. Only the bar blends: the dots, the headline and the rows keep their
// band's flat colour. Where a guess sits (above) is unchanged.
export const BALLPARK_BLEND = [
  [24, BALLPARK_RED], [53, BALLPARK_YELLOW], [97, BALLPARK_SOFT], [140, BALLPARK_GREEN],
  [180, BALLPARK_GREEN], [223, BALLPARK_SOFT], [267, BALLPARK_YELLOW], [296, BALLPARK_RED],
];

// ── The day ────────────────────────────────────────────────────────────────
// The day is a COUNT, like every other daily: how many of the three guesses
// were in the ballpark, within double or half (a factor of exactly 2 counts).
// Higher is better. Alex, 28 Nov 2026, on an average: "it should instantly make
// sense you know, how good you did today"; on the count: "Yes, that works".
// If a later job ranks Ballpark between players, ties on the count need a
// second key nobody sees (the average miss, as a log of the factor).
export function ballparkCount(guesses, questions) {
  return questions.reduce((n, q, i) => n + (guesses[i] > 0 && ballparkFactor(guesses[i], q.answer) <= 2 ? 1 : 0), 0);
}

// The day's one sentence, built from the bands, best first: "One spot on, one
// very close and one in the ballpark." / "Two very close and one miles off." /
// "All three spot on." Counts are words, never digits beside the 3/3.
// `words` carries the language: count(n) gives "one", "two", "all three";
// band(tier, n) the band's word for n guesses (Spanish agrees: "clavados");
// and is the joiner before the last part.
export function ballparkDaySentence(tiers, words) {
  const counts = [0, 0, 0, 0, 0];
  for (const tr of tiers) counts[tr] += 1;
  const parts = [];
  counts.forEach((n, tier) => { if (n) parts.push(`${words.count(n)} ${words.band(tier, n)}`); });
  if (!parts.length) return "";
  const body = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} ${words.and} ${parts[parts.length - 1]}` : parts[0];
  return `${body.charAt(0).toLocaleUpperCase()}${body.slice(1)}.`;
}

// ── The keypad's number ────────────────────────────────────────────────────
// The player types the whole number, blank, with no help. Alex, 20 Nov 2026, on
// the first draft's "thousand / million / billion" buttons: "you go in totally
// blank so you type the full number. that is better". He is right twice: the
// buttons were a second thing to operate, and choosing "million" is itself a
// hint at the size of the answer. The screen reads the typed number back in
// words under the figure, so the zeros can be checked without being counted.
const WORD_SCALES = [1e3, 1e6, 1e9];
const MAX_DIGITS = 12;
const MAX_DECIMALS = 3;

// The figure after one more key. `key` is a digit, "." or "back".
export function pressKey(text, key) {
  const cur = String(text || "");
  if (key === "back") return cur.slice(0, -1);
  if (key === ".") {
    if (cur.includes(".")) return cur;
    return cur === "" ? "0." : `${cur}.`;
  }
  if (!/^[0-9]$/.test(key)) return cur;
  const [whole, frac] = cur.split(".");
  if (frac !== undefined) return frac.length >= MAX_DECIMALS ? cur : cur + key;
  if (whole === "0") return key; // no leading zeros: "0" then "7" is "7"
  if (whole.length >= MAX_DIGITS) return cur;
  return cur + key;
}

export function keypadValue(text) {
  const n = parseFloat(String(text || ""));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(n, BALLPARK_VALUE_CAP);
}

// The typed figure with its thousands marks, keeping a trailing "." or zeros
// the player has just typed ("1,250.", "0.50").
export function keypadShown(text, locale) {
  const cur = String(text || "");
  if (cur === "") return "";
  const [whole, frac] = cur.split(".");
  const head = Number(whole || "0").toLocaleString(locale);
  if (frac === undefined) return head;
  const point = (1.1).toLocaleString(locale).charAt(1);
  return `${head}${point}${frac}`;
}

// A whole figure in full, or with up to three decimals when it has them.
export function fullNumber(n, locale) {
  return Number(n).toLocaleString(locale, { maximumFractionDigits: 3 });
}

// { n: "3.6", scale: 1e6, exact } for numbers worth saying in words, else null.
// Three significant figures, so 2,360,000,000 reads "2.36 billion".
export function roundedParts(n, locale) {
  const v = Number(n);
  let scale = [...WORD_SCALES].reverse().find((s) => v >= s * 10 || (s >= 1e6 && v >= s));
  if (!scale) return null;
  const round = (sc) => { const x = v / sc; const d = x >= 100 ? 0 : x >= 10 ? 1 : 2; return [Math.round(x * 10 ** d) / 10 ** d, d]; };
  let [rounded, digits] = round(scale);
  // 999,999 must not read "1,000 thousand": rounding past a boundary moves up a word.
  const bigger = WORD_SCALES[WORD_SCALES.indexOf(scale) + 1];
  if (rounded >= 1000 && bigger) { scale = bigger; [rounded, digits] = round(scale); }
  const shown = rounded.toLocaleString(locale, { maximumFractionDigits: digits });
  // `exact` when nothing was rounded away (265,000,000 is 265 million, not "about").
  return { n: shown, scale, exact: Math.abs(rounded * scale - v) < 0.0005 };
}

// ── Share ──────────────────────────────────────────────────────────────────
// One square a question, then an arrow for which way the guess missed (down too
// low, up too high, nothing for exact). Squares and arrows are content here
// (the share text), never an icon in the interface. There is no soft-green
// square in emoji, so every guess that scores is 🟩 and the green squares ARE
// the day's count; Well off 🟨, Miles off 🟥 (HQ's choice, 29 Nov 2026, the
// owner's to overrule). No 🟧 since orange left the mode.
const SQUARES = ["🟩", "🟩", "🟩", "🟨", "🟥"];
export function ballparkSquares(guesses, questions) {
  return questions.map((q, i) => {
    const side = ballparkSide(guesses[i], q.answer);
    return `${SQUARES[ballparkTier(guesses[i], q.answer)]}${side < 0 ? "⬇️" : side > 0 ? "⬆️" : ""}`;
  }).join(" ");
}
// "Ballpark #3 · 3/3", the squares, the link: no points line, no "Out by".
// `standing` is the end card's day line ("Closer than 71% of players today.")
// when it has arrived by the moment of sharing; it goes after the squares, and
// without it there is no line. The share never waits for it.
export function ballparkShareText(head, guesses, questions, url, standing = "") {
  return `${head}\n${ballparkSquares(guesses, questions)}\n${standing ? `${standing}\n` : ""}${url}`;
}
