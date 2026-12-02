// The phone's text size reaches the app, capped (lib/textZoom.js).
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { clampTextZoom, startTextZoom, TEXT_ZOOM_CAP } from '../../src/lib/textZoom.js';

describe('clampTextZoom', () => {
  it('keeps the phone\'s size between 100% and the cap', () => {
    expect(TEXT_ZOOM_CAP).toBe(1.2);
    expect(clampTextZoom(1)).toBe(1);
    expect(clampTextZoom(1.1176)).toBe(1.12);
    expect(clampTextZoom(1.2)).toBe(1.2);
    expect(clampTextZoom(3.1)).toBe(1.2);
    expect(clampTextZoom(0.82)).toBe(1);
  });
  it('reads anything that is not a size as 100%', () => {
    for (const v of [undefined, null, NaN, 0, -1, 'big']) expect(clampTextZoom(v)).toBe(1);
  });
});

describe('startTextZoom', () => {
  const plugin = (preferred) => {
    const TextZoom = { getPreferred: vi.fn(async () => ({ value: preferred })), set: vi.fn(async () => {}) };
    return TextZoom;
  };
  it('does nothing on the web', async () => {
    const importTextZoom = vi.fn();
    expect(await startTextZoom({ isNative: false, importTextZoom })).toEqual({ applied: false });
    expect(importTextZoom).not.toHaveBeenCalled();
  });
  it('applies the capped size at launch and again on every resume', async () => {
    const TextZoom = plugin(1.35);
    let resume;
    const App = { addListener: vi.fn((ev, fn) => { if (ev === 'resume') resume = fn; }) };
    const r = await startTextZoom({ isNative: true, importTextZoom: async () => ({ TextZoom }), importApp: async () => ({ App }) });
    expect(r).toEqual({ applied: true });
    expect(TextZoom.set).toHaveBeenCalledWith({ value: 1.2 });
    TextZoom.getPreferred.mockResolvedValueOnce({ value: 1.1 });
    await resume();
    expect(TextZoom.set).toHaveBeenLastCalledWith({ value: 1.1 });
  });
  it('never throws when the plugin is missing or fails', async () => {
    expect(await startTextZoom({ isNative: true, importTextZoom: async () => { throw new Error('no plugin'); } })).toEqual({ applied: false });
    const TextZoom = { getPreferred: vi.fn(async () => { throw new Error('x'); }), set: vi.fn() };
    const r = await startTextZoom({ isNative: true, importTextZoom: async () => ({ TextZoom }), importApp: async () => { throw new Error('no app'); } });
    expect(r).toEqual({ applied: true });
    expect(TextZoom.set).not.toHaveBeenCalled();
  });
  it('is started from main.jsx for native only, by a lazy import', () => {
    const main = readFileSync(fileURLToPath(new URL('../../src/main.jsx', import.meta.url)), 'utf8');
    expect(main).toMatch(/isNativePlatform\?\.\(\)\) \{\s*import\('\.\/lib\/textZoom\.js'\)/);
    expect(main).not.toMatch(/^import .*textZoom/m);
  });
});
