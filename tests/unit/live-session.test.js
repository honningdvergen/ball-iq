import { describe, it, expect, beforeEach } from 'vitest';
import {
  tokenLive, noteSession, setShownUser, shouldHoldBack, guardFetch,
  NoLiveSessionError, isHeldBack, takeSignOut, _resetLiveSession, _heldBackCount,
} from '../../src/lib/liveSession.js';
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
    expect(noteSession('TOKEN_REFRESHED', session(now / 1000 - 10), now)).toBeNull(); // already expired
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
