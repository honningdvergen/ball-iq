// Design batch 4 (3 Dec 2026): four plain bugs on the sign-in path.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

describe('the sign-in path after design batch 4', () => {
  const sheet = read('components/UsernameSetupModal.jsx'), login = read('Login.jsx');
  it('the username sheet takes the first focus itself, so the keyboard does not open by itself', () => {
    expect(sheet).toMatch(/useModalA11y\(\{ isOpen: true, onClose: noDismiss, ref: modalRef, focusContainer: true \}\)/);
  });
  it('a name the server already derived is capped at 24 like the rest', () => {
    expect(sheet).toMatch(/if \(!isDefaultName\(current\)\) return current\.slice\(0, 24\);/);
  });
  it('gotrue\'s generic trigger error alone no longer means "username taken": the name is looked up', () => {
    expect(login).toMatch(/let isDupUsername = \/profiles_username_key\|duplicate key\|already \(\?:registered\|taken\)\/i\.test\(raw\)/);
    expect(login).not.toMatch(/already \(\?:registered\|taken\)\|database error saving new user\/i/);
    expect(login).toMatch(/if \(!isDupUsername && \/database error saving new user\/i\.test\(raw\)\)/);
    expect(login).toMatch(/supabase\.from\('profiles'\)\.select\('id'\)\.eq\('username', username\.trim\(\)\)\.maybeSingle\(\)/);
  });
  it('the terms line is 12, the floor', () => {
    expect(login).not.toMatch(/fontSize: 11\.5, lineHeight: 1\.5, color: C\.legal/);
    expect(login).toMatch(/fontSize: 12, lineHeight: 1\.5, color: C\.legal/);
  });
  it('the name is checked BEFORE sign-up (a 500 from gotrue reaches the app as an empty message)', () => {
    const i = login.indexOf("const { data: taken } = await supabase.from('profiles').select('id').eq('username', username.trim()).maybeSingle()");
    const j = login.indexOf('const { data, error } = await signUp(email, password, username.trim())');
    expect(i).toBeGreaterThan(0); expect(j).toBeGreaterThan(i);
    // INTENDED CHANGE (4 Dec 2026, round 13): a taken name no longer returns before sign-up, so an
    // existing email still reaches "You already have an account". It decides what an error means.
    expect(login).toContain('nameTaken = !!taken');
    expect(login).toMatch(/if \(error && nameTaken\) \{\n\s*fail\('au\.userTaken'\)/);
  });
  it('a field error from a submit focuses that field, caret at the end, every field reachable', async () => {
    const { ERROR_FIELD } = await import('../../src/lib/signinErrors.js');
    const map = login.match(/const FIELD_INPUT = (\{[^}]+\})/)[1];
    const FIELD_INPUT = Function(`return ${map}`)();
    for (const field of new Set(Object.values(ERROR_FIELD))) {
      expect(FIELD_INPUT[field], field).toBeTruthy();
      expect(login, field).toContain(`name="${FIELD_INPUT[field]}"`);
    }
    expect(login).toContain('<form ref={formRef}');
    expect(login).toMatch(/useEffect\(\(\) => \{\n    const field = err \? errorField\(err\.key\) : null/);
    expect(login).toMatch(/el\.setSelectionRange\(n, n\)/);
  });
});
