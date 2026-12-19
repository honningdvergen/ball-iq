// QA builds (VITE_QA_BUILD=1, 19 Dec 2026) count as a test device from the
// first launch, so a simulator walkthrough never reaches production numbers.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

beforeEach(() => {
  const m = new Map();
  vi.stubGlobal('localStorage', { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

describe('QA build flag', () => {
  it('a normal build is not a QA build and is not a test device until marked', async () => {
    const m = await import('../../src/lib/testDevice.js');
    expect(m.isQaBuild()).toBe(false);
    expect(m.QA_BUILD_MARKER).toBe('');
    expect(m.isTestDevice()).toBe(false);
  });
  it('a QA build is a test device with no link, and carries the never-submit marker', async () => {
    vi.stubEnv('VITE_QA_BUILD', '1');
    const m = await import('../../src/lib/testDevice.js');
    expect(m.isQaBuild()).toBe(true);
    expect(m.isTestDevice()).toBe(true);
    expect(m.QA_BUILD_MARKER).toBe('BIQ_QA_BUILD_NEVER_SUBMIT');
  });
  it('the funnel treats a QA build as synthetic traffic', async () => {
    vi.stubEnv('VITE_QA_BUILD', '1');
    const f = await import('../../src/lib/funnel.js');
    expect(f.isSyntheticTraffic()).toBe(true);
  });
});
