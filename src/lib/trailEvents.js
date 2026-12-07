// Transfer Trail's limited-time events: a run of hand-picked days with a name,
// shown on the Trail screen while it lasts. Both stores require that a player
// who opens the app from an event card (Apple In-App Events, Google Play
// promotional content) can see the event straight away.
//
// The days themselves are set in TRAIL_ANSWER_LOG (lib/trail.js); keep the two
// in step. Dates are the Trail's own calendar days (YYYY-MM-DD).
//
// ⚠️ The event's name is the store listing's name, so it stays in English in
// every language, as the store card shows it. "Day 3 of 9" is translated.

export const TRAIL_EVENTS = [
  // Store event, January 2027: nine careers turned by a January-window move,
  // ending on the Premier League's deadline day, Monday 1 Feb 2027.
  { id: "deadline-day-2027", name: "Deadline Day Countdown", from: "2027-01-24", to: "2027-02-01" },
];

const dayNo = (ymd) => {
  const [y, m, d] = String(ymd).split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
};

/** The event running on `ymd`, as { id, name, day, of }, or null. */
export function trailEventOn(ymd, events = TRAIL_EVENTS) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ""))) return null;
  const n = dayNo(ymd);
  for (const e of events) {
    const a = dayNo(e.from), b = dayNo(e.to);
    if (n >= a && n <= b) return { id: e.id, name: e.name, day: n - a + 1, of: b - a + 1 };
  }
  return null;
}
