// lib/retryImport.js: after a failed import(), the next call is a real
// request at a new address (WebKit remembers a failed module file for the
// life of the page; seen 2 Dec 2026 on a club tap). 3 Dec 2026.
import { describe, it, expect, vi } from 'vitest';
import { retryImport, abandonImport } from '../../src/lib/retryImport.js';

const BASE = 'https://balliq.test/assets/GameRoot-abc.js';
// A load as the build writes it: Vite's preload wrapper round the hashed import.
const built = (name, impl) => {
  // eslint-disable-next-line no-new-func
  const f = new Function('impl', `return () => impl(() => import("./${name}"))`)(impl);
  return f;
};

describe('retryImport', () => {
  it('the first call is the plain load, with Vite\'s preloading', async () => {
    const impl = vi.fn(async () => ({ ok: 1 }));
    const importer = vi.fn();
    await expect(retryImport(built('first-A1.js', impl), BASE, importer)).resolves.toEqual({ ok: 1 });
    expect(impl).toHaveBeenCalledTimes(1);
    expect(importer).not.toHaveBeenCalled();
  });

  it('after a failure, the next call asks for the same file at a new address', async () => {
    const impl = vi.fn(async () => { throw new TypeError('Importing a module script failed.'); });
    const importer = vi.fn(async () => { throw new TypeError('still away'); });
    const load = built('questions-B2.js', impl);
    await expect(retryImport(load, BASE, importer)).rejects.toThrow('Importing a module script failed.');
    await expect(retryImport(load, BASE, importer)).rejects.toThrow('still away');
    expect(importer).toHaveBeenLastCalledWith('https://balliq.test/assets/questions-B2.js?r=1');
    // A third tap is a third address, never one that already failed.
    importer.mockImplementationOnce(async () => ({ QB: [] }));
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ QB: [] });
    expect(importer).toHaveBeenLastCalledWith('https://balliq.test/assets/questions-B2.js?r=2');
    expect(impl).toHaveBeenCalledTimes(1);
  });

  it('once a new address has worked, later calls keep it, never the dead plain one', async () => {
    // WebKit: the plain address stays failed for the page's life, so a call
    // that went back to it would fail with no request (App.jsx imports the
    // legacy club file on every club tap).
    const impl = vi.fn(async () => { throw new TypeError('Importing a module script failed.'); });
    const importer = vi.fn(async () => ({ m: 2 }));
    const load = built('legacyClubQuestions-C3.js', impl);
    await expect(retryImport(load, BASE, importer)).rejects.toThrow('Importing a module script failed.');
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ m: 2 });
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ m: 2 });
    expect(importer).toHaveBeenNthCalledWith(1, 'https://balliq.test/assets/legacyClubQuestions-C3.js?r=1');
    expect(importer).toHaveBeenNthCalledWith(2, 'https://balliq.test/assets/legacyClubQuestions-C3.js?r=1');
    expect(impl).toHaveBeenCalledTimes(1);
  });

  it('a file that loads first time stays on the plain load', async () => {
    const impl = vi.fn(async () => ({ m: 1 }));
    const importer = vi.fn();
    const load = built('clubPacks-D4.js', impl);
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ m: 1 });
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ m: 1 });
    expect(impl).toHaveBeenCalledTimes(2);
    expect(importer).not.toHaveBeenCalled();
  });

  it('a load whose text names no file keeps the plain load every time (today\'s behaviour)', async () => {
    const load = vi.fn(async () => { throw new Error('no'); });
    const importer = vi.fn();
    await expect(retryImport(load, BASE, importer)).rejects.toThrow('no');
    await expect(retryImport(load, BASE, importer)).rejects.toThrow('no');
    expect(load).toHaveBeenCalledTimes(2);
    expect(importer).not.toHaveBeenCalled();
  });

  // Round 11, 4 Dec 2026: "Try again" on a quiz start that hangs. A hung
  // request never fails, so without this the next call would join it.
  it('a load given up on is asked for again at a new address', async () => {
    const hung = new Promise(() => {});
    const impl = vi.fn(() => hung);
    const importer = vi.fn(async () => ({ QB: [1] }));
    const load = built('questions-E5.js', impl);
    retryImport(load, BASE, importer); // never answers
    expect(abandonImport(load, BASE)).toBe(true);
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ QB: [1] });
    expect(importer).toHaveBeenLastCalledWith('https://balliq.test/assets/questions-E5.js?r=1');
    expect(impl).toHaveBeenCalledTimes(1);
  });

  it('an address that has worked is not given up on; a load with no file name is left alone', async () => {
    const impl = vi.fn(async () => { throw new TypeError('Importing a module script failed.'); });
    const importer = vi.fn(async () => ({ ok: 1 }));
    const load = built('questionConflicts-F6.js', impl);
    await expect(retryImport(load, BASE, importer)).rejects.toThrow();
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ ok: 1 });
    expect(abandonImport(load, BASE)).toBe(false);
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ ok: 1 });
    expect(importer).toHaveBeenLastCalledWith('https://balliq.test/assets/questionConflicts-F6.js?r=1');
    expect(abandonImport(async () => ({}), BASE)).toBe(false);
  });
});

describe('Try again after a load that worked (review, 7 Dec 2026)', () => {
  it('a file already loaded at the plain address is never abandoned, so the next start stays on the address the offline cache holds', async () => {
    const impl = vi.fn(async () => ({ pickDailyQuestions: 1 }));
    const importer = vi.fn(async () => { throw new TypeError('offline: ?r=1 is not in the cache'); });
    const load = built('dailyDraw-D7.js', impl);
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ pickDailyQuestions: 1 });
    // Try again on some later slow start runs abandonImport on every loader.
    expect(abandonImport(load, BASE)).toBe(false);
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ pickDailyQuestions: 1 });
    expect(importer).not.toHaveBeenCalled();
    expect(impl).toHaveBeenCalledTimes(2);
  });

  it('a plain load that hangs is still abandoned, and the next call is a real request at a new address', async () => {
    const impl = vi.fn(() => new Promise(() => {}));
    const importer = vi.fn(async () => ({ ok: 2 }));
    const load = built('hangs-H1.js', impl);
    retryImport(load, BASE, importer);
    expect(abandonImport(load, BASE)).toBe(true);
    await expect(retryImport(load, BASE, importer)).resolves.toEqual({ ok: 2 });
    expect(importer).toHaveBeenLastCalledWith('https://balliq.test/assets/hangs-H1.js?r=1');
  });
});
