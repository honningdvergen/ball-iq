// A failed question file can be asked for again (src/lib/retryableImport.js),
// and the loaders never keep a rejected promise (questions-loader.js,
// lib/clubData.js). Both halves are needed: a loader that cached the rejection
// would never call import() again, and an import() of the same URL may be
// answered from the module map without a request.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RETRY_IMPORT_RUNTIME, RETRYABLE_IMPORT_TARGETS, retryableImportPlugin } from '../../src/lib/retryableImport.js';

// The runtime is a string inlined into the build. Evaluate it with import()
// swapped for a fake that records the URLs it was asked for.
function runtimeWith(fakeImport) {
  expect(RETRY_IMPORT_RUNTIME.match(/import\(/g)).toHaveLength(1);
  return new Function('fakeImport', `return ${RETRY_IMPORT_RUNTIME.replace('import(', 'fakeImport(')}`)(fakeImport);
}

describe('the retry runtime', () => {
  beforeEach(() => { delete globalThis.__biqImportFails; });
  afterEach(() => { delete globalThis.__biqImportFails; });

  it('fails once, then asks for a new URL and succeeds', async () => {
    const asked = [];
    let fails = 1;
    const load = runtimeWith((u) => { asked.push(u); return fails-- > 0 ? Promise.reject(new Error('404')) : Promise.resolve({ ok: u }); });
    const url = 'https://ball-iq.app/assets/questions-index-abc.js';
    await expect(load(url)).rejects.toThrow('404');
    await expect(load(url)).resolves.toEqual({ ok: `${url}?retry=1` });
    expect(asked).toEqual([url, `${url}?retry=1`]);
  });

  it('asks for the plain URL while nothing has failed', async () => {
    const asked = [];
    const load = runtimeWith((u) => { asked.push(u); return Promise.resolve({}); });
    await load('https://x/assets/a.js');
    await load('https://x/assets/a.js');
    expect(asked).toEqual(['https://x/assets/a.js', 'https://x/assets/a.js']);
  });

  it('counts failures per URL, so each failure gets a URL not tried before', async () => {
    const asked = [];
    const load = runtimeWith((u) => { asked.push(u); return Promise.reject(new Error('offline')); });
    for (let i = 0; i < 3; i++) await load('https://x/assets/a.js').catch(() => {});
    await load('https://x/assets/b.js').catch(() => {});
    expect(asked).toEqual(['https://x/assets/a.js', 'https://x/assets/a.js?retry=1', 'https://x/assets/a.js?retry=2', 'https://x/assets/b.js']);
  });

  it('adds the count with & when the URL already has a query', async () => {
    const asked = [];
    let fails = 1;
    const load = runtimeWith((u) => { asked.push(u); return fails-- > 0 ? Promise.reject(new Error('x')) : Promise.resolve({}); });
    await load('https://x/a.js?v=2').catch(() => {});
    await load('https://x/a.js?v=2');
    expect(asked[1]).toBe('https://x/a.js?v=2&retry=1');
  });
});

describe('the build plugin', () => {
  const plugin = retryableImportPlugin();
  it('runs in a build only, never in dev or Vitest', () => {
    expect(plugin.apply).toBe('build');
  });
  it('wraps the five data files and nothing else', () => {
    for (const f of ['/r/src/questions.js', '/r/src/questions-index.js', '/r/src/questionConflicts.js', '/r/src/data/clubPacks.js', '/r/src/data/legacyClubQuestions.js', 'C:\\r\\src\\questions.js']) {
      const out = plugin.renderDynamicImport({ targetModuleId: f });
      expect(out, f).toEqual({ left: `${RETRY_IMPORT_RUNTIME}(new URL(`, right: ',import.meta.url).href)' });
    }
    for (const f of [null, '/r/src/App.jsx', '/r/src/questions-loader.js', '/r/src/screens/questions.js', '/r/src/data/clubPacks.json', '/r/src/i18n/questionText.js']) {
      expect(plugin.renderDynamicImport({ targetModuleId: f }), String(f)).toBeNull();
    }
    expect(RETRYABLE_IMPORT_TARGETS.test('/r/src/data/clubPacks.js')).toBe(true);
  });
});

describe('the loaders do not keep a failed load', () => {
  afterEach(() => { vi.doUnmock('../../src/questions-index.js'); vi.doUnmock('../../src/data/clubPacks.js'); vi.resetModules(); });

  it('loadQuestionIndex: a rejection is not cached, the next call imports again', async () => {
    vi.resetModules();
    let calls = 0;
    vi.doMock('../../src/questions-index.js', () => {
      calls++;
      if (calls === 1) throw new Error('404');
      return { QB_INDEX: [{ id: 'q_1' }] };
    });
    const { loadQuestionIndex } = await import('../../src/questions-loader.js');
    await expect(loadQuestionIndex()).rejects.toThrow();
    await expect(loadQuestionIndex()).resolves.toEqual([{ id: 'q_1' }]);
    expect(calls).toBe(2);
  });

  it('loadClubData: a rejection is not cached, the next call imports again', async () => {
    vi.resetModules();
    let calls = 0;
    vi.doMock('../../src/data/clubPacks.js', async (orig) => {
      calls++;
      if (calls === 1) throw new Error('404');
      return orig();
    });
    const { loadClubData } = await import('../../src/lib/clubData.js');
    await expect(loadClubData()).rejects.toThrow();
    const data = await loadClubData();
    expect(Object.keys(data.CLUB_PACKS).length).toBeGreaterThan(0);
    expect(calls).toBe(2);
  });
});
