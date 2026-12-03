// A SCREEN'S OWN BOTTOM BAR (3 Dec 2026, design session). Where there is no tab bar but the
// screen keeps a keyboard or a bar at its foot (Footle's keyboard), a toast, the gold streak
// toast and the notice pills stand 10 above that bar, not 24 above the safe area: at 320 the
// toast sat on the bottom of ENTER. The screen hands its bar's element here; this keeps
// --biq-bar-h (the bar's top, measured from the bottom of the window) on <html> with the class
// biq-bar, and app.css lifts the pills by it. Removed when the screen goes.
import { useEffect } from 'react';

export function useBottomBar(ref, on = true) {
  useEffect(() => {
    const el = ref.current;
    const root = typeof document !== 'undefined' ? document.documentElement : null;
    if (!on || !el || !root) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const h = Math.max(0, Math.round(window.innerHeight - el.getBoundingClientRect().top));
      root.style.setProperty('--biq-bar-h', `${h}px`);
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
      root.classList.remove('biq-bar');
      root.style.removeProperty('--biq-bar-h');
    };
  }, [ref, on]);
}
