// A NAME IS FITTED, NEVER CUT, AND A ROW NEVER GROWS ON ITS OWN (3 Dec 2026, round 7).
//
// Pass and play's two lazy modes (Top 10 in turns and the Mystery Player race)
// print players' names in chips and list names in rows that used to end in "…"
// when they did not fit. Alex turned down letting one row wrap and grow ("i hate
// when lines have different spacing, 8 is bigger than 7 and 9"). So a name that
// does not fit first takes a smaller step on one line, and only then wraps, and
// a list's rows all take one height. Everything here is decided by measured
// width (the phone's text size included), before the first paint and again
// whenever the width changes. DOM only: React never redraws over it, because
// the data attributes set here are none of React's.
import { useLayoutEffect, useRef } from "react";

const textWidth = (el) => {
  const r = document.createRange();
  r.selectNodeContents(el);
  return r.getBoundingClientRect().width;
};
/** The text is wider than its box (measured on the text itself, which WebKit's scrollWidth is not).
 *  No slack: a name 0.4px too wide still drew its "…" at large text. */
export const overflows = (el) => textWidth(el) > el.getBoundingClientRect().width + 0.02;

/** The widest word of a one-line name (a word ends at a space or after a hyphen), measured as drawn. */
const widestWord = (el) => {
  const n = el.firstChild;
  if (!n || n.nodeType !== 3) return 0;
  const r = document.createRange();
  let max = 0;
  for (const m of n.data.matchAll(/[^\s-]+-?|-/g)) {
    r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
    max = Math.max(max, r.getBoundingClientRect().width);
  }
  return max;
};

/**
 * The chips' names (top10Turns.css .tt-sc-t b): the chip's own size on one
 * line; else every chip's name takes the 13.5 step (data-fit="s"), so two
 * names side by side are never two sizes, and the chip keeps today's look.
 * With `narrow` (Top 10 in turns' two chips), a name that still does not fit
 * gives both chips the narrow layout (data-narrow on the row): the disc goes,
 * so the name has the room up to the count, at its own size; then the 13.5
 * step again. A name that still does
 * not fit runs to two lines (data-fit="w"); if one of its words alone is wider
 * than the chip, every name takes 11 and wraps between words (data-fit="x").
 */
export function fitChipNames(row, { narrow = false } = {}) {
  if (!row) return;
  const names = [...row.querySelectorAll(".tt-sc-t b")];
  delete row.dataset.narrow;
  for (const b of names) delete b.dataset.fit;
  if (!names.some(overflows)) return;
  for (const b of names) b.dataset.fit = "s";
  if (!names.some(overflows)) return;
  if (narrow) {
    for (const b of names) delete b.dataset.fit;
    row.dataset.narrow = "";
    if (!names.some(overflows)) return;
    for (const b of names) b.dataset.fit = "s";
  }
  // A single word wider than its box would break inside the word ("Wilhelmin" /
  // "a", large text at 320): every chip's name then takes 11, the house's
  // smallest size, and wraps only between words.
  if (names.some((b) => widestWord(b) > b.getBoundingClientRect().width + 0.02)) {
    for (const b of names) b.dataset.fit = "x";
    return;
  }
  for (const b of names) if (overflows(b)) b.dataset.fit = "w";
}

/**
 * Top 10 in turns' ten rows (top10Turns.css .tt-r). Every name is measured up
 * front from the list itself, hidden or found, in a hidden copy of a found
 * row (its disc and its figure beside it), so nothing changes as names land.
 * ONE SIZE PER LIST: 16 on one line when every name fits; else every name
 * takes 13.5 (data-fit="s"; a list of mixed sizes looked ragged at 320), and
 * a name that still does not fit runs to two lines at 13.5 in the same row
 * (data-fit="w"). If one of those still needs a taller row (very large text),
 * every row takes that height (data-tall, --tt-rh).
 */
export function fitTenRows(section, slots) {
  if (!section || !Array.isArray(slots)) return;
  const rows = [...section.children].filter((r) => r.classList.contains("tt-r"));
  if (!rows.length) return;
  delete section.dataset.tall;
  section.style.removeProperty("--tt-rh");
  const probe = document.createElement("div");
  probe.className = "tt-r got tt-probe";
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;left:0;right:0;top:0;visibility:hidden;pointer-events:none;";
  probe.innerHTML = '<u>10</u><b class="tt-nm"></b><span class="tt-tail"><span class="pp-disc" style="width:22px;height:22px"></span></span><i></i>';
  section.appendChild(probe);
  const b = probe.querySelector("b");
  const i = probe.querySelector("i");
  const put = (s) => { b.textContent = s?.name || ""; i.textContent = s?.clue || ""; };
  const level = slots.map((s) => {
    put(s);
    delete probe.dataset.fit;
    if (!overflows(b)) return 0;
    probe.dataset.fit = "s";
    return overflows(b) ? 2 : 1;
  });
  const any = level.some((l) => l > 0);
  rows.forEach((r, k) => {
    if (level[k] === 2) r.dataset.fit = "w";
    else if (any) r.dataset.fit = "s";
    else delete r.dataset.fit;
  });
  if (level.includes(2)) {
    probe.dataset.fit = "w";
    probe.style.height = "auto";
    probe.style.paddingTop = "7px";
    probe.style.paddingBottom = "7px";
    let need = 0;
    slots.forEach((s, k) => { if (level[k] === 2) { put(s); need = Math.max(need, probe.getBoundingClientRect().height); } });
    const box = rows[0].getBoundingClientRect();
    if (need > box.height + 0.5) {
      const z = box.width / (rows[0].offsetWidth || box.width) || 1;
      section.style.setProperty("--tt-rh", `${Math.ceil(need / z)}px`);
      section.dataset.tall = "";
    }
  }
  probe.remove();
}

/**
 * A field's prompt (its placeholder) at the largest of `steps` (px, the
 * field's own size first) that fits on its line, set as --ph-fs on the input
 * for its ::placeholder (mysteryRace.css). The prompt cannot be measured
 * itself, so a hidden copy is, at each step's size as written: the phone's
 * Larger Text grows the copy as it grows the field, so the copy's width is the
 * prompt's. None fitting leaves the smallest. What is typed keeps the field's size.
 */
export function fitPlaceholder(input, steps) {
  if (!input || !steps?.length) return;
  input.style.removeProperty("--ph-fs");
  const text = input.placeholder;
  if (!text) return;
  const cs = getComputedStyle(input);
  const room = input.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;white-space:pre;";
  probe.style.fontFamily = cs.fontFamily;
  probe.style.fontWeight = cs.fontWeight;
  probe.style.letterSpacing = cs.letterSpacing;
  probe.textContent = text;
  (input.parentElement || document.body).appendChild(probe);
  let pick = steps[steps.length - 1];
  for (const px of steps) {
    probe.style.fontSize = `${px}px`;
    if (probe.getBoundingClientRect().width <= room + 0.02) { pick = px; break; }
  }
  probe.remove();
  if (pick !== steps[0]) input.style.setProperty("--ph-fs", `${pick}px`);
}

/**
 * Runs `fit(el)` before the first paint, again when `deps` change, when the
 * element's width changes and once the font is in. Only a change of WIDTH
 * refits: the fit can change the element's height.
 */
export function useWidthFit(ref, fit, deps) {
  const latest = useRef(fit);
  latest.current = fit;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    latest.current(el);
    let w = -1;
    let ro = null;
    try {
      ro = new ResizeObserver((entries) => {
        const nw = entries[0]?.contentRect?.width;
        if (nw === w) return;
        const first = w === -1;
        w = nw;
        if (!first) latest.current(el);
      });
      ro.observe(el);
    } catch { /* old WebViews: fitted when deps change */ }
    let live = true;
    document.fonts?.ready?.then(() => { if (live) latest.current(el); });
    return () => { live = false; ro?.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
