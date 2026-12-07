// The email sign-in, design batch 4 (Alex, 3 Dec 2026: "Yes, build sign-in").
// An error sits under the field it is about; "Check your email" and "You
// already have an account" are their own screen; one lime; one way out.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ERROR_FIELD, errorField, authErrorKey } from '../../src/lib/signinErrors.js';

const read = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');
const en = (await import('../../src/i18n/en.js')).default;
const es = (await import('../../src/i18n/es.js')).default;
const login = read('Login.jsx');

describe('which field an error is about', () => {
  it('names the fields the brief names, and only those', () => {
    expect(ERROR_FIELD).toEqual({
      'au.userShort': 'username', 'au.userBad': 'username', 'au.userTaken': 'username',
      'au.pwShort': 'password', 'au.err.creds': 'password', 'au.err.weakPw': 'password',
      'au.ageReq': 'age',
      'au.emailFirst': 'email', 'au.err.email': 'email',
    });
  });
  it('errors about no one field stay above the button', () => {
    for (const k of ['au.err.rate', 'au.createFail', 'au.loginFail', 'au.ourEnd', 'au.socialFail', 'au.err.confirm', 'au.err.noUser', 'au.saveFail', 'au.loginUnfinished', 'au.resetFail']) {
      expect(errorField(k), k).toBe(null);
    }
    expect(errorField(undefined)).toBe(null);
    expect(errorField('toString')).toBe(null);
  });
  it('every key has English and Spanish words', () => {
    for (const k of Object.keys(ERROR_FIELD)) {
      expect(typeof en[k], k).toBe('string');
      expect(typeof es[k], k).toBe('string');
    }
  });
});

describe('what gotrue says, as a key', () => {
  it('maps the known codes and messages', () => {
    expect(authErrorKey({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe('au.err.creds');
    expect(authErrorKey({ message: 'Invalid login credentials' })).toBe('au.err.creds');
    // 8 Dec 2026: a leaked password read as "check your details" and the player left.
    expect(authErrorKey({ code: 'weak_password', message: 'Password is known to be weak and easy to guess, please choose a different one.' })).toBe('au.err.weakPw');
    expect(authErrorKey({ message: 'Password is known to be weak and easy to guess, please choose a different one.' })).toBe('au.err.weakPw');
    expect(authErrorKey({ code: 'email_not_confirmed' })).toBe('au.err.confirm');
    expect(authErrorKey({ code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' })).toBe('au.err.rate');
    expect(authErrorKey({ code: 'over_request_rate_limit' })).toBe('au.err.rate');
    expect(authErrorKey({ code: 'user_not_found' })).toBe('au.err.noUser');
    expect(authErrorKey({ code: 'email_address_invalid', message: 'Email address "x@y" is invalid' })).toBe('au.err.email');
    expect(authErrorKey({ code: 'validation_failed', message: 'Unable to validate email address: invalid format' })).toBe('au.err.email');
  });
  it('anything else is the caller\'s fallback', () => {
    expect(authErrorKey({ code: 'unexpected_failure', message: 'Database error saving new user' })).toBe(null);
    expect(authErrorKey(null)).toBe(null);
  });
  it('so a wrong password lands under the password field, too many tries above the button', () => {
    expect(errorField(authErrorKey({ code: 'invalid_credentials' }))).toBe('password');
    expect(errorField(authErrorKey({ code: 'over_email_send_rate_limit' }))).toBe(null);
  });
});

describe('the email view', () => {
  it('"Check your email" and "You already have an account" are their own screen, not a line under the form', () => {
    expect(login).toMatch(/setDone\(\{ kind: 'check', email: sentTo \}\)/);
    expect(login).toMatch(/setDone\(\{ kind: 'exists', email: sentTo \}\)/);
    expect(login).toMatch(/setDone\(\{ kind: 'check', email: sentTo, name: username\.trim\(\) \}\)/);
    expect(login).not.toMatch(/au\.checkEmail|au\.exists'|au\.upDone/);
    // The mail mark sits in the app's one icon circle, not a tile of its own (design session, 3 Dec 2026).
    expect(login).toContain('<span className="mark-well" aria-hidden="true"><Mail size={24} strokeWidth={2.2} /></span>');
    expect(login).not.toContain('biql-done-ic');
  });
  it('one way out: "All sign-in options" is gone', () => {
    expect(login).not.toContain('au.allOptions');
    expect(en['au.allOptions']).toBe(undefined);
    expect(es['au.allOptions']).toBe(undefined);
  });
  it('one lime: a pill submit with no glow, white links, a tick box that is not lime', () => {
    expect(login).not.toContain("boxShadow: '0 10px 26px -8px rgba(88,204,2,0.6)'");
    expect(login).toMatch(/type="submit" ref=\{submitRef\}[^\n]*\n[^\n]*borderRadius: 999, background: emailBusy && !loading \? 'var\(--s3\)' : C\.green, color: emailBusy && !loading \? C\.t3 : C\.greenOn/);
    expect(login).not.toContain('opacity: emailBusy ? 0.5 : 1');
    expect(login).not.toContain("accentColor: 'var(--accent)'");
    expect(login).toMatch(/\.biql \.biql-age:checked \{ background-color:var\(--tx2\)/);
    expect(login).toMatch(/fontSize: 13\.5, fontWeight: 700, fontFamily: 'inherit', color: C\.t1/); // Forgot?
    expect(login).toMatch(/padding: '14px 0 14px 12px', margin: '-14px 0'/); // Forgot?'s 44
    expect(login).toMatch(/fontSize: 14, fontWeight: 700, fontFamily: 'inherit', color: C\.t1/); // the mode switch
  });
  it('a field error: red edge, words under the field, a field change clears it', () => {
    expect(login).toMatch(/\.biql \.biql-bad \{ border-color:#FF5A5F !important; box-shadow:inset 0 0 0 1px #FF5A5F !important; \}/);
    expect(login).toMatch(/\.biql-ferr \{ margin-top:-8px; font-size:13\.5px; font-weight:600; line-height:18px; color:#FF5A5F; text-align:left; \}/);
    for (const f of ['username', 'email', 'password', 'age']) expect(login).toContain(`clearAt('${f}')`);
  });
});

describe('the words', () => {
  it('no dash as punctuation in any au.* line, either language', () => {
    for (const tbl of [en, es]) for (const [k, v] of Object.entries(tbl)) if (k.startsWith('au.')) expect(v, k).not.toMatch(/ — | – /);
  });
  it('the brief\'s copy', () => {
    expect(en['au.userTaken']).toBe('That username is taken. Try another.');
    expect(es['au.userTaken']).toBe('Ese nombre de usuario ya está cogido. Prueba con otro.');
    expect(en['au.userShort']).toBe('Use at least 3 characters.');
    expect(en['au.err.creds']).toBe('That email and password don’t match. Check the password, or tap Forgot? to reset it.');
    expect(es['au.err.creds']).not.toContain('arriba');
    expect(en['au.err.rate']).toBe('Too many tries just now. Wait a minute and try again.');
    expect(es['au.err.rate']).toBe('Demasiados intentos ahora mismo. Espera un minuto y vuelve a probar.');
    expect(en['au.checkB']).toBe('We sent a link to {email}. Tap it to confirm your account, then come back here.');
    expect(es['au.checkB']).toBe('Te hemos enviado un enlace a {email}. Tócalo para confirmar tu cuenta y luego vuelve aquí.');
    expect(en['au.upTaken']).toBe('{name} was taken, so you can pick another username in your Profile.');
  });
});
