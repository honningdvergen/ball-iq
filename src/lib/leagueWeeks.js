// Which week the league page shows (1 Dec 2026).
//
// The page only ever asked for this week, so from Monday 00:00 in the league's
// zone nobody could open the final table of the week before. Now the first
// open after a finished week shows that final, with a way on to this week.
//
// - This week is always asked for with no date: the server says which week it
//   is, in the league's own zone. A week is a Monday's day number, so seven
//   less is the Monday before, whatever the clocks or the phone's zone did.
// - The server lets a member read any past week, also one from before they
//   joined, so a week they were not in is never asked for, and a table
//   without them is never shown.
// - Seen is this phone's own mark, made once the final has loaded. The
//   server's seen_week is written when it answers, so an answer that never
//   arrived would hide that final for good.
// - Only the newest request may change the page.
//
// No DOM here: LeagueScreen draws what onChange hands it.
import { getLeagueTable, markFinalSeen, seenFinal } from './leagues.js';

// This week is already here by then. A final slower than this is a failed one:
// this week opens, and the final is tried again at the next open.
const FINAL_WAIT = 6000;

const loadFinal = (id, week) => new Promise((resolve) => {
  const timer = setTimeout(() => resolve(null), FINAL_WAIT);
  getLeagueTable(id, week).catch(() => null).then((table) => {
    clearTimeout(timer);
    resolve(table?.meta?.week_start === week && table.meta.is_final ? table : null);
  });
});

// Two or more players, someone scored, and this player is one of them.
const worthOpening = ({ rows = [] }) => rows.length > 1 && rows.some((r) => r.points > 0) && rows.some((r) => r.is_me);

/**
 * onChange(null): nothing loaded. Otherwise { table, past }: `past` is a
 * finished week with a newer one to go on to.
 */
export function leagueWeeks(id, onChange) {
  let asked = 0;
  let current = null; // this week's newest table
  let shown = null;
  const show = (table) => {
    shown = table;
    if (table.meta.is_final) markFinalSeen(id, table.meta.week_start);
    onChange({ table, past: table !== current });
  };

  const load = async () => {
    const mine = ++asked;
    const now = await getLeagueTable(id).catch(() => null);
    if (mine !== asked) return;
    // A refresh that failed keeps what is on screen.
    if (!now?.meta) { if (!shown) onChange(null); return; }
    current = now;
    const week = now.meta.week_start;
    const before = week - 7;
    const at = shown?.meta.week_start;
    // On last week's table already (its final, or it ended while it was open),
    // or a new week to this page with a final this phone has not shown. An
    // early Sunday final is this week's own table.
    const wanted = at === before
      || (at !== week && !now.meta.is_final && now.meta.my_joined_day < week && !seenFinal(id, before));
    if (!wanted) { show(now); return; }
    const final = await loadFinal(id, before);
    if (mine !== asked) return;
    if (final && worthOpening(final)) { show(final); return; }
    if (final) markFinalSeen(id, before);
    show(!final && at === before && shown.meta.is_final ? shown : now);
  };

  return {
    load,
    /** The table already here at once, then a fresh one. */
    thisWeek: () => { if (current) show(current); return load(); },
    /** No answer still on its way may change or mark anything. */
    stop: () => { asked += 1; },
  };
}
