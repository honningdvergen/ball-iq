import { useState, useRef, useEffect } from "react";
import { haptic } from "../lib/feedback.js";

// Animated count-up for score numbers. Moved out of App.jsx on 2026-09-06
// (review E16). `haptic` comes from App along the seam the screens already use.
// Reduce Motion: the number is simply there, with no wait and no count
// (motion audit item 12, 12 Dec 2026). The same helper as Draft, Top 10 and
// Mystery Race; copied, not imported, as they do.
const isCalm = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};
export function CountUp({ value, duration = 900, delay = 150, triggerHaptic = false, suffix = "", ...rest }) {
  const [display, setDisplay] = useState(() => (isCalm() ? Number(value) || 0 : 0));
  const rafRef = useRef(null);
  const startRef = useRef(null);
  useEffect(() => {
    const target = Number(value) || 0;
    if (target === 0) { setDisplay(0); return; }
    // The haptic still marks the score, at once.
    if (isCalm()) { setDisplay(target); if (triggerHaptic && typeof haptic === "function") haptic("correct"); return; }
    const timeoutId = setTimeout(() => {
      const step = (t) => {
        if (!startRef.current) startRef.current = t;
        const elapsed = t - startRef.current;
        const progress = Math.min(1, elapsed / duration);
        // easeOutCubic
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(Math.round(target * eased));
        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          setDisplay(target);
          if (triggerHaptic && typeof haptic === "function") haptic("correct");
        }
      };
      rafRef.current = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(timeoutId);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      startRef.current = null;
    };
  }, [value, duration, delay, triggerHaptic]);
  return <span {...rest}>{display}{suffix}</span>;
}


export default CountUp;
