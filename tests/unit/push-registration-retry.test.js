import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * A push sign-up the phone turns down (8 Dec 2026).
 *
 * BALL-IQ-2J: three players got SERVICE_NOT_AVAILABLE from Google's push
 * service in late November. BALL-IQ-42: Play's test robot got
 * TOO_MANY_REGISTRATIONS on build 80. A passing failure is tried again in the
 * same session before anything is reported; a phone-side limit is a warning,
 * grouped by its error word, never an error.
 */

const listeners = {};
const register = vi.fn(async () => {});
vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: {
    addListener: vi.fn((event, cb) => { listeners[event] = cb; return { remove: vi.fn() }; }),
    register: (...a) => register(...a),
    requestPermissions: vi.fn(async () => ({ receive: 'granted' })),
    checkPermissions: vi.fn(async () => ({ receive: 'granted' })),
  },
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
}));
const captureException = vi.fn();
vi.mock('@sentry/react', () => ({ captureException: (...a) => captureException(...a), addBreadcrumb: vi.fn() }));
vi.mock('../../src/supabase.js', () => ({ supabase: { rpc: async () => ({}), from: () => ({ delete: () => ({ eq: () => ({ eq: async () => ({}) }) }) }) } }));

const MSG = (w) => ({ error: `java.util.concurrent.ExecutionException: java.io.IOException: ${w}` });

describe('push sign-up errors', () => {
  let push;
  beforeEach(async () => {
    vi.resetModules();
    captureException.mockClear();
    register.mockClear();
    vi.useFakeTimers();
    push = await import('../../src/lib/push.js');
    await push.registerPush('user-1', { requestPermission: false });
    register.mockClear();
  });

  it('reads the error word out of the Java message', () => {
    expect(push.pushErrorCode(MSG('TOO_MANY_REGISTRATIONS').error)).toBe('TOO_MANY_REGISTRATIONS');
    expect(push.pushErrorCode('no valid “aps-environment” entitlement string found')).toBe('other');
  });

  it('tries a passing failure again three times before it reports', async () => {
    for (let i = 0; i < 3; i++) {
      listeners.registrationError(MSG('SERVICE_NOT_AVAILABLE'));
      expect(captureException).not.toHaveBeenCalled();
      await vi.runOnlyPendingTimersAsync();
    }
    expect(register).toHaveBeenCalledTimes(3);
    listeners.registrationError(MSG('SERVICE_NOT_AVAILABLE'));
    expect(captureException).toHaveBeenCalledTimes(1);
    expect(captureException.mock.calls[0][1].level).toBe('warning');
  });

  it('a success resets the retries', async () => {
    listeners.registrationError(MSG('SERVICE_NOT_AVAILABLE'));
    await vi.runOnlyPendingTimersAsync();
    listeners.registration({ value: 'tok' });
    for (let i = 0; i < 3; i++) {
      listeners.registrationError(MSG('TIMEOUT'));
      await vi.runOnlyPendingTimersAsync();
    }
    expect(captureException).not.toHaveBeenCalled();
  });

  it('a phone out of sign-ups is a warning, grouped by its word, not retried', () => {
    listeners.registrationError(MSG('TOO_MANY_REGISTRATIONS'));
    expect(register).not.toHaveBeenCalled();
    const [, opts] = captureException.mock.calls[0];
    expect(opts.level).toBe('warning');
    expect(opts.fingerprint).toEqual(['push-registration', 'TOO_MANY_REGISTRATIONS']);
  });

  it('a phone Firebase cannot vouch for is a warning, not retried', () => {
    listeners.registrationError(MSG('FIS_AUTH_ERROR'));
    expect(register).not.toHaveBeenCalled();
    const [, opts] = captureException.mock.calls[0];
    expect(opts.level).toBe('warning');
    expect(opts.fingerprint).toEqual(['push-registration', 'FIS_AUTH_ERROR']);
  });

  it('an unknown failure is still a real error', () => {
    listeners.registrationError({ error: 'no valid “aps-environment” entitlement string found for application' });
    expect(captureException.mock.calls[0][1].level).toBe('error');
    expect(captureException.mock.calls[0][1].fingerprint).toBeUndefined();
  });

  it('signing out stops a pending retry', async () => {
    listeners.registrationError(MSG('SERVICE_NOT_AVAILABLE'));
    await push.unregisterPush('user-1');
    await vi.runOnlyPendingTimersAsync();
    expect(register).not.toHaveBeenCalled();
  });
});

describe('browser noise', () => {
  it('matches both spellings of the ResizeObserver warning and nothing else', async () => {
    const { BROWSER_NOISE } = await import('../../src/lib/sentryNormalize.js');
    const hit = (m) => BROWSER_NOISE.some((r) => r.test(m));
    expect(hit('ResizeObserver loop limit exceeded')).toBe(true);
    expect(hit('ResizeObserver loop completed with undelivered notifications.')).toBe(true);
    expect(hit('TypeError: Cannot read properties of undefined')).toBe(false);
  });
});

describe('device token saved once at a time (BALL-IQ-34)', () => {
  it('the same token handed over twice in one instant is saved once', async () => {
    vi.resetModules();
    vi.useRealTimers();
    const rpc = vi.fn(async () => { await new Promise((r) => setTimeout(r, 5)); return { error: null }; });
    vi.doMock('../../src/supabase.js', () => ({ supabase: { rpc } }));
    vi.doMock('../../src/lib/notifications.js', () => ({ resyncReminderHour: vi.fn() }));
    const push = await import('../../src/lib/push.js');
    await push.registerPush('user-9', { requestPermission: false });
    listeners.registration({ value: 'tok-123456789' });
    listeners.registration({ value: 'tok-123456789' });
    await new Promise((r) => setTimeout(r, 30));
    expect(rpc).toHaveBeenCalledTimes(1);
    vi.doUnmock('../../src/supabase.js');
  });

  it('a clash with a save from elsewhere is tried again, not reported', async () => {
    vi.resetModules();
    vi.useFakeTimers();
    captureException.mockClear();
    const rpc = vi.fn()
      .mockResolvedValueOnce({ error: { code: '23505', message: 'duplicate key value violates unique constraint "device_tokens_token_key"' } })
      .mockResolvedValueOnce({ error: null });
    vi.doMock('../../src/supabase.js', () => ({ supabase: { rpc } }));
    vi.doMock('../../src/lib/notifications.js', () => ({ resyncReminderHour: vi.fn() }));
    const push = await import('../../src/lib/push.js');
    await push.registerPush('user-9', { requestPermission: false });
    listeners.registration({ value: 'tok-abcdefghi' });
    await vi.advanceTimersByTimeAsync(2000);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(captureException).not.toHaveBeenCalled();
    vi.doUnmock('../../src/supabase.js');
  });
});
