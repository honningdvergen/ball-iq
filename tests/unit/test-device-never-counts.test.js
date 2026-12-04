// 4 Dec 2026: a phone or simulator a test suite drives is not a player.
//
// Every "robots must not vote" gate answered "real" for every native run:
// inside the Capacitor WebView navigator.webdriver is never set and the origin
// is localhost by design. The Maestro suite (tests/maestro) plays every daily
// to its finish on both simulators for each store build, so without a mark it
// would write Daily results, Ballpark crowd guesses and funnel events into the
// production database. The suite opens app.balliq://test-device first; this
// pins that the link marks the device and that every gate honours the mark,
// native included.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const store = new Map();
vi.stubGlobal('localStorage', {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
});

const { isTestDevice, markIfTestLink } = await import('../../src/lib/testDevice.js');

describe('the test-device link', () => {
  beforeEach(() => store.clear());

  it('marks the device', () => {
    expect(isTestDevice()).toBe(false);
    expect(markIfTestLink('app.balliq://test-device')).toBe(true);
    expect(isTestDevice()).toBe(true);
  });

  it('is the only link that does', () => {
    for (const url of [
      'app.balliq://auth/callback?code=x',
      'https://balliq.app/test-device',
      'https://balliq.app/join/ABC234',
      'app.balliq://test-device-not',
      'app.balliq://test-device?x=1',
      '',
      null,
    ]) expect(markIfTestLink(url)).toBe(false);
    expect(isTestDevice()).toBe(false);
  });
});

const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

describe('every gate asks before it decides a native run is real', () => {
  it('funnel events', () => {
    const s = src('lib/funnel.js');
    expect(s).toMatch(/export function isSyntheticTraffic\(\) \{\s*try \{\s*if \(isTestDevice\(\)\) return true;\s*if \(IS_NATIVE\) return false;/);
  });
  for (const file of ['lib/dailyResults.js', 'lib/challengeReplies.js']) {
    it(file, () => {
      expect(src(file)).toMatch(/function synthetic\(\) \{\s*try \{\s*\/\/[^\n]*\n\s*if \(isTestDevice\(\)\) return true;/);
    });
  }
  it('the link is listened for at boot, and Sentry keeps test reports apart', () => {
    const s = src('main.jsx');
    expect(s).toMatch(/^watchTestDeviceLink\(\)$/m);
    expect(s).toContain("if (isTestDevice()) event.environment = 'test-device'");
  });
  it('testDevice.js imports nothing (it also runs in the static web islands)', () => {
    expect(src('lib/testDevice.js')).not.toMatch(/^import /m);
  });
});
