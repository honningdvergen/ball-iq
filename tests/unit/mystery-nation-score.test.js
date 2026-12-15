// The national-team term in the Mystery Player ranking (15 Dec 2026, from
// puzzle 136). Alex on puzzle 135: Van der Sar and Stam, Dutch and Manchester
// United like the answer, came back ice cold while their Nation and Club tiles
// were both green. These pin the fix and the line it must not cross.
import { describe, it, expect } from 'vitest';
import {
  similarity, rankPool, nationsForPuzzle, NATION_SCORED_FROM, mysteryNumber,
} from '../../src/lib/mysteryPlayer.js';
import { withCareerFixes } from '../../src/lib/mysteryCareer.js';
import { tileVerdicts } from '../../src/lib/mysteryRules.js';
import pool from '../../src/data/mysteryPool.json';
import rawCareers from '../../src/data/mysteryCareers.json';
import fixes from '../../src/data/mysteryCareerFixes.json';
import nations from '../../src/data/mysteryNations.json';
import regions from '../../src/data/nationRegions.json';
import flags from '../../src/data/nationFlags.json';

const careers = withCareerFixes(rawCareers, fixes);
const byName = (n) => pool.find((p) => p.name === n);
const byId = new Map(pool.map((p) => [p.id, p]));
const rvp = byName('Robin van Persie');

describe('national team in the Mystery ranking', () => {
  it('starts at puzzle 136, so every day already played ranks as it was played', () => {
    expect(NATION_SCORED_FROM).toBe(136);
    expect(nationsForPuzzle(135, nations)).toBeNull();
    expect(nationsForPuzzle(136, nations)).toBe(nations);
    // 15 Dec 2026, the day of the fix, is puzzle 135.
    expect(mysteryNumber(new Date(2026, 11, 15, 12))).toBe(135);
  });

  it('adds nothing without the nations table', () => {
    const vds = byName('Edwin van der Sar');
    expect(similarity(vds, rvp, careers, 2026, null)).toBe(similarity(vds, rvp, careers, 2026));
  });

  it('brings a Dutch United clubmate of Van Persie from ice cold to warm', () => {
    const before = rankPool(pool, rvp, careers, 2026);
    const after = rankPool(pool, rvp, careers, 2026, nations);
    const warm = Math.ceil(pool.length * 0.08);
    for (const n of ['Edwin van der Sar', 'Jaap Stam']) {
      const id = byName(n).id;
      expect(before.get(id)).toBeGreaterThan(3000);
      expect(after.get(id)).toBeLessThanOrEqual(warm);
    }
  });

  it('pays exactly when the Nation tile says same', () => {
    // The score reads the indices itself (so the ranking does not import the
    // rules module); this keeps the two from drifting apart.
    const ctx = { careers, byId, answers: [], nations, regions, flags, year: 2026 };
    const answers = ['Robin van Persie', 'Bukayo Saka', 'Lionel Messi'].map(byName);
    for (const a of answers) {
      for (const g of pool.slice(0, 1500)) {
        if (g.id === a.id) continue;
        const paid = similarity(g, a, careers, 2026, nations) - similarity(g, a, careers, 2026) > 1;
        expect(paid, `${g.name} for ${a.name}`).toBe(tileVerdicts(g, a, ctx).nation.state === 'same');
      }
    }
  });

  it('still ranks a long-time clubmate above an unconnected compatriot of another position', () => {
    const mate = byName('Declan Rice');
    const saka = byName('Bukayo Saka');
    const ranks = rankPool(pool, saka, careers, 2026, nations);
    const goalie = pool.find((p) => p.slot === 'GK' && p.nat === 'England' && Math.abs(p.born - saka.born) > 10);
    expect(ranks.get(mate.id)).toBeLessThan(ranks.get(goalie.id));
  });
});
