import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * The create and join sheets say why when the network fails (round 14, 10 Dec 2026).
 *
 * Measured in Chromium against production with every Supabase request left unanswered: "Join
 * league" on an invite showed "Joining…" for 15 seconds, then came back as "Join league" with
 * no word. Offline it said "Couldn't reach Ball IQ". The create sheet said nothing in either case:
 * a guest pressing Create offline saw the button simply stop spinning. Drawn with a session that
 * never answers and one that fails, both sheets now come back with the offline line.
 */
const SRC = readFileSync(fileURLToPath(new URL('../../src/screens/LeagueScreen.jsx', import.meta.url)), 'utf8');

describe('league sheets: a failed or hung network is said, never silent', () => {
  it('the 15-second fallback brings the button back with the offline line, in both sheets', () => {
    const timer = 'useEffect(() => { if (!busy) return undefined; const timer = setTimeout(() => { setBusy(false); setErr(errorText("offline")); }, 15000); return () => clearTimeout(timer); }, [busy]);';
    expect(SRC.split(timer)).toHaveLength(3);
    expect(SRC).not.toContain('setTimeout(() => setBusy(false), 15000)');
  });
  it('create with no session says so, as join has since 3 Dec', () => {
    expect(SRC).toContain('if (!(await ensureSession?.())) { setBusy(false); saveLeagueUi({ kind: "create", seed, vs, h2h, name: n }); setErr(errorText("offline")); return; }');
    expect(SRC).toContain('if (!(await ensureSession?.())) { setBusy(false); step({ name: n, err: "offline" }); setErr(errorText("offline"));');
  });
  it('an answer that comes after the fallback clears its line', () => {
    expect(SRC).toContain('const r = await createLeague({ name: n, displayName: nameOk(displayName, 22) || "Player", seed });\n    setBusy(false); setErr("");');
  });
});
