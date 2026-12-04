import { describe, it, expect } from 'vitest';
import { createToastQueue, CUT_SHORT_MS } from '../../src/lib/toastQueue.js';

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

  it('a streak toast cuts a plain toast short to about 1.2 s, then shows', () => {
    const r = rig();
    r.q.push('plain', 'Saved', 2800);
    r.advance(300);
    r.q.push('streak', 4, 3000);
    expect(r.shown.streak).toBe(null);
    r.advance(CUT_SHORT_MS - 300 - 1);
    expect(r.shown.plain).toBe('Saved');
    r.advance(1);
    expect(r.shown.plain).toBe(null);
    expect(r.shown.streak).toBe(4);
  });

  it('a plain toast already past 1.2 s gives way at once', () => {
    const r = rig();
    r.q.push('plain', 'Saved', 4200);
    r.advance(2000);
    r.q.push('streak', 4, 3000);
    r.advance(0);
    expect(r.shown.plain).toBe(null);
    expect(r.shown.streak).toBe(4);
  });

  it('a plain toast shorter than the cut keeps its own end', () => {
    const r = rig();
    r.q.push('plain', 'x', 1000);
    r.q.push('streak', 2, 3000);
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

  it('a plain toast replacing a plain toast keeps the cut for the waiting streak toast (round 13)', () => {
    const r = rig();
    r.q.push('plain', 'Saved', 2800);
    r.advance(300);
    r.q.push('streak', 4, 3000);
    r.advance(500);
    r.q.push('plain', 'Copied', 2800);
    expect(r.shown.plain).toBe('Copied');
    r.advance(CUT_SHORT_MS - 1);
    expect(r.shown.plain).toBe('Copied');
    expect(r.shown.streak).toBe(null);
    r.advance(1);
    expect(r.shown.plain).toBe(null);
    expect(r.shown.streak).toBe(4);
    expect(r.both()).toBe(false);
  });

  it('with no streak waiting, a plain toast replacing a plain toast still gets its full time', () => {
    const r = rig();
    r.q.push('plain', 'Saved', 2800);
    r.advance(500);
    r.q.push('plain', 'Copied', 2800);
    r.advance(2799);
    expect(r.shown.plain).toBe('Copied');
    r.advance(1);
    expect(r.shown.plain).toBe(null);
  });
});

