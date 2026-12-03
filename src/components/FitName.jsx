// A name in a row of fixed height (round 7, 3 Dec 2026). Alex: every row in a
// list is the same height, and nothing ends in "...". The name is one line at
// the row's own size; one too long for that tries each of `steps` (px) on one
// line, then steps down to `small` (px) and may take a second line, which the
// row is drawn tall enough to hold. So a long name never makes its row taller.
//
// The width is measured, not guessed from the letter count: the same name fits
// at 393 and not at 320, and the phone's Larger Text moves the line again.
//
// ⚠️ NO TRANSITION ON THE NAME (.fit-name, app.css). Under Reduce Motion every
// property of every element transitions for 0.01ms (the rule at the top of
// app.css), so the font size set here to measure was still the old one when
// the width was read, and a long name kept its full size and wrapped.
import React, { useLayoutEffect, useRef, useState } from "react";

const SMALL_LH = 1.2;
// The ways to draw a name, tried in order until one fits: the row's own size on
// one line; each of `steps` (px) on one line; `small` (px) on up to two lines;
// last, as that, with a single word too long for the column allowed to break
// (seen only with Larger Text at 320: "Bournemouth" was cut at its last letter).
const styles = (steps, small) => [
  { fontSize: "", lineHeight: "", whiteSpace: "nowrap", overflowWrap: "" },
  ...steps.map((px) => ({ fontSize: `${px}px`, lineHeight: "", whiteSpace: "nowrap", overflowWrap: "" })),
  { fontSize: `${small}px`, lineHeight: String(SMALL_LH), whiteSpace: "normal", overflowWrap: "" },
  { fontSize: `${small}px`, lineHeight: String(SMALL_LH), whiteSpace: "normal", overflowWrap: "anywhere" },
];

export function FitName({ className = "", steps = [], small = 11, children }) {
  const ref = useRef(null);
  const key = steps.join(",");
  const ways = React.useMemo(() => styles(key ? key.split(",").map(Number) : [], small), [key, small]);
  const [level, setLevel] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      let next = 0;
      for (; next < ways.length; next++) {
        Object.assign(el.style, ways[next]);
        if (el.scrollWidth <= el.clientWidth + 0.5) break;
      }
      next = Math.min(next, ways.length - 1);
      Object.assign(el.style, ways[next]);
      setLevel(next);
    };
    fit();
    let ro;
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(fit);
      ro.observe(el);
    }
    // Inter can arrive after the first paint, and the fallback face is narrower;
    // the box does not change size when the face swaps, so the observer above
    // does not see it. Measure again when any font finishes loading.
    let alive = true;
    const again = () => { if (alive) fit(); };
    const fonts = typeof document !== "undefined" ? document.fonts : null;
    try { fonts?.ready?.then(again); fonts?.addEventListener?.("loadingdone", again); } catch { /* no font API */ }
    const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame(again) : 0;
    return () => {
      alive = false;
      ro?.disconnect();
      try { fonts?.removeEventListener?.("loadingdone", again); } catch { /* no font API */ }
      if (raf) cancelAnimationFrame(raf);
    };
  }, [children, ways]);
  return <span ref={ref} className={`fit-name ${className}`} style={ways[level]}>{children}</span>;
}
