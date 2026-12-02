// The phone's text size reaches the app, capped (lib/textZoom.js).
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { clampTextZoom, startTextZoom, markTextZoom, TEXT_ZOOM_CAP } from '../../src/lib/textZoom.js';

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

describe('markTextZoom (the two tiers in app.css act only while the size is on)', () => {
  const fakeRoot = () => { const cls = new Set(); const props = {}; return { cls, props, classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) }, style: { setProperty: (k, v) => { props[k] = v; } } }; };
  it('at 100% the page is not marked, so no tier applies', () => {
    const r = fakeRoot(); markTextZoom(1, r);
    expect(r.cls.has('tz-on')).toBe(false);
    expect(r.props['--tz-title']).toBe('100%');
  });
  it('above 100% it is marked, and titles take half the step', () => {
    const r = fakeRoot(); markTextZoom(1.2, r);
    expect(r.cls.has('tz-on')).toBe(true);
    expect(r.props['--tz-title']).toBe('110%');
    markTextZoom(1.1, r); expect(r.props['--tz-title']).toBe('105%');
    markTextZoom(3, r); expect(r.props['--tz-title']).toBe('110%');
    markTextZoom(1, r); expect(r.cls.has('tz-on')).toBe(false);
  });
  it('app.css keeps both tiers under html.tz-on', () => {
    const css = readFileSync(fileURLToPath(new URL('../../src/app.css', import.meta.url)), 'utf8');
    const tierRules = css.split('\n').filter((l) => /-webkit-text-size-adjust:(100%|var\(--tz-title)/.test(l));
    expect(tierRules.length).toBe(2);
    for (const l of tierRules) expect(l.startsWith('html.tz-on ')).toBe(true);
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
