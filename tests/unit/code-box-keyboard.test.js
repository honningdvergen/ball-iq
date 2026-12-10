// "Got a code?" on Multiplayer must clear the iPhone keyboard (10 Dec 2026): with Capacitor's
// Keyboard resize "none" the page is never told the keyboard is up, so for a guest the box (the
// last thing on the tab) sat under it. The shared hook supplies the real height.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../src/screens/OnlineHubTab.jsx', import.meta.url), 'utf8');

describe('Got a code? stays above the keyboard', () => {
  it('uses the shared keyboard hook on the code input', () => {
    expect(src).toMatch(/import \{ useKeyboardAwareInput \} from "\.\.\/lib\/useKeyboardAwareInput\.js"/);
    expect(src).toMatch(/React\.useEffect\(keepInputVisible, \[kbInset, joinFocus, keepInputVisible\]\)/);
    expect(src).toMatch(/<input\s+ref=\{joinRef\}/);
  });
  it('adds room under the page only while the box is focused and a keyboard is up', () => {
    expect(src).toMatch(/joinFocus && kbInset > 0 && <div className="oh-kb-space" aria-hidden="true" style=\{\{ height: kbInset \}\} \/>/);
  });
});
