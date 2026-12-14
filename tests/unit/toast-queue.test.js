import { describe, it, expect } from 'vitest';
import { createToastQueue, toastMs } from '../../src/lib/toastQueue.js';

// A fake clock: timers fire in order when advanced.
function rig() {
  let t = 0;
  let timers = [];
  let id = 0;
  const log = [];
  const shown = { plain: null, streak: null };
  const q = createToastQueue({
    show: (k, p) => { shown[k] = p; log.push(`show ${k} ${p} @${t}`); },
    hide: (k) => { shown[k] = null; log.push(`hide ${k} @${t}`); },
    now: () => t,
    setT: (fn, ms) => { const h = ++id; timers.push({ h, at: t + ms, fn }); return h; },
    clearT: (h) => { timers = timers.filter((x) => x.h !== h); },
  });
  const advance = (ms) => {
    const end = t + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const next = timers[0];
      if (!next || next.at > end) break;
      timers.shift();
      t = next.at;
      next.fn();
    }
    t = end;
  };
  const both = () => shown.plain != null && shown.streak != null;
  return { q, advance, log, shown, both };
}

describe('toast queue: one spot, one toast at a time (design ruling 3 Dec 2026)', () => {
  it('a plain toast that arrives during the streak toast waits for it, then shows in full', () => {
    const r = rig();
    r.q.push('streak', 5, 3000);
    r.advance(500);
    r.q.push('plain', 'Saved', 2800);
    expect(r.shown.plain).toBe(null);
    r.advance(2500);
    expect(r.shown.streak).toBe(null);
    expect(r.shown.plain).toBe('Saved');
    r.advance(2799);
    expect(r.shown.plain).toBe('Saved');
    r.advance(1);
    expect(r.shown.plain).toBe(null);
  });

  // NO CUT TOASTS (motion batch E, item 17; Alex, 14 Dec 2026). These three replace the tests of the
  // 3 Dec ruling, which cut a plain toast to 1.2 s when a streak toast arrived: the plain toast
  // now finishes its own reading time and the streak toast follows it.
  it('a streak toast waits for the plain toast to finish its own time, then shows in full', () => {
    const r = rig();
    r.q.push('plain', 'Saved', 2800);
    r.advance(300);
    r.q.push('streak', 4, 3000);
    expect(r.shown.streak).toBe(null);
    r.advance(2800 - 300 - 1);
    expect(r.shown.plain).toBe('Saved');
    expect(r.shown.streak).toBe(null);
    r.advance(1);
    expect(r.shown.plain).toBe(null);
    expect(r.shown.streak).toBe(4);
    r.advance(2999);
    expect(r.shown.streak).toBe(4);
    r.advance(1);
    expect(r.shown.streak).toBe(null);
  });

  it('a long plain toast is not cut either: the streak toast waits for its whole reading time', () => {
    const r = rig();
    r.q.push('plain', 'x'.repeat(60), toastMs('x'.repeat(60)));
    r.advance(2000);
    r.q.push('streak', 4, 3000);
    r.advance(toastMs('x'.repeat(60)) - 2000 - 1);
    expect(r.shown.plain).not.toBe(null);
    expect(r.shown.streak).toBe(null);
    r.advance(1);
    expect(r.shown.streak).toBe(4);
  });

  it('a plain toast shorter than 1.2 s keeps its own end, and the streak toast follows it', () => {
    const r = rig();
    r.q.push('plain', 'x', 1000);
    r.q.push('streak', 2, 3000);
    expect(r.q.state.waiting).toEqual(['streak']);
    r.advance(999);
    expect(r.shown.plain).toBe('x');
    r.advance(1);
    expect(r.shown.streak).toBe(2);
  });

  it('never shows both at once, whatever the order', () => {
    const r = rig();
    let overlap = false;
    const steps = [['plain', 'a', 2800], ['streak', 3, 3000], ['plain', 'b', 2800], ['plain', 'c', 5000], ['streak', 4, 3000]];
    for (const [k, p, d] of steps) {
      r.q.push(k, p, d);
      for (let i = 0; i < 40; i++) { r.advance(50); if (r.both()) overlap = true; }
    }
    r.advance(20000);
    expect(overlap).toBe(false);
    expect(r.shown.plain).toBe(null);
    expect(r.shown.streak).toBe(null);
  });

  it('a newer toast of the same kind replaces the one showing and restarts its time', () => {
    const r = rig();
    r.q.push('plain', 'a', 2800);
    r.advance(2000);
    r.q.push('plain', 'b', 2800);
    r.advance(2000);
    expect(r.shown.plain).toBe('b');
    r.advance(800);
    expect(r.shown.plain).toBe(null);
  });

  it('only the newest waiting toast of a kind is kept', () => {
    const r = rig();
    r.q.push('streak', 5, 3000);
    r.q.push('plain', 'a', 2800);
    r.q.push('plain', 'b', 2800);
    r.advance(3000);
    expect(r.shown.plain).toBe('b');
    r.advance(2800);
    expect(r.shown.plain).toBe(null);
  });

  it('dispose stops everything', () => {
    const r = rig();
    r.q.push('streak', 5, 3000);
    r.q.push('plain', 'a', 2800);
    r.q.dispose();
    r.advance(10000);
    expect(r.log.filter((l) => l.startsWith('show plain'))).toEqual([]);
  });

  // Motion audit item 16 (12 Dec 2026): the time holds while the app is in the
  // background, and a tap on the pill finishes it at once.
  it('pause holds the toast however long the app is away', () => {
    const r = rig();
    r.q.push('plain', 'a', 2800);
    r.advance(500);
    r.q.pause();
    r.advance(10_000);
    expect(r.shown.plain).toBe('a');
  });

  it('resume gives back the time that was left', () => {
    const r = rig();
    r.q.push('plain', 'a', 2800);
    r.advance(800);
    r.q.pause();
    r.advance(10_000);
    r.q.resume();
    r.advance(1999);
    expect(r.shown.plain).toBe('a');
    r.advance(1);
    expect(r.shown.plain).toBe(null);
  });

  it('resume gives at least 1.5 s to be seen', () => {
    const r = rig();
    r.q.push('plain', 'a', 2800);
    r.advance(2500);
    r.q.pause();
    r.advance(10_000);
    r.q.resume();
    r.advance(1499);
    expect(r.shown.plain).toBe('a');
    r.advance(1);
    expect(r.shown.plain).toBe(null);
  });

  it('pause and resume with nothing showing do nothing', () => {
    const r = rig();
    r.q.pause();
    r.q.resume();
    r.advance(5000);
    expect(r.log).toEqual([]);
    r.q.push('plain', 'a', 2800);
    r.advance(2800);
    expect(r.shown.plain).toBe(null);
  });

  it('a toast that arrives while the app is away waits for its return to start counting', () => {
    const r = rig();
    r.q.pause();
    r.q.push('plain', 'a', 2800);
    r.advance(10_000);
    expect(r.shown.plain).toBe('a');
    r.q.resume();
    r.advance(2799);
    expect(r.shown.plain).toBe('a');
    r.advance(1);
    expect(r.shown.plain).toBe(null);
  });

  it('a same-kind toast while away replaces the one showing and keeps its full time for the return', () => {
    const r = rig();
    r.q.push('plain', 'a', 2800);
    r.advance(1000);
    r.q.pause();
    r.q.push('plain', 'b', 4000);
    r.advance(10_000);
    expect(r.shown.plain).toBe('b');
    r.q.resume();
    r.advance(3999);
    expect(r.shown.plain).toBe('b');
    r.advance(1);
    expect(r.shown.plain).toBe(null);
  });

  it('dismiss finishes the toast now, and the waiting one follows on the same spot', () => {
    const r = rig();
    r.q.push('streak', 5, 3000);
    r.q.push('plain', 'a', 2800);
    r.advance(400);
    r.q.dismiss();
    expect(r.shown.streak).toBe(null);
    expect(r.shown.plain).toBe('a');
    expect(r.both()).toBe(false);
    r.advance(2799);
    expect(r.shown.plain).toBe('a');
    r.advance(1);
    expect(r.shown.plain).toBe(null);
  });

  it('dismiss leaves no timer behind, and does nothing with nothing showing', () => {
    const r = rig();
    r.q.dismiss();
    r.q.push('plain', 'a', 2800);
    r.q.dismiss();
    r.advance(10_000);
    expect(r.log.filter((l) => l.startsWith('hide plain'))).toHaveLength(1);
  });

  it('a toast reads for 2.8 s at least, longer by its length, 6 s at most', () => {
    expect(toastMs('Copied')).toBe(2800);
    expect(toastMs('Question history cleared')).toBe(2800);
    expect(toastMs('x'.repeat(40))).toBe(3400);
    expect(toastMs('x'.repeat(200))).toBe(6000);
    expect(toastMs(null)).toBe(2800);
  });
});
