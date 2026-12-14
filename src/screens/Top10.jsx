// Top 10 — a ranked list of ten, three lives, name them all.
//
// Built on the same seams as TransferTrail and MysteryPlayer so it can mount
// both in the app and as an island on a static page:
//   - no import from App.jsx; haptics, sound and confetti arrive in `services`
//   - the lists (src/data/top10Lists.json) are import()ed when the screen opens, and
//     the nine-thousand-name player pool only when a player list's guess box is
//     first focused, so neither weighs on Home
//   - the finish is the shared DailyDone panel
//
// The board is two columns of five ON PURPOSE. Ten rows in one column push the
// guess box under a phone keyboard; this way the question, the box and all ten
// ranks stay visible while typing, which is the whole game.
import GameHeader, { GameLine } from "../components/GameHeader.jsx";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import ChallengeBanner from "../components/ChallengeBanner.jsx";
import { Heart, Info, Search, WifiOff } from "lucide-react";
import { useModalA11y } from "../useModalA11y.js";
import { dateToYMD } from "../lib/date.js";
import {
  TOP10_LIVES, TOP10_HINTS,
  getTop10Number,
  getTop10Id,
  gradeTop10,
  outcomeOf,
  slotIndexFor,
  nearFor,
  rankListSuggestions,
  loadTop10Day,
  saveTop10Day,
  computeTop10Streak,
  buildTop10ShareText,
  formatAsOf,
  fitTop10Board, hasLongWord,
  T10_ROW_MAX,
  top10GuessPool,
} from "../lib/top10.js";
import { resolveDailyServices } from "../games/dailyServices.js";
import { DailyDone } from "../components/DailyDone.jsx";
import { StreakChip } from "../components/StreakChip.jsx";
import { getTop10XP } from "../lib/dailyXp.js";
import { usePlayerPool } from "../lib/usePlayerPool.js";
import { rankPlayerSuggestions, suggestionSubtitle, SUGGEST_MAX } from "../lib/playerSearch.js";
import { useKeyboardAwareInput, useDropdownMaxHeight, visibleBottom } from "../lib/useKeyboardAwareInput.js";
import ResultFoot, { ReportLink } from "../components/ResultFoot.jsx";
import { MODE_ACCENT, MODE_RGB } from "../lib/accents.js";
import { t as tNow, useT } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import "./top10.css";
import { top10Detail } from "../lib/shareDetail.js";
import BackArrow from "../components/BackArrow.jsx";
import { CARD_LANDS_MS } from "../lib/celebrate.js";

const PLACEHOLDER = { player: "game.typePlayer", club: "top10.typeClub", nation: "top10.typeNation" };
const SKIN = { "--t10": MODE_ACCENT.top10, "--t10-rgb": MODE_RGB.top10 };
// How long a pick is held before the board answers. Alex, 9 Oct: "the relief
// you get when you see, oh thank God that Chad was at number seven". Relief
// needs a moment of not knowing first; long enough to feel, short enough that
// ten picks do not drag.
// Alex, 4 Dec, playing 213: "the reveal ... is a bit slow". 380 to 220: still a
// beat of not knowing, about a quarter less wait (the 260ms flip is unchanged).
const BEAT_MS = 220;
const isCalm = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};

// Where every tile, the lines under the board and each tile's number and
// words sit. Tiles and lines are measured from the board's top, so a scroll in
// between cannot read as movement; a tile's number and words from the tile's
// own top.
function boardPlaces(board) {
  if (!board || !board.parentElement) return null;
  const places = [];
  const add = (el, ref) => places.push({ el, ref, y: el.getBoundingClientRect().top - ref.getBoundingClientRect().top });
  for (const cell of board.children) {
    add(cell, board);
    for (const part of cell.children) add(part, cell);
  }
  for (let el = board.nextElementSibling; el; el = el.nextElementSibling) add(el, board);
  return places;
}

// The lists: the build's own copy, or a newer one fetched from the site and
// kept (lib/top10Remote.js), whichever is good. An installed app that holds no
// list for the day asked for goes and fetches before saying there is none: the
// first open after its bundled schedule has run out.
// `library`: the Top 10 browser, which needs every list but not today's, so an
// installed app past its bundled schedule does not refetch before drawing it.
export function useTop10Data(date, listId, { library = false } = {}) {
  const [state, setState] = useState({ data: null, failed: false });
  // `retry` loads again after a failure (the browser's Try again, 2 Dec 2026).
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => { setState({ data: null, failed: false }); setAttempt((n) => n + 1); }, []);
  useEffect(() => {
    let live = true;
    (async () => {
      // ⚠️ THE WEBSITE NEVER LOADS THE FETCHING CODE. Its own bundle is the
      // newest there is, so it has nothing to gain, and something to lose: a
      // lazy chunk that fails to load (a flaky connection, a content blocker)
      // makes the page reload itself once (main.jsx, vite:preloadError), and
      // that reload would have happened on the way INTO Top 10. On the web
      // this hook is the one import it always was.
      let native = false;
      try { native = !!window.Capacitor?.isNativePlatform?.(); } catch { /* not an app */ }
      const [bundled, remote] = await Promise.all([
        import("../data/top10Lists.json").then((m) => m.default || m),
        native ? import("../lib/top10Remote.js").catch(() => null) : null,
      ]);
      let data = remote ? remote.pickTop10Data(bundled, remote.cachedTop10()) : bundled;
      const missing = library ? false : listId ? !Object.prototype.hasOwnProperty.call(data.lists, listId) : getTop10Number(date) > data.log.length;
      if (remote && missing) {
        const got = await remote.refreshTop10({ force: true });
        data = remote.pickTop10Data(bundled, remote.cachedTop10());
        // Home was drawn before this fetch: tell the app, so its row follows.
        if (got === "updated") { try { window.dispatchEvent(new Event("biq:top10-updated")); } catch { /* fine */ } }
      }
      if (live) setState({ data, failed: false });
    })().catch(() => { if (live) setState({ data: null, failed: true }); });
    return () => { live = false; };
    // The day asked for when the screen opened decides whether to fetch; a
    // clock that passes midnight with the screen open does not fetch again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);
  return { ...state, retry };
}

// In the app, the header every game has (components/GameHeader.jsx, 30 Nov
// 2026): "Top 10" over "No. 50 · Name all ten". "Three lives." left the line:
// the hearts on the status row say it. On the static page the masthead line,
// as it always was.
// `chip`: once the result is up the streak has the corner (25 Nov 2026, as on
// Footle and the Daily 7); the title then keeps its own width and the chip
// takes what is left. During play the corner is EMPTY: the hearts moved down
// to the status row over the field (the redraw Alex approved on 28 Nov 2026,
// top10-solo-4), so lives and progress sit beside where the names are typed.
// `line`: what stands in place of the usual second line (a mate's score).
function Head({ number, sub, line = null, onBack, embedded, chip = null }) {
  const t = useT();
  if (!embedded) {
    return (
      <GameHeader title="Top 10" onBack={onBack} slot={chip} over={!!chip}>
        {line || <GameLine no={number} text={sub} />}
      </GameHeader>
    );
  }
  return (
    <div className={`t10-head is-embedded${chip ? " is-over" : ""}`}>
      {onBack && <button className="back-btn" onClick={onBack} aria-label={t("game.back")}><BackArrow /></button>}
      <div className="t10-mast">
        {number > 0 && <><b>Top 10 #{number}</b>{" · "}</>}{sub}
      </div>
      {chip}
    </div>
  );
}

// The three hearts, as they were drawn in the header: filled in the mode's
// colour for a life left, outlined grey for a life lost.
function Lives({ lives }) {
  const t = useT();
  return (
    <div className="t10-lives" role="img" aria-label={t("top10.lives", { n: lives, max: TOP10_LIVES })}>
      {Array.from({ length: TOP10_LIVES }, (_, i) => (
        <Heart key={i} size={24} strokeWidth={2.2}
          className={`t10-heart${i < lives ? "" : " is-lost"}`}
          fill={i < lives ? "currentColor" : "none"} aria-hidden="true" />
      ))}
    </div>
  );
}

// What the list counts, how ties are ordered and when it was last checked:
// behind the (i) beside the title since the redraw (28 Nov 2026), in the
// house bottom sheet (Mystery Player's), with one "Got it". Focus goes in and
// comes back to the (i) on close (useModalA11y); Escape closes it.
function AboutSheet({ list, onClose }) {
  const t = useT();
  const ref = useRef(null);
  useModalA11y({ isOpen: true, onClose, ref });
  return (
    <div className="t10-sheet-wrap">
      <div className="t10-dim" onClick={onClose} aria-hidden="true" />
      <section ref={ref} className="t10-sheet" role="dialog" aria-modal="true" aria-labelledby="t10-about-h">
        <h2 id="t10-about-h">{list.title}</h2>
        {list.note ? <p className="t10-sheet-note">{list.note}</p> : null}
        {list.asOf ? (
          <p className="t10-sheet-date">
            {t("top10.asOf", { d: formatAsOf(list.asOf) })}{list.clueLabel ? ` · ${t("top10.clue", { c: list.clueLabel.toLowerCase() })}` : ""}
          </p>
        ) : null}
        <button type="button" className="t10-sheet-ok" onClick={onClose}>{t("top10.gotIt")}</button>
      </section>
    </div>
  );
}

export default function Top10({ date = new Date(), listId, onBack, onReport, onMoreLists, services, embedded = false }) {
  const t = useT();
  const { data, failed, retry } = useTop10Data(date, listId);
  // `listId` plays one list by name instead of the day's: the door the archive
  // and the club lists will use. It has no number and never counts as a daily.
  const number = listId ? 0 : getTop10Number(date);
  // hasOwn: `?list=constructor` must be "no such list", not Object's own constructor
  const wanted = data ? (listId || getTop10Id(date, data.log)) : null;
  const list = wanted && Object.prototype.hasOwnProperty.call(data.lists, wanted) ? data.lists[wanted] : null;
  // The skeleton never said it was slow (3 Dec 2026, design errors pass): after 8 s, the same line
  // as the app's other loading screens, and a way to try again.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (data || failed) { setSlow(false); return undefined; }
    const tm = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(tm);
  }, [data, failed]);
  // On a short phone the slow line lands under the fold (320x568: "Try again" ran 528 to 580):
  // when it appears, the page moves just enough to show all of it.
  const slowRef = useRef(null);
  useEffect(() => {
    if (slow) slowRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [slow]);

  if (!data && !failed) {
    return (
      <div className="screen t10" style={SKIN} aria-busy="true">
        <Head number={number} sub={t(embedded ? "top10.sub" : "tl.nameAll")} onBack={onBack} embedded={embedded} />
        <div className="t10-board is-l" style={{ "--t10-row": `${T10_ROW_MAX}px` }} aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="t10-cell is-open is-skeleton"><span className="t10-rank">{i + 1}</span></div>
          ))}
        </div>
        {/* The kit's slow line and pill (design batch 5p, 3 Dec 2026), under the board. */}
        {slow && (
          <div ref={slowRef} role="status" className="state-slow t10-slow">
            <p className="state-body">{t("ld.slow")}</p>
            <button type="button" className="state-pill" onClick={retry}>{t("pf.retry")}</button>
          </div>
        )}
      </div>
    );
  }
  // Offline on the first open, or the lists would not come: the state card
  // (design batch 5p, 3 Dec 2026), centred on the screen under the back arrow,
  // which stays above it. The "Top 10" title line went.
  if (!list && failed) {
    return (
      <div className="screen t10" style={{ ...SKIN, padding: 24 }}>
        {onBack && <button className="back-btn t10-fail-back" onClick={onBack} aria-label={t("game.back")}><BackArrow /></button>}
        <div className="state-area is-screen">
          <div className="state-col">
            <span className="mark-well" aria-hidden="true"><WifiOff size={24} strokeWidth={2.2} /></span>
            <h2 className="state-title">{t("top10.failT")}</h2>
            <p className="state-body">{t("top10.failB")}</p>
            <button type="button" className="state-pill" onClick={retry}>{t("pf.retry")}</button>
          </div>
        </div>
      </div>
    );
  }
  // Before launch day, or past the end of the schedule a build carries: say so
  // rather than draw an empty board.
  if (!list) {
    return (
      <div className="screen t10" style={{ ...SKIN, padding: 24, textAlign: "center" }}>
        {onBack && <button className="back-btn" onClick={onBack} aria-label={t("game.back")}><BackArrow /></button>}
        <div style={{ marginTop: 60, fontSize: 20, fontWeight: 800, color: "var(--t1)" }}>Top 10</div>
        <div style={{ fontSize: 14, color: "var(--t2)", marginTop: 8 }}>
          {t("top10.soon")}
        </div>
      </div>
    );
  }
  // Keyed on the list so a day that rolls over at midnight, or a corrected
  // list, starts from that list's own saved state and never another's.
  return (
    <Top10Board key={`${list.id}:${dateToYMD(date)}`} list={list} data={data} date={date} number={number}
      byName={!!listId} onBack={onBack} onReport={onReport} onMoreLists={onMoreLists} services={services} embedded={embedded} />
  );
}

function Top10Board({ list, data, date, number, byName, onBack, onReport, onMoreLists, services, embedded }) {
  const t = useT();
  const { haptic, playSound, Confetti, GetAppCTA, dailyDone, shareCard, paysXp } = resolveDailyServices(services);
  // A list opened by name is saved under its own id, so it can never be read
  // back as a day's result (and so never feeds the streak).
  const ymd = byName ? `list_${list.id}` : dateToYMD(date);
  const isArchive = byName || ymd !== dateToYMD(new Date());

  const [day, setDay] = useState(() => {
    const saved = loadTop10Day(ymd);
    return saved && saved.id === list.id
      ? { picks: saved.picks, gaveUp: !!saved.gaveUp, hints: Array.isArray(saved.hints) ? saved.hints : [] }
      : { picks: [], gaveUp: false, hints: [] };
  });
  const [entry, setEntry] = useState("");
  const [shake, setShake] = useState(false);
  const [said, setSaid] = useState(null);     // { n, tone, text } — the last pick, in words
  const [fresh, setFresh] = useState(-1);     // the slot that was just filled
  const [armed, setArmed] = useState(false);  // "give up" needs a second tap
  const [judging, setJudging] = useState(null); // the pick being held for its beat: { name }
  const [about, setAbout] = useState(false);    // the (i) sheet: the note and the date
  // Is the player typing on a touch screen, i.e. is a keyboard up? Then the
  // board is fitted to the room above the keyboard (fitTop10Board, which has
  // the why). Otherwise it takes the room it has: Alex, in the simulator on
  // launch day, "we can probably use slightly more vertical space ... make the
  // list less compact". Focus is what starts the fitting; the keyboard's real
  // height (kbInset, from the native plugin or the visual viewport) is what
  // sizes it, so before the keyboard has risen the board is still roomy.
  const [typing, setTyping] = useState(false);
  const touch = useMemo(() => { try { return window.matchMedia("(pointer: coarse)").matches; } catch { return true; } }, []);
  const boardRef = useRef(null);
  const [fit, setFit] = useState({ row: T10_ROW_MAX, tight: false, size: "l" });
  const beat = useRef(0);
  // A pick tapped while another is held for its beat (motion audit item 26).
  const queued = useRef(null);
  // The tiles' places just before a hit fills its rank (see the slide below).
  const slideFrom = useRef(null);
  // A pick still in the air when the screen closes is dropped: the player never
  // saw its answer, so it must not be recorded.
  useEffect(() => () => clearTimeout(beat.current), []);

  const g = useMemo(() => gradeTop10(list, day), [list, day]);
  const total = list.slots.length;
  // The misses and the near misses in the order they were tried, newest first.
  const missed = useMemo(() => {
    const at = new Map(day.picks.map((p, i) => [p?.k, i]));
    return [...g.wrong, ...g.close].sort((a, b) => (at.get(b.key) ?? 0) - (at.get(a.key) ?? 0));
  }, [g.wrong, g.close, day.picks]);

  useEffect(() => {
    saveTop10Day(ymd, {
      id: list.id, status: g.done ? "done" : "playing", score: g.score,
      picks: day.picks, gaveUp: day.gaveUp, hints: day.hints || [], ...(isArchive ? { arc: 1 } : {}),
    });
  }, [ymd, list.id, day, g.done, g.score, isArchive]);

  // The shared daily-completed event, exactly once, and never for an archive
  // play: see the long notes on the same effect in TransferTrail.jsx. A list
  // already finished when the screen opens was announced then; opening it to
  // review paid its XP again every time until 12 Oct 2026.
  const announced = useRef((() => { const saved = loadTop10Day(ymd); return !!saved && saved.id === list.id && saved.status === "done"; })());
  // Finished before this screen opened: a review, so no confetti. It played on
  // every reopen of a perfect list (groundwork batch 2, 2 Dec 2026).
  const reopened = useRef(announced.current);
  // Opened to look at, not to play: tell the app so the visit is not logged as
  // an abandoned game. No XP and no scores row ride on this.
  useEffect(() => {
    if (!announced.current) return;
    try { window.dispatchEvent(new CustomEvent("biq:daily-reviewed", { detail: { game: "top10" } })); } catch { /* best effort */ }
  }, []);
  useEffect(() => {
    if (!g.done || announced.current) return;
    announced.current = true;
    if (isArchive) {
      try { window.dispatchEvent(new CustomEvent("biq:archive-completed", { detail: { game: "top10", ymd } })); } catch {}
      return;
    }
    try {
      window.dispatchEvent(new CustomEvent("biq:daily-completed", {
        detail: { positive: g.score * 2 >= total, game: "top10", won: g.perfect, score: g.score, total, attempts: Math.max(1, g.wrong.length) },
      }));
    } catch { /* best effort; never block the reveal */ }
  }, [g.done, g.perfect, g.score, g.wrong.length, total, isArchive, ymd]);

  // ── The guess box ──────────────────────────────────────────────────────────
  const { pool, ensure: ensurePool } = usePlayerPool({ extras: true });
  const playerPool = useMemo(() => {
    if (list.kind !== "player") return [];
    return top10GuessPool(list, pool, data.extras);
  }, [list, pool, data.extras]);
  const suggestions = useMemo(() => {
    if (g.done) return [];
    if (list.kind === "player") {
      return rankPlayerSuggestions(playerPool, entry, { limit: SUGGEST_MAX, exclude: g.picked })
        // The birth year alone, as on the Trail: the pool's own club is unreliable
        // ("Thierry Henry 1977 · AS Monaco") and a club under a name can answer a list.
        .map((p) => ({ key: p.id, name: p.name, sub: suggestionSubtitle(p, { club: false }) }));
    }
    return rankListSuggestions(data.pools?.[list.kind], entry, { limit: SUGGEST_MAX, exclude: g.picked });
  }, [g.done, g.picked, list.kind, playerPool, data.pools, entry]);
  const wantPool = list.kind === "player" ? ensurePool : undefined;

  const { inputRef, keepInputVisible, kbInset } = useKeyboardAwareInput();
  // Fit the board after every render while typing: the board moves whenever
  // the line above it changes or the header tightens, and the keyboard's
  // height arrives a moment after focus. Only a changed answer sets state, so
  // this settles in one or two passes and cannot loop.
  // A keyboard that has reported a height counts whatever the pointer says: a
  // phone whose primary pointer reads "fine" (a stylus, a paired mouse) would
  // otherwise keep 60pt rows under its keyboard.
  const fitting = typing && !g.done && (touch || kbInset > 0);
  const measureFit = useRef(null);
  measureFit.current = () => {
    const el = boardRef.current;
    const next = fitting && el
      ? fitTop10Board(visibleBottom(kbInset) - el.getBoundingClientRect().top - 6, fit.tight)
      : { row: T10_ROW_MAX, tight: false, size: "l" };
    if (next.row !== fit.row || next.tight !== fit.tight || next.size !== fit.size) setFit({ row: next.row, tight: next.tight, size: next.size });
  };
  useLayoutEffect(() => { measureFit.current(); });
  useEffect(() => {
    const run = () => measureFit.current && measureFit.current();
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    vv?.addEventListener("resize", run); vv?.addEventListener("scroll", run);
    window.addEventListener("resize", run);
    // The page's own scroll moves the board too, and nothing re-renders for it:
    // after a pick keepInputVisible scrolls back up, and without this the last
    // row sat 30 to 50pt under the keyboard until the next keystroke (review,
    // 12 Oct 2026, both engines).
    window.addEventListener("scroll", run, { passive: true });
    return () => {
      vv?.removeEventListener("resize", run); vv?.removeEventListener("scroll", run);
      window.removeEventListener("resize", run); window.removeEventListener("scroll", run);
    };
  }, []);
  // The tightened header is sticky while typing (so it cannot flicker), which
  // means it must be let go by hand when the keyboard goes away with the box
  // still focused (Android's back gesture). Once, on that edge only: letting it
  // go on every pass makes a short window flip it on and off.
  const kbWas = useRef(0);
  useEffect(() => {
    if (kbWas.current > 0 && kbInset === 0) setFit((f) => (f.tight ? { ...f, tight: false } : f));
    kbWas.current = kbInset;
  }, [kbInset]);
  const entryRef = useRef(null);
  const dropMax = useDropdownMaxHeight(entryRef, { kbInset });
  useEffect(() => (g.done ? undefined : keepInputVisible()), [g.score, g.wrong.length, g.close.length, g.done, keepInputVisible]);
  // A found name can need two lines where the open tile had one, and then its
  // row grows. With a keyboard up the rows are fixed (.is-fit) and nothing
  // moves; with none (Android's back gesture leaves the box focused and the
  // list open) the tiles under the row and the lines under the board fell 5px
  // at 390pt and 11px at 320pt in one frame, and the tile beside the new one
  // re-centred its number and words (measured 4 Dec 2026, WebKit and
  // Chromium). They slide there instead. The new tile is left alone: it has
  // its own flip. The neighbour's lower edge still grows in one frame: a
  // clip-path that opened it cost WebKit a 50 to 60ms frame at the flip.
  useLayoutEffect(() => {
    const from = slideFrom.current;
    slideFrom.current = null;
    if (!from || !boardRef.current || isCalm()) return;
    // Even, not front-loaded: 11px over 280ms is under 2px a frame.
    const ease = { duration: 280, easing: "cubic-bezier(0.4, 0, 0.2, 1)" };
    for (const { el, ref, y } of from) {
      if (!el.isConnected || !ref.isConnected || typeof el.animate !== "function") continue;
      if (el.classList.contains("is-new") || ref.classList.contains("is-new")) continue;
      const d = y - (el.getBoundingClientRect().top - ref.getBoundingClientRect().top);
      if (Math.abs(d) >= 0.5) el.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], ease);
    }
  }, [day.picks.length]);

  const pick = useCallback((s) => {
    // A SECOND PICK DURING THE BEAT WAITS FOR IT (motion audit item 26, 13 Dec
    // 2026). It did nothing: the tap was refused, the name stayed typed and had
    // to be tapped again. It is kept now (the latest one, if there are two) and
    // played the moment the held pick settles, through the effect below, so it
    // is judged against the board with the first pick on it. The beat is not
    // shortened, and picks still never stack on a held one.
    if (judging && s && !g.done) { queued.current = s; return; }
    if (g.done || !s || judging) return;
    const outcome = outcomeOf(list, day, s.key);
    if (outcome === "repeat") return;
    const hit = outcome === "hit";
    // A near miss costs no life, so it can never be the pick that ends a game.
    const willEnd = hit ? g.score + 1 >= total : outcome === "miss" && g.lives <= 1;
    setEntry("");
    setArmed(false);
    // Belt and braces for the keyboard: if focus did move (a browser that
    // ignores the pointer-down refusal), take it straight back while we are
    // still inside the tap, which is the only moment iOS allows it.
    if (!willEnd) { try { inputRef.current?.focus({ preventScroll: true }); } catch {} }
    const n = day.picks.length + 1;
    const settle = () => {
      // Blur BEFORE the state update that unmounts a focused input, or iOS
      // leaves the keyboard up and the page scroll-locked (see TransferTrail.jsx).
      if (willEnd) { try { document.activeElement?.blur?.(); } catch {} }
      if (hit) slideFrom.current = boardPlaces(boardRef.current);
      setJudging(null);
      setDay((d) => ({ ...d, picks: [...d.picks, { k: s.key, n: s.name }] }));
      if (hit) {
        const i = slotIndexFor(list, s.key);
        setFresh(i);
        // A list can accept a second name for a slot (Russia for the Soviet
        // Union). Say so, or the board appears to have filled in a name the
        // player never picked.
        const shown = list.slots[i].name;
        const who = shown === s.name ? s.name : tNow("top10.countsAs", { name: s.name, shown });
        // The places, "1st" … "10th", are one i18n string (top10.ords).
        setSaid({ n, tone: "hit", text: `${who}: ${tNow("top10.ords").split(" ")[i] || `${i + 1}th`}` });
        haptic("hardCorrect"); playSound("correct");
      } else {
        const near = nearFor(list, s.key);
        setFresh(-1);
        setSaid(near
          // No name in it: the player has just typed the name, and a long one
          // ("Wolverhampton Wanderers") wrapped this line and pushed the board
          // down a row while the keyboard was up.
          ? { n, tone: "near", text: tNow("top10.near", { note: near.note }) }
          : { n, tone: "miss", text: tNow("top10.miss", { name: s.name }) });
        if (near) haptic("soft");
        else { haptic("wrong"); playSound("wrong"); setShake(true); setTimeout(() => setShake(false), 300); }
      }
    };
    if (isCalm()) { settle(); return; }
    setSaid(null);
    setJudging({ name: s.name });
    haptic("soft");
    beat.current = setTimeout(settle, BEAT_MS);
  }, [g.done, g.score, g.lives, judging, list, day, total, haptic, playSound, inputRef]);
  // The waiting pick, once the held one has settled (a game that ended with it
  // drops it: pick() refuses a finished game, and a repeat as ever).
  useEffect(() => {
    if (judging || !queued.current) return;
    const s = queued.current;
    queued.current = null;
    pick(s);
  }, [judging, pick]);

  // A hint (Alex, 23 Oct: "I was stuck, need a hint", and the only way out was
  // giving up): the first letter of the highest-ranked name still open, shown
  // in its place. Up to TOP10_HINTS a game; no life is lost, but the finish and
  // the share say how many were used.
  const hints = useMemo(() => day.hints || [], [day.hints]);
  const hintable = useMemo(() => list.slots.findIndex((_, i) => !g.found[i] && !hints.includes(i)), [list, g.found, hints]);
  const takeHint = useCallback(() => {
    if (g.done || hints.length >= TOP10_HINTS || hintable < 0) return;
    haptic("soft");
    setDay((d) => ({ ...d, hints: [...(d.hints || []), hintable] }));
  }, [g.done, hints.length, hintable, haptic]);

  const giveUp = useCallback(() => {
    if (!armed) { setArmed(true); return; }
    try { document.activeElement?.blur?.(); } catch {}
    setDay((d) => ({ ...d, gaveUp: true }));
  }, [armed]);
  // An armed button that is left alone stands down, so it cannot be set off by
  // a stray tap a minute later.
  useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  // ── The finish ─────────────────────────────────────────────────────────────
  const streak = useMemo(() => (g.done && !isArchive ? computeTop10Streak(date) : 0), [g.done, isArchive, date]);
  const shareText = useMemo(
    () => (g.done ? buildTop10ShareText({ number, title: list.title, found: g.found, lives: g.lives, streak }) : ""),
    [g.done, g.found, g.lives, number, list.title, streak],
  );
  const onShare = useCallback(async () => {
    if (!shareText) return;
    // In the app the result goes as a picture (shareCardRender "top10"): the
    // emoji text came out as one long bar of blocks in a chat (23 Oct).
    if (shareCard) {
      const toast = (m) => window.dispatchEvent(new CustomEvent("biq:show-toast", { detail: m }));
      return shareCard("top10", { num: number, title: list.title, found: g.found, lives: g.lives, hints: (day.hints || []).length, deepLink: "/top10" }, { textFallback: shareText, onToast: toast });
    }
    try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return false; }
    try {
      await navigator.clipboard.writeText(shareText);
      window.dispatchEvent(new CustomEvent("biq:show-toast", { detail: `📋 ${tNow("game.copied")}` }));
    } catch {}
  }, [shareText, shareCard, number, list.title, g.found, g.lives, day.hints]);

  // The result card's words. Short, because the number sits beside them: the
  // sentences this replaced said the score again ("You found 7. The rest are
  // filled in above."). "You called it there" read oddly over a 0/10 (design
  // pass, 16 Oct 2026), so a zero says something true instead.
  //
  // THE LIST IS ON THE CARD (25 Nov 2026, the layout Footle and the Daily 7
  // ended on). Until now the board stayed above and a second green card under
  // it said the score again; Alex, shown this finish and Transfer Trail's in
  // the new layout: "Yes, both". The card carries the list's title and all
  // ten in ONE column: the rank in green if it was named and dim if it was
  // missed, the name in full, the list's own number at the right. One column
  // on purpose: in two, names were cut off ("Giovanni van Bronckh…"). The
  // names that were tried and are not in the ten keep their struck-through
  // chips, under the ten. Once the result is up the board, the heading over it
  // and its chips are not drawn (see below).
  const top10Card = !g.done ? null : {
    picture: (
      <>
        <p className="rc-q">{list.title}</p>
        <ol className={`rc-ten${g.perfect ? " is-perfect" : ""}`} aria-label={t("top10.theTen")}>
          {list.slots.map((s, i) => (
            <li key={s.key} className={g.found[i] ? undefined : "is-miss"}>
              <i>{i + 1}</i>
              <b>{s.name}</b>
              {s.clue ? <em>{s.clue}</em> : null}
            </li>
          ))}
        </ol>
        {/* role="group" is what makes the label count: an aria-label on a
            plain div is not announced (ARIA gives a generic element no
            name), so VoiceOver read these names with nothing to say they
            were the misses, and the strike-through is not spoken either.
            During play the same names sit under the visible words "Not in
            the ten:"; this is the card saying the same thing (4 Dec 2026). */}
        {(g.wrong.length > 0 || g.close.length > 0) && (
          <div className="rc-tried" role="group" aria-label={t("top10.notIn")}>
            {g.wrong.map((w) => <span key={w.key}><s>{w.name}</s></span>)}
            {g.close.map((w) => <span key={w.key} className="is-close">{w.name}<em>{` ${w.near.note.split(",")[0]}`}</em></span>)}
          </div>
        )}
      </>
    ),
    title: "Top 10", tag: number > 0 ? t("game.no", { n: number }) : null,
    score: g.score, outOf: total,
    verdict: g.perfect ? t("rc.t10All")
      : g.score === 0 ? t("rc.t10Hard")
        : g.out && g.score < 5 ? t("rc.t10Out")
          : g.score >= 8 ? t("rc.t10Near") : g.score >= 6 ? t("rc.t10Past") : g.score === 5 ? t("rc.t10Half") : t("rc.t10Tough"),
    // The list's title was the line under the verdict; it heads the ten on the
    // card now, and the XP has that place. What a perfect game adds (how clean
    // it was) and any hints used are one quiet line under the ten.
    sub: null,
    pinSub: true,
    // .rc.is-top10: a smaller score (resultCard.css), Top 10's card only.
    kind: "top10",
    note: [
      g.perfect ? (g.lives === TOP10_LIVES ? t("rc.t10Clean") : t("rc.t10Spare", { count: g.lives })) : null,
      hints.length > 0 ? t(hints.length === 1 ? "top10.hintsOne" : "top10.hintsN", { n: hints.length }) : null,
    ].filter(Boolean).join(" · ") || null,
    // The button says the score ("Share my 7/10") except on a 0 or a 1, where
    // it is "Share my result": the Daily 7's rule for its lowest band.
    plainShare: g.score <= 1,
    // A list from the archive or the library pays nothing: only a host that
    // really pays says so (`paysXp`, the app's DAILY_SERVICES).
    xp: isArchive || !paysXp ? 0 : getTop10XP(g.score, g.perfect),
  };
  // The app's one streak; where there is none, Top 10's own.
  const finishStreak = dailyDone?.streak || { count: streak, label: t("dd.l.top10") };
  // ⚠️ THE FINISH SAID THE SCORE THREE TIMES: here ("1 of 10"), on the count
  // beside the date ("1/10") and in the large figure under the board (13 Oct
  // 2026). The large figure is the one; the header names the state and the
  // count is for a game still being played.
  const sub = t(g.done ? (g.perfect ? "top10.perfect" : "top10.full") : embedded ? "top10.sub" : "tl.nameAll");

  return (
    <div className={`screen t10${fit.tight ? " is-tight" : ""}`} style={{ ...SKIN, paddingBottom: kbInset ? 20 + kbInset : "var(--foot-clear, 20px)" }}>
      {/* A perfect list stays a confetti moment (motion batch E, item 10, 14 Dec 2026); it starts as the card lands. */}
      {g.perfect && Confetti && !reopened.current ? <Confetti delay={CARD_LANDS_MS} /> : null}
      {/* A mate's score takes the whole second line; its number is still read out. */}
      <Head number={number} sub={sub} onBack={onBack} embedded={embedded}
        line={isArchive || embedded ? null : (
          <ChallengeBanner game="top10" edition={number} finished={g.done} before={<span className="sr-only">{t("game.no", { n: number })}</span>}>
            <GameLine no={number} text={sub} />
          </ChallengeBanner>
        )}
        chip={g.done ? <StreakChip streak={finishStreak} isArchive={isArchive} floor /> : null} />

      {/* ONCE THE RESULT IS UP THE BOARD IS NOT DRAWN (25 Nov 2026): the title
          and all ten are on the result card below (top10Card.picture), so the
          result is on screen once. What the heading said about the list (its
          date, what counts, how ties are ordered) is the quiet line at the foot
          of the screen, beside the way to tell us the list is wrong. */}
      {!g.done && (
      <div className="t10-q">
        {/* THE REDRAW (28 Nov 2026, top10-solo-4, "Yes, build it"): the title
            with an (i) beside it. What counts, how level entries are ordered
            and the date the list was checked are behind the (i): a ranked
            list is unfair without them ("since when?", "why is he above
            him?"), but they no longer take three lines over the field. */}
        <div className="t10-q-row">
          <h2 className="t10-q-title">{list.title}</h2>
          {(list.note || list.asOf) ? (
            <button type="button" className="t10-info" onClick={() => setAbout(true)}
              aria-label={t("top10.about")} aria-haspopup="dialog" aria-expanded={about}>
              <Info size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {/* ONE STATUS ROW over the field: the lives on the left, the count on
            the right. No progress strip (Alex, 13 Oct 2026, and again on 28
            Nov: "no row of ten pips"): the board is the progress. */}
        <div className="t10-q-meta">
          <Lives lives={g.lives} />
          <span className="t10-q-count">{t("top10.count", { n: g.score, total })}</span>
        </div>
      </div>
      )}
      {about && !g.done && <AboutSheet list={list} onClose={() => setAbout(false)} />}

      {!g.done && (
        <>
          <div ref={entryRef} className={`t10-entry${shake ? " is-shake" : ""}`}>
            <Search className="t10-entry-icon" size={20} strokeWidth={2.2} aria-hidden="true" />
            <input
              ref={inputRef}
              className="t10-input"
              value={entry}
              onFocus={() => { wantPool?.(); setTyping(true); }}
              onBlur={() => setTyping(false)}
              onChange={(e) => { wantPool?.(); setEntry(e.target.value); }}
              onKeyDown={(e) => { if (e.key === "Enter" && suggestions[0]) pick(suggestions[0]); }}
              placeholder={PLACEHOLDER[list.kind] && t(PLACEHOLDER[list.kind])}
              aria-label={t("game.yourGuess")}
              autoCapitalize="words" autoCorrect="off" autoComplete="off" spellCheck={false}
              enterKeyHint="go"
            />
            {suggestions.length > 0 && (
              <div className="t10-drop" style={{ maxHeight: dropMax }}>
                {suggestions.map((s) => (
                  <button key={s.key} type="button" className="t10-opt"
                    // ⚠️ SEEN IN THE SIMULATOR, 2026-10-09: tapping a suggestion
                    // moved focus to the button, iOS dropped the keyboard, and the
                    // next guess needed a tap on the box first. Ten names, ten
                    // extra taps. Refusing the focus change on pointer-down keeps
                    // the box focused and the keyboard up; the click still fires.
                    onPointerDown={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(s)}>
                    <span className="t10-opt-name">{s.name}</span>
                    {s.sub ? <span className="t10-opt-sub">{s.sub}</span> : null}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className={`t10-say${judging ? " is-wait" : said ? ` is-${said.tone}` : ""}`} aria-live="polite">
            {judging
              ? <span key="wait">{judging.name}</span>
              : said ? <span key={said.n}>{said.text}</span> : null}
          </div>
        </>
      )}

      {!g.done && (
      <div ref={boardRef} className={`t10-board is-${fit.size}${fitting && kbInset > 0 ? " is-fit" : ""}${judging ? " is-wait" : ""}`} style={{ "--t10-row": `${fit.row}px` }} role="list" aria-label={t("top10.theTen")}>
        {list.slots.map((s, i) => {
          const found = g.found[i];
          return (
            <div key={s.key} role="listitem"
              className={`t10-cell ${found ? "is-found" : "is-open"}${i === fresh && found ? " is-new" : ""}`}
              style={{ "--t10-i": i }}>
              {/* One look for every found rank (28 Nov 2026): no gold, silver or bronze. */}
              <span className="t10-rank">{i + 1}</span>
              <span className="t10-body">
                {found && <span className={`t10-name${hasLongWord(s.name) ? " is-long" : ""}${s.name.length >= 15 ? " is-wide" : ""}`}>{s.name}</span>}
                {/* A written line when the list has one (4 Dec), the first letter otherwise. */}
                {!found && hints.includes(i) && (s.hint
                  ? <span className="t10-name is-hint is-line">{s.hint}</span>
                  : <span className="t10-name is-hint">{`${s.name.charAt(0)}…`}</span>)}
                {s.clue ? <span className="t10-clue">{s.clue}</span> : null}
              </span>
            </div>
          );
        })}
      </div>
      )}

      {/* The names tried that are not in the ten: one plain line, newest
          first, as in Top 10 in turns (28 Nov 2026; no struck-through chips).
          A near miss (11th, 12th…) keeps its place word in yellow. */}
      {!g.done && missed.length > 0 && (
        <p className="t10-wrong">
          <span className="t10-wrong-l">{t("top10.notIn")}: </span>
          {missed.map((w, j) => (
            <span key={w.key} className="t10-wrong-n">
              {w.name}{w.near ? <em>{` ${w.near.note.split(",")[0]}`}</em> : null}{j < missed.length - 1 ? ", " : ""}
            </span>
          ))}
        </p>
      )}

      {/* Two equal quiet pills (28 Nov 2026). A hint that has run out keeps
          its place, disabled, so the pair stays balanced. "Show me the list"
          still needs a second tap. */}
      {!g.done && (
        <div className="t10-help">
          {hints.length < TOP10_HINTS && hintable >= 0 ? (
            <button type="button" className="t10-hint" onClick={takeHint}>
              {t("top10.hintLeft", { n: TOP10_HINTS - hints.length })}
            </button>
          ) : (
            <button type="button" className="t10-hint" disabled>{t("top10.noHints")}</button>
          )}
          <button type="button" className={`t10-ghost${armed ? " is-armed" : ""}`} onClick={giveUp}>
            {t(armed ? "top10.giveUpArmed" : "top10.showList")}
          </button>
        </div>
      )}

      {g.done && (
        /* THE FINISH AS ONE OBJECT (25 Nov 2026): the card with the ten and one
           quiet Share button, then the caption, the other dailies as one list
           and the quiet lines (components/DailyDone.jsx, layout "one", which
           has the why). */
        <div className="t10-result">
          <DailyDone
            game="top10"
            fresh={!reopened.current}
            card={top10Card}
            layout="one"
            xpTotal={dailyDone?.xpTotal}
            shareDetail={top10Detail(g.found)}
            edition={number}
            won
            bucket={g.score}
            isArchive={isArchive}
            streak={finishStreak}
            promoted={dailyDone?.promoted}
            onShare={onShare}
            remind={dailyDone?.remind}
            nextUp={dailyDone?.nextUp || []}
            day={dailyDone?.day}
            save={dailyDone?.save}
            GetAppCTA={GetAppCTA}
            track={dailyDone?.track}
          />
          {/* The way out, as the quiet filled pill, with more lists beside it. */}
          <ResultFoot onHome={onBack} pill
            more={onMoreLists ? { label: t("top10.more"), onClick: onMoreLists } : null} />
          {/* What counts, and how level entries are ordered. A ranked list is
              unfair without it: "since when?" and "why is he above him?" are
              the two things a fan will ask of the answer. */}
          <p className="t10-about">
            {t("top10.asOf", { d: formatAsOf(list.asOf) })}{list.note ? `. ${list.note}` : ""}
          </p>
          {/* A wrong list is unfalsifiable from inside the game: the player
              cannot tell a name they forgot from a name we got wrong. */}
          <ReportLink thing="List" onReport={onReport}
            info={{
              id: `top10:${list.id}`,
              q: `Top 10 ${number ? `#${number}` : `list ${list.id}`} — ${list.title} (as of ${list.asOf}): ${list.slots.map((s, i) => `${i + 1}. ${s.name}`).join(", ")}`,
              picked: null,
              correct: null,
              mode: "top10",
            }} />
        </div>
      )}
    </div>
  );
}
