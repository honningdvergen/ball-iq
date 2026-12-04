import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Comments stripped: the rules' own comments name the old left:50% + translateX(-50%).
const CSS = readFileSync(fileURLToPath(new URL('../../src/app.css', import.meta.url)), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');

/**
 * THE TAB BAR IS CENTRED WITHOUT A TRANSFORM.
 *
 * The crash hunter's Maestro run on iOS (4 Dec 2026, a 402pt screen) read the
 * four tab buttons' accessibility frames as Home 0-254, Multiplayer 0-268,
 * History 39-297 and Profile 136-392: overlapping, and not under their icons.
 * Taps worked, but VoiceOver's focus boxes and Voice Control ("Tap Home") use
 * those frames. The bar was centred with left:50% + translateX(-50%), and
 * WebKit's accessibility tree does not always account for an ancestor's
 * transform. Auto margins between left:0 and right:0 centre the same box with
 * no transform, so layout and accessibility agree.
 *
 * The bar's geometry is stated three times with !important mirrors (base, the
 * display-mode:standalone block, the native >=1024 block); each one could bring
 * the transform back on the surface Alex is looking at, so all are checked.
 */
const blocks = [...CSS.matchAll(/(^|[\s,}])((?:html\.native-app\s+)?\.tab-bar(?:\.tab-bar--tucked)?|\.tab-bar--tucked)\s*\{([^}]*)\}/g)]
  .map((m) => ({ sel: m[2].trim(), body: m[3] }));

describe('.tab-bar is centred by auto margins, never by a transform', () => {
  it('finds the base rule, both mirrors and the three tucks (a zero means the scan broke)', () => {
    const positioned = blocks.filter((b) => /position:\s*fixed/.test(b.body));
    expect(positioned.length).toBe(3);
    const tucks = blocks.filter((b) => b.sel.includes('tab-bar--tucked'));
    expect(tucks.length).toBe(3);
  });

  it('no .tab-bar rule uses left:50% or translateX', () => {
    for (const b of blocks) {
      expect(b.body, b.sel).not.toMatch(/left:\s*50%/);
      expect(b.body, b.sel).not.toMatch(/translateX/);
    }
  });

  it('every fixed copy pins left:0, right:0 and auto side margins', () => {
    for (const b of blocks.filter((x) => /position:\s*fixed/.test(x.body))) {
      expect(b.body, b.sel).toMatch(/left:\s*0(\s*!important)?\s*;/);
      expect(b.body, b.sel).toMatch(/right:\s*0(\s*!important)?\s*;/);
      expect(b.body, b.sel).toMatch(/margin-inline:\s*auto|margin:\s*0 auto/);
    }
  });

  it('the tuck only moves the bar down', () => {
    for (const b of blocks.filter((x) => x.sel.includes('tab-bar--tucked'))) {
      expect(b.body, b.sel).toMatch(/transform:\s*translateY\(140%\)/);
    }
  });
});
