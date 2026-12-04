// Written Top 10 hints and the Transfer Trail give up (4 Dec 2026, Alex playing
// build 213: a first letter alone is "a bit boring"; on the Trail he "was
// completely clueless" and found no way out).
//
// What must hold:
//   - a hint line rides in the list file (bundled and served), so it reaches
//     installed apps the same day; an installed app accepts it, and refuses a
//     slot whose hint is not text
//   - no line gives the answer away or runs long
//   - a slot with no line still shows the first letter
//   - the Trail give up takes two taps and ends the day on the lost finish
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { acceptRemote } from '../../src/lib/top10Remote.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const SERVED = JSON.parse(read('public/data/top10.json'));
const BUNDLED = JSON.parse(read('src/data/top10Lists.json'));
const copy = (x) => JSON.parse(JSON.stringify(x));

describe('written hints in the list file', () => {
  it('an installed app accepts a slot with a text hint', () => {
    const f = copy(SERVED);
    f.lists[f.log[0]].slots[0].hint = 'A short written line';
    expect(acceptRemote(f)).not.toBeNull();
  });
  it('and refuses one whose hint is not text', () => {
    const f = copy(SERVED);
    f.lists[f.log[0]].slots[0].hint = 7;
    expect(acceptRemote(f)).toBeNull();
  });
  it('the served file and the bundle carry the same lines', () => {
    for (const [id, l] of Object.entries(BUNDLED.lists)) {
      expect(SERVED.lists[id].slots.map((s) => s.hint ?? null)).toEqual(l.slots.map((s) => s.hint ?? null));
    }
  });
  it('no line is longer than 40 characters or holds a part of its answer', () => {
    for (const l of Object.values(BUNDLED.lists)) {
      for (const s of l.slots) {
        if (s.hint == null) continue;
        expect(s.hint.length, `${l.id}/${s.key}`).toBeLessThanOrEqual(40);
        const low = s.hint.toLowerCase();
        const parts = [s.name, ...(s.also || [])].flatMap((n) => String(n).toLowerCase().split(/[\s\-'.]+/)).filter((w) => w.length >= 3);
        for (const w of parts) expect(low.includes(w), `${l.id}/${s.key} holds "${w}"`).toBe(false);
      }
    }
  });
});

describe('the board', () => {
  const src = read('src/screens/Top10.jsx');
  it('shows the written line when there is one and the first letter otherwise', () => {
    expect(src).toMatch(/s\.hint\s*\?\s*<span className="t10-name is-hint is-line">\{s\.hint\}<\/span>/);
    expect(src).toMatch(/s\.name\.charAt\(0\)/);
  });
});

describe('the Transfer Trail give up', () => {
  const src = read('src/screens/TransferTrail.jsx');
  it('takes two taps', () => {
    expect(src).toMatch(/if \(!giveUpArmed\) \{ setGiveUpArmed\(true\); return; \}/);
  });
  it('spends the guesses left as skips, so the day ends on the usual lost finish', () => {
    expect(src).toMatch(/TRAIL_MAX_ATTEMPTS - misses/);
    expect(src).toMatch(/\{ text: "", skipped: true \}/);
  });
  it('is drawn while the day is open, under the skip button', () => {
    const skip = src.indexOf('{t("trail.skip")}');
    const give = src.indexOf('mp.giveUpArmed');
    expect(skip).toBeGreaterThan(0);
    expect(give).toBeGreaterThan(skip);
  });
});

describe('Mystery give up arms in place (crash session probe on iOS 214, 4 Dec 2026)', () => {
  it('the Give up button refuses the focus change, so the guess box does not blur and the page does not jump', () => {
    const src = readFileSync(new URL('../../src/screens/MysteryPlayer.jsx', import.meta.url), 'utf8');
    expect(src).toMatch(/onClick=\{giveUp\} className=\{`mq-give[^\n]*\n\s*onPointerDown=\{\(e\) => e\.preventDefault\(\)\} onMouseDown=\{\(e\) => e\.preventDefault\(\)\}/);
  });
  it('Mystery Race has its own Give up button and the same guard', () => {
    const src = readFileSync(new URL('../../src/screens/MysteryRace.jsx', import.meta.url), 'utf8');
    const at = src.indexOf('onClick={giveUp} className={`mq-give');
    expect(at).toBeGreaterThan(0);
    const tag = src.slice(at, src.indexOf('{t(armed', at));
    expect(tag).toMatch(/onPointerDown=\{\(e\) => e\.preventDefault\(\)\}/);
    expect(tag).toMatch(/onMouseDown=\{\(e\) => e\.preventDefault\(\)\}/);
  });
});

describe('Android fixes from the crash pass on Android 78 (4 Dec 2026)', () => {
  it('Give up blurs the guess box after arming, on Android only, in both Mystery screens', () => {
    for (const f of ['MysteryPlayer.jsx', 'MysteryRace.jsx']) {
      const src = readFileSync(new URL(`../../src/screens/${f}`, import.meta.url), 'utf8');
      expect(src).toMatch(/set(GiveUp)?Armed\(true\);\s*\n\s*try \{ if \(\/Android\/i\.test\(navigator\.userAgent\)\) document\.activeElement\?\.blur\?\.\(\); \}/);
    }
  });
  it('Draft hides its rolling title from screen readers until it lands', () => {
    const src = readFileSync(new URL('../../src/screens/Draft.jsx', import.meta.url), 'utf8');
    expect(src).toMatch(/<h2 className="dr-spin-club" aria-hidden=\{landed \? undefined : "true"\}>/);
  });
});
