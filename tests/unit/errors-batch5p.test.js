// Design's errors, offline and loading pass (3 Dec 2026): behaviour bugs, no look decision.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

describe('errors that used to be silent or a dead end', () => {
  it('Top 10\'s failure screen offers Try again (the hook always returned retry)', () => {
    const s = read('screens/Top10.jsx');
    expect(s).toContain('const { data, failed, retry } = useTop10Data(date, listId);');
    // INTENDED CHANGE, 3 Dec 2026 (the errors kit, design batch 5p): the retry is the state card's pill.
    expect(s).toMatch(/if \(!list && failed\) \{[\s\S]{0,900}<button type="button" className="state-pill" onClick=\{retry\}>\{t\("pf\.retry"\)\}<\/button>/);
  });
  it('a league join with no session says why instead of returning in silence', () => {
    const s = read('screens/LeagueScreen.jsx');
    // 9 Dec 2026 (build 1.9.3): the error also rides in the saved step, so a sheet remounted mid-join shows it.
    // Later on 9 Dec 2026 (a league's word, v4_6): every save of the join step goes through step(),
    // which adds the typed flag; the same save, the same words.
    expect(s).toMatch(/if \(!\(await ensureSession\?\.\(\)\)\) \{ setBusy\(false\); step\(\{ name: n, err: "offline" \}\); setErr\(errorText\("offline"\)\);/);
    expect(s).toContain('const step = (v) => saveLeagueUi({ kind: "join", token, ...(typed ? { typed: true } : {}), ...v });');
  });
  it('Top 10\'s skeleton says it is slow after 8 s and offers Try again', () => {
    const s = read('screens/Top10.jsx');
    expect(s).toMatch(/const tm = setTimeout\(\(\) => setSlow\(true\), 8000\);/);
    expect(s).toMatch(/\{slow && \([\s\S]{0,200}\{t\("ld\.slow"\)\}[\s\S]{0,200}onClick=\{retry\}/);
  });
  // 3 Dec 2026, bug note 4: the splash spun for ever when the game's chunk never came.
  it('the splash offers Reload after 8 s', () => {
    const m = read('main.jsx');
    expect(m).toContain('const SPLASH_SLOW_MS = 8000');
    expect(m).toMatch(/setTimeout\(\(\) => setSlow\(true\), SPLASH_SLOW_MS\)/);
    expect(m).toContain('{slow && <SplashSlow />}');
    expect(read('components/ErrorBoundary.jsx')).toMatch(/export const SplashSlow = [\s\S]{0,700}window\.location\.reload\(\)[\s\S]{0,120}\{copy\.reload\}/);
  });
  // 3 Dec 2026, bug note 5: offline, a sign-in tap drew a failure card below the fold.
  it('offline, sign-in does not open before its chunk has loaded, and the offline pill says why', () => {
    const s = read('App.jsx');
    expect(s).toContain("const loadLogin = () => import('./Login.jsx').then((m) => { loginChunkReady = true; return m; });");
    expect(s).toContain('const offlineNoLogin = authPromptOpen && !loginChunkReady && typeof document !== "undefined" && document.documentElement.classList.contains("biq-offline");');
    expect(s).toContain('{authPromptOpen && !offlineNoLogin && (');
    expect(s).toContain('window.dispatchEvent(new CustomEvent("biq:offline-note", { detail: "signin" }))');
    expect(s).toContain('note === "signin" ? tl("ap.offlineSignIn")');
    expect(s).toContain('root.classList.toggle("biq-offline", !online);');
  });
  // 3 Dec 2026, bug note 6: a deep link whose game failed to load reloaded onto Home in silence.
  it('a healing reload reopens the deep link the app cut from the address a moment ago', () => {
    const s = read('App.jsx');
    expect(s).toContain('if (gameSlug || clubSlug || quizSlug) sessionStorage.setItem("biq_deeplink", JSON.stringify({ u: window.location.pathname + window.location.search + window.location.hash, t: Date.now() }));');
    const m = read('main.jsx');
    const heal = m.slice(m.indexOf('const heal = '), m.indexOf("window.addEventListener('vite:preloadError'"));
    expect(heal).toMatch(/sessionStorage\.getItem\('biq_deeplink'\)[\s\S]{0,200}sessionStorage\.removeItem\('biq_deeplink'\)[\s\S]{0,300}window\.history\.replaceState\(window\.history\.state, '', d\.u\)[\s\S]{0,800}window\.location\.reload\(\)/);
    // (3 Dec 2026, round 9: {0,800}, was {0,200}: the heal note for a tapped screen now sits
    // between the two. The order pinned is the same.)
    // only after the guard: a guarded (second) failure never rewrites the address
    expect(heal.indexOf("sessionStorage.getItem('biq_deeplink')")).toBeGreaterThan(heal.indexOf('if (!guarded) return'));
  });
  // 3 Dec 2026, round 9: after the heal's reload, a screen the player opened lands on Home in silence.
  it('the heal marks a reload a tap led to, and Home says why in the notice pill', () => {
    const m = read('main.jsx');
    expect(m).toContain("if (!relinked && window.__biqAppUp && Date.now() - (window.__biqTapAt || 0) < 10 * 1000) sessionStorage.setItem('biq_heal_note', String(Date.now()))");
    expect(m).toContain("window.addEventListener('pointerdown', tapped, true)");
    const s = read('App.jsx');
    expect(s).toContain('if (at && Date.now() - at < 60 * 1000) showToast(tl("ap.healNote"), 4200, "fail");');
  });
});
