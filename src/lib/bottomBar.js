// A SCREEN'S OWN BOTTOM BAR (3 Dec 2026, design session). Where there is no tab bar but the
// screen keeps a keyboard or a bar at its foot (Footle's keyboard), a toast, the gold streak
// toast and the notice pills stand 10 above that bar, not 24 above the safe area: at 320 the
// toast sat on the bottom of ENTER. The screen hands its bar's element here; this keeps
// --biq-bar-h (the bar's top, measured from the bottom of the window) on <html> with the class
// biq-bar, and app.css lifts the pills by it. Removed when the screen goes.
//
// BELOW THE BAR WHEN IT FITS (design session, 3 Dec 2026): 10 above Footle's keyboard put the
// toast on the board's last rows, over the letters just typed. Where the space under the bar
// (down to the safe area) is at least BELOW_MIN (44 + 8 + 8), the pills are centred in that
// space instead (html.biq-bar-below, --biq-below-mid = the space's middle, measured from the
// window's bottom); otherwise they stand 10 above the bar.
import { useEffect } from 'react';

export const BELOW_MIN = 60;

// The bottom safe-area inset in px, read once from a probe (env() is not readable from script).
let safeProbe = null;
export function safeBottom() {
  if (typeof document === 'undefined') return 0;
  if (!safeProbe) {
    safeProbe = document.createElement('div');
    safeProbe.setAttribute('aria-hidden', 'true');
    safeProbe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;visibility:hidden;pointer-events:none;height:env(safe-area-inset-bottom,0px);';
    document.body.appendChild(safeProbe);
  }
  return safeProbe.getBoundingClientRect().height || 0;
}

// Pure: where the pills go, given the window height, the bar's box and the safe-area inset.
export function barPlacement(innerHeight, barTop, barBottom, safe = 0) {
  const space = innerHeight - safe - barBottom;
  if (space >= BELOW_MIN) return { below: true, mid: Math.round(safe + space / 2) };
  return { below: false, barH: Math.max(0, Math.round(innerHeight - barTop)) };
}

export function useBottomBar(ref, on = true) {
  useEffect(() => {
    const el = ref.current;
    const root = typeof document !== 'undefined' ? document.documentElement : null;
    if (!on || !el || !root) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const at = barPlacement(window.innerHeight, r.top, r.bottom, safeBottom());
      root.style.setProperty('--biq-bar-h', `${Math.max(0, Math.round(window.innerHeight - r.top))}px`);
      if (at.below) root.style.setProperty('--biq-below-mid', `${at.mid}px`);
      root.classList.toggle('biq-bar-below', at.below);
      root.classList.add('biq-bar');
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    // The bar moves when the board above it grows or the window changes, not only when it resizes.
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(soon) : null;
    ro?.observe(el);
    if (el.parentElement) ro?.observe(el.parentElement);
    window.addEventListener('resize', soon);
    window.addEventListener('scroll', soon, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener('resize', soon);
      window.removeEventListener('scroll', soon);
      root.classList.remove('biq-bar', 'biq-bar-below');
      root.style.removeProperty('--biq-bar-h');
      root.style.removeProperty('--biq-below-mid');
    };
  }, [ref, on]);
}
