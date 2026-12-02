// 1 Dec 2026: a finished league week could not be opened. The league page only
// ever asked for this week, so from Monday 00:00 in the league's zone the final
// table was gone and Home kept saying "Final table is in". These drive which
// week the page shows (src/lib/leagueWeeks.js) with answers the test releases
// itself, in any order. Every name and number here is made up.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

let calls;
vi.mock('../../src/supabase.js', () => ({
  supabase: { rpc: (name, args) => new Promise((resolve) => { calls.push({ name, id: args.p_league_id, week: args.p_week_start, answer: (data) => resolve({ data, error: null }), fail: () => resolve({ data: null, error: { message: 'Failed to fetch' } }) }); }) },
  readStoredSession: async () => ({ user: { id: 'u1' } }),
}));
vi.mock('@sentry/react', () => ({ captureException: () => {} }));

const W = 20787; // a Monday
const row = (name, points, is_me = false) => ({ rank: 1, tied: false, name, points, is_me, joined_day: W - 30, per_day: [], labels: [] });
const table = (week, { final = week < W, rows = [row('Ana', 40), row('Bo', 30, true)], joined = W - 30, id = 'L1' } = {}) => ({
  meta: { id, name: 'Test League', code: 'K7QM2XPA', week_start: week, is_final: final, my_joined_day: joined }, rows, last_week: null,
});
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };

describe('which week the league page shows', () => {
  let leagueWeeks, seen, weeks;
  const seenWeek = (id = 'L1') => localStorage.getItem(`biq_league_seen_${id}`);
  const asked = (n) => vi.waitFor(() => { expect(calls).toHaveLength(n); return calls[n - 1]; });
  // Long enough for an answer that must do nothing to have done it.
  const settle = () => new Promise((r) => { setTimeout(r, 20); });
  const start = (id = 'L1') => { seen = []; weeks = leagueWeeks(id, (v) => seen.push(v)); weeks.load(); return weeks; };
  const shown = async (n) => { await vi.waitFor(() => expect(seen).toHaveLength(n)); return seen[n - 1]; };
  const openOnLastWeek = async () => {
    start();
    (await asked(1)).answer(table(W));
    (await asked(2)).answer(table(W - 7));
    return shown(1);
  };

  beforeEach(async () => {
    calls = [];
    vi.resetModules();
    vi.stubGlobal('localStorage', mem());
    ({ leagueWeeks } = await import('../../src/lib/leagueWeeks.js'));
  });
  afterEach(() => { weeks?.stop(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('asks for seven calendar days before the league\'s own week, and shows that final once', async () => {
    const v = await openOnLastWeek();
    expect(calls.map((c) => c.week)).toEqual([null, W - 7]);
    expect(v.table.meta.week_start).toBe(W - 7);
    expect(v.past).toBe(true);
    expect(seenWeek()).toBe(String(W - 7));
    // The next time, this week, with no second call.
    weeks.stop(); start();
    (await asked(3)).answer(table(W));
    expect(await shown(1)).toMatchObject({ past: false, table: { meta: { week_start: W } } });
    expect(calls).toHaveLength(3);
  });

  it('away for weeks: only the latest finished one', async () => {
    localStorage.setItem('biq_league_seen_L1', String(W - 35));
    expect((await openOnLastWeek()).table.meta.week_start).toBe(W - 7);
    expect(calls).toHaveLength(2);
  });

  it('is not marked seen until it has loaded, and a failure opens this week and is tried again', async () => {
    start();
    (await asked(1)).answer(table(W));
    const last = await asked(2);
    expect(seenWeek()).toBeNull();
    last.fail();
    expect(await shown(1)).toMatchObject({ past: false, table: { meta: { week_start: W } } });
    expect(seenWeek()).toBeNull();
    weeks.stop();
    start();
    (await asked(3)).answer(table(W));
    expect((await asked(4)).week).toBe(W - 7);
  });

  it('a final that does not come in time opens this week; arriving late changes nothing', async () => {
    start();
    const first = await asked(1);
    vi.useFakeTimers();
    first.answer(table(W));
    await vi.advanceTimersByTimeAsync(50);
    const last = calls[1];
    expect(last.week).toBe(W - 7);
    expect(seen).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(6000);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ past: false, table: { meta: { week_start: W } } });
    last.answer(table(W - 7));
    await vi.advanceTimersByTimeAsync(50);
    expect(seen).toHaveLength(1);
    expect(seenWeek()).toBeNull();
  });

  it('joined this week, or a league made this week: last week is never asked for', async () => {
    for (const joined of [W, W + 3]) {
      start();
      (await asked(calls.length + 1)).answer(table(W, { joined }));
      expect((await shown(1)).past).toBe(false);
      weeks.stop();
    }
    expect(calls.map((c) => c.week)).toEqual([null, null]);
  });

  it('joined on last week\'s Sunday: that week\'s final opens', async () => {
    start();
    (await asked(1)).answer(table(W, { joined: W - 1 }));
    (await asked(2)).answer(table(W - 7, { joined: W - 1 }));
    expect((await shown(1)).past).toBe(true);
  });

  it('one player, no points, or a table without you: straight to this week, and not asked again', async () => {
    for (const rows of [[row('Bo', 30, true)], [row('Ana', 0), row('Bo', 0, true)], [row('Ana', 40), row('Cy', 30)], []]) {
      localStorage.removeItem('biq_league_seen_L1');
      calls = [];
      start();
      (await asked(1)).answer(table(W));
      (await asked(2)).answer(table(W - 7, { rows }));
      expect(await shown(1)).toMatchObject({ past: false, table: { meta: { week_start: W } } });
      expect(seenWeek()).toBe(String(W - 7));
      weeks.stop();
    }
  });

  it('an early Sunday final is this week: no second call, nothing to go back to', async () => {
    start();
    (await asked(1)).answer(table(W, { final: true }));
    expect((await shown(1)).past).toBe(false);
    expect(seenWeek()).toBe(String(W));
    expect(calls).toHaveLength(1);
  });

  it('"This week\'s table" opens at once, and an older answer still loading cannot undo it', async () => {
    await openOnLastWeek();
    weeks.load();                         // back in the app, on last week's final
    const slow = await asked(3);
    weeks.thisWeek();
    expect(seen[1]).toMatchObject({ past: false, table: { meta: { week_start: W } } });
    const fresh = await asked(4);
    expect(fresh.week).toBeNull();
    fresh.answer(table(W, { rows: [row('Ana', 9), row('Bo', 10, true)] }));
    expect((await shown(3)).table.rows[1].points).toBe(10);
    slow.answer(table(W));
    await settle();
    expect(seen).toHaveLength(3);
    expect(calls).toHaveLength(4);
  });

  it('two refreshes answered in the wrong order: the newer one stays', async () => {
    localStorage.setItem('biq_league_seen_L1', String(W - 7));
    start();
    const old = await asked(1);
    weeks.load();
    (await asked(2)).answer(table(W, { rows: [row('Ana', 1), row('Bo', 2, true)] }));
    expect((await shown(1)).table.rows[1].points).toBe(2);
    old.answer(table(W));
    await settle();
    expect(seen).toHaveLength(1);
  });

  it('back in the app on last week\'s final: that week is read again, and stays', async () => {
    await openOnLastWeek();
    weeks.load();
    (await asked(3)).answer(table(W));
    const again = await asked(4);
    expect(again.week).toBe(W - 7);
    again.answer(table(W - 7));
    expect(await shown(2)).toMatchObject({ past: true, table: { meta: { week_start: W - 7 } } });
    // And if that second read fails, the final stays on screen.
    weeks.load();
    (await asked(5)).answer(table(W));
    (await asked(6)).fail();
    expect(await shown(3)).toMatchObject({ past: true, table: { meta: { week_start: W - 7 } } });
  });

  it('Monday midnight passes on the open table: its final, with a way on; early final or not', async () => {
    for (const early of [false, true]) {
      calls = [];
      localStorage.setItem('biq_league_seen_L1', String(W - 7));
      start();
      (await asked(1)).answer(table(W, { final: early }));
      await shown(1);
      weeks.load();
      (await asked(2)).answer(table(W + 7, { final: false }));
      const last = await asked(3);
      expect(last.week).toBe(W);
      last.answer(table(W, { final: true }));
      expect(await shown(2)).toMatchObject({ past: true, table: { meta: { week_start: W, is_final: true } } });
      weeks.thisWeek();
      expect(seen[2]).toMatchObject({ past: false, table: { meta: { week_start: W + 7 } } });
      weeks.stop();
    }
  });

  it('midnight passes and the final fails: the new week, never stuck on the old one', async () => {
    localStorage.setItem('biq_league_seen_L1', String(W - 7));
    start();
    (await asked(1)).answer(table(W));
    await shown(1);
    weeks.load();
    (await asked(2)).answer(table(W + 7, { final: false }));
    (await asked(3)).fail();
    expect(await shown(2)).toMatchObject({ past: false, table: { meta: { week_start: W + 7 } } });
    expect(seenWeek()).toBe(String(W - 7));
  });

  it('left open for weeks on an old final: the latest finished week, not the old one', async () => {
    await openOnLastWeek();
    weeks.load();
    (await asked(3)).answer(table(W + 14, { final: false }));
    const last = await asked(4);
    expect(last.week).toBe(W + 7);
    last.answer(table(W + 7, { final: true }));
    expect((await shown(2)).table.meta.week_start).toBe(W + 7);
  });

  it('closed, or switched to another league, before an answer: nothing is shown or marked', async () => {
    start();
    (await asked(1)).answer(table(W));
    const last = await asked(2);
    const before = seen;
    weeks.stop();
    start('L2');
    const other = await asked(3);
    expect(other).toMatchObject({ id: 'L2', week: null });
    last.answer(table(W - 7));
    await settle();
    expect(before).toHaveLength(0);
    expect(seenWeek()).toBeNull();
    other.answer(table(W, { id: 'L2' }));
    (await asked(4)).answer(table(W - 7, { id: 'L2' }));
    expect((await shown(1)).table.meta.id).toBe('L2');
    expect([seenWeek(), seenWeek('L2')]).toEqual([null, String(W - 7)]);
  });

  it('nothing loads: the page says so, and a later refresh opens it; a failed refresh keeps the table', async () => {
    localStorage.setItem('biq_league_seen_L1', String(W - 7));
    start();
    (await asked(1)).fail();
    expect(await shown(1)).toBeNull();
    weeks.load();
    (await asked(2)).answer(table(W));
    expect((await shown(2)).table.meta.week_start).toBe(W);
    weeks.load();
    (await asked(3)).fail();
    await settle();
    expect(seen).toHaveLength(2);
  });
});
