// lib/retryImport.js: after a failed import(), the next call is a real
// request at a new address (WebKit remembers a failed module file for the
// life of the page; seen 2 Dec 2026 on a club tap). 3 Dec 2026.
import { describe, it, expect, vi } from 'vitest';
import { retryImport } from '../../src/lib/retryImport.js';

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
});
