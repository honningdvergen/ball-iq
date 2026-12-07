import { describe, it, expect } from 'vitest';
import { serverErrorKey } from '../../src/lib/serverErrors.js';
import { errorField } from '../../src/lib/signinErrors.js';
import en from '../../src/i18n/en.js';
import es from '../../src/i18n/es.js';

// A password on Supabase's leaked-password list (8 Dec 2026). One web player
// got eight of these in 23 seconds on 7 Dec, read "check your details", changed
// the username three times and gave up. The words now name the password.
describe('weak password', () => {
  const err = { code: 'weak_password', message: 'Password is known to be weak and easy to guess, please choose a different one.' };
  it('the reset overlay names the password, not "try again in a moment"', () => {
    expect(serverErrorKey('password', err)).toBe('au.err.weakPw');
  });
  it('prints under the password field', () => {
    expect(errorField('au.err.weakPw')).toBe('password');
  });
  it('has words in both languages', () => {
    expect(en['au.err.weakPw']).toMatch(/password/i);
    expect(es['au.err.weakPw']).toMatch(/contraseña/i);
  });
});
