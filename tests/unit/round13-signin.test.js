// Round 13 (4 Dec 2026): two sign-in leftovers from the round 11 and design
// batch 4 changes.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');
const login = read('Login.jsx'), auth = read('useAuth.jsx');

describe('a sign-in page that would not open', () => {
  it('useAuth hands back the key of its words, not only the words', () => {
    expect(auth).toMatch(/const key = serverErrorKey\('signin', e\)\n\s*return \{ error: \{ message: t\(key\), code: 'signin_browser', key \} \}/);
  });
  it('the sign-in screen prints those words instead of the general line', () => {
    const body = login.slice(login.indexOf('const socialSignIn = '), login.indexOf('const openEmail'));
    expect(body).toContain("authErrorKey(error) || (error.code === 'signin_browser' && error.key) || null");
    expect(body).toContain("fail(k || 'au.socialFail', k ? undefined : { label })");
  });
  it('those keys exist in English', async () => {
    const { default: en } = await import('../../src/i18n/en.js');
    const dict = en.default || en;
    for (const k of ['se.signin', 'se.offline', 'au.socialFail']) expect(dict[k], k).toBeTruthy();
  });
});

describe('signing up again with an email that has an account', () => {
  const start = login.indexOf("const { data: taken } = await supabase.from('profiles')");
  const signUpAt = login.indexOf('const { data, error } = await signUp(email, password, username.trim())');
  const between = login.slice(start, signUpAt);
  it('a taken name no longer returns before the sign-up is sent', () => {
    expect(start).toBeGreaterThan(0); expect(signUpAt).toBeGreaterThan(start);
    expect(between).not.toMatch(/return/);
    expect(between).not.toContain("fail('au.userTaken')");
  });
  it('so an existing email still reaches "You already have an account"', () => {
    const after = login.slice(signUpAt, signUpAt + 2600);
    expect(after).toMatch(/if \(error && nameTaken\) \{\n\s*fail\('au\.userTaken'\)/);
    expect(after).toContain("setDone({ kind: 'exists', email: sentTo })");
  });
});
