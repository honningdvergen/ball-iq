// lib/serverErrors.js: one mapper for a server's error, English and Spanish
// (round 11, 4 Dec 2026). A known code gets its own line, a dropped
// connection the connection line (never "room not found"), anything else a
// plain line for the place with a next step. The raw text is never printed.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { serverErrorKey, isNetworkError, logServerError } from '../../src/lib/serverErrors.js';
import en from '../../src/i18n/en.js';
import enHome from '../../src/i18n/en.home.js';
import es from '../../src/i18n/es.js';

const PLACES = ['join', 'lobby', 'password', 'signin', 'callback', 'photo'];
// What a fetch that never reached the server looks like, per engine, as
// supabase-js passes it on (PostgREST: "<name>: <message>", code '').
const NETWORK = [
  { message: 'TypeError: Load failed', code: '' },
  { message: 'TypeError: Failed to fetch', code: '' },
  { message: 'TypeError: NetworkError when attempting to fetch resource.', code: '' },
  { message: 'The Internet connection appears to be offline.' },
  { message: 'AuthRetryableFetchError', status: 0 },
  'Failed to fetch',
  new TypeError('Load failed'),
];

afterEach(() => vi.restoreAllMocks());

describe('serverErrorKey', () => {
  it('join: the codes join_room raises get their own lines', () => {
    expect(serverErrorKey('join', { message: 'room is full', code: '53300' })).toBe('mp.full');
    expect(serverErrorKey('join', { message: 'no such room', code: 'P0002' })).toBe('mp.noRoom');
    expect(serverErrorKey('join', { message: 'wrong state', code: '42P01' })).toBe('mp.notAccepting');
  });

  it('join: anything else is the plain line with a next step, not the server\'s text', () => {
    expect(serverErrorKey('join', { message: 'permission denied for function join_room', code: '42501' })).toBe('se.join');
    expect(serverErrorKey('join', { message: '' })).toBe('se.join');
    expect(serverErrorKey('join', undefined)).toBe('se.join');
  });

  it('a dropped connection is the connection line at every place, never "room not found"', () => {
    for (const place of PLACES) for (const err of NETWORK) {
      const key = serverErrorKey(place, err);
      expect(key, `${place}: ${JSON.stringify(err?.message ?? err)}`).toBe('se.offline');
      expect(key).not.toBe('mp.noRoom');
    }
  });

  it('a server that answered with a code is not a dropped connection, even with "timeout" in its text', () => {
    expect(isNetworkError({ message: 'canceling statement due to statement timeout', code: '57014' })).toBe(false);
    expect(serverErrorKey('lobby', { message: 'canceling statement due to statement timeout', code: '57014' })).toBe('se.lobby');
  });

  it('password: the same password again has its own line', () => {
    expect(serverErrorKey('password', { message: 'New password should be different from the old password.', code: 'same_password' })).toBe('se.samePw');
    expect(serverErrorKey('password', { message: 'New password should be different from the old password.' })).toBe('se.samePw');
    expect(serverErrorKey('password', { message: 'Auth session missing!' })).toBe('se.password');
  });

  it('each place has its own plain line', () => {
    expect(PLACES.map((p) => serverErrorKey(p, new Error('something odd')))).toEqual(['se.join', 'se.lobby', 'se.password', 'se.signin', 'se.callback', 'se.photo']);
  });

  it('every key it can return has words in English (en.js and Home\'s en.home.js alike) and in Spanish', () => {
    const keys = new Set(['se.offline', 'se.samePw', 'mp.full', 'mp.noRoom', 'mp.notAccepting', ...PLACES.map((p) => serverErrorKey(p, {}))]);
    for (const k of keys) {
      expect(en[k], k).toBeTruthy();
      expect(enHome[k], k).toBe(en[k]);
      expect(es[k], k).toBeTruthy();
    }
    expect(en['se.join']).toBe('Couldn’t join the room. Try again in a moment.');
    expect(es['se.join']).toBe('No has podido entrar en la sala. Vuelve a probar en un momento.');
  });

  it('the raw text goes to the console only', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    logServerError('join', { message: 'permission denied for function join_room', code: '42501' });
    expect(warn).toHaveBeenCalledWith('[server error: join]', '42501', 'permission denied for function join_room');
  });
});
