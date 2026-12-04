// lib/reviewNext.js: the score-only Daily 7 review's green pill (round 11, 4 Dec 2026).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { reviewNextStep } from '../../src/lib/reviewNext.js';

const tap = () => {};
const item = (key, short, extra = {}) => ({ key, short, name: `Today's ${short}`, onTap: tap, ...extra });
const FIVE = ['footle', 'daily7', 'trail', 'top10', 'mystery'];

describe('reviewNextStep', () => {
  it('offers the first of today\'s dailies not yet finished, in Home\'s order', () => {
    const step = reviewNextStep([item('footle', 'Footle'), item('trail', 'Transfer Trail')], FIVE);
    expect(step).toEqual({ kind: 'play', key: 'footle', game: 'Footle', open: false, onTap: tap });
  });

  it('skips what is not one of today\'s dailies (Ballpark in a preview build)', () => {
    expect(reviewNextStep([item('ballpark', 'Ballpark')], FIVE)).toEqual({ kind: 'week' });
    expect(reviewNextStep([item('ballpark', 'Ballpark'), item('mystery', 'Mystery Player')], FIVE).key).toBe('mystery');
  });

  it('follows today\'s list: a day without Top 10 never offers it', () => {
    expect(reviewNextStep([item('top10', 'Top 10'), item('mystery', 'Mystery Player')], ['footle', 'daily7', 'mystery']).key).toBe('mystery');
  });

  it('a started game says so (the button reads Continue)', () => {
    expect(reviewNextStep([item('footle', 'Footle', { open: true })], FIVE).open).toBe(true);
  });

  it('when every daily is done, the week', () => {
    expect(reviewNextStep([], FIVE)).toEqual({ kind: 'week' });
  });

  it('nothing to go on (no list, no keys, an entry with no tap) reads as the week, never a dead button', () => {
    expect(reviewNextStep(undefined, FIVE)).toEqual({ kind: 'week' });
    expect(reviewNextStep([item('footle', 'Footle')], undefined)).toEqual({ kind: 'week' });
    expect(reviewNextStep([{ key: 'footle', short: 'Footle' }], FIVE)).toEqual({ kind: 'week' });
  });

  // 4 Dec 2026 review: a half-played Footle came into nextUp without `short`, so the pill read
  // "Continue today's footle" (the key, lower case). Every entry App.jsx pushes must carry its name.
  it('the half-played Footle entry App.jsx builds carries its printed name', () => {
    const app = readFileSync(fileURLToPath(new URL('../../src/App.jsx', import.meta.url)), 'utf8');
    const line = app.split('\n').find((l) => l.includes('ws.kind === "in-progress" ? { key: "footle"'));
    expect(line, 'the in-progress Footle entry').toBeTruthy();
    expect(line).toContain('short: "Footle"');
    expect(reviewNextStep([{ key: 'footle', short: 'Footle', open: true, onTap: tap }], FIVE).game).toBe('Footle');
  });
});
