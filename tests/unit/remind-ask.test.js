// The reminder is asked for in words again (21 Nov 2026).
//
// The ask had shrunk to a grey bell with no label, and in the week of 16 Nov
// one finished daily in 1,263 led to a tap on it; no phone said yes to
// notifications that week. These pin the rule that replaced it: a labelled
// button under the streak row for a player's first five days of finishes, the
// quiet bell after that, and nothing at all once a reminder is set.
//
// THE ASK WAITS FOR DAY TWO (7 Dec 2026, Alex: "the reminder second day let us do it"). A player's
// first finished daily is clean: no words and no bell. From the day the streak reaches 2 the words
// come back as one sentence about that streak, for five offer days counted from the first offer.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const mem = (seed = {}) => { const m = new Map(Object.entries(seed)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };

let DailyDone, readOfferDays, noteOfferDay, asksInWords, noteOfferShown, remindAsk, REMIND_ASK_DAYS, REMIND_FROM_STREAK;
const load = async (seed) => {
  vi.resetModules();
  vi.stubGlobal('localStorage', mem(seed));
  ({ default: DailyDone, readOfferDays, noteOfferDay, asksInWords, noteOfferShown, remindAsk, REMIND_ASK_DAYS, REMIND_FROM_STREAK } = await import('../../src/components/DailyDone.jsx'));
};
const localToday = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
afterEach(() => { vi.unstubAllGlobals(); });

describe('counting the days the labelled button has been offered', () => {
  beforeEach(() => load());
  it('five days, then it steps back', () => { expect(REMIND_ASK_DAYS).toBe(5); });
  it('nothing stored, or rubbish, reads as never offered', () => {
    expect(readOfferDays(mem())).toEqual({ n: 0, day: -1 });
    for (const junk of ['x', ':', '-3:5', 'NaN:NaN', '{}']) expect(readOfferDays(mem({ biq_remind_offer: junk })).n).toBe(0);
    expect(readOfferDays(mem({ biq_remind_offer: '3:20778' }))).toEqual({ n: 3, day: 20778 });
  });
  it('one count a day, however many dailies are finished that day', () => {
    const s = mem();
    let seen = readOfferDays(s);
    seen = noteOfferDay(seen, s, 20778); seen = noteOfferDay(seen, s, 20778); seen = noteOfferDay(readOfferDays(s), s, 20778);
    expect(readOfferDays(s)).toEqual({ n: 1, day: 20778 });
    noteOfferDay(readOfferDays(s), s, 20779);
    expect(readOfferDays(s)).toEqual({ n: 2, day: 20779 });
  });
  it('storage that throws does not break the panel', () => {
    const bad = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(readOfferDays(bad)).toEqual({ n: 0, day: -1 });
    expect(() => noteOfferDay({ n: 0, day: -1 }, bad, 20778)).not.toThrow();
  });
});

describe('which days are asked in words', () => {
  beforeEach(() => load());
  it('days one to five, and the whole of the fifth day', () => {
    expect(asksInWords({ n: 0, day: -1 }, 20778)).toBe(true);
    expect(asksInWords({ n: 4, day: 20777 }, 20778)).toBe(true);
    // The fifth day's first finish has already written 5:today. The second
    // daily finished that day must still be asked in words.
    expect(asksInWords({ n: 5, day: 20778 }, 20778)).toBe(true);
    expect(asksInWords({ n: 5, day: 20777 }, 20778)).toBe(false);
    expect(asksInWords({ n: 9, day: 20778 }, 20778)).toBe(false);
  });
});

describe('when the labelled button is shown', () => {
  beforeEach(() => load());
  it('the day is written and the offer is counted once per result', () => {
    const s = mem(); const sent = [];
    const track = (name, meta) => sent.push([name, meta]);
    expect(noteOfferShown({ seen: readOfferDays(s), game: 'footle', edition: 202, track, storage: s, today: 20778 })).toBe(true);
    expect(readOfferDays(s)).toEqual({ n: 1, day: 20778 });
    // A second mount of the same result (StrictMode, coming back to the screen).
    expect(noteOfferShown({ seen: readOfferDays(s), game: 'footle', edition: 202, track, storage: s, today: 20778 })).toBe(false);
    // Another daily the same day: its own event, the same day count.
    expect(noteOfferShown({ seen: readOfferDays(s), game: 'daily', edition: 202, track, storage: s, today: 20778 })).toBe(true);
    expect(readOfferDays(s)).toEqual({ n: 1, day: 20778 });
    // The app left open overnight: tomorrow's Footle is a new result.
    expect(noteOfferShown({ seen: readOfferDays(s), game: 'footle', edition: 203, track, storage: s, today: 20779 })).toBe(true);
    expect(readOfferDays(s)).toEqual({ n: 2, day: 20779 });
    // Without a streak the event carries its name and nothing else.
    expect(sent).toEqual([['dd-remind-offer', undefined], ['dd-remind-offer', undefined], ['dd-remind-offer', undefined]]);
  });
  it('the streak it was offered on rides with the event (7 Dec 2026), and nothing else does', async () => {
    const s = mem(); const sent = [];
    noteOfferShown({ seen: readOfferDays(s), game: 'footle', edition: 300, track: (n, m) => sent.push([n, m]), streak: 2, storage: s, today: 20794 });
    noteOfferShown({ seen: readOfferDays(s), game: 'daily', edition: 300, track: (n, m) => sent.push([n, m]), streak: 12, storage: s, today: 20794 });
    expect(sent).toEqual([['dd-remind-offer', { streak: 2 }], ['dd-remind-offer', { streak: 12 }]]);
    // Still the same event name: an existing writer with a new prop needs no new ledger line.
    const { readFileSync } = await import('node:fs');
    const ledger = readFileSync(new URL('../../.audit/instrument-birthdays.tsv', import.meta.url), 'utf8');
    expect(ledger).toContain('track?.("dd-remind-offer"');
  });
  it('no tracker is not an error', () => {
    expect(() => noteOfferShown({ seen: { n: 0, day: -1 }, game: 'trail', edition: 1, storage: mem(), today: 20778 })).not.toThrow();
  });
});

describe('which ask, by day (7 Dec 2026)', () => {
  beforeEach(() => load());
  const off = { state: 'off', onRemind: () => {} };
  const never = { n: 0, day: -1 };
  it('the words wait for a streak of 2', () => { expect(REMIND_FROM_STREAK).toBe(2); });
  it('no offer on day one: a first result has no words and no bell', () => {
    expect(remindAsk({ remind: off, streak: 1, seen: never, today: 20794 })).toBe('none');
    expect(remindAsk({ remind: off, streak: 0, seen: never, today: 20794 })).toBe('none');
    expect(remindAsk({ remind: off, seen: never, today: 20794 })).toBe('none');
  });
  it('the offer on day two, and on every day of a longer streak inside the five', () => {
    expect(remindAsk({ remind: off, streak: 2, seen: never, today: 20794 })).toBe('words');
    expect(remindAsk({ remind: off, streak: 12, seen: { n: 3, day: 20790 }, today: 20794 })).toBe('words');
  });
  it('the five offer days count from the first offer, the fifth day whole; then the bell', () => {
    expect(remindAsk({ remind: off, streak: 6, seen: { n: 4, day: 20793 }, today: 20794 })).toBe('words');
    expect(remindAsk({ remind: off, streak: 6, seen: { n: 5, day: 20794 }, today: 20794 })).toBe('words');
    expect(remindAsk({ remind: off, streak: 7, seen: { n: 5, day: 20794 }, today: 20795 })).toBe('bell');
    // Spent: the bell whatever the streak, as before this change.
    expect(remindAsk({ remind: off, streak: 1, seen: { n: 9, day: 20000 }, today: 20794 })).toBe('bell');
  });
  it('a streak that fell back to 1 inside the five days is not asked, and the day is not counted', () => {
    expect(remindAsk({ remind: off, streak: 1, seen: { n: 2, day: 20790 }, today: 20794 })).toBe('none');
  });
  it('an old day from the archive never; a reminder on, blocked or unsupported never; no host prop never', () => {
    expect(remindAsk({ remind: off, isArchive: true, streak: 5, seen: never, today: 20794 })).toBe('none');
    expect(remindAsk({ remind: off, isArchive: true, streak: 5, seen: { n: 9, day: 1 }, today: 20794 })).toBe('none');
    for (const state of ['on', 'blocked', 'unsupported']) expect(remindAsk({ remind: { state }, streak: 5, seen: never, today: 20794 }), state).toBe('none');
    expect(remindAsk({ remind: undefined, streak: 5, seen: never, today: 20794 })).toBe('none');
  });
});

describe('what the finish panel draws', () => {
  const panel = (remind, extra = {}) => renderToStaticMarkup(React.createElement(DailyDone, { game: 'footle', edition: 202, streak: { count: 2 }, remind, ...extra }));
  const off = { state: 'off', onRemind: () => {} };
  it('a first result (streak 1) has no ask at all', async () => {
    await load();
    const html = panel(off, { streak: { count: 1 } });
    expect(html).not.toContain('class="dd-remind"');
    expect(html).not.toContain('class="dd-bell"');
    expect(html).not.toMatch(/Remind me/);
  });
  it('on day two the player is asked in words, under the streak row, with no bell beside it', async () => {
    await load();
    const html = panel(off);
    expect(html).toContain('class="dd-remind"');
    expect(html).toMatch(/Remind me each day at \d{1,2}:\d{2}</);
    expect(html).not.toContain('class="dd-bell"');
    // After the streak row has closed, not inside it.
    expect(html).toMatch(/<\/div><\/div><\/div><button type="button" class="dd-remind"/);
  });
  it('on the fifth day it is still words; after five days it is the quiet bell', async () => {
    await load({ biq_remind_offer: '4:20000' });
    expect(panel(off)).toContain('class="dd-remind"');
    await load({ biq_remind_offer: '5:20000' });
    const html = panel(off);
    expect(html).toContain('class="dd-bell"');
    expect(html).not.toContain('class="dd-remind"');
    // Once the five are spent the bell is back for a streak of 1 too.
    expect(panel(off, { streak: { count: 1 } })).toContain('class="dd-bell"');
  });
  it('later the same fifth day, the next finished daily is still asked in words', async () => {
    await load({ biq_remind_offer: `5:${localToday()}` });
    expect(panel(off)).toContain('class="dd-remind"');
  });
  it('the button and the bell call the same handler', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('../../src/components/DailyDone.jsx', import.meta.url), 'utf8');
    expect(src).toMatch(/className="dd-remind" disabled=\{busy\} onClick=\{doRemind\}/);
    expect(src).toMatch(/className="dd-bell" disabled=\{busy\} onClick=\{doRemind\}/);
    // And the effect that counts the offer is wired to the labelled state, with the streak.
    expect(src).toContain('if (askInWords) noteOfferShown({ seen: offerDays, game, edition, track, streak: streakCount });');
  });
  it('a reminder already set shows its hour and neither ask', async () => {
    await load();
    const html = panel({ state: 'on', onRemind: () => {} });
    expect(html).not.toContain('class="dd-remind"');
    expect(html).not.toContain('class="dd-bell"');
    expect(html).toContain('dd-pill is-set');
  });
  it('blocked, unsupported, or an old day from the archive: no ask of either kind', async () => {
    await load();
    for (const state of ['blocked', 'unsupported']) {
      const html = panel({ state, onRemind: () => {} });
      expect(html, state).not.toContain('class="dd-remind"');
      expect(html, state).not.toContain('class="dd-bell"');
    }
    const arch = panel(off, { isArchive: true });
    expect(arch).not.toContain('class="dd-remind"');
    expect(arch).not.toContain('class="dd-bell"');
  });
  it('the button is tinted, never solid: Share stays the panel\'s one solid thing', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(new URL('../../src/components/dailyDone.css', import.meta.url), 'utf8');
    const rule = css.slice(css.indexOf('.dd-remind{'), css.indexOf('}', css.indexOf('.dd-remind{')));
    expect(rule).toContain('background:rgba(255,170,0,0.10)');
    expect(rule).toContain('min-height:44px');
  });
});
