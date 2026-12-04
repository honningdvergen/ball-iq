// Round 13 bug hunt (4 Dec 2026): three fixes that ride into iOS 213. Each test
// here failed on main at e55bf608 and passes with its fix. The multiplayer share
// fix has its own tests in mp-outcome.test.js (mpShareOutcome).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (p) => readFileSync(fileURLToPath(new URL(`../../${p}`, import.meta.url)), 'utf8');
const APP = read('src/App.jsx');
const LOGIN = read('src/Login.jsx');

describe('a Daily 7 start that was given up on sets no date', () => {
  // startMode, from the Daily 7 load to the given-up check after the mode branches.
  const from = APP.indexOf('qs = await getDailyQs()');
  const check = APP.indexOf('if (my !== startTry.current.n) return;', from);
  it('the date is not set between the load and the given-up check', () => {
    expect(from).toBeGreaterThan(0);
    expect(check).toBeGreaterThan(from);
    expect(APP.slice(from, check)).not.toMatch(/setActiveDailyDate\(/);
  });
  it('it is set for a daily start once the check has passed', () => {
    const after = APP.slice(check, check + 900);
    expect(after).toMatch(/if \(m === "daily"\) setActiveDailyDate\(new Date\(\)\);/);
  });
});

describe('the app\'s go-home event clears a past day, as goHome does', () => {
  const m = APP.match(/useEffect\(\(\) => \{\s*(?:\/\/[^\n]*\n\s*)*const goHome = \(\) => \{([^\n]*)\};[\s\S]*?addEventListener\("biq:go-home", goHome\)/);
  it('the listener exists', () => { expect(m).not.toBeNull(); });
  it('it clears archiveDate, so Home\'s Footle opens today, not that day', () => {
    expect(m[1]).toMatch(/setArchiveDate\(null\)/);
  });
  it('it drops the way back to the tab the past day came from', () => {
    expect(m[1]).toMatch(/archiveFromTabRef\.current = false/);
  });
});

describe('the sign-up sheet on a narrow, short phone', () => {
  const short = LOGIN.match(/@media \(max-width: 374px\) and \(max-height: 639px\) \{([\s\S]*?)\n\}/);
  it('the narrow, short block exists', () => { expect(short).not.toBeNull(); });
  it('the logo is not pulled up into the Close and "Log in" row', () => {
    expect(short[1]).not.toMatch(/\.biql-hero \{[^}]*margin-top:\s*-/);
  });
  it('the room-code button has its own class and keeps to one line under 375', () => {
    expect(LOGIN).toMatch(/className="biql-code" onClick=\{\(\) => setJoinOpen\(true\)\}/);
    const narrow = LOGIN.match(/@media \(max-width: 374px\) \{\s*\.biql \.biql-code \{([^}]*)\}/);
    expect(narrow).not.toBeNull();
    expect(narrow[1]).toMatch(/font-size:14px/);
  });
});
