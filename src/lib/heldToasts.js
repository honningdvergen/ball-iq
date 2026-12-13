// No toast over a finish screen (3 Dec 2026, HQ). The one-shot moments a
// finish can cross (a games-played milestone, a login-streak milestone, and the
// streak's shield and reset notes, which the daily finish's tick used to show
// over its panel) are HELD here and shown one per visit on Home. A level-up
// outside the dailies joined them on 13 Dec 2026 (motion batch D): it used to
// lay a full-screen overlay over the result 1.6 s after it appeared.
//
// A milestone counts as celebrated only once it has actually shown on Home
// (App.jsx sets lastGamesMilestone / streakNCelebrated then), so closing the app
// on the finish loses nothing. The queue keeps ids and numbers, never words: the
// language can change before Home. Its own key, because saveStats and the
// account hydrate rewrite biq_stats.

export const HELD_KEY = 'biq_held_toasts';
const STREAK_DAYS = [3, 7, 30, 100];

const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };

export function readHeld(store = ls()) {
  try {
    const v = JSON.parse(store?.getItem(HELD_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string') : [];
  } catch { return []; }
}

function write(list, store) {
  try { if (list.length) store?.setItem(HELD_KEY, JSON.stringify(list)); else store?.removeItem(HELD_KEY); } catch { /* full storage: shown next time it fits */ }
}

// True when the item is new to the queue.
export function holdToast(item, store = ls()) {
  const list = readHeld(store);
  if (list.some((x) => x.id === item.id)) return false;
  write([...list, item], store);
  return true;
}

export function dropHeld(id, store = ls()) {
  write(readHeld(store).filter((x) => x.id !== id), store);
}

// A level reached outside the dailies (the dailies say it on their own panel).
// Only the newest level waits: one reached later replaces one not yet shown.
// The level's own name is kept (LEVELS, lib/scoring.js), never its words.
export function holdLevelUp(name, store = ls()) {
  if (!name) return false;
  const id = `level:${name}`;
  const list = readHeld(store);
  if (list.some((x) => x.id === id)) return false;
  write(list.filter((x) => x.kind !== 'level'), store);
  return holdToast({ id, kind: 'level', name }, store);
}

export const gamesMilestone = (n) => n === 10 || n === 50 || n === 100 || (n > 10 && n % 25 === 0);

// What a finish holds. `games` is the count with this game in it; `stats` are the
// saved stats before it. Returns the items it held.
export function holdFinishCelebrations({ games, loginStreak, stats = {} }, store = ls()) {
  const held = [];
  if (games > (stats.lastGamesMilestone || 0) && gamesMilestone(games)) {
    const item = { id: `games:${games}`, kind: 'games', n: games };
    if (holdToast(item, store)) held.push(item);
  }
  if (STREAK_DAYS.includes(loginStreak) && !stats[`streak${loginStreak}Celebrated`]) {
    const item = { id: `streak:${loginStreak}`, kind: 'streak', n: loginStreak };
    if (holdToast(item, store)) held.push(item);
  }
  return held;
}

// The next one to show on Home. One already celebrated (another device, a
// restored account) is dropped on the way.
export function nextHeld(stats = {}, store = ls()) {
  for (const item of readHeld(store)) {
    const stale = (item.kind === 'games' && (stats.lastGamesMilestone || 0) >= item.n)
      || (item.kind === 'streak' && stats[`streak${item.n}Celebrated`]);
    if (!stale) return item;
    dropHeld(item.id, store);
  }
  return null;
}

// The words and the moment for an item: { key, vars, duration?, big }.
// `big` is the heavy haptic and the streak sound; `confetti` the 7/30/100 burst.
export function heldToastFor(item) {
  const n = item.n;
  if (item.kind === 'games') {
    return { key: n === 10 ? 'ts.games10' : n === 50 ? 'ts.games50' : n === 100 ? 'ts.games100' : 'ts.gamesN', vars: { n } };
  }
  if (item.kind === 'streak') {
    return { key: { 3: 'ts.streak3', 7: 'ts.streak7', 30: 'ts.streak30' }[n] || 'ts.streak100', vars: { n }, big: true, confetti: n !== 3 };
  }
  if (item.kind === 'shield') return { key: 'ts.shield', vars: { n }, big: true };
  if (item.kind === 'reset') return { key: 'ts.reset', vars: { n, best: item.best }, duration: 4200 };
  // Quiet, as on a daily's panel: no haptic, no sound, no confetti. `name` is the
  // level's own name; App puts it into words (levelName) as the toast shows.
  if (item.kind === 'level') return { key: 'dd.promoted', vars: { name: item.name } };
  return null;
}

// What to save once an item has shown: the flag that stops it ever showing again.
export function celebratedPatch(item, stats = {}) {
  if (item.kind === 'games') return { lastGamesMilestone: Math.max(stats.lastGamesMilestone || 0, item.n) };
  if (item.kind === 'streak') return { [`streak${item.n}Celebrated`]: true };
  return null;
}
