// Design's errors, offline and loading pass (3 Dec 2026): behaviour bugs, no look decision.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

describe('errors that used to be silent or a dead end', () => {
  it('Top 10\'s failure screen offers Try again (the hook always returned retry)', () => {
    const s = read('screens/Top10.jsx');
    expect(s).toContain('const { data, failed, retry } = useTop10Data(date, listId);');
    // INTENDED CHANGE, 3 Dec 2026 (the errors kit, design batch 5p): the retry is the state card's pill.
    expect(s).toMatch(/if \(!list && failed\) \{[\s\S]{0,900}<button type="button" className="state-pill" onClick=\{retry\}>\{t\("pf\.retry"\)\}<\/button>/);
  });
  it('a league join with no session says why instead of returning in silence', () => {
    const s = read('screens/LeagueScreen.jsx');
    expect(s).toMatch(/if \(!\(await ensureSession\?\.\(\)\)\) \{ setBusy\(false\); saveLeagueUi\(\{ kind: "join", token, name: n \}\); setErr\(errorText\("offline"\)\);/);
  });
  it('Top 10\'s skeleton says it is slow after 8 s and offers Try again', () => {
    const s = read('screens/Top10.jsx');
    expect(s).toMatch(/const tm = setTimeout\(\(\) => setSlow\(true\), 8000\);/);
    expect(s).toMatch(/\{slow && \([\s\S]{0,200}\{t\("ld\.slow"\)\}[\s\S]{0,200}onClick=\{retry\}/);
  });
});
