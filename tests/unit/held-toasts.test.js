// No toast over a finish screen, in any mode (3 Dec 2026, HQ).
//
// The perfect, comeback and category-mastery toasts are gone. The two one-shots a
// finish can cross, a games-played milestone and a login-streak milestone (and
// the streak's shield and reset notes, which the daily finish's tick showed over
// its panel), are held in lib/heldToasts.js and shown on the next visit to Home.
// One counts as celebrated only once it has shown there.
//
// 13 Dec 2026 (motion batch D, item 30): a level-up outside the dailies is held
// the same way, instead of a full-screen overlay over the result at 1.6 s.
//
// These play it through: a finish holds, Home shows it once, then never again,
// and a reload in between loses nothing. The Home visit below is App.jsx's drain
// step by step (pinned against the source at the end).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  HELD_KEY, holdToast, holdLevelUp, readHeld, holdFinishCelebrations, nextHeld, heldToastFor, dropHeld, celebratedPatch,
} from '../../src/lib/heldToasts.js';
import en from '../../src/i18n/en.js';
import es from '../../src/i18n/es.js';

const APP = readFileSync(fileURLToPath(new URL('../../src/App.jsx', import.meta.url)), 'utf8');
const AUTH = readFileSync(fileURLToPath(new URL('../../src/useAuth.jsx', import.meta.url)), 'utf8');
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, dump: () => m }; };
const saved = (store) => JSON.parse(store.getItem('biq_stats') || '{}');

// A finish, as handleComplete runs it: the count with this game in it.
const finish = (store, loginStreak = 0) => {
  const stats = saved(store);
  const games = (stats.gamesPlayed || 0) + 1;
  store.setItem('biq_stats', JSON.stringify({ ...stats, gamesPlayed: games }));
  return holdFinishCelebrations({ games, loginStreak, stats }, store);
};
// A visit to Home, as App.jsx's drain runs it. Returns the toast's key, or null.
const homeVisit = (store) => {
  const stats = saved(store);
  const item = nextHeld(stats, store);
  if (!item) return null;
  const shown = heldToastFor(item);
  dropHeld(item.id, store);
  if (!shown) return null;
  store.setItem('biq_stats', JSON.stringify({ ...stats, ...celebratedPatch(item, stats) }));
  return shown.key;
};

describe('held toasts', () => {
  it('a games milestone: the finish holds it, Home shows it once, then never again', () => {
    const store = mem();
    store.setItem('biq_stats', JSON.stringify({ gamesPlayed: 9 }));
    expect(finish(store).map((x) => x.id)).toEqual(['games:10']);
    // Nothing counts as celebrated on the finish.
    expect(saved(store).lastGamesMilestone).toBeUndefined();
    expect(homeVisit(store)).toBe('ts.games10');
    expect(saved(store).lastGamesMilestone).toBe(10);
    expect(readHeld(store)).toEqual([]);
    expect(homeVisit(store)).toBe(null);
    // The next finish does not cross it again.
    expect(finish(store)).toEqual([]);
    expect(homeVisit(store)).toBe(null);
  });

  it('a streak milestone: the same, and its flag is set only on Home', () => {
    const store = mem();
    store.setItem('biq_stats', JSON.stringify({ gamesPlayed: 3 }));
    expect(finish(store, 7).map((x) => x.id)).toEqual(['streak:7']);
    expect(saved(store).streak7Celebrated).toBeUndefined();
    expect(homeVisit(store)).toBe('ts.streak7');
    expect(saved(store).streak7Celebrated).toBe(true);
    expect(homeVisit(store)).toBe(null);
    expect(finish(store, 7)).toEqual([]);
  });

  it('closing the app on the finish loses nothing: after a reload it is still held, and not yet celebrated', () => {
    const store = mem();
    store.setItem('biq_stats', JSON.stringify({ gamesPlayed: 49 }));
    finish(store, 3);
    // A reload is the same storage read again.
    const again = mem();
    for (const [k, v] of store.dump()) again.setItem(k, v);
    expect(readHeld(again).map((x) => x.id)).toEqual(['games:50', 'streak:3']);
    expect(saved(again)).not.toHaveProperty('lastGamesMilestone');
    expect(saved(again)).not.toHaveProperty('streak3Celebrated');
    // One per visit to Home, in the order they were held.
    expect(homeVisit(again)).toBe('ts.games50');
    expect(homeVisit(again)).toBe('ts.streak3');
    expect(homeVisit(again)).toBe(null);
  });

  it('the tick and the finish hold the same milestone once', () => {
    const store = mem();
    expect(holdToast({ id: 'streak:3', kind: 'streak', n: 3 }, store)).toBe(true);
    expect(holdFinishCelebrations({ games: 4, loginStreak: 3, stats: {} }, store)).toEqual([]);
    expect(readHeld(store)).toHaveLength(1);
  });

  it('one already celebrated elsewhere is dropped, not shown', () => {
    const store = mem();
    holdToast({ id: 'games:25', kind: 'games', n: 25 }, store);
    store.setItem('biq_stats', JSON.stringify({ lastGamesMilestone: 25 }));
    expect(homeVisit(store)).toBe(null);
    expect(store.getItem(HELD_KEY)).toBe(null);
  });

  it('the shield and reset notes are held too, with their numbers', () => {
    expect(heldToastFor({ kind: 'shield', n: 12 })).toEqual({ key: 'ts.shield', vars: { n: 12 }, big: true });
    expect(heldToastFor({ kind: 'reset', n: 1, best: 9 })).toEqual({ key: 'ts.reset', vars: { n: 1, best: 9 }, duration: 4200 });
    expect(celebratedPatch({ kind: 'shield', n: 12 })).toBe(null);
  });

  it('a level-up outside the dailies: held with the level\'s own name, quiet, and only the newest waits', () => {
    const store = mem();
    expect(holdLevelUp('Non-League', store)).toBe(true);
    expect(holdLevelUp('Non-League', store)).toBe(false);
    holdToast({ id: 'games:10', kind: 'games', n: 10 }, store);
    expect(holdLevelUp('Championship', store)).toBe(true);
    // The older level is gone; the milestone held in between keeps its place.
    expect(readHeld(store).map((x) => x.id)).toEqual(['games:10', 'level:Championship']);
    expect(heldToastFor({ kind: 'level', name: 'Championship' })).toEqual({ key: 'dd.promoted', vars: { name: 'Championship' } });
    expect(celebratedPatch({ kind: 'level', name: 'Championship' })).toBe(null);
    expect(homeVisit(store)).toBe('ts.games10');
    expect(homeVisit(store)).toBe('dd.promoted');
    expect(homeVisit(store)).toBe(null);
  });

  it('every key a held toast can show exists in English and Spanish', () => {
    const items = [
      { kind: 'games', n: 10 }, { kind: 'games', n: 50 }, { kind: 'games', n: 100 }, { kind: 'games', n: 75 },
      { kind: 'streak', n: 3 }, { kind: 'streak', n: 7 }, { kind: 'streak', n: 30 }, { kind: 'streak', n: 100 },
      { kind: 'shield', n: 4 }, { kind: 'reset', n: 1, best: 4 }, { kind: 'level', name: 'Non-League' },
    ];
    for (const it of items) {
      const { key } = heldToastFor(it);
      expect(en[key], key).toBeTruthy();
      expect(es[key], key).toBeTruthy();
    }
  });
});

describe('App.jsx lays no toast over a finish', () => {
  it('the perfect, comeback and mastery toasts are gone, with their words', () => {
    expect(APP).not.toMatch(/ts\.(perfect|comeback|mastery)/);
    expect(en['ts.perfect']).toBeUndefined();
    expect(en['ts.comeback']).toBeUndefined();
    expect(en['ts.mastery']).toBeUndefined();
  });

  it('nothing shows a milestone, shield or reset toast directly; the finish and the tick only hold', () => {
    expect(APP).not.toMatch(/showToast\(tl\("ts\.(games\d*|gamesN|streak\d+|shield|reset)"/);
    expect(APP).not.toMatch(/showToast\(msg\)/);
    expect(APP).toContain('if (holdFinishCelebrations({ games: newTotal, loginStreak, stats }).length) setHeldTick(n => n + 1);');
    expect(APP).toContain('holdToast({ id: `shield:${result.lastDay}`, kind: "shield", n: result.streak })');
    expect(APP).toContain('holdToast({ id: `reset:${result.lastDay}`, kind: "reset", n: result.streak, best })');
    // A flag is never set where a milestone is held.
    expect(APP).not.toMatch(/lastGamesMilestone: newTotal/);
    expect(APP).not.toMatch(/streak\d+Celebrated: true/);
    expect(APP).not.toContain('[flag]: true');
  });

  it('the Home drain shows the next one, then drops it, then marks it celebrated', () => {
    const at = APP.indexOf('const homeInFront = screen === "home" && tab === "home";');
    expect(at).toBeGreaterThan(0);
    const drain = APP.slice(at, APP.indexOf('}, [homeInFront, heldTick, ratingAskHeld, showToast]);', at));
    const order = ['if (!homeInFrontRef.current || ratingAskHeld()) return;', 'const item = nextHeld(saved);', 'const shown = heldToastFor(item);', 'dropHeld(item.id);', 'showToast(tl(shown.key', 'const patch = celebratedPatch(item, p);', 'safeSetItem("biq_stats", JSON.stringify(next));'];
    let last = -1;
    for (const step of order) {
      const i = drain.indexOf(step);
      expect(i, step).toBeGreaterThan(last);
      last = i;
    }
  });

  it('a level-up outside the dailies is held, never laid over the result; the toast says the level in words', () => {
    expect(APP).toContain('setTimeout(() => { if (holdLevelUp(newInfo.level.name)) setHeldTick(n => n + 1); }, 0);');
    expect(APP).not.toContain('levelUpOverlay');
    expect(APP).toContain('const vars = item.kind === "level" ? { ...shown.vars, name: levelName(shown.vars.name) } : shown.vars;');
    expect(en['lu.promoted']).toBeUndefined();
  });

  it('a reset, a deleted account and a sign-out clear the queue', () => {
    expect(APP).toContain('"biq_hotstreak_best", HELD_KEY]');
    expect(APP).toContain('try { localStorage.removeItem(HELD_KEY); } catch');
    expect(AUTH).toContain("'biq_held_toasts',");
    expect(HELD_KEY).toBe('biq_held_toasts');
  });
});
