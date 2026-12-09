import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ERROR_COPY } from '../../src/lib/leagues.js';
import EN from '../../src/i18n/en.js';
import { LEAGUE_DAY_OFFSET, leagueDayIndex, leaguePoints, leagueWeekStart, LEAGUE_BUCKET_MAX, LEAGUE_GAMES, MYSTERY_LEAGUE_FROM_DAY, mysteryScoresOn } from '../../src/lib/leagueResults.js';
import { MYSTERY_ANCHOR_DAY, mysteryNumber } from '../../src/lib/mysteryPlayer.js';
import { WORDLE_ANCHOR_DAY, getFootleNumber } from '../../src/lib/footleNumber.js';
import { TRAIL_ANCHOR_DAY, TRAIL_MAX_ATTEMPTS, TRAIL_OPENING_CLUBS, cluesShown, getTrailNumber } from '../../src/lib/trail.js';
import { TOP10_ANCHOR_DAY } from '../../src/data/top10Meta.js';
import { getTop10Number } from '../../src/lib/top10.js';
import { dayIndexForDate } from '../../src/lib/date.js';

/**
 * THE SERVER DECIDES WHICH DAY A RESULT BELONGS TO, AND WHAT IT IS WORTH.
 *
 * Mates' leagues never trust the device clock: the server maps a puzzle's
 * edition back to its day (_league_day_index) and scores it (_league_points).
 * If those drift from the games' own numbering, a Footle played on Monday is
 * filed under Tuesday and the week's table is quietly wrong. The JS copies in
 * leagueResults.js are for display only, and this pins all three together:
 * the SQL text, the JS copy, and the games' real edition functions.
 *
 * 2 Dec 2026: Mystery Player scores from Monday 7 Dec (v4_0_league_mystery.sql
 * replaces _league_day_index, _league_points and record_league_result). A
 * function's body is its LAST definition across the migrations, in order.
 *
 * 9 Dec 2026: v4_3_big_leagues.sql (written, not yet applied) replaces
 * _league_standings, get_league_table, record_league_result and join_league
 * so a league can hold 1,000 players; its shape is pinned at the bottom.
 */
const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const MIG43 = read('../../supabase/migrations/v4_3_big_leagues.sql');
const MIG = read('../../supabase/migrations/v3_0_mates_leagues.sql') + '\n' + read('../../supabase/migrations/v4_0_league_mystery.sql') + '\n' + MIG43;
const fnBody = (name) => {
  const i = MIG.lastIndexOf(`create or replace function public.${name}(`);
  expect(i, `${name} is in the migration`).toBeGreaterThan(-1);
  return MIG.slice(i, MIG.indexOf('$function$;', i));
};

describe('edition -> day, SQL and JS and the games agree', () => {
  it('the SQL anchors are the games\' anchors', () => {
    const body = fnBody('_league_day_index');
    const anchor = (g) => Number((new RegExp(`when '${g}'\\s+then p_edition \\+ (\\d+)`).exec(body) || [])[1]);
    expect(anchor('footle')).toBe(WORDLE_ANCHOR_DAY - 1);
    expect(anchor('trail')).toBe(TRAIL_ANCHOR_DAY - 1);
    expect(anchor('top10')).toBe(TOP10_ANCHOR_DAY - 1);
    expect(anchor('mystery')).toBe(MYSTERY_ANCHOR_DAY - 1);
    expect(body).toMatch(/when 'daily7' then p_edition\b/);
    expect(LEAGUE_DAY_OFFSET).toEqual({ footle: WORDLE_ANCHOR_DAY - 1, trail: TRAIL_ANCHOR_DAY - 1, top10: TOP10_ANCHOR_DAY - 1, daily7: 0, mystery: MYSTERY_ANCHOR_DAY - 1 });
  });

  it('every game\'s edition for a date maps back to that date\'s day index', () => {
    for (const ymd of ['2026-10-12', '2026-10-16', '2026-10-18', '2026-12-31', '2027-03-28']) {
      const [y, m, d] = ymd.split('-').map(Number);
      const date = new Date(y, m - 1, d, 21, 30);
      const day = dayIndexForDate(date);
      expect(leagueDayIndex('footle', getFootleNumber(date)), `footle ${ymd}`).toBe(day);
      expect(leagueDayIndex('trail', getTrailNumber(date)), `trail ${ymd}`).toBe(day);
      expect(leagueDayIndex('top10', getTop10Number(date)), `top10 ${ymd}`).toBe(day);
      expect(leagueDayIndex('daily7', day), `daily7 ${ymd}`).toBe(day);
      expect(leagueDayIndex('mystery', mysteryNumber(date)), `mystery ${ymd}`).toBe(day);
    }
  });

  it('the week starts on Monday, in SQL and JS', () => {
    expect(fnBody('_league_week_start')).toMatch(/p_day - \(\(p_day \+ 3\) % 7\)/);
    const mon = dayIndexForDate(new Date(2026, 9, 12));
    for (let i = 0; i < 7; i++) expect(leagueWeekStart(mon + i)).toBe(mon);
    expect(leagueWeekStart(mon + 7)).toBe(mon + 7);
    expect(new Date(mon * 86400000).getUTCDay()).toBe(1);
  });

  it('the whistle is Monday 00:00 after the week, in the league\'s zone', () => {
    expect(fnBody('_league_whistle')).toMatch(/\(date '1970-01-01' \+ \(p_week_start \+ 7\)\)::timestamp at time zone l\.tz/);
  });
});

describe('the scale, SQL and its display copy', () => {
  it('the SQL says what the spec says', () => {
    const body = fnBody('_league_points');
    expect(body).toMatch(/greatest\(5, 11 - p_bucket\)/);                 // 1->10 … 6+->5
    expect(body).toMatch(/p_won is not true[^\n]*then 1/);                 // a miss is 1
    expect(body).toMatch(/least\(7, p_bucket\) \+ 3/);                    // daily7 score + 3
    expect(body).toMatch(/greatest\(1, least\(10, coalesce\(p_bucket, 0\)\)\)/); // top10 found, min 1
  });

  it('the display copy matches, game by game', () => {
    expect([1, 2, 3, 4, 5, 6].map((b) => leaguePoints('footle', b, true))).toEqual([10, 9, 8, 7, 6, 5]);
    expect(leaguePoints('footle', 0, false)).toBe(1);
    expect([1, 2, 6, 9, 30].map((b) => leaguePoints('trail', b, true))).toEqual([10, 9, 5, 5, 5]);
    expect(leaguePoints('trail', 0, false)).toBe(1);
    expect([0, 1, 4, 7].map((b) => leaguePoints('daily7', b, true))).toEqual([1, 4, 7, 10]);
    expect([0, 1, 7, 10].map((b) => leaguePoints('top10', b, true))).toEqual([1, 1, 7, 10]);
    expect([1, 2, 5, 6, 12, 30].map((b) => leaguePoints('mystery', b, true))).toEqual([10, 9, 6, 5, 5, 5]);
    expect(leaguePoints('mystery', 0, false)).toBe(1);
    expect(leaguePoints('mystery', 3, false)).toBe(1); // a give-up after three guesses
  });
  it('Mystery Player is on the Footle and Trail formula in SQL', () => {
    expect(fnBody('_league_points')).toMatch(/when p_game in \('footle','trail','mystery'\) then/);
  });

  // Trail sends the number of clubs on screen at the solve, and it never opens
  // with one. So nobody can score 10: the league page's rule (lg.help.5.d)
  // says 9 with two clubs. A puzzle that opens with three starts at 8.
  it("Trail's printed rule is what a solve really scores", () => {
    expect(TRAIL_OPENING_CLUBS).toBe(2);
    const scores = (opening) => Array.from({ length: TRAIL_MAX_ATTEMPTS }, (_, misses) =>
      leaguePoints('trail', cluesShown(misses, 12, opening), true));
    expect(scores(2)).toEqual([9, 8, 7, 6, 5]);
    expect(scores(3)).toEqual([8, 7, 6, 5, 5]);
  });

  it('the client limits on the bucket are the server\'s', () => {
    const body = fnBody('record_league_result');
    for (const [g, max] of Object.entries(LEAGUE_BUCKET_MAX)) {
      expect(body, `${g} limit`).toMatch(new RegExp(`p_game = '${g}' and p_bucket > ${max}\\b`));
    }
  });

  it('every game the client sends, the server takes; the table\'s check allows it', () => {
    const body = fnBody('record_league_result');
    const list = /p_game not in \(([^)]*)\)/.exec(body)[1].split(',').map((x) => x.trim().replace(/'/g, ''));
    expect(list.sort()).toEqual([...LEAGUE_GAMES].sort());
    expect(read('../../supabase/migrations/v4_0_league_mystery.sql')).toMatch(/check \(game in \('footle','daily7','trail','top10','mystery'\)\)/);
  });

  it('the client never sends points', () => {
    const LIB = read('../../src/lib/leagueResults.js');
    const body = LIB.slice(LIB.indexOf('async function send('), LIB.indexOf('// ⚠️ TWO PANELS'));
    expect(body).toMatch(/p_game: game, p_edition: edition, p_bucket: bucket, p_won: won !== false/);
    expect(body).not.toMatch(/p_points|points:/);
    expect(fnBody('record_league_result')).not.toMatch(/p_points/);
  });
});

// 2 Dec 2026: Mystery Player scores from Monday 7 Dec 2026 and never before,
// so no league changes its rules halfway through the week of 30 Nov.
describe('Mystery Player\'s start, SQL and JS agree', () => {
  it('day 20794 is Monday 7 Dec 2026, the first day of a week', () => {
    expect(MYSTERY_LEAGUE_FROM_DAY).toBe(20794);
    expect(dayIndexForDate(new Date(2026, 11, 7, 9, 0))).toBe(MYSTERY_LEAGUE_FROM_DAY);
    expect(leagueWeekStart(MYSTERY_LEAGUE_FROM_DAY)).toBe(MYSTERY_LEAGUE_FROM_DAY);
    expect(mysteryNumber(new Date(2026, 11, 7, 9, 0))).toBe(127);
  });
  it('the SQL guard is the same number, straight after the day is known', () => {
    const body = fnBody('record_league_result');
    const m = /if p_game = 'mystery' and v_day < (\d+) then return null; end if;/.exec(body);
    expect(m, 'the start guard').toBeTruthy();
    expect(Number(m[1])).toBe(MYSTERY_LEAGUE_FROM_DAY);
    expect(body.indexOf(m[0])).toBeGreaterThan(body.indexOf('v_day := public._league_day_index(p_game, p_edition);'));
  });
  it('the client asks the same question: Sunday 6 Dec no, Monday 7 Dec yes', () => {
    expect(mysteryScoresOn(dayIndexForDate(new Date(2026, 11, 6, 23, 59)))).toBe(false);
    expect(mysteryScoresOn(dayIndexForDate(new Date(2026, 11, 7, 0, 1)))).toBe(true);
    expect(mysteryScoresOn(leagueDayIndex('mystery', 126))).toBe(false);
    expect(mysteryScoresOn(leagueDayIndex('mystery', 127))).toBe(true);
    expect(mysteryScoresOn(null)).toBe(false);
  });
});

// 9 Dec 2026: a league holds up to 1,000 players (v4_3_big_leagues.sql). The
// numbers live in SQL; these pin them, and the words that say them.
describe('big leagues (v4_3), the shape', () => {
  const fnText = (src, name) => {
    const i = src.indexOf(`create or replace function public.${name}(`);
    return src.slice(i, src.indexOf('$function$;', i));
  };
  it('a league is full at 1,000 active members, a player is in at most 10, and the cap is the file\'s last function', () => {
    const body = fnBody('join_league');
    expect(body).toMatch(/lm\.league_id = v_league\.id and lm\.left_at is null\) >= 1000 then\s+return jsonb_build_object\('error', 'full'\)/);
    expect(body).toMatch(/lm\.user_id = v_uid and lm\.left_at is null\) >= 10 then\s+return jsonb_build_object\('error', 'too_many'\)/);
    const starts = [...MIG43.matchAll(/create or replace function public\.(\w+)\(/g)].map((m) => m[1]);
    expect(starts.at(-1)).toBe('join_league');
  });
  it('the words for a full league say the same number, in English and Spanish', () => {
    expect(ERROR_COPY.full).toBe('This league is full: 1,000 players.');
    expect(EN['lg.err.full']).toBe(ERROR_COPY.full);
    expect(read('../../src/i18n/es.js')).toContain("'lg.err.full': 'Esta liga está llena: 1000 jugadores.'");
  });
  it('the week\'s table is one grouped pass: no subquery per member, te and s worked out once', () => {
    const body = fnBody('_league_standings');
    expect(body).not.toMatch(/from d where d\.user_id = m\.user_id/);
    expect(body).not.toMatch(/from ranked t where t\.rnk = ranked\.rnk/);
    expect(body).toMatch(/left join public\.league_results lr\s+on lr\.user_id = m\.user_id/);
    expect(body).toMatch(/group by m\.user_id, m\.display_name, m\.joined_at, m\.joined_day/);
    expect(body).toMatch(/count\(\*\) over \(partition by ranked\.rnk\) as rnk_n/);
    expect(body).toMatch(/te as materialized \(/);
    expect(body).toMatch(/s as materialized \(/);
    // The labels and the order are the old ones, word for word (the old body named the rows "ranked").
    const OLD = fnText(read('../../supabase/migrations/v3_0_mates_leagues.sql'), '_league_standings');
    const labels = (b) => b.slice(b.indexOf("'labels', to_jsonb(array_remove(array["), b.indexOf('into v_out')).replace(/\b(ranked|placed)\b/g, 'X');
    expect(labels(body)).toBe(labels(OLD));
    expect(labels(body)).toContain(') order by X.rnk, X.joined_at)');
    expect(labels(body)).toMatch(/'crown'[\s\S]*'spoon'[\s\S]*'bottled'[\s\S]*'ghost'/);
  });
  it('get_league_table trims a table past 50 rows only when asked (p_trim), to the top 10 and the caller with a row either side, and says so', () => {
    const body = fnBody('get_league_table');
    // One function, three arguments: the two-argument one is dropped first, so PostgREST never sees two.
    expect(MIG43).toMatch(/drop function if exists public\.get_league_table\(uuid, integer\);\ncreate or replace function public\.get_league_table\(p_league_id uuid, p_week_start integer default null, p_trim boolean default false\)/);
    expect(body).toMatch(/v_trimmed := coalesce\(p_trim, false\) and v_n > 50;/);
    expect(body).toMatch(/where x\.o <= 10 or x\.o between v_pos - 1 and v_pos \+ 1;/);
    expect(body).toMatch(/'members', v_n,\s+'trimmed', v_trimmed,\s+'my_pos', v_pos/);
    // Last week's winners still come from the whole stored final.
    expect(body).toMatch(/v_prev := public\._league_final_rows\(p_league_id, v_week - 7\);/);
    // get_my_leagues is not replaced: the Home card reads the whole table.
    expect(MIG43).not.toMatch(/function public\.get_my_leagues/);
  });
  // 9 Dec 2026 (build 1.9.3, BRIEF-1.9.3-league-screens.md): the screen that reads a trimmed table is
  // built, so this build asks for the trim. 1.9.2 and older leave it out and still get every row.
  it('this build asks for the trim in the one table call; nothing else passes it', () => {
    const LIB = read('../../src/lib/leagues.js');
    expect(LIB).toContain("call('get_league_table', { p_league_id: id, p_week_start: weekStart, p_trim: true })");
    expect(LIB.match(/p_trim: true/g)).toHaveLength(1);
    for (const f of ['../../src/lib/leagueWeeks.js', '../../src/screens/LeagueScreen.jsx', '../../src/components/LeagueHomeCard.jsx']) {
      expect(read(f), f).not.toMatch(/p_trim/);
    }
  });
  it('record_league_result: 20 an hour per player and a 50,000 backstop, in place of the global 5,000', () => {
    const body = fnBody('record_league_result');
    expect(body).toMatch(/lr\.user_id = v_uid and lr\.recorded_at > now\(\) - interval '1 hour'\) >= 20 then\s+return null;/);
    expect(body).toMatch(/recorded_at > now\(\) - interval '1 hour'\) >= 50000 then\s+return null;/);
    expect(body).not.toMatch(/>= 5000 then/);
  });
  it('every function v4_3 replaces keeps its live grants, the revoke from public last', () => {
    for (const [sig, who] of [
      ['_league_standings(uuid, integer)', null],
      ['get_league_table(uuid, integer, boolean)', 'authenticated'],
      ['record_league_result(text, integer, integer, boolean)', 'authenticated'],
      ['join_league(text, text)', 'authenticated'],
    ]) {
      const lines = MIG43.split('\n').filter((l) => l.includes(`function public.${sig}`) && /^(grant|revoke)/.test(l));
      expect(lines.length, sig).toBeGreaterThan(0);
      expect(lines.at(-1), `${sig} ends with the revoke from public`).toMatch(/^revoke all on function .* from public(, anon, authenticated)?;$/);
      if (who) expect(lines.some((l) => l === `grant execute on function public.${sig} to ${who};`), sig).toBe(true);
      else expect(lines.some((l) => l.startsWith('grant')), `${sig} is granted to nobody`).toBe(false);
    }
  });
});
