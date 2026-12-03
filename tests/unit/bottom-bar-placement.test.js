import { describe, it, expect } from 'vitest';
import { barPlacement, BELOW_MIN } from '../../src/lib/bottomBar.js';

// Footle's toast spot (design session, 3 Dec 2026): centred under the keyboard when the space
// there holds 44 + 8 + 8, otherwise 10 above the keyboard.
describe('bottom bar placement', () => {
  it('the threshold is 44 + 8 + 8', () => expect(BELOW_MIN).toBe(60));
  it('320x568: 63 under ENTER, so below, centred', () => {
    expect(barPlacement(568, 299, 505, 0)).toEqual({ below: true, mid: 32 });
  });
  it('393x852 with a 34 home indicator: below, centred above the indicator', () => {
    const at = barPlacement(852, 452, 690, 34);
    expect(at.below).toBe(true);
    expect(at.mid).toBe(34 + 64);
  });
  it('too little room: above the bar, with its height from the window bottom', () => {
    expect(barPlacement(568, 320, 510, 0)).toEqual({ below: false, barH: 248 });
  });
  it('exactly 60 counts as room', () => {
    expect(barPlacement(600, 300, 540, 0).below).toBe(true);
    expect(barPlacement(600, 300, 541, 0).below).toBe(false);
  });
});
