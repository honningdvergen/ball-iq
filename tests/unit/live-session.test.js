import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  tokenLive, noteSession, setShownUser, shouldHoldBack, guardFetch,
  NoLiveSessionError, isHeldBack, takeSignOut, _resetLiveSession, _heldBackCount,
  RefreshRateLimitedError, ANON_RPC, isLapsed, setRefreshKick, kickRefresh,
} from '../../src/lib/liveSession.js';
import { readFileSync } from 'node:fs';
import { isNetworkError } from '../../src/lib/serverErrors.js';
import { normalizeSupabaseError } from '../../src/lib/sentryNormalize.js';

/**
 * THE LAPSED SIGNED-IN SESSION (9 Dec 2026; Sentry BALL-IQ-3V, 3W, 3X).
 * With the access token expired and the refresh failing, supabase-js sent
 * every request with the anon key while the screen showed the player signed
 * in, and every read came back 42501. These pin the three pieces of the fix:
 * the token-is-live flag, the guard that holds such a request back, and the
 * "token is back" signal that reloads what was skipped.
 */

const KEY = 'anon-key-for-tests';
const REST = 'https://example.supabase.co/rest/v1/profiles?select=*';
const UID = 'u-1';
const session = (expSec, id = UID) => ({ access_token: 'jwt', expires_at: expSec, user: { id } });

beforeEach(() => _resetLiveSession());

describe('tokenLive: the synchronous flag', () => {
  it('is false before any session', () => {
    expect(tokenLive()).toBe(false);
  });
  it('is true for a session that expires later, false once the clock passes it', () => {
    const now = 1_800_000_000_000;
    noteSession('SIGNED_IN', session(now / 1000 + 3600), now);
    expect(tokenLive(now)).toBe(true);
    // No auth event fires when a token quietly expires: the flag must read the clock.
    expect(tokenLive(now + 3600 * 1000)).toBe(false);
    expect(tokenLive(now + 3595 * 1000)).toBe(false); // inside the 10 s margin
  });
  it('drops on SIGNED_OUT and on an event with no session', () => {
    const now = Date.now();
    noteSession('TOKEN_REFRESHED', session(now / 1000 + 3600), now);
    noteSession('INITIAL_SESSION', null, now);
    expect(tokenLive(now)).toBe(false);
    noteSession('TOKEN_REFRESHED', session(now / 1000 + 3600), now);
    noteSession('SIGNED_OUT', null, now);
    expect(tokenLive(now)).toBe(false);
  });
});

describe('shouldHoldBack', () => {
  const base = { url: REST, key: KEY, shownUserId: UID };
  it('holds back a data request that would leave with the anon key while a player is shown', () => {
    expect(shouldHoldBack({ ...base, authorization: `Bearer ${KEY}` })).toBe(true);
    expect(shouldHoldBack({ ...base, authorization: null })).toBe(true);
    expect(shouldHoldBack({ ...base, url: 'https://example.supabase.co/rest/v1/rpc/get_my_leagues' , authorization: `Bearer ${KEY}` })).toBe(true);
    expect(shouldHoldBack({ ...base, url: 'https://example.supabase.co/functions/v1/send-push', authorization: null })).toBe(true);
    expect(shouldHoldBack({ ...base, url: 'https://example.supabase.co/storage/v1/object/avatars/x.png', authorization: `Bearer ${KEY}` })).toBe(true);
  });
  it('lets the user token through', () => {
    expect(shouldHoldBack({ ...base, authorization: 'Bearer user-jwt' })).toBe(false);
  });
  it('never touches a guest: anon is what a guest sends on purpose', () => {
    expect(shouldHoldBack({ ...base, shownUserId: null, authorization: `Bearer ${KEY}` })).toBe(false);
  });
  it('never touches auth: the refresh itself goes out with the anon key', () => {
    expect(shouldHoldBack({ ...base, url: 'https://example.supabase.co/auth/v1/token?grant_type=refresh_token', authorization: `Bearer ${KEY}` })).toBe(false);
  });
  it('ignores anything that is not a URL', () => {
    expect(shouldHoldBack({ ...base, url: 'not a url', authorization: null })).toBe(false);
  });
});

describe('guardFetch', () => {
  it('passes a user request through untouched', async () => {
    setShownUser(UID);
    const calls = [];
    const f = guardFetch(KEY, async (i, init) => { calls.push([i, init]); return 'ok'; });
    const headers = new Headers({ Authorization: 'Bearer user-jwt' });
    await expect(f(REST, { headers })).resolves.toBe('ok');
    expect(calls).toHaveLength(1);
  });
  it('rejects a lapsed request like an offline fetch, without sending it', async () => {
    setShownUser(UID);
    let sent = 0;
    const f = guardFetch(KEY, async () => { sent++; return 'sent'; });
    const err = await f(REST, { headers: new Headers({ Authorization: `Bearer ${KEY}`, apikey: KEY }) }).catch((e) => e);
    expect(sent).toBe(0);
    expect(err).toBeInstanceOf(NoLiveSessionError);
    expect(err).toBeInstanceOf(TypeError);
    expect(isHeldBack(err)).toBe(true);
    expect(_heldBackCount()).toBe(1);
  });
  it('reads plain-object and array headers too', async () => {
    setShownUser(UID);
    const f = guardFetch(KEY, async () => 'sent');
    await expect(f(REST, { headers: { authorization: `Bearer ${KEY}` } })).rejects.toBeInstanceOf(NoLiveSessionError);
    await expect(f(REST, { headers: [['Authorization', 'Bearer user-jwt']] })).resolves.toBe('sent');
  });
  it('lets a guest through', async () => {
    const f = guardFetch(KEY, async () => 'sent');
    await expect(f(REST, { headers: new Headers({ Authorization: `Bearer ${KEY}` }) })).resolves.toBe('sent');
  });
});

describe('the held-back error rides the existing offline paths', () => {
  // What postgrest-js turns a thrown fetch into.
  const asSupabase = (e) => ({ message: `${e.name}: ${e.message}`, details: '', hint: '', code: '', status: 0 });
  it('serverErrors reads it as a network failure', () => {
    expect(isNetworkError(asSupabase(new NoLiveSessionError('/rest/v1/profiles')))).toBe(true);
  });
  it('Sentry drops it as a network failure (no beforeSend change needed)', () => {
    const oe = asSupabase(new NoLiveSessionError('/rest/v1/profiles'));
    delete oe.status;
    expect(normalizeSupabaseError({ exception: { values: [{}] } }, { originalException: oe })).toBeNull();
  });
  it('a real 42501 is still reported', () => {
    const oe = { message: 'permission denied for table profiles', code: '42501', details: null, hint: null };
    expect(normalizeSupabaseError({ exception: { values: [{}] }, tags: {} }, { originalException: oe })).not.toBeNull();
  });
  it('isHeldBack recognises the postgrest-shaped error and nothing else', () => {
    expect(isHeldBack(asSupabase(new NoLiveSessionError('/x')))).toBe(true);
    expect(isHeldBack({ message: 'TypeError: Failed to fetch' })).toBe(false);
    expect(isHeldBack(null)).toBe(false);
  });
});

describe('noteSession: the token is back', () => {
  it('announces the player once, after something was held back', async () => {
    const now = Date.now();
    setShownUser(UID);
    const f = guardFetch(KEY, async () => 'sent');
    await f(REST, { headers: { Authorization: `Bearer ${KEY}` } }).catch(() => {});
    await f(REST, { headers: { Authorization: `Bearer ${KEY}` } }).catch(() => {});
    expect(noteSession('TOKEN_REFRESHED', session(now / 1000 + 3600), now)).toEqual({ userId: UID, heldBack: 2 });
    // Once: the next refresh has nothing to reload.
    expect(noteSession('TOKEN_REFRESHED', session(now / 1000 + 7200), now)).toBeNull();
  });
  it('says nothing when nothing was held back', () => {
    const now = Date.now();
    expect(noteSession('TOKEN_REFRESHED', session(now / 1000 + 3600), now)).toBeNull();
  });
  it('says nothing for an event without a live token, and keeps the count for the real one', async () => {
    const now = Date.now();
    setShownUser(UID);
    await guardFetch(KEY, async () => 'sent')(REST, {}).catch(() => {});
    expect(noteSession('INITIAL_SESSION', null, now)).toBeNull();
    // A session read from the disk that the clock says has run out is not "back" (any event but the two fresh ones).
    expect(noteSession('INITIAL_SESSION', session(now / 1000 - 10), now)).toBeNull();
    expect(noteSession('TOKEN_REFRESHED', session(now / 1000 + 3600), now)).toEqual({ userId: UID, heldBack: 1 });
  });
  it('forgets held-back requests on sign-out', async () => {
    const now = Date.now();
    setShownUser(UID);
    await guardFetch(KEY, async () => 'sent')(REST, {}).catch(() => {});
    noteSession('SIGNED_OUT', null, now);
    expect(noteSession('SIGNED_IN', session(now / 1000 + 3600, 'u-2'), now)).toBeNull();
  });
});

describe('takeSignOut: a refused session at start-up is not a silent guest', () => {
  it('remembers a SIGNED_OUT until useAuth takes it, once', () => {
    expect(takeSignOut()).toBe(false);
    noteSession('SIGNED_OUT', null);
    expect(takeSignOut()).toBe(true);
    expect(takeSignOut()).toBe(false);
  });
  it('a guest boot (no session, no sign-out) leaves nothing to take', () => {
    noteSession('INITIAL_SESSION', null);
    expect(takeSignOut()).toBe(false);
  });
});

describe('reads for a player who just signed out (9 Dec 2026)', () => {
  it('are held back with the anon key; a guest read is not', async () => {
    const m = await import('../../src/lib/liveSession.js');
    m._resetLiveSession();
    const KEY = 'anon-key';
    const base = 'https://blcisypmngimqkwxrrdm.supabase.co/rest/v1/';
    m.setShownUser('u-gone');
    m.setShownUser(null);
    let sent = 0;
    const f = m.guardFetch(KEY, async () => { sent++; return new Response('[]'); });
    const anon = { headers: { Authorization: `Bearer ${KEY}` } };
    await expect(f(base + 'profiles?select=*&id=eq.u-gone', anon)).rejects.toThrow(/held back/);
    await f(base + 'top10_results?select=*&day=eq.59', anon);
    expect(sent).toBe(1);
    m.setShownUser('u-next');
    m.setShownUser(null);
    await f(base + 'profiles?select=*&id=eq.u-gone', anon);
    expect(sent).toBe(2);
    m._resetLiveSession();
  });
});

// ── Added by the independent bug hunt of this fix (9 Dec 2026). Each was run
// against the real auth-js first (bug-hunt-1.9.3-scripts in the notes folder).
const TOKEN = 'https://example.supabase.co/auth/v1/token?grant_type=refresh_token';
const res = (status, headers = {}) => ({ status, ok: status < 400, headers: { get: (k) => headers[k.toLowerCase()] ?? null } });
const hold = () => guardFetch(KEY, async () => 'sent')(REST, {}).catch(() => {});

describe('noteSession: a token just handed over is live whatever the clock says', () => {
  it('a phone whose clock runs fast still hears "the token is back"', async () => {
    const now = Date.now();
    setShownUser(UID);
    await hold();
    // The server's hour, read on a clock two hours ahead: "expired" by the clock, fresh in fact.
    expect(noteSession('TOKEN_REFRESHED', session(now / 1000 - 3600), now)).toEqual({ userId: UID, heldBack: 1 });
    await hold();
    expect(noteSession('SIGNED_IN', session(now / 1000 - 3600), now)).toEqual({ userId: UID, heldBack: 1 });
  });
});

describe('a 429 on the token refresh is not a refusal', () => {
  it('reads as a fetch that did not reach the server, so auth-js keeps the session', async () => {
    const base = vi.fn(async () => res(429));
    const err = await guardFetch(KEY, base)(TOKEN, { method: 'POST' }).catch((e) => e);
    expect(err).toBeInstanceOf(RefreshRateLimitedError);
    expect(err).toBeInstanceOf(TypeError);
    expect(isNetworkError(err)).toBe(true);
  });
  it('sends no refresh while the limit is on, and sends again after it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-09T18:00:00Z'));
      const base = vi.fn(async () => res(429, { 'retry-after': '30' }));
      const f = guardFetch(KEY, base);
      await f(TOKEN, {}).catch(() => {});
      await f(TOKEN, {}).catch(() => {});
      vi.setSystemTime(new Date('2026-12-09T18:00:29Z'));
      expect(await f(TOKEN, {}).catch((e) => e)).toBeInstanceOf(RefreshRateLimitedError);
      expect(base).toHaveBeenCalledTimes(1);
      vi.setSystemTime(new Date('2026-12-09T18:00:31Z'));
      base.mockImplementation(async () => res(200));
      expect((await f(TOKEN, {})).status).toBe(200);
      expect(base).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); }
  });
  it('waits a minute when the server names no wait, never under 5 s, never over 5 min', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      for (const [header, stillOnAfter, offAfter] of [[undefined, 59, 61], ['1', 4, 6], ['9999', 299, 301]]) {
        _resetLiveSession();
        vi.setSystemTime(new Date('2026-12-09T18:00:00Z'));
        const base = vi.fn(async () => res(429, header ? { 'retry-after': header } : {}));
        const f = guardFetch(KEY, base);
        await f(TOKEN, {}).catch(() => {});
        vi.setSystemTime(new Date(Date.parse('2026-12-09T18:00:00Z') + stillOnAfter * 1000));
        await f(TOKEN, {}).catch(() => {});
        expect(base, `still on at ${stillOnAfter}s`).toHaveBeenCalledTimes(1);
        vi.setSystemTime(new Date(Date.parse('2026-12-09T18:00:00Z') + offAfter * 1000));
        await f(TOKEN, {}).catch(() => {});
        expect(base, `off at ${offAfter}s`).toHaveBeenCalledTimes(2);
      }
    } finally { vi.useRealTimers(); }
  });
  it('only the refresh: a 429 on a sign-in or on data reaches its caller as it is', async () => {
    const base = vi.fn(async () => res(429));
    const f = guardFetch(KEY, base);
    expect((await f('https://example.supabase.co/auth/v1/token?grant_type=password', {})).status).toBe(429);
    expect((await f(REST, { headers: { Authorization: 'Bearer user-jwt' } })).status).toBe(429);
    // ...and neither starts a wait: the next refresh still goes out.
    base.mockImplementation(async () => res(200));
    expect((await f(TOKEN, {})).status).toBe(200);
  });
  it('any other answer to the refresh is handed back untouched (a refused token must still sign out)', async () => {
    for (const status of [200, 400, 401, 500, 503]) {
      const r = res(status);
      expect(await guardFetch(KEY, async () => r)(TOKEN, {})).toBe(r);
    }
  });
});

describe('the calls anyone may make are never held', () => {
  it('each goes out with the anon key while a player is shown', async () => {
    setShownUser(UID);
    const base = vi.fn(async () => 'sent');
    for (const name of ANON_RPC) {
      const url = `https://example.supabase.co/rest/v1/rpc/${name}`;
      expect(shouldHoldBack({ url, authorization: `Bearer ${KEY}`, key: KEY, shownUserId: UID }), name).toBe(false);
      expect(await guardFetch(KEY, base)(url, { headers: { Authorization: `Bearer ${KEY}` } })).toBe('sent');
    }
    expect(_heldBackCount()).toBe(0);
    expect(isLapsed()).toBe(false);
  });
  it('a name that only starts like one is still held', () => {
    for (const name of ['record_funnel_event_v2', 'get_my_leagues', 'record_league_result', 'username_taken/x']) {
      expect(shouldHoldBack({ url: `https://example.supabase.co/rest/v1/rpc/${name}`, authorization: `Bearer ${KEY}`, key: KEY, shownUserId: UID }), name).toBe(true);
    }
  });
  // 9 Dec 2026: or a function whose migration is written and not yet applied, when that
  // file grants it to anon (league_for_word, v4_6; rpc-grants.test.js PENDING keeps the
  // same name off the snapshot until it is applied). Take it off here when it is.
  const PENDING_ANON = { league_for_word: 'v4_6_league_words.sql' };
  it('the list holds only functions production grants to anon', () => {
    const grants = JSON.parse(readFileSync('supabase/prod-snapshot/rpc-grants.json', 'utf8'));
    const rows = Array.isArray(grants) ? grants : (grants.functions || Object.values(grants).find(Array.isArray));
    const anon = new Set(rows.filter((f) => f.anon).map((f) => f.name));
    for (const name of ANON_RPC) {
      if (Object.hasOwn(PENDING_ANON, name)) {
        expect(anon.has(name), `${name} is in the snapshot now: take it off PENDING_ANON`).toBe(false);
        const sql = readFileSync(`supabase/migrations/${PENDING_ANON[name]}`, 'utf8');
        expect(sql, name).toContain(`grant execute on function public.${name}(text) to anon, authenticated;`);
        continue;
      }
      expect(anon.has(name), `${name} is granted to anon`).toBe(true);
    }
  });
});

describe('kickRefresh: the phone says it is back', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it('asks once while lapsed, and not again within 3 s', async () => {
    const kick = vi.fn(async () => {});
    setRefreshKick(kick);
    setShownUser(UID);
    await hold();
    expect(isLapsed()).toBe(true);
    const t = Date.now();
    expect(kickRefresh(t)).toBe(true);
    expect(kickRefresh(t + 2000)).toBe(false);   // 'online' and the return to the app arrive together
    expect(kickRefresh(t + 3100)).toBe(true);
    vi.runAllTimers();
    expect(kick).toHaveBeenCalledTimes(2);
  });
  it('never touches a healthy session, a guest, or a phone with no function to call', async () => {
    const kick = vi.fn(async () => {});
    setRefreshKick(kick);
    setShownUser(UID);
    expect(kickRefresh()).toBe(false);            // nothing was held back
    await hold();
    setShownUser(null);
    expect(kickRefresh()).toBe(false);            // a guest
    setShownUser(UID);
    await hold();
    setRefreshKick(null);
    expect(kickRefresh()).toBe(false);
    vi.runAllTimers();
    expect(kick).not.toHaveBeenCalled();
  });
  it('a held request does not ask by itself (a failing refresh makes every request wait 25 s)', async () => {
    const kick = vi.fn(async () => {});
    setRefreshKick(kick);
    setShownUser(UID);
    await hold(); await hold(); await hold();
    vi.runAllTimers();
    expect(kick).not.toHaveBeenCalled();
  });
  it('stops being lapsed when a fresh token arrives, and on sign-out', async () => {
    setShownUser(UID);
    await hold();
    noteSession('TOKEN_REFRESHED', session(Date.now() / 1000 + 3600));
    expect(isLapsed()).toBe(false);
    await hold();
    noteSession('SIGNED_OUT', null);
    expect(isLapsed()).toBe(false);
  });
  it('does not ask inside a rate limit\'s wait', async () => {
    const kick = vi.fn(async () => {});
    setRefreshKick(kick);
    setShownUser(UID);
    await hold();
    await guardFetch(KEY, async () => res(429))(TOKEN, {}).catch(() => {});
    expect(kickRefresh()).toBe(false);
    vi.runAllTimers();
    expect(kick).not.toHaveBeenCalled();
  });
});

describe('the wiring: the phone coming back asks for a token, and a late answer is nobody\'s', () => {
  const auth = readFileSync('src/useAuth.jsx', 'utf8');
  const client = readFileSync('src/supabase.js', 'utf8');
  it('the client forgets the failed refresh only through kickRefresh, on online and on the return to the app', () => {
    expect(client).toMatch(/setRefreshKick\(retryRefreshNow\)/);
    expect(client).toMatch(/addEventListener\('online', \(\) => kickRefresh\(\)\)/);
    expect(client).toMatch(/visibilityState === 'visible'\) kickRefresh\(\)/);
    expect(client.match(/lastRefreshFailure = null/g)).toHaveLength(1);
  });
  it('the native resume asks through kickRefresh while lapsed', () => {
    const resume = auth.slice(auth.indexOf("CapApp.addListener('resume'"), auth.indexOf("CapApp.addListener('resume'") + 500);
    expect(resume).toMatch(/if \(isLapsed\(\)\) kickRefresh\(\)/);
  });
  it('loadProfile drops an answer for a player who is no longer here before it logs, reports or retries', () => {
    const load = auth.slice(auth.indexOf('async function loadProfile('));
    const bail = load.indexOf('if (activeUserIdRef.current !== userId) return');
    expect(bail).toBeGreaterThan(0);
    expect(bail).toBeLessThan(load.indexOf('if (profileError) {'));
  });
  it('a late read for a player who has left does not make the phone "lapsed"', async () => {
    setShownUser(UID);
    setShownUser(null);
    await guardFetch(KEY, async () => 'sent')(`https://example.supabase.co/rest/v1/profiles?select=*&id=eq.${UID}`, {}).catch(() => {});
    expect(isLapsed()).toBe(false);
  });
});
