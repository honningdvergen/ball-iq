// Which creator link brought an Android install (src/lib/installReferrer.js,
// 1.9.3, 9 Dec 2026): the referrer is parsed, reported once per install,
// asked again while Play's service is not up, and never touched on iOS or web.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseReferrer, reportInstallReferrer, REF_KEY, FIRST_TRY_KEY } from '../../src/lib/installReferrer.js';

const ROOT = join(__dirname, '..', '..');

function store(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
}
const CREATOR = { code: 'OK', referrer: 'utm_source=halverton&utm_medium=social', clickTs: 1765281600, installBeginTs: 1765281700 };
const ORGANIC = { code: 'OK', referrer: 'utm_source=google-play&utm_medium=organic', clickTs: 0, installBeginTs: 1765281700 };

describe('parseReferrer', () => {
  it('reads the creator tag', () => {
    expect(parseReferrer('utm_source=halverton&utm_medium=social')).toBe('halverton');
    expect(parseReferrer('utm_medium=social&utm_source=some-club-2')).toBe('some-club-2');
    expect(parseReferrer('utm_source%3Dhalverton%26utm_medium%3Dsocial')).toBe('halverton');
  });
  it('an organic install is nobody\'s', () => {
    expect(parseReferrer('utm_source=google-play&utm_medium=organic')).toBeNull();
  });
  it('garbage and empty are nothing', () => {
    expect(parseReferrer('')).toBeNull();
    expect(parseReferrer(null)).toBeNull();
    expect(parseReferrer(undefined)).toBeNull();
    expect(parseReferrer('%E0%A4%A')).toBeNull();
    expect(parseReferrer('utm_source=Halverton')).toBeNull();
    expect(parseReferrer('utm_source=<script>')).toBeNull();
    expect(parseReferrer('utm_source=' + 'a'.repeat(41))).toBeNull();
    expect(parseReferrer('utm_medium=social')).toBeNull();
    expect(parseReferrer('gclid=abc123')).toBeNull();
  });
});

describe('reportInstallReferrer', () => {
  it('reports a creator install once, then never again', async () => {
    const storage = store();
    const read = vi.fn(async () => CREATOR);
    const send = vi.fn(async () => true);
    expect(await reportInstallReferrer({ platform: 'android', read, send, storage, now: 1000 })).toBe('sent');
    expect(send).toHaveBeenCalledWith('halverton');
    expect(storage.getItem(REF_KEY)).toBe('done:sent');
    expect(await reportInstallReferrer({ platform: 'android', read, send, storage, now: 2000 })).toBe('already');
    expect(read).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('an organic install settles without sending', async () => {
    const storage = store();
    const send = vi.fn(async () => true);
    expect(await reportInstallReferrer({ platform: 'android', read: async () => ORGANIC, send, storage })).toBe('organic');
    expect(send).not.toHaveBeenCalled();
    expect(storage.getItem(REF_KEY)).toBe('done:organic');
  });

  it('asks again on a later launch while the service is unavailable, or the send failed', async () => {
    const storage = store();
    const send = vi.fn(async () => true);
    expect(await reportInstallReferrer({ platform: 'android', read: async () => ({ code: 'SERVICE_UNAVAILABLE' }), send, storage, now: 1000 })).toBe('retry');
    expect(storage.getItem(REF_KEY)).toBeNull();
    expect(await reportInstallReferrer({ platform: 'android', read: async () => { throw new Error('bridge'); }, send, storage, now: 2000 })).toBe('retry');
    expect(await reportInstallReferrer({ platform: 'android', read: async () => CREATOR, send: async () => false, storage, now: 3000 })).toBe('retry');
    expect(storage.getItem(REF_KEY)).toBeNull();
    expect(await reportInstallReferrer({ platform: 'android', read: async () => CREATOR, send, storage, now: 4000 })).toBe('sent');
    // The first attempt's time is kept, not moved by later ones.
    expect(storage.getItem(FIRST_TRY_KEY)).toBe('1000');
  });

  it('a phone that cannot answer at all settles', async () => {
    const storage = store();
    expect(await reportInstallReferrer({ platform: 'android', read: async () => ({ code: 'FEATURE_NOT_SUPPORTED' }), send: async () => true, storage })).toBe('feature_not_supported');
    expect(storage.getItem(REF_KEY)).toBe('done:feature_not_supported');
  });

  it('gives up 90 days after the first try', async () => {
    const day = 86400000;
    const storage = store({ [FIRST_TRY_KEY]: '1000' });
    const read = vi.fn(async () => CREATOR);
    expect(await reportInstallReferrer({ platform: 'android', read, send: async () => true, storage, now: 1000 + 91 * day })).toBe('gave-up');
    expect(read).not.toHaveBeenCalled();
    expect(storage.getItem(REF_KEY)).toBe('done:gave-up');
  });

  it('does nothing on iOS or the web', async () => {
    for (const platform of ['ios', 'web']) {
      const storage = store();
      const read = vi.fn(async () => CREATOR);
      expect(await reportInstallReferrer({ platform, read, send: async () => true, storage })).toBe('not-android');
      expect(read).not.toHaveBeenCalled();
      expect(storage.m.size).toBe(0);
    }
  });

  it('the row is anonymous and carries only the tag and the platform', () => {
    const src = readFileSync(join(ROOT, 'src/lib/installReferrer.js'), 'utf8');
    expect(src).toMatch(/p_meta: \{ src, platform: 'android' \}/);
    expect(src).toMatch(/p_visitor: null/);
    expect(src).toMatch(/p_anon: true/);
    expect(src).toMatch(/if \(isSyntheticTraffic\(\)\) return/);
  });

  it('App.jsx loads it lazily, on Android only', () => {
    const app = readFileSync(join(ROOT, 'src/App.jsx'), 'utf8');
    expect(app).not.toMatch(/^import .*installReferrer/m);
    expect(app).toMatch(/Capacitor\.getPlatform\?\.\(\) !== "android"\) return undefined;[\s\S]{0,200}import\("\.\/lib\/installReferrer\.js"\)/);
  });

  it('the Android plugin is registered and its library is a dependency', () => {
    const main = readFileSync(join(ROOT, 'android/app/src/main/java/app/balliq/MainActivity.java'), 'utf8');
    expect(main.indexOf('registerPlugin(InstallReferrerPlugin.class)')).toBeGreaterThan(-1);
    expect(main.indexOf('registerPlugin(InstallReferrerPlugin.class)')).toBeLessThan(main.indexOf('super.onCreate(savedInstanceState)'));
    const gradle = readFileSync(join(ROOT, 'android/app/build.gradle'), 'utf8');
    expect(gradle).toContain('implementation "com.android.installreferrer:installreferrer:2.2"');
    const plugin = readFileSync(join(ROOT, 'android/app/src/main/java/app/balliq/InstallReferrerPlugin.java'), 'utf8');
    expect(plugin).toContain('@CapacitorPlugin(name = "InstallReferrer")');
    expect(plugin).not.toContain('call.reject');
  });
});
