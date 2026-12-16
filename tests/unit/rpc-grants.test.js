import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// The grants lock (7-8 Nov 2026). Who may execute which database function is
// decided in prod, by GRANT and REVOKE, and nothing in the repo saw it: a new
// RPC called from the client but never granted fails only for real players,
// and a function quietly opened to anon (the logged-out role) widens what any
// visitor can do. supabase/prod-snapshot/rpc-grants.json is the record, read
// from prod with:
//
//   select p.proname as name, pg_get_function_identity_arguments(p.oid) as args,
//          p.prosecdef as security_definer,
//          has_function_privilege('anon', p.oid, 'EXECUTE') as anon,
//          has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated
//   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
//   where n.nspname = 'public' and p.prokind = 'f' order by 1, 2;
//
// Refresh that file whenever a migration adds, drops or re-grants a function.

const ROOT = join(import.meta.dirname, '..', '..');
const SNAP = JSON.parse(readFileSync(join(ROOT, 'supabase/prod-snapshot/rpc-grants.json'), 'utf8'));
const FN = new Map(SNAP.functions.map((f) => [f.name, f]));

// Where the client and the serverless functions call RPCs. scripts/seo holds
// the engines baked into the static pages, which call PostgREST directly.
const DIRS = ['src', 'api', 'scripts/seo'];
const EXT = /\.(js|jsx|mjs|ts)$/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (EXT.test(name)) out.push(p);
  }
  return out;
}

// Every way the code names an RPC today:
//   supabase.rpc('x')          the client
//   rpc('x')                   local wrappers (dailyResults, webpushVisitor)
//   withRetry('x')             multiplayerRpc.js
//   call('x')                  leagues.js
//   /rest/v1/rpc/x             fetch() from api/ and the static pages
// If a new wrapper appears, add its pattern here: the floor check below fails
// first if the scan stops finding calls.
const PATTERNS = [
  /\.?\brpc\(\s*['"`]([a-z_][a-z0-9_]*)['"`]/g,
  /\bwithRetry\(\s*['"`]([a-z_][a-z0-9_]*)['"`]/g,
  /\bcall\(\s*['"`]([a-z_][a-z0-9_]*)['"`]/g,
  /\/rpc\/([a-z_][a-z0-9_]*)\b/g,
];
// Words the patterns can catch that are not function names.
const NOT_NAMES = new Set(['from']);

const calls = new Map(); // name -> [file, ...]
for (const dir of DIRS) {
  for (const file of walk(join(ROOT, dir))) {
    const src = readFileSync(file, 'utf8');
    for (const re of PATTERNS) {
      for (const m of src.matchAll(re)) {
        const name = m[1];
        if (NOT_NAMES.has(name)) continue;
        // call('x') is only an RPC inside leagues.js.
        if (re === PATTERNS[2] && !file.endsWith('leagues.js')) continue;
        if (!calls.has(name)) calls.set(name, new Set());
        calls.get(name).add(relative(ROOT, file));
      }
    }
  }
}

// The functions anon may execute, by decision. Widening this is a security
// decision taken in a migration and then here, never one that slips in.
const ANON_CALLABLE = [
  // 9 Dec 2026 (v4_2_partner_stats): a creator's private stats page reads
  // counts of taps on their own link, by an unguessable token. Counts only;
  // the partner tables stay closed to every client role.
  'partner_stats',
  // 8 Dec 2026 (v4_1_username_taken): the sign-up screen asks whether one
  // name is taken before the account is made. A yes or no on a name that is
  // public on every leaderboard already; profiles stay closed to anon.
  'username_taken',
  // 20 Nov 2026 (v3_5_ballpark_guesses): a signed-out web player's guess is
  // kept and compared with everyone else's. Counts only come back; the rows
  // themselves are closed to every client role.
  'ballpark_guess',
  // 30 Nov 2026 (v3_9_ballpark_day_standing): how a signed-out player's whole
  // day stands against the others who finished it. Reads only; two counts come back.
  'ballpark_day',
  // 12 Nov 2026 (v3_3_challenge_replies): a signed-out mate reports a result,
  // a signed-out sender reads the replies to their own links, by the
  // unguessable id on the link.
  'get_challenge_replies',
  'get_daily_distribution',
  'is_profane_username',
  'log_club_quiz',
  'record_challenge_event',
  'record_challenge_reply',
  'record_daily_result',
  'record_funnel_event',
  'report_question',
  'room_lookup',
  'subscribe_web_push',
  'unsubscribe_web_push',
];
// Trigger functions keep Postgres' default PUBLIC execute grant. They cannot
// be called as an RPC (Postgres refuses to run a trigger function outside a
// trigger), so they are listed apart rather than counted as anon-callable.
const ANON_TRIGGERS = ['profiles_check_profanity', 'set_updated_at'];

describe('RPC grants match what the code calls', () => {
  it('the scan still finds the RPC calls (guards the patterns)', () => {
    expect(calls.size).toBeGreaterThanOrEqual(40);
  });

  // Written as a migration and called by the client, NOT YET APPLIED. The
  // client treats the missing function as a failed call (no line), so the
  // game works before and after. When the migration is applied: refresh the
  // snapshot, take the name off this list, and add it to ANON_CALLABLE (the
  // file grants it to anon, as ballpark_guess is).
  //   (Empty: ballpark_day, v3_9, was applied on 30 Nov 2026.)
  //   (Empty: partner_stats, v4_2, was applied on 9 Dec 2026.)
  // 9 Dec 2026: league_for_word (v4_6_league_words, written, not applied), a league's word
  // typed in "Got a code?"; the file grants it to anon, as room_lookup is.
  // 16 Dec 2026: v4_8_league_moderation.sql (written, not applied) adds six league functions in one
  // file. Only one of them can be the file's last line, so the check is now: each pending function
  // has its own revoke from public, after its grant, and the file still ends with a revoke from public.
  // These six are for authenticated only: once applied, take them off PENDING but do NOT add them
  // to ANON_CALLABLE.
  const PENDING = {
    league_for_word: 'v4_6_league_words.sql',
    get_league_members: 'v4_8_league_moderation.sql',
    remove_league_member: 'v4_8_league_moderation.sql',
    unblock_league_member: 'v4_8_league_moderation.sql',
    reset_league_member_name: 'v4_8_league_moderation.sql',
    report_league_name: 'v4_8_league_moderation.sql',
    rotate_league_code: 'v4_8_league_moderation.sql',
  };
  it('a pending function has its migration file, is called, and is not in prod yet', () => {
    for (const [name, file] of Object.entries(PENDING)) {
      const sql = readFileSync(join(ROOT, 'supabase/migrations', file), 'utf8');
      expect(sql, file).toContain(`create or replace function public.${name}(`);
      const lines = sql.split('\n').map((l) => l.trim());
      const grant = lines.findIndex((l) => new RegExp(`^grant execute on function public\\.${name}\\(.*\\) to `).test(l));
      const revoke = lines.findIndex((l) => new RegExp(`^revoke all on function public\\.${name}\\(.*\\) from public;$`).test(l));
      expect(revoke, `${name}: its revoke from public`).toBeGreaterThan(-1);
      expect(revoke, `${name}: the revoke from public after its grant`).toBeGreaterThan(grant);
      expect(sql.trim().split('\n').at(-1), `${file} ends with a revoke from public`).toMatch(/^revoke all on function public\.\w+\(.*\) from public;$/);
      expect(calls.has(name), `${name} is called`).toBe(true);
      expect(FN.has(name), `${name} is in the snapshot now: take it off PENDING`).toBe(false);
    }
  });

  it('every RPC the code calls exists in prod', () => {
    const missing = [...calls.keys()].filter((n) => !FN.has(n) && !Object.hasOwn(PENDING, n))
      .map((n) => `${n} (${[...calls.get(n)].join(', ')})`);
    expect(missing, 'called but not in supabase/prod-snapshot/rpc-grants.json').toEqual([]);
  });

  it('every RPC the code calls is executable by anon or authenticated', () => {
    const locked = [...calls.keys()].filter((n) => FN.has(n) && !FN.get(n).anon && !FN.get(n).authenticated);
    expect(locked).toEqual([]);
  });

  it('anon may execute exactly the agreed functions, nothing more', () => {
    const anon = SNAP.functions.filter((f) => f.anon && f.returns !== 'trigger').map((f) => f.name).sort();
    expect(anon).toEqual([...ANON_CALLABLE].sort());
  });

  it('the anon-executable trigger functions are the two known ones', () => {
    const trig = SNAP.functions.filter((f) => f.anon && f.returns === 'trigger').map((f) => f.name).sort();
    expect(trig).toEqual([...ANON_TRIGGERS].sort());
  });

  it('granted to authenticated, not yet called by the client: kept on purpose', () => {
    // is_room_member is an RLS helper (policies call it, the client never
    // does). When the client starts calling one, take it off this list
    // (set_league_display_name left it on 11 Nov 2026: a rename on the profile
    // now reaches the league tables, lib/leagues.js renameInMyLeagues).
    const GRANTED_NOT_CALLED = ['is_room_member'];
    for (const name of GRANTED_NOT_CALLED) {
      const f = FN.get(name);
      expect(f, name).toBeTruthy();
      expect([f.anon, f.authenticated], name).toEqual([false, true]);
      expect(calls.has(name), `${name} is now called: remove it from GRANTED_NOT_CALLED`).toBe(false);
    }
  });

  it('server-only functions stay closed to both client roles', () => {
    // Cron jobs, cleanup and the email selectors run as the service role.
    for (const name of ['cleanup_funnel_events', 'cleanup_stale_anon_users', 'enqueue_web_daily_reminders',
      'reap_stale_rooms', 'select_activate_candidates', 'select_day2_email_candidates', 'select_winback_candidates', 'played_on']) {
      const f = FN.get(name);
      expect(f, name).toBeTruthy();
      expect([f.anon, f.authenticated], name).toEqual([false, false]);
    }
  });
});
