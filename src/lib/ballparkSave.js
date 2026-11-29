// Ballpark's save, and what the rest of the app reads from it (29 Nov 2026).
//
// Split out of lib/ballpark.js so Home, History, the finish panel's "still
// open today" list and App.jsx's handler can ask "is today's Ballpark done, and
// how many were in the ballpark?" without loading the question bank, which
// lib/ballpark.js imports. Nothing in this file may import data/.
//
// Every reader here is only ever called behind BALLPARK_LIVE
// (lib/ballparkPreview.js): with the switch off, nothing calls it and a normal
// build leaves it out.
const SAVE_KEY = "biq_ballpark";
export const DAY_MS = 24 * 60 * 60 * 1000;
// Ballpark #1 is this local day (21 Nov 2026). Here and not beside the
// schedule in lib/ballpark.js, which re-exports it, so History can tell a day
// before Ballpark existed from a day it was not played.
export const BALLPARK_ANCHOR_DAY = 20778;

// Local calendar day, as the other dailies count it: new numbers at the
// player's own midnight.
export function localDayIndex(date = new Date()) {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / DAY_MS);
}

// ── The save ───────────────────────────────────────────────────────────────
// { [key]: { g: [number, ...], s: seen, c?: count } }. `g` holds one locked
// guess per answered question: a guess is locked the moment it is made, so a
// reload cannot buy a second go. `s` counts the reveals the player has moved on
// from, so a reload in the middle of a reveal comes back to that reveal, not
// past it. `c` (29 Nov 2026) is the day's count, written when the day is
// finished, so Home and History can say "2/3" without the question bank. A row
// from before it (guesses only) gets its `c` the next time the day is opened,
// and nothing else: it is not announced again (screens/Ballpark.jsx).
//
// The key is the CALENDAR day for a real day ("d20778") and the slot for a day
// opened on purpose with ?day=N ("p3"). Keyed by slot alone, the short list
// coming round again would have found last week's guesses waiting and left
// nothing to play.
const KEEP_DAYS = 30;
const PER_DAY = 3;
export function ballparkSaveKey(slot, forced, date = new Date()) {
  return forced ? `p${slot}` : `d${localDayIndex(date)}`;
}

// Safari with cookies blocked and some in-app browsers throw on the very
// mention of localStorage, so it is only ever touched inside a try.
function readAll(storage) {
  try {
    const st = storage || globalThis.localStorage;
    const raw = JSON.parse(st.getItem(SAVE_KEY) || "null");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch { return {}; }
}

const countOf = (row) => (Number.isInteger(row?.c) && row.c >= 0 && row.c <= PER_DAY ? row.c : null);

function rowOf(row) {
  const g = Array.isArray(row?.g) ? row.g.filter((x) => Number.isFinite(x) && x > 0).slice(0, PER_DAY) : [];
  // An older row with no count: every locked guess is taken as seen.
  const seen = Number.isInteger(row?.s) && row.s >= 0 ? Math.min(row.s, g.length) : g.length;
  const c = countOf(row);
  return c === null ? { g, seen } : { g, seen, c };
}

export function loadBallpark(key, storage) {
  return rowOf(readAll(storage)[key]);
}

// `count`, given once the day is finished, is kept as the row's `c`; a later
// save without one keeps the count already there.
export function saveBallpark(key, guesses, seen, storage, count) {
  try {
    const st = storage || globalThis.localStorage;
    const all = readAll(st);
    const g = guesses.slice(0, PER_DAY);
    const c = Number.isInteger(count) ? count : countOf(all[key]);
    all[key] = { g, s: Math.max(0, Math.min(Number(seen) || 0, g.length)), ...(c === null ? {} : { c }) };
    const oldest = localDayIndex() - KEEP_DAYS;
    for (const k of Object.keys(all)) { const m = /^d(\d+)$/.exec(k); if (m && Number(m[1]) < oldest) delete all[k]; }
    st.setItem(SAVE_KEY, JSON.stringify(all));
    return true;
  } catch { return false; }
}

// ── The finish ─────────────────────────────────────────────────────────────
// The player moves on from reveal `at` (0, 1 or 2). What the screen saves,
// and the ONE event a day sends: only on the move on from the third reveal,
// only on a live day (BALLPARK_LIVE) that was not opened with ?day=N. A day
// already finished when the screen opens never gets here, so it is never
// announced again (screens/Ballpark.jsx). `count` is ballparkCount; two or
// more in the ballpark is the good day.
export function ballparkMoveOn({ at, count, live, forced, slot }) {
  const last = at >= PER_DAY - 1;
  const won = count >= 2;
  return {
    seen: at + 1,
    count: last ? count : undefined,
    event: last && live && !forced ? { positive: won, game: "ballpark", won, count, slot } : null,
  };
}

// A day opened already finished: the count to save for it if its row has
// none (a day from before 29 Nov 2026), else null. Never an event.
export function ballparkBackfill(saved, count) {
  return saved.g.length >= PER_DAY && saved.seen >= PER_DAY && saved.c === undefined ? count : null;
}

// ── What the rest of the app reads ─────────────────────────────────────────
// Today's real day: "none" (not started), "open" (one or two guessed, or the
// third guessed and its reveal not moved on from), "done". `count` is null
// for a day finished before the count was saved, until it is opened again.
export function ballparkToday(date = new Date(), storage) {
  const row = loadBallpark(`d${localDayIndex(date)}`, storage);
  const done = row.g.length >= PER_DAY && row.seen >= PER_DAY;
  return { state: done ? "done" : row.g.length > 0 ? "open" : "none", guessed: row.g.length, count: done ? (row.c ?? null) : null };
}

// Every real day in the save, by "YYYY-MM-DD" (History's key): { status:
// "done" | "in-progress", count }. Days opened on purpose (p keys) are tests,
// not days, and are not in History.
export function ballparkHistory(storage) {
  const out = new Map();
  for (const [k, raw] of Object.entries(readAll(storage))) {
    const m = /^d(\d+)$/.exec(k);
    if (!m) continue;
    const row = rowOf(raw);
    if (!row.g.length) continue;
    // A local day index is the UTC midnight of that same calendar date.
    const ymd = new Date(Number(m[1]) * DAY_MS).toISOString().slice(0, 10);
    const done = row.g.length >= PER_DAY && row.seen >= PER_DAY;
    out.set(ymd, { status: done ? "done" : "in-progress", count: done ? (row.c ?? null) : null });
  }
  return out;
}

// Ballpark's own colour (screens/ballpark.css --bp), for the rows other
// screens draw for it. Not in lib/accents.js, which is on Home's eager path.
export const BALLPARK_ACCENT = "#56DCC8";
export const BALLPARK_RGB = "86,220,200";
