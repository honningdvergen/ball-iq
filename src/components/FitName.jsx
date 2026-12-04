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
// one line; each of `steps` (px) on one line; `small` (px) on up to two lines.
const styles = (steps, small) => [
  { fontSize: "", lineHeight: "", whiteSpace: "nowrap", overflowWrap: "" },
  ...steps.map((px) => ({ fontSize: `${px}px`, lineHeight: "", whiteSpace: "nowrap", overflowWrap: "" })),
  { fontSize: `${small}px`, lineHeight: String(SMALL_LH), whiteSpace: "normal", overflowWrap: "" },
];
// Last of all, a single word wider than the column even at `small` (seen only
// with Larger Text at 320: "Bournemouth") is drawn smaller still, so the word
// stays whole. Breaking it read "Bournemout / h". Only if that cannot fit either
// may the word break. The size is a first guess from the overflow, then half a
// pixel down at a time to MIN_PX: the guess alone missed by a pixel under Larger
// Text and Bournemouth broke anyway (4 Dec 2026, Chromium at 120%, 320 wide).
const shrunk = (px) => ({ fontSize: `${px}px`, lineHeight: String(SMALL_LH), whiteSpace: "normal", overflowWrap: "" });
const broken = (px) => ({ ...shrunk(px), overflowWrap: "anywhere" });
const MIN_PX = 8;

// `lines` (optional) caps the lines a way may take: a way that wraps past it
// does not fit. `minPx` (optional) is the smallest size before a word may break
// (the vs card and the people rows on the Multiplayer tab, 4 Dec 2026: two
// lines at most, 11 at least, the house's smallest size).
export function FitName({ className = "", steps = [], small = 11, lines = 0, minPx = MIN_PX, children }) {
  const ref = useRef(null);
  const key = steps.join(",");
  const ways = React.useMemo(() => styles(key ? key.split(",").map(Number) : [], small), [key, small]);
  const [style, setStyle] = useState(ways[0]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fits = (st) => {
      Object.assign(el.style, st);
      if (el.scrollWidth > el.clientWidth + 0.5) return false;
      return !lines || st.whiteSpace === "nowrap" || el.scrollHeight <= lines * parseFloat(getComputedStyle(el).lineHeight) + 1;
    };
    const fit = () => {
      let next = ways.find(fits);
      if (!next) {
        // At `small` the widest word overflows by scrollWidth / clientWidth; the
        // size scales by the same ratio (Larger Text scales both alike).
        let px = Math.max(minPx, Math.min(small - 0.5, Math.floor((small * el.clientWidth) / el.scrollWidth * 2) / 2));
        while (px > minPx && !fits(shrunk(px))) px -= 0.5;
        next = fits(shrunk(px)) ? shrunk(px) : broken(px);
      }
      Object.assign(el.style, next);
      setStyle((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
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
  }, [children, ways, small, lines, minPx]);
  return <span ref={ref} className={`fit-name ${className}`} style={style}>{children}</span>;
}
