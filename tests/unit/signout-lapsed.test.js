import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';

/**
 * SIGN-OUT WHILE THE SESSION HAS LAPSED (9 Dec 2026, the 1.9.3 bug hunt).
 * With the access token expired and the refresh failing, supabase-js's
 * signOut() answers with an error and removes nothing. The player stayed
 * "Signed in as…" and was signed in again the moment the network came back.
 * forgetStoredSession() removes the stored session on this phone either way.
 */

const prefStore = new Map();
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(async ({ key }) => ({ value: prefStore.has(key) ? prefStore.get(key) : null })),
    set: vi.fn(async ({ key, value }) => { prefStore.set(key, value); }),
    remove: vi.fn(async ({ key }) => { prefStore.delete(key); }),
  },
}));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
const auth = { _removeSession: vi.fn(async () => {}) };
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth }) }));

const localStore = new Map();
globalThis.localStorage = {
  getItem: (k) => (localStore.has(k) ? localStore.get(k) : null),
  setItem: (k, v) => localStore.set(k, String(v)),
  removeItem: (k) => localStore.delete(k),
};

const KEY = 'sb-blcisypmngimqkwxrrdm-auth-token';
const { forgetStoredSession, readStoredSession } = await import('../../src/supabase.js');
const SESSION = JSON.stringify({ access_token: 'x', refresh_token: 'y', user: { id: 'u-1' } });

beforeEach(() => { prefStore.clear(); localStore.clear(); auth._removeSession.mockClear(); });

describe('a sign-out the server could not take still signs the phone out', () => {
  it("uses the library's own clean-up and removes the stored session", async () => {
    prefStore.set(KEY, SESSION);
    expect(await readStoredSession()).not.toBeNull();
    await forgetStoredSession();
    expect(auth._removeSession).toHaveBeenCalledTimes(1);
    expect(prefStore.has(KEY)).toBe(false);
    expect(await readStoredSession()).toBeNull();
  });

  it('still removes the key when the private clean-up is missing or throws', async () => {
    prefStore.set(KEY, SESSION);
    localStore.set(KEY, SESSION);
    auth._removeSession.mockImplementationOnce(async () => { throw new Error('gone'); });
    await forgetStoredSession();
    expect(prefStore.has(KEY)).toBe(false);
    expect(localStore.has(KEY)).toBe(false);
  });

  it('useAuth calls it only when signOut() answered with an error', () => {
    const src = readFileSync(new URL('../../src/useAuth.jsx', import.meta.url), 'utf8');
    expect(src).toMatch(/\(\{ error: signOutError \} = await supabase\.auth\.signOut\(\)\)/);
    expect(src).toMatch(/if \(signOutError\) \{[\s\S]{0,200}await forgetStoredSession\(\)/);
    // And the screen is told directly, not only through the library's SIGNED_OUT.
    expect(src).toMatch(/await forgetStoredSession\(\)[\s\S]{0,400}setUser\(null\)\n    \}/);
    // The guard stays on until the session is gone (anon reads were refused otherwise).
    expect(src.indexOf("setShownUser(null)\n    guestFlag.clear()")).toBeGreaterThan(src.indexOf("await forgetStoredSession()"));
  });
});
