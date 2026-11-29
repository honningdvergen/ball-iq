import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { ClipboardList, Route, UserRoundSearch, ListOrdered, Flame, X, Play, Check, HeartCrack, Shield, Bell, Settings, Target } from "lucide-react";
import { Confetti } from "../components/Confetti.jsx";
import { haptic } from "../lib/feedback.js";
import { dateToYMD, msToNextLocalMidnight } from '../lib/date.js';
import { localDayNow } from "../lib/streak.js";
import { countdownText } from '../i18n/names.js';
import { footleAnswerFor } from "../lib/wordle.js";
// lib/trailDay.js, never lib/trail.js: that one is every Trail career (Home's eager budget).
import { hasTrailOn } from "../lib/trailDay.js";
import { answerIdForDay, mysteryDayIndex, MYSTERY_ENABLED } from "../lib/mysteryPlayer.js";
import MYSTERY_SCHEDULE from "../data/mysterySchedule.json";
import { isTop10Live } from "../lib/top10.js";
import { FOOTLE_SHORT } from "../lib/modeCopy.js";
import { MODE_ACCENT, MODE_RGB } from '../lib/accents.js';
// Ballpark, a fifth column in a preview build only (BALLPARK_LIVE): its days
// read from its save, without its question bank.
import { BALLPARK_LIVE } from "../lib/ballparkPreview.js";
import { ballparkHistory, BALLPARK_ANCHOR_DAY, BALLPARK_ACCENT, BALLPARK_RGB } from "../lib/ballparkSave.js";
import { t, useT, useLang, isLangLoaded, fmtLocale, fmtFixed } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { rich } from "../i18n/rich.jsx";
import "./history.css"; // the phone layout's measures on the kit; rides in this tab's chunk

// Shared monospace stack for tabular numerals (countdown, scores). Mirrors the
// inline font used by the mobile markup so the >=1024 desktop layout renders
// identical figures.
// Scores are set in the app's own face with tabular figures, not the mono
// one: JetBrains Mono's zero is slashed, and at chip size "0/10" read as
// "8/10" (Alex, from his phone, 13 Oct 2026). The name is kept; every use
// already sets tabular-nums or sits in a fixed-width chip.
const MONO = "var(--font)";

// msToNextLocalMidnight + formatCountdown moved to lib/date.js on 2026-08-23
// so the Mystery result screen can show the same countdown. One definition;
// two surfaces cannot drift about when tomorrow starts.
// Kept in step with HomeScreen's greeting — 00:00-04:59 is not "morning".

// Sprint #24 V2 helpers — the tactics card subtitle + form-row right
// label encode 5 edge cases the brief calls out: zero history, mid-
// streak, at PB, beyond PB, plus the single-day bootstrap. Keep them
// pure functions so the JSX stays readable and these are unit-testable
// in isolation if/when needed.
function tacticsSubtitle(unbeaten, bestUnbeaten) {
  if (unbeaten === 0) return "Start your streak today";
  const unit = unbeaten === 1 ? "day in a row" : "days in a row";
  if (unbeaten > bestUnbeaten) return `${unit} · new best!`;
  return unit;
}
function tacticsPbDistance(unbeaten, bestUnbeaten) {
  if (unbeaten === 0 || bestUnbeaten === 0) return "";
  if (unbeaten > bestUnbeaten) return `+${unbeaten - bestUnbeaten} over best`;
  if (unbeaten === bestUnbeaten) return "at your best";
  return `${bestUnbeaten - unbeaten} to your best`;
}

// Was there a Trail / Mystery puzzle on this day at all? Both modes launched
// AFTER Footle and the Daily 7, so a naive column would print "—" (which reads
// as "you missed it") for days when the mode did not exist yet. Both answer
// look-ups already return null outside their schedule, so they are the honest
// gate — a blank cell, not a dash. Module scope so the memos below don't
// re-run on every render.
//
// ⚠️ noon() is now REDUNDANT for Mystery and kept for the Trail. It existed
// because mysteryDayIndex floored a UTC millisecond count, so local midnight in
// a UTC+ zone landed on the previous UTC day and the first Mystery rendered as
// "not available". mysteryDayIndex now reads the LOCAL calendar date, so noon
// and midnight of the same local day give the same index. Left in place rather
// than unpicked from the call sites: it is a no-op for Mystery and still the
// safe input for anything date-shaped.
function trailLiveOn(d) {
  try { return hasTrailOn(d); } catch { return false; }
}
function mysteryLiveOn(d) {
  if (!MYSTERY_ENABLED) return false;
  try { return !!answerIdForDay(MYSTERY_SCHEDULE, mysteryDayIndex(d)); } catch { return false; }
}
// THE FOURTH DAILY CHANGES BY DAY. Top 10 took Mystery Player's place (Alex,
// 9 Oct 2026). On a day Top 10 has a list it is the fourth game here and
// Mystery is a side mode; on every day before that, Mystery was. Each row
// therefore asks this about ITS OWN day, so a week-old row still shows the
// Mystery result the player earned, under the column Top 10 now heads.
function top10LiveOn(d) {
  try { return isTop10Live(d); } catch { return false; }
}
// Ballpark had numbers from its first day on (lib/ballparkSave.js), in a
// preview build only. `d` is a local noon, as for the others.
function BALLPARK_LIVEOn(d) {
  if (!BALLPARK_LIVE) return false;
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000) >= BALLPARK_ANCHOR_DAY;
}
function noon(t) {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
}

// Footle's mark is a lettermark, the other three are lucide glyphs painted with
// currentColor — so the caller sets colour on the wrapper, not here.
function ModeGlyph({ mode, size = 22 }) {
  if (mode === "footle") {
    return <span style={{ width: 26, height: 26, borderRadius: 7, background: "var(--accent)", color: "var(--grn-ink)", fontWeight: 800, fontSize: 15, display: "inline-flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>F</span>;
  }
  if (mode === "daily7") return <ClipboardList size={size} strokeWidth={2} />;
  if (mode === "trail") return <Route size={size} strokeWidth={2} />;
  if (mode === "top10") return <ListOrdered size={size} strokeWidth={2} />;
  if (mode === "ballpark") return <Target size={size} strokeWidth={2} />;
  // ⚠️ Must match Home's More Modes grid. `Search` was both this glyph AND
  // the icon inside Mystery's own search field, so the mode was identified
  // by the same mark as one of its controls.
  return <UserRoundSearch size={size} strokeWidth={2} />;
}

// Recent-days column width. Four modes share the row that two used to have.
// 44 held a "5/7" pill, but four "Play" pills at 44 sat 4pt apart and read as
// one control (Alex, 2026-09-09: "the 4 play buttons sit a bit too close").
// 54 gives each pill ~11pt of air and still leaves ~97pt of a 375pt phone for
// the date column, where "Yesterday" needs ~70.
// 26 Nov 2026: on a phone this is the column's WIDEST (history.css takes it as
// --hs-colmax). Under 377 wide the four columns give way, never under the 44 a
// thumb needs (53.5 each at 375, 44 at 320), so the day's name keeps its room:
// the old fixed 54 left it 34 at 320, and "Yesterday" ran under the first score.
const COL_W = 54;

// A game's colour for the kit's wells, pills and play buttons (app.css reads
// --mode and --mode-rgb on a row; history.css on a play button).
// Ballpark's colour is its own (lib/ballparkSave.js), not in lib/accents.js.
const modeVars = (key) => (key === "ballpark"
  ? { "--mode": BALLPARK_ACCENT, "--mode-rgb": BALLPARK_RGB }
  : { "--mode": MODE_ACCENT[key], "--mode-rgb": MODE_RGB[key] });

const MODE_LABEL = { footle: "Footle", daily7: "Daily 7", trail: "Transfer Trail", mystery: "Mystery Player", top10: "Top 10", ballpark: "Ballpark" };

// Local yesterday, at NOON — the same guard the availability checks use, so a
// UTC-offset device cannot land on the wrong side of a date boundary.
function yesterday() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12, 0, 0, 0);
}

// One Recent-days cell. Five states, not two — a mode that did not EXIST that
// day must not render the same "—" as a day the user skipped, and Mystery has
// no lose state so an abandoned board is "open", never a red ✗.
//
// `glyph` names the game when the cell is NOT the game its column is headed by:
// a Mystery result from before Top 10 took the fourth column. Without the mark
// a violet "4" under "TOP 10" reads as a Top 10 score.
function ScoreCell({ state, text, theme, w = COL_W, glyph = null }) {
  const base = { width: w, display: "inline-flex", justifyContent: "center", flexShrink: 0 };
  if (state === "off") return <span style={base} aria-hidden="true" />;
  return (
    <span style={base} aria-hidden="true">
      {state === "win"
        ? <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "3px 8px", borderRadius: 999, background: theme.chipBg, fontFamily: MONO, fontSize: 11.5, fontWeight: 800, color: theme.fg, fontVariantNumeric: "tabular-nums" }}>{glyph ? <ModeGlyph mode={glyph} size={11} /> : null}{text}</span>
        : state === "miss"
        ? <span style={{ display: "inline-flex", color: "#FF6B6B" }} aria-label={t("gc.missed")}><X size={14} strokeWidth={2.6} /></span>
        : state === "open"
        ? <span style={{ fontSize: 13, fontWeight: 700, color: "var(--t3)" }}>·</span>
        : <span style={{ fontSize: 13, fontWeight: 700, color: "#3E4150" }}>—</span>}
    </span>
  );
}

// YESTERDAY'S un-played cell becomes a replay control. Only yesterday's.
//
// HISTORY OF THIS RULE. A2 (2026-08-17) made yesterday replayable. afe7342
// (2026-08-20) widened it to the whole 14-day table once arc-stamped saves
// kept archive plays out of streaks. Alex, from his phone, 2026-09-09: "I
// believe we agreed people were not supposed to replay challenges from
// previous days" — and he is right about the product even though the streak
// accounting was sound: fourteen rows of controls made HISTORY look like a
// control panel, and "come back tomorrow" means something only if yesterday
// is the one door left open. The DayComplete panel below was always
// yesterday-only; the table now agrees with it. Older unplayed days print "—".
//
// THE CONTROL SAYS "PLAY". The ↺-in-a-circle it replaces read as a DONE mark
// beside the win pills — Alex: "not really obvious that you can tap". A word
// in the mode's own button colour is unambiguous, and four letters fit the
// 44pt column.
//
// ⚠️ A replay does NOT tick the streak or pay XP (guarded in each mode's own
// screen). It fills the board because that IS a true record; letting it move
// the streak would make the streak farmable and undo the point of it.
function ReplayCell({ w, theme, label, onTap }) {
  return (
    <span style={{ width: w, flexShrink: 0, display: "inline-flex", justifyContent: "center" }}>
      <button onClick={onTap} aria-label={label} title={label}
        style={{ display: "inline-flex", alignItems: "center", justifyContent: "center",
          height: 26, padding: "0 8px", borderRadius: 999, background: theme.btnBg,
          border: theme.btnBd, fontSize: 11.5, fontWeight: 800, color: theme.fg,
          letterSpacing: 0.1, cursor: "pointer", fontFamily: "inherit", lineHeight: 1 }}>{t("common.play")}</button>
    </span>
  );
}

// ONE CELL OF THE PHONE'S LIST (history.css). The wide window keeps ScoreCell
// and ReplayCell above. Drawn for the sixth time on 26 Nov 2026, after Alex
// said of the first build "the scores are a bit confusing": a Footle "3" and a
// Trail "2" were guesses USED (lower is better) beside a Daily 7 "6/7" and a
// Top 10 "7/10", things GOT (higher is better), with no word to tell them
// apart, and four game colours on every row. So:
//   - Footle, Transfer Trail and Mystery Player are solved or not: a green
//     tick, or the red cross. NEVER a number. (How many guesses it took is on
//     the game's own finish and in the row's sentence for a screen reader.)
//   - Daily 7 and Top 10 keep their score, in white, with "/7" or "/10" small
//     and grey beside it, so the eye reads 6, 5, 4 down a column.
//   - started and never finished is a small grey dot, not played is a short
//     grey dash, and a game with no answer that day is empty.
// Colour now says how it went (green solved, red missed). Which game a column
// is comes from the tile at its head (HeadTile), and the four game colours
// are on those tiles and on the play buttons only.
export function cellMark(c) {
  if (c.state === "play") return "play";
  if (c.state === "win") return c.score ? "score" : "tick";
  if (c.state === "miss") return "cross";
  if (c.state === "open") return "dot";
  if (c.state === "none") return "dash";
  return "empty";
}
// With `onTap` the cell is a button. On Today it carries a round tinted well:
// the one loud thing in the list. On Yesterday (`bare`) it is the arrow alone,
// so a player who skipped both days sees one row of buttons, not two. Either
// way the button is the whole column wide and 48 of the row's 52 high, more
// than the 44 a thumb needs; the well is 36 to the eye. `glyph` is Mystery
// Player's small mark, on a result from before Top 10 took the fourth column.
function DayCell({ c, glyph = null, onTap = null, bare = false, label = "" }) {
  if (onTap) {
    return (
      <button type="button" className={bare ? "hs-play is-bare" : "hs-play"} style={modeVars(c.key)} onClick={onTap} aria-label={label} title={label}>
        <span aria-hidden="true"><Play size={13} strokeWidth={1.5} fill="currentColor" /></span>
      </button>
    );
  }
  const mark = cellMark(c);
  return (
    <span className="hs-c" aria-hidden="true">
      {mark === "tick" ? <>{glyph ? <span className="hs-of" style={{ color: c.theme.fg }}><ModeGlyph mode={glyph} size={13} /></span> : null}<Check className="hs-ok" size={18} strokeWidth={2.8} /></>
        : mark === "score" ? <><b>{c.score[0]}</b><i>/{c.score[1]}</i></>
        : mark === "cross" ? <X className="hs-x" size={16} strokeWidth={2.6} />
        : mark === "dot" ? <u />
        : mark === "dash" ? <s />
        : null}
    </span>
  );
}

// THE HEAD OF A COLUMN (26 Nov 2026): the game's own icon in a small tinted
// tile, in the game's colour. It was the game's name in coloured capitals on
// the label's line, where "FOOTLE" and "DAILY 7" all but touched on a small
// phone. The icons are the ones the app already uses for these games (the
// Footle letter, and ModeGlyph's lucide marks). The words are gone from the
// screen, so each tile is an image with the game's name.
function HeadTile({ mode }) {
  return (
    <span className="hs-c">
      <span className="hs-tile" role="img" aria-label={MODE_LABEL[mode]} title={MODE_LABEL[mode]} style={modeVars(mode)}>
        {mode === "footle" ? <b aria-hidden="true">F</b> : <ModeGlyph mode={mode} size={15} />}
      </span>
    </span>
  );
}

// A DAY'S NAME, ONE LINE (26 Nov 2026). Alex, of "Today" over "Nov 25": "do
// we bother having the date under today". Today and Yesterday are their word
// alone; an older day is its weekday and its short date, in the phone's own
// order ("Tue 24 Nov", "Tue Nov 24", "mar 24 nov"). Two parts on purpose:
// where both do not fit beside the four columns (a long locale on the
// smallest phone) history.css lets the weekday go and keeps the date.
export function dayLabel(m) {
  return m.isToday || m.isYesterday ? [m.dateLabel] : [m.dateLabel, m.dateSub];
}
// FIVE COLUMNS (a preview build, Ballpark the fifth; 29 Nov 2026): the name has
// less room, and under 360 wide "Yesterday" does not fit either. There it shows
// its short date like the older days (history.css), so with five columns its
// name carries the date as a second part, hidden until then. Four columns
// render exactly as before: `five` is false and nothing here changes.
function DayName({ m, five = false }) {
  if (five && m.isYesterday) {
    return <span className="hs-day"><span className="hs-yday">{m.dateLabel}</span><span className="hs-yday-date">{m.dateSub}</span></span>;
  }
  return <span className="hs-day">{dayLabel(m).map((part, i) => <span key={i}>{part}</span>)}</span>;
}
// IS THIS PHONE'S OWN WAY OF WRITING A DAY LONG? In English the app prints dates
// as the phone does (i18n/index.js, fmtLocaleEnglish), and a Norwegian phone
// writes "man. 23. nov.": 13 letters where "Mon 23 Nov" has 10 and the longest
// in English or Spanish has 11 ("dom 13 sept"). On a phone under 390 wide such
// a name does not fit beside the four columns; left to the line itself, Monday
// lost its weekday and Friday kept it (seen in WebKit at 375, 26 Nov 2026). So
// the list is told, and history.css then shows every older day there as its
// date alone: one way down the whole list.
export function longDayNames(days) {
  return (days || []).some((m) => dayLabel(m).join(" ").length > 11);
}

// One tint per mode, shared by the mobile cards, the desktop cards and the
// Recent-days column heads so the same puzzle is never two different colours.
// THREE hues, not four: the palette pass deliberately unloaded colour, and a
// fourth would read as a rainbow. Mystery takes a neutral treatment instead —
// which suits it (the unknown has no colour) and matches the user's own ranking
// of it as the quietest of the four.
const MODE_THEME = {
  footle: {
    fg: MODE_ACCENT.footle, head: MODE_ACCENT.footle,
    card: "linear-gradient(120deg,rgba(88,204,2,0.13),rgba(88,204,2,0.02) 55%,var(--s1))",
    bd: "1px solid rgba(88,204,2,0.22)",
    iconBg: "rgba(88,204,2,0.14)", iconBd: "1px solid rgba(88,204,2,0.3)",
    btnBg: "rgba(88,204,2,0.15)", btnBd: "1px solid rgba(88,204,2,0.42)",
    chipBg: "rgba(88,204,2,0.1)", resBd: "1.5px solid rgba(88,204,2,0.5)",
  },
  daily7: {
    fg: MODE_ACCENT.daily7, head: MODE_ACCENT.daily7,
    card: "linear-gradient(120deg,rgba(255,170,0,0.12),rgba(255,193,7,0.03) 55%,var(--s1))",
    bd: "1px solid rgba(255,193,7,0.22)",
    iconBg: "rgba(255,170,0,0.14)", iconBd: "1px solid rgba(255,193,7,0.3)",
    btnBg: "rgba(255,193,7,0.14)", btnBd: "1px solid rgba(255,193,7,0.42)",
    chipBg: "rgba(255,193,7,0.1)", resBd: "1.5px solid rgba(255,193,7,0.4)",
  },
  trail: {
    fg: MODE_ACCENT.trail, head: MODE_ACCENT.trail,
    card: "linear-gradient(120deg,rgba(78,168,222,0.12),rgba(78,168,222,0.03) 55%,var(--s1))",
    bd: "1px solid rgba(78,168,222,0.22)",
    iconBg: "rgba(78,168,222,0.14)", iconBd: "1px solid rgba(78,168,222,0.3)",
    btnBg: "rgba(78,168,222,0.14)", btnBd: "1px solid rgba(78,168,222,0.42)",
    chipBg: "rgba(78,168,222,0.1)", resBd: "1.5px solid rgba(78,168,222,0.5)",
  },
  // ⚠️ MYSTERY WAS THE ONE MODE WITH NO COLOUR — greys and whites, sitting in a
  // row beside Footle's green, Daily 7's amber and Trail's blue. Next to three
  // tinted cards with tinted buttons, a neutral card with a neutral ghost
  // button does not read as "different", it reads as DISABLED — on a mode the
  // app is actively trying to get discovered, carrying a NEW badge on Home.
  // Violet because nothing else in the app uses it, so it extends the existing
  // per-mode language rather than colliding with a mode already spoken for.
  // #B9A5FF on --s1 measures 8.87:1.
  mystery: {
    fg: MODE_ACCENT.mystery, head: MODE_ACCENT.mystery,
    card: "linear-gradient(120deg,rgba(139,108,240,0.13),rgba(139,108,240,0.03) 55%,var(--s1))",
    bd: "1px solid rgba(139,108,240,0.24)",
    iconBg: "rgba(139,108,240,0.15)", iconBd: "1px solid rgba(139,108,240,0.32)",
    btnBg: "rgba(139,108,240,0.16)", btnBd: "1px solid rgba(139,108,240,0.44)",
    chipBg: "rgba(139,108,240,0.11)", resBd: "1.5px solid rgba(139,108,240,0.5)",
  },
  // Coral, the colour the game wears on Home and on its own screen.
  top10: {
    fg: MODE_ACCENT.top10, head: MODE_ACCENT.top10,
    card: `linear-gradient(120deg,rgba(${MODE_RGB.top10},0.13),rgba(${MODE_RGB.top10},0.03) 55%,var(--s1))`,
    bd: `1px solid rgba(${MODE_RGB.top10},0.24)`,
    iconBg: `rgba(${MODE_RGB.top10},0.15)`, iconBd: `1px solid rgba(${MODE_RGB.top10},0.32)`,
    btnBg: `rgba(${MODE_RGB.top10},0.16)`, btnBd: `1px solid rgba(${MODE_RGB.top10},0.44)`,
    chipBg: `rgba(${MODE_RGB.top10},0.11)`, resBd: `1.5px solid rgba(${MODE_RGB.top10},0.5)`,
  },
};

// Ballpark's, in the same shape, built only when a preview build asks for it.
const ballparkTheme = () => ({
  fg: BALLPARK_ACCENT, head: BALLPARK_ACCENT,
  card: `linear-gradient(120deg,rgba(${BALLPARK_RGB},0.13),rgba(${BALLPARK_RGB},0.03) 55%,var(--s1))`,
  bd: `1px solid rgba(${BALLPARK_RGB},0.24)`,
  iconBg: `rgba(${BALLPARK_RGB},0.15)`, iconBd: `1px solid rgba(${BALLPARK_RGB},0.32)`,
  btnBg: `rgba(${BALLPARK_RGB},0.16)`, btnBd: `1px solid rgba(${BALLPARK_RGB},0.44)`,
  chipBg: `rgba(${BALLPARK_RGB},0.11)`, resBd: `1.5px solid rgba(${BALLPARK_RGB},0.5)`,
});

// Recent-days columns, left to right. Same order as the Today cards. The
// fourth is headed by whichever game is the fourth daily TODAY. In a preview
// build Ballpark is a fifth (29 Nov 2026, BALLPARK_LIVE), last as it is last
// in Home's count.
const modeCols = (top10Today) => [
  { key: "footle", label: "FOOTLE", theme: MODE_THEME.footle },
  { key: "daily7", label: "DAILY 7", theme: MODE_THEME.daily7 },
  { key: "trail", label: "TRAIL", theme: MODE_THEME.trail },
  top10Today
    ? { key: "top10", label: "TOP 10", theme: MODE_THEME.top10 }
    : { key: "mystery", label: "MYSTERY", theme: MODE_THEME.mystery },
  ...(BALLPARK_LIVE ? [{ key: "ballpark", label: "BALLPARK", theme: ballparkTheme() }] : []),
];

// A matchday row → its four cells, plus the sentence a screen reader gets.
// Derived in one place so the mobile table and the desktop table can never
// disagree about what a given day means.
// A run of days with nothing played folds into ONE quiet line (2026-10-08).
// On Alex's phone the tab was "Yesterday" and then twelve identical rows of
// four dashes: a wall that says "you were not here" twelve times and pushes the
// days that do hold a result off the screen. Yesterday never folds, because it
// carries the Play buttons.
function foldUnplayed(days) {
  const out = [];
  for (const m of days) {
    const empty = !m.isYesterday && rowCells(m).every(c => c.state === "none" || c.state === "off");
    const last = out[out.length - 1];
    if (empty && last && last.gap) last.days.push(m);
    else if (empty) out.push({ gap: true, days: [m] });
    else out.push(m);
  }
  return out;
}
function rowCells(m) {
  // The screen readers' sentence per cell; {g} is the game's (product) name.
  const solved = (g, n) => t("hi.solvedIn", { g, n });
  const notSolved = (g) => t("hi.notSolved", { g });
  const notPlayed = (g) => t("hi.notPlayed", { g });
  return [
    { key: "footle", theme: MODE_THEME.footle, text: String(m.fUsed),
      state: m.fWon ? "win" : m.fAttempt ? "miss" : "none",
      aria: m.fWon ? solved("Footle", m.fUsed) : m.fAttempt ? notSolved("Footle") : notPlayed("Footle") },
    // `score` is [got, out of], for the two games that have one (the phone
    // prints the first in white and the second small and grey).
    { key: "daily7", theme: MODE_THEME.daily7, text: `${m.t7Score}/7`, score: [m.t7Score, 7],
      state: m.t7Done ? "win" : "none",
      aria: m.t7Done ? t("hi.d7", { n: m.t7Score }) : notPlayed("Daily 7") },
    { key: "trail", theme: MODE_THEME.trail, text: String(m.trUsed),
      state: !m.trLive ? "off" : m.trWon ? "win" : m.trAttempt ? "miss" : "none",
      aria: !m.trLive ? "" : m.trWon ? solved("Transfer Trail", m.trUsed) : m.trAttempt ? notSolved("Transfer Trail") : notPlayed("Transfer Trail") },
    // The fourth game is the one that was the fourth daily on THIS row's day.
    // A finished Top 10 is a score like Daily 7's, never a miss: running out
    // of lives at six found is still six found.
    m.t10Live
      ? { key: "top10", theme: MODE_THEME.top10, text: `${m.t10Score}/10`, score: [m.t10Score, 10],
          state: m.t10Done ? "win" : m.t10Attempt ? "open" : "none",
          aria: m.t10Done ? t("hi.t10", { n: m.t10Score }) : m.t10Attempt ? t("hi.open", { g: "Top 10" }) : notPlayed("Top 10") }
      // Mystery cannot be lost, so an unfinished board is "open", never a miss.
      : { key: "mystery", theme: MODE_THEME.mystery, text: String(m.myUsed),
          state: !m.myLive ? "off" : m.myWon ? "win" : m.myAttempt ? "open" : "none",
          aria: !m.myLive ? "" : m.myWon ? solved("Mystery Player", m.myUsed) : m.myAttempt ? t("hi.open", { g: "Mystery Player" }) : notPlayed("Mystery Player") },
    // Ballpark, a preview build's fifth: its count like Top 10's score ("2/3"),
    // never a miss. A day finished before the count was saved is a tick until
    // it is opened again (lib/ballparkSave.js).
    ...(BALLPARK_LIVE ? [{ key: "ballpark", theme: ballparkTheme(), text: m.bpCount == null ? "" : `${m.bpCount}/3`, score: m.bpCount == null ? null : [m.bpCount, 3],
      state: !m.bpLive ? "off" : m.bpDone ? "win" : m.bpAttempt ? "open" : "none",
      aria: !m.bpLive ? "" : m.bpDone ? (m.bpCount == null ? t("hi.bpDone") : t("hi.bp", { n: m.bpCount })) : m.bpAttempt ? t("hi.open", { g: "Ballpark" }) : notPlayed("Ballpark") }] : []),
  ];
}
// Which screen a given column replays into. Daily 7 keeps its own launcher
// (it replays a QUESTION SET, not a single puzzle, so it has always taken a
// different path); the other three go through playArchive.
const REPLAY_SCREEN = { footle: "wordle", trail: "trail", mystery: "mystery", top10: "top10" };

function rowAria(m) {
  return `${m.dateLabel} ${m.dateSub} — ${rowCells(m).map(c => c.aria).filter(Boolean).join(", ")}`;
}

// TODAY'S ROW, the first row of the phone's list (26 Nov 2026). Alex approved a
// Today row on this tab ("Yes, build it"), which reverses "HISTORY, not a second
// Today" of 6 Sept on purpose: that rule left a tab with nothing to play, and a
// new player with a different screen.
//
// One cell per column, in the columns' order:
//   - a game FINISHED today is exactly what any past row holds for it
//     (rowCells), drawn as any past row draws it (cellMark): a tick or the
//     cross, or the score. It is not a button; Home is where a finished board
//     is opened again.
//   - a game NOT finished, started or not, is its play button (`play`, with
//     `started` for the words a screen reader gets).
//   - a game with NO ANSWER today is empty ("off"), as in any other row.
// `games` is todayModes: the list, the gates and the onTap Home's own rows are
// built from, so this row cannot offer a game that is not live today. A game
// finished with no result on this row (a Daily 7 saved without its score)
// prints nothing: an empty cell is true, a made-up figure is not.
export function todayCells(m, games) {
  const live = new Map((games || []).map((g) => [g.key, g]));
  return rowCells(m).map((c) => {
    const g = live.get(c.key);
    if (!g || c.state === "off") return { ...c, state: "off", aria: "", play: null };
    const result = c.state === "win" || c.state === "miss";
    if (result) return { ...c, play: null };
    if (g.done) return { ...c, state: "off", aria: "", play: null };
    return {
      ...c, state: "play", started: !!g.started, play: g.onTap,
      aria: t(g.started ? "dd.contToday" : "hi.playToday", { g: MODE_LABEL[c.key] }),
    };
  });
}

// THE GREY LINE UNDER "N day streak" (26 Nov 2026). Three cases, each true to
// how the streak is counted (lib/streak.js, and the handler of
// `biq:daily-completed` in App.jsx): it moves when a daily is FINISHED, once
// per local day, win or lose, and a streak shown above zero is one that today
// can still keep.
//   - zero: one finished puzzle makes it 1.
//   - above zero and today is counted: nothing more to do today.
//   - above zero and today is not counted yet: one finished puzzle today keeps
//     it. (With a shield banked a missed day would be forgiven; the line does
//     not promise that.)
// The old line said "come back tomorrow to keep it" to anyone with a streak,
// also before they had played today, when tomorrow would have been too late.
// The words are the app's own at every width. In the sixth drawing's 320 phone
// the line was shortened ("Back tomorrow to keep it"); measured in WebKit the
// longest of the three is 201.8 wide in English and 208.2 in Spanish, and the
// line has 212 there, so nothing is shortened and nothing switches by width.
export function streakNoteKey(streak, countedToday) {
  if (!(streak > 0)) return "hi.light";
  return countedToday ? "hi.keep" : "hi.keepToday";
}

// What is still open from yesterday, derived from the SAME predicates the
// Recent-days table uses to turn a cell into a replay control — including the
// `playArchive`/`playDailyForDate` presence checks, so the panel cannot offer a
// launch the table would have rendered as an inert score cell. Deriving this
// independently would let the panel and the row directly below it disagree,
// which is the exact drift this file has already had to fix once.
//
// The DayComplete panel and the Recent-days table agree again (2026-09-09):
// YESTERDAY is the one day that replays. The 14-day back-catalogue of
// 2026-08-20 was streak-safe (arc-stamped saves) and is switched off on
// product grounds — see ReplayCell.
function yesterdayOpen(matchdays, today, playArchive, playDailyForDate) {
  const y = matchdays.find(m => m.isYesterday);
  if (!y) return [];
  const out = [];
  for (const c of rowCells(y)) {
    const item = { key: c.key, theme: c.theme, label: MODE_LABEL[c.key] };
    if (c.key === "daily7") {
      // Daily 7 replays a question SET, so it keeps its own launcher. Date
      // expression is byte-identical to the table's catch-up glyph so both
      // controls open the same puzzle.
      if (!y.t7Done && playDailyForDate) {
        out.push({ ...item, onTap: () => playDailyForDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)) });
      }
    } else if (c.state === "none" && REPLAY_SCREEN[c.key] && playArchive) {
      out.push({ ...item, onTap: () => playArchive(REPLAY_SCREEN[c.key], yesterday()) });
    }
  }
  return out;
}

// The day-complete destination. A finished day used to end on a wall: every
// card had turned into a result chip and the only thing still moving was the
// countdown. This offers the one thing that is both playable right now and
// already plumbed — yesterday's unplayed puzzles — and falls back to Survival,
// which needs no difficulty picker, no account, and never runs out.
//
// THE WIDE WINDOW'S ALONE since 26 Nov 2026. A phone had its own drawing of
// this block for a day; Alex, of it: "survival never runs out? i am not sure
// what that even points to in this context", and of the screen "it does not
// pass the eye test". On a phone a finished day is now its four results on
// the Today row, the streak's line and the countdown, and nothing else: no
// card, no Survival, no confetti.
function DayComplete({ open, onSurvival, wide, todayYMD, swept = false }) {
  useT();
  const hasOpen = open.length > 0;
  // "Clean sweep" only when every one of today's games was WON (26 Nov 2026).
  // The card said it over a Today row with two red crosses in it; a day
  // finished with a loss is "Today's done". No dash in either.
  const title = t(swept ? "dd.sweep" : "hi.done");
  // The clean sweep is the single most-earned moment in the product and this
  // card used to whisper it (scouting panel, gameplay 7/B). Confetti + a heavy
  // pulse, ONCE per local day — the panel re-mounts on every hub visit and on
  // the mobile/wide layout switch, so the localStorage stamp (not state) is
  // what keeps a finished day from re-celebrating all evening.
  //
  // Only where the wide layout is the one in use. That layout is in the page on
  // a phone too (app.css: .daily-desktop is display:none under 1024), and since
  // the phone's own block went, this one would have buzzed a phone and spent the
  // day's one celebration where nobody could see it. In a wide window nothing
  // changes: the layout's own display is asked, not whether the tab is open.
  const rootRef = useRef(null);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    try {
      const layout = rootRef.current?.closest(".daily-desktop");
      if (layout && getComputedStyle(layout).display === "none") return;
      if (!todayYMD || localStorage.getItem("biq_sweep_seen") === todayYMD) return;
      localStorage.setItem("biq_sweep_seen", todayYMD);
      setCelebrate(true);
      haptic("heavy");
      const id = setTimeout(() => setCelebrate(false), 4200);
      return () => clearTimeout(id);
    } catch { /* storage unavailable: skip the celebration, keep the card */ }
  }, [todayYMD]);
  return (
    <div ref={rootRef} style={{ borderRadius: 16, padding: wide ? "18px 20px" : "14px 16px", background: "rgba(88,204,2,0.06)", border: "1px solid rgba(88,204,2,0.28)", display: "flex", flexDirection: "column", gap: hasOpen ? 12 : 0 }}>
      {celebrate && Confetti ? <Confetti /> : null}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ width: 34, height: 34, flexShrink: 0, borderRadius: 10, background: "rgba(88,204,2,0.14)", border: "1px solid rgba(88,204,2,0.30)", color: "var(--accent)", fontSize: 16, fontWeight: 800, display: "inline-flex", alignItems: "center", justifyContent: "center" }} aria-hidden="true">✓</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: wide ? 16 : 15, fontWeight: 800, color: "var(--t1)" }}>{title}</div>
          <div style={{ fontSize: 12.5, color: "var(--t2)" }}>
            {t(hasOpen ? "hi.yOpen" : "hi.survNever")}
          </div>
        </div>
        {!hasOpen && (
          <button onClick={onSurvival}
            style={{ flexShrink: 0, padding: wide ? "10px 22px" : "11px 20px", borderRadius: 12, background: "rgba(88,204,2,0.14)", border: "1.5px solid rgba(88,204,2,0.42)", color: "var(--accent)", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
            {t("home.mode.survival")}
          </button>
        )}
      </div>
      {hasOpen && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {open.map(o => (
            <button key={o.key} onClick={o.onTap} aria-label={t("hi.playY", { g: o.label })}
              style={{ padding: "9px 14px", borderRadius: 11, background: o.theme.btnBg, border: o.theme.btnBd, color: o.theme.fg, fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
              ↺ {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// The comeback banner (scouting panel, Retention): an un-shielded streak
// broke TODAY and the stash is still live — playing any of yesterday's open
// puzzles repairs it (the app shell listens for biq:archive-completed and
// calls repair_login_streak). Same open-list derivation as DayComplete so
// the buttons can never offer a puzzle the table would call unplayable.
//
// `kit` is the phone's drawing of it (26 Nov 2026): a plain card, a cracked
// heart from lucide in a red well where the system's emoji stood, the same two
// lines and the same buttons as soft pills. The wide window keeps the banner
// below as it was.
function StreakRepairBanner({ repair, open, wide, kit = false }) {
  useT();
  if (!repair) return null;
  if (kit) {
    return (
      <section className="gp-list">
        <div className="todays-seven-secondary is-still" style={{ "--mode": "#FF6B6B", "--mode-rgb": "255,107,107" }}>
          <span className="t7s-icon" aria-hidden="true"><HeartCrack size={20} strokeWidth={2} /></span>
          <span className="t7s-body">
            <span className="t7s-title">{rich(t("hi.broke", { count: repair.fell }), { n: repair.fell })}</span>
            <span className="t7s-sub">{t(open.length > 0 ? "hi.repairOpen" : "hi.repairDone")}</span>
          </span>
        </div>
        {open.length > 0 && (
          <div className="hs-pills">
            {open.map(o => (
              <button type="button" key={o.key} className="t7s-cta" style={modeVars(o.key)} onClick={o.onTap} aria-label={t("hi.repairAria", { g: o.label })}>
                <Flame size={13} strokeWidth={2.4} aria-hidden="true" />{o.label}
              </button>
            ))}
          </div>
        )}
      </section>
    );
  }
  return (
    <div style={{ borderRadius: 16, padding: wide ? "16px 20px" : "14px 16px", background: "rgba(255,107,107,0.07)", border: "1px solid rgba(255,107,107,0.30)", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 22 }} aria-hidden="true">💔</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: wide ? 15.5 : 14.5, fontWeight: 800, color: "var(--t1)" }}>{rich(t("hi.broke", { count: repair.fell }), { n: repair.fell })}</div>
          <div style={{ fontSize: 12.5, color: "var(--t2)" }}>
            {t(open.length > 0 ? "hi.repairOpen" : "hi.repairDone")}
          </div>
        </div>
      </div>
      {open.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {open.map(o => (
            <button key={o.key} onClick={o.onTap} aria-label={t("hi.repairAria", { g: o.label })}
              style={{ padding: "9px 14px", borderRadius: 11, background: o.theme.btnBg, border: o.theme.btnBd, color: o.theme.fg, fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
              <Flame size={13} strokeWidth={2.4} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 4 }} />{o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DailyTabScreenImpl({ profile, xp, shieldCount, dailyHistory, startMode, setScreen, dailyDone, dailyScore, playDailyForDate, loginStreak, bestLoginStreak, playArchive, streakRepair, onStartLeague, showSettings = false, onOpenSettings, onOpenNotifs, notifCount = 0 }) {
  // The day rows' words and dates are memoised: they follow the language and its table's arrival.
  const uiLang = useLang();
  const uiReady = isLangLoaded(uiLang);
  const lang = fmtLocale();
  // Audit Phase 5 (D2): poll for day rollover so the screen-local `today`
  // refreshes if the user keeps the tab open across midnight. Without
  // this, today + todayYMD stay frozen at mount time and downstream
  // memos show the wrong "today" the next morning.
  const [today, setToday] = useState(() => new Date());
  // Sprint #16: per-minute tick drives the KO countdown chip. `today`
  // still only updates on day rollover (downstream memos depend on
  // todayYMD identity), but `now` ticks every minute so the countdown
  // stays current.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => {
      const n = new Date();
      setNow(n);
      setToday(prev => n.toDateString() !== prev.toDateString() ? n : prev);
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const todayYMD = dateToYMD(today);

  // Footle history map (Sprint #15 Stage 4+6): walks biq_wordle_* keys in
  // localStorage once and exposes the per-day status (won/lost/in-progress)
  // for downstream run + form derivations. Memoised on todayYMD so it
  // re-runs at most once per day rollover.
  const footleHistory = useMemo(() => {
    const map = new Map();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith("biq_wordle_")) continue;
        const ymd = k.slice("biq_wordle_".length);
        try {
          const parsed = JSON.parse(localStorage.getItem(k));
          // 1.1 Daily v2: store guess count too so the fixtures Footle column
          // can show "solved in N/6", not just played/not.
          const used = Array.isArray(parsed?.guesses) ? parsed.guesses.length : 0;
          const arc = !!parsed?.arc;
          if (parsed?.status === "won") map.set(ymd, { status: "won", used, arc });
          else if (parsed?.status === "lost") map.set(ymd, { status: "lost", used, arc });
          else if (used > 0) map.set(ymd, { status: "in-progress", used, arc });
        } catch {}
      }
    } catch {}
    return map;
  }, [todayYMD]);

  // Trail + Mystery history, same shape as footleHistory ({ status, used }) so
  // the row renderer treats all four modes identically. One pass over
  // localStorage for both — walking it twice for two prefixes is pure waste.
  //
  // Storage shapes differ by mode and are NOT ours to change here:
  //   biq_trail_<ymd>   → { status: won|lost|playing, attempts: [...] }
  //   biq_mystery_<ymd> → { won: bool, guesses: [...] }        (no lose state —
  //                        Mystery is unlimited guesses, so "lost" cannot occur)
  //   biq_top10_<ymd>   → { status: done|playing, score, picks: [...] }
  //   (biq_top10_list_<id> is a list opened by name, not a day: skipped)
  const { trailHistory, mysteryHistory, top10History } = useMemo(() => {
    const trail = new Map();
    const mystery = new Map();
    const top10 = new Map();
    const TP = "biq_trail_";
    const MP = "biq_mystery_";
    const XP = "biq_top10_";
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        if (k.startsWith(TP)) {
          try {
            const p = JSON.parse(localStorage.getItem(k));
            const used = Array.isArray(p?.attempts) ? p.attempts.length : 0;
            if (p?.status === "won" || p?.status === "lost") trail.set(k.slice(TP.length), { status: p.status, used, arc: !!p.arc });
            else if (used > 0) trail.set(k.slice(TP.length), { status: "in-progress", used, arc: !!p.arc });
          } catch {}
        } else if (k.startsWith(MP)) {
          try {
            const p = JSON.parse(localStorage.getItem(k));
            const used = Array.isArray(p?.guesses) ? p.guesses.length : 0;
            if (p?.won) mystery.set(k.slice(MP.length), { status: "won", used, arc: !!p.arc });
            else if (used > 0) mystery.set(k.slice(MP.length), { status: "in-progress", used, arc: !!p.arc });
          } catch {}
        } else if (k.startsWith(XP) && /^\d{4}-\d{2}-\d{2}$/.test(k.slice(XP.length))) {
          try {
            const p = JSON.parse(localStorage.getItem(k));
            const score = Number.isFinite(p?.score) ? p.score : 0;
            if (p?.status === "done") top10.set(k.slice(XP.length), { status: "done", score, arc: !!p.arc });
            else if (Array.isArray(p?.picks) && p.picks.length > 0) top10.set(k.slice(XP.length), { status: "in-progress", score, arc: !!p.arc });
          } catch {}
        }
      }
    } catch {}
    return { trailHistory: trail, mysteryHistory: mystery, top10History: top10 };
  }, [todayYMD]);
  // Ballpark's days (a preview build's fifth daily): { status, count } by day.
  const ballparkDays = useMemo(() => {
    if (!BALLPARK_LIVE) return new Map();
    try { return ballparkHistory(); } catch { return new Map(); }
  }, [todayYMD]);

  // ⭐ ONE STREAK, shown identically here and on Home.
  //
  // These two surfaces used to disagree — Home rendered loginStreak (opens),
  // this screen walked local play history — and both called it "day streak"
  // under the same flame. tickLoginStreak now fires on puzzle completion, so
  // loginStreak IS the play streak and it is the only one rendered: it is
  // server-authoritative, survives a reinstall, and merges across devices,
  // none of which a localStorage walk can do.
  //
  // ⚠️ Guests are covered by this same number — there is no local fallback and
  // none is wanted. tickLoginStreak's guest branch reimplements the RPC
  // client-side and writes biq_login_streak, so loginStreak is a real play
  // streak without an account, and unlike a history walk it honours streak
  // freezes and same-day repair. The local derivation that used to sit here as
  // a "guest fallback" was unreachable anyway (loginStreak is a number on every
  // path) and would have been a downgrade if it ever ran. The 14-day form strip
  // below derives its own per-day detail and never depended on it.
  const streak = useMemo(() => ({
    unbeaten: loginStreak,
    bestUnbeaten: Math.max(bestLoginStreak || 0, loginStreak),
  }), [loginStreak, bestLoginStreak]);

  // Sprint #16 Stage 4: per-matchday rows for the history list. Walks
  // backward from today to either 30 days or first-played, whichever
  // comes sooner. Each row holds the parsed Footle + T7 results plus
  // a derived W/D/L badge.
  const matchdays = useMemo(() => {
    const t7Set = new Set(Object.keys(dailyHistory || {}));
    const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    let firstTime = todayMid;
    for (const ymd of t7Set) {
      const [y, m, d] = ymd.split("-").map(Number);
      const t = new Date(y, m - 1, d).getTime();
      if (t < firstTime) firstTime = t;
    }
    // ⚠️ `info` is the { status, used } record, not a bare string. The original
    // destructured it as `status` and compared it to "in-progress", which was
    // never true — an abandoned Footle board silently pushed the first matchday
    // further back. Same shape for all three maps, so one helper covers them.
    const widenFirstTime = (map, decidedOnly) => {
      for (const [ymd, info] of map) {
        if (decidedOnly && info?.status === "in-progress") continue;
        const [y, m, d] = ymd.split("-").map(Number);
        const t = new Date(y, m - 1, d).getTime();
        if (t < firstTime) firstTime = t;
      }
    };
    widenFirstTime(footleHistory, true);
    widenFirstTime(trailHistory, true);
    widenFirstTime(mysteryHistory, false);
    widenFirstTime(top10History, true);
    widenFirstTime(ballparkDays, true);
    const totalMatchdays = Math.floor((todayMid - firstTime) / 86400000) + 1;
    const showCount = Math.min(30, totalMatchdays);
    const rows = [];
    for (let i = 0; i < showCount; i++) {
      const ms = todayMid - i * 86400000;
      const d = new Date(ms);
      const ymd = dateToYMD(d);
      const md = Math.floor((ms - firstTime) / 86400000) + 1;
      const t7Score = dailyHistory?.[ymd];
      const t7Done = typeof t7Score === "number";
      const fInfo = footleHistory.get(ymd);
      const fStatus = fInfo?.status || null;
      const fWon = fStatus === "won";
      const fAttempt = fWon || fStatus === "lost";
      const fUsed = fInfo?.used || 0;
      const trInfo = trailHistory.get(ymd);
      const trWon = trInfo?.status === "won";
      const trAttempt = trWon || trInfo?.status === "lost";
      const trUsed = trInfo?.used || 0;
      const myInfo = mysteryHistory.get(ymd);
      const myWon = myInfo?.status === "won";
      const myAttempt = !!myInfo;
      const myUsed = myInfo?.used || 0;
      // Availability is per-day, not global: both modes launched after Footle,
      // so cells before their first puzzle stay blank rather than printing a
      // dash the user could read as a missed day.
      const dNoon = noon(ms);
      const trLive = trailLiveOn(dNoon);
      const t10Live = top10LiveOn(dNoon);
      const myLive = !t10Live && mysteryLiveOn(dNoon);
      const t10Info = t10Live ? top10History.get(ymd) : null;
      const t10Done = t10Info?.status === "done";
      const t10Attempt = !!t10Info;
      const t10Score = t10Info?.score || 0;
      const bpLive = BALLPARK_LIVEOn(dNoon);
      const bpInfo = bpLive ? ballparkDays.get(ymd) : null;
      const bpDone = bpInfo?.status === "done";
      const bpAttempt = !!bpInfo;
      const bpCount = bpDone ? bpInfo.count : null;
      const isToday = i === 0;
      let dateLabel;
      if (isToday) dateLabel = t("site.today");
      else if (i === 1) dateLabel = t("dd.yday");
      else dateLabel = d.toLocaleDateString(lang, { weekday: "short" });
      const dateSub = d.toLocaleDateString(lang, { month: "short", day: "numeric" });
      rows.push({
        // isYesterday gates EVERY replay control (2026-09-09 — see ReplayCell):
        // Daily 7's catch-up launcher and the three archive modes alike.
        ymd, md, dateLabel, dateSub, isToday, isYesterday: i === 1, t7Score, t7Done, fAttempt, fWon, fUsed,
        trAttempt, trWon, trUsed, trLive, myAttempt, myWon, myUsed, myLive,
        t10Live, t10Done, t10Attempt, t10Score, bpLive, bpDone, bpAttempt, bpCount,
      });
    }
    return rows;
  }, [today, dailyHistory, footleHistory, trailHistory, mysteryHistory, top10History, ballparkDays, lang, uiReady]);

  const form14 = useMemo(() => {
    const t7Set = new Set(Object.keys(dailyHistory || {}));
    const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    // Sprint #62 fix 1: compute the user's first-played day. Days before
    // it are rendered as "pre" (neutral, no aria-label of "Missed") so a
    // brand-new user doesn't see a 13-cell graveyard accusing them of
    // missing days that didn't exist for them yet. Mirrors the firstTime
    // logic in the matchdays memo below.
    let firstTime = todayMid;
    for (const ymd of t7Set) {
      const [y, m, d] = ymd.split("-").map(Number);
      const t = new Date(y, m - 1, d).getTime();
      if (t < firstTime) firstTime = t;
    }
    const widenFirstTime = (map, decidedOnly) => {
      for (const [ymd, info] of map) {
        if (decidedOnly && info?.status === "in-progress") continue;
        const [y, m, d] = ymd.split("-").map(Number);
        const t = new Date(y, m - 1, d).getTime();
        if (t < firstTime) firstTime = t;
      }
    };
    widenFirstTime(footleHistory, true);
    widenFirstTime(trailHistory, true);
    widenFirstTime(mysteryHistory, false);
    widenFirstTime(top10History, true);
    widenFirstTime(ballparkDays, true);
    const out = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(todayMid - i * 86400000);
      const ymd = dateToYMD(d);
      const isToday = i === 0;
      const t7 = t7Set.has(ymd);
      const fInfo = footleHistory.get(ymd);
      const fAttempt = fInfo?.status === "won" || fInfo?.status === "lost";
      const trInfo = trailHistory.get(ymd);
      const trAttempt = trInfo?.status === "won" || trInfo?.status === "lost";
      // The fourth daily that day: Top 10 once it has a list, Mystery before.
      // A Mystery board played as a side mode is not part of the day's form.
      const t10Day = top10LiveOn(noon(d.getTime()));
      const t10Info = t10Day ? top10History.get(ymd) : null;
      const t10Attempt = t10Info?.status === "done";
      const myAttempt = !t10Day && !!mysteryHistory.get(ymd);
      const bpAttempt = ballparkDays.get(ymd)?.status === "done";
      // Four modes now, so W/D can't mean "both" any more: W = a properly
      // full day (2+ modes), D = exactly one. The squares themselves only
      // render played-vs-not, so this distinction is carried by the label.
      const done = [
        t7 && "Daily 7", fAttempt && "Footle", trAttempt && "Trail", myAttempt && "Mystery", t10Attempt && "Top 10", bpAttempt && "Ballpark",
      ].filter(Boolean);
      // A day whose every play carries the arc stamp was CAUGHT UP later, not
      // played on the day — it still fills the strip (a true record of the
      // puzzle being done) but says so, and renders dimmed. This is the
      // honesty rule that unblocked the back-catalogue: back-filling may
      // never silently repaint the form. (Daily 7 has no arc stamp — its
      // catch-up is yesterday-only, close enough to live to count as it.)
      const liveDone = [
        t7 && "Daily 7",
        fAttempt && !fInfo?.arc && "Footle",
        trAttempt && !trInfo?.arc && "Trail",
        myAttempt && !mysteryHistory.get(ymd)?.arc && "Mystery",
        t10Attempt && !t10Info?.arc && "Top 10",
        bpAttempt && "Ballpark",
      ].filter(Boolean);
      const arcOnly = done.length > 0 && liveDone.length === 0;
      let cls, label;
      if (done.length >= 2) { cls = "W"; label = done.join(" + "); }
      else if (done.length === 1) { cls = "D"; label = t("hi.only", { g: done[0] }); }
      else if (!isToday && d.getTime() < firstTime) { cls = "pre"; label = t("hi.pre"); }
      else { cls = "L"; label = t(isToday ? "hi.pending" : "hi.missedDay"); }
      if (arcOnly) label += t("hi.later");
      out.push({ ymd, cls, isToday, arcOnly, aria: `${ymd}: ${label}` });
    }
    return out;
  }, [today, dailyHistory, footleHistory, trailHistory, mysteryHistory, top10History, ballparkDays, uiLang, uiReady]);

  // Has the player completed any of those 14 days? The wide window's streak
  // card is shown only when they have. Until 26 Nov 2026 the phone's strip was
  // gated on this same value, so the two could not disagree; the phone's card is
  // now always shown (it has a Today row under it to play from), and both still
  // light their squares from the one form14 above.
  const hasFormHistory = useMemo(() => form14.some(d => d.cls === "W" || d.cls === "D"), [form14]);

  // Today's playable set. Built once and rendered by BOTH breakpoints — the
  // two-card version had already drifted (mobile said "Guess the player",
  // desktop "N letters · surname of a footballer"), and four modes across two
  // layouts is where that becomes a real maintenance trap.
  //
  // Trail and Mystery are CONDITIONAL: neither has an answer for every date, so
  // a hard-coded card would offer a puzzle that cannot be played. Same gate
  // HomeScreen uses for its tiles.
  //
  // 26 Nov 2026: the phone's Today row (todayCells) reads key, done, started
  // and onTap from this list. `started` is a board begun and not finished.
  const todayModes = useMemo(() => {
    const nowNoon = noon(today.getTime());
    const f = footleHistory.get(todayYMD);
    const tr = trailHistory.get(todayYMD);
    const my = mysteryHistory.get(todayYMD);
    const footleLen = (() => { try { return footleAnswerFor().length; } catch { return 0; } })();

    const list = [
      {
        key: "footle", name: "Footle", theme: MODE_THEME.footle,
        sub: FOOTLE_SHORT,
        subLong: `${footleLen > 0 ? `${footleLen} letters · ` : ""}surname of a footballer in 6 guesses`,
        done: f?.status === "won" || f?.status === "lost",
        won: f?.status === "won",
        result: f?.status === "won" ? `Solved in ${f.used}` : "Not solved",
        cta: f?.status === "in-progress" ? "Continue" : "Play",
        started: f?.status === "in-progress",
        // Result stays tappable — reopening a solved Footle shows the board
        // and the share button, which is the whole return loop.
        replay: true,
        onTap: () => setScreen?.("wordle"),
      },
      {
        key: "daily7", name: "Daily 7", theme: MODE_THEME.daily7,
        sub: "7 questions · ~3 min",
        subLong: "7 questions · ~3 min · shared by everyone today",
        done: !!dailyDone, won: true,
        result: `${dailyScore}/7`,
        cta: "Play",
        started: false,
        replay: false,
        onTap: () => startMode?.("daily"),
      },
    ];
    if (trailLiveOn(nowNoon)) {
      list.push({
        key: "trail", name: "Transfer Trail", theme: MODE_THEME.trail,
        sub: "Name him from his clubs",
        subLong: "Clubs revealed one by one · 5 guesses",
        done: tr?.status === "won" || tr?.status === "lost",
        won: tr?.status === "won",
        result: tr?.status === "won" ? `Solved in ${tr.used}` : "Not solved",
        cta: tr?.status === "in-progress" ? "Continue" : "Play",
        started: tr?.status === "in-progress",
        replay: true,
        onTap: () => setScreen?.("trail"),
      });
    }
    if (top10LiveOn(nowNoon)) {
      const t10 = top10History.get(todayYMD);
      list.push({
        key: "top10", name: "Top 10", theme: MODE_THEME.top10,
        sub: "Name all ten · three lives",
        subLong: "A ranked list of ten · name them all · three lives",
        // Done when the board is closed, whatever the score: all ten, out of
        // lives, or "show me the list".
        done: t10?.status === "done",
        won: true,
        result: `${t10?.score || 0}/10`,
        cta: t10 ? "Continue" : "Play",
        started: !!t10 && t10.status !== "done",
        replay: true,
        onTap: () => setScreen?.("top10"),
      });
    } else if (mysteryLiveOn(nowNoon)) {
      list.push({
        key: "mystery", name: "Mystery Player", theme: MODE_THEME.mystery,
        // Short enough to stay on ONE line beside a 46pt icon and a Play
        // button at 375pt — the longer copy wrapped and made this card taller
        // than the three above it.
        sub: "Warmer or colder",
        subLong: "Every guess is ranked · unlimited tries",
        // No lose state: Mystery is unlimited guesses, so the day is only
        // "done" once it is solved.
        done: my?.status === "won",
        won: my?.status === "won",
        result: `Solved in ${my?.used || 0}`,
        cta: my ? "Continue" : "Play",
        started: !!my && my.status !== "won",
        replay: true,
        onTap: () => setScreen?.("mystery"),
      });
    }
    if (BALLPARK_LIVEOn(nowNoon)) {
      const bp = ballparkDays.get(todayYMD);
      list.push({
        // What the Today row reads (todayCells): no words of its own.
        key: "ballpark", name: "Ballpark", theme: ballparkTheme(),
        done: bp?.status === "done",
        won: true,
        started: !!bp && bp.status !== "done",
        replay: true,
        onTap: () => setScreen?.("ballpark"),
      });
    }
    return list;
  }, [today, todayYMD, footleHistory, trailHistory, mysteryHistory, top10History, ballparkDays, dailyDone, dailyScore, setScreen, startMode]);

  // The Recent-days header: the fourth column is named for today's fourth daily.
  const cols = useMemo(() => modeCols(top10LiveOn(noon(today.getTime()))), [today]);
  const headKeys = useMemo(() => new Set(cols.map(c => c.key)), [cols]);

  const playedCount = todayModes.filter(m => m.done).length;
  // What the list holds. The wide window lists past days only, as ruled on
  // 6 Sept ("HISTORY, not a second Today"). On a phone that rule was reversed on
  // purpose on 26 Nov 2026: Alex approved a drawing where Today is ALWAYS the
  // first row, each game not yet finished a play button on it. So a new player
  // gets the same screen as everyone else with one row in it, and the "No days
  // yet" card (dashed chips, a glowing button) is gone, with its own screen.
  const pastDays = matchdays.filter(m => !m.isToday);
  // Today's row. Its Daily 7 also follows the app's own flag and score: those
  // are read before the first paint and the history map just after it, and a
  // play button must never stand, even for a moment, over a game already played.
  const todayRow = useMemo(() => {
    const m = matchdays.find(x => x.isToday);
    return m && dailyDone && !m.t7Done && Number.isFinite(dailyScore) ? { ...m, t7Done: true, t7Score: dailyScore } : m;
  }, [matchdays, dailyDone, dailyScore]);

  // A3. `todayModes.length > 0` is not paranoia — Trail and Mystery are
  // conditional, so a day with neither live and both fixed modes played is the
  // shortest possible complete day, and an empty list must never read as one.
  const allDone = todayModes.length > 0 && playedCount === todayModes.length;
  // Every one of them won: a lost Footle or Trail is a finished day, not a clean sweep.
  const allWon = allDone && todayModes.every(m => m.won);
  const dayOpen = useMemo(
    () => (allDone || streakRepair ? yesterdayOpen(matchdays, today, playArchive, playDailyForDate) : []),
    [allDone, streakRepair, matchdays, today, playArchive, playDailyForDate],
  );
  const playSurvival = useCallback(() => startMode?.("survival"), [startMode]);

  // Has today been counted towards the streak? A daily finished today on this
  // screen's own list says yes. So does the streak's record (the one App.jsx
  // keeps beside the number it hands down), which also knows a day counted by
  // a game this list does not hold: Mystery Player finished as a side game on a
  // day Top 10 is the fourth daily. Read again whenever the number changes.
  const countedToday = useMemo(() => {
    if (!(loginStreak > 0)) return false; // nothing to keep yet
    if (playedCount > 0) return true;
    try {
      const last = Number(JSON.parse(localStorage.getItem("biq_login_streak") || "null")?.lastDay);
      return Number.isFinite(last) && last >= localDayNow(today);
    } catch { return false; }
  }, [playedCount, loginStreak, today]);

  return (
    <div className="tab-content daily-screen">
      {/* ═══ PHONE (<1024). A display:contents box (it generates no box of its
          own, so the page flows as before) that flips to display:none at
          >=1024. Its class `hs` is where every rule of history.css starts.
          Built on 26 Nov 2026 from the sixth drawing Alex approved ("Yes, build
          it"; ball-iq-audit/2026-11-24/finish/history-6-compare.png, the right
          phone): the title's row, the streak card, and one card for all days
          with Today as its first row. Of the first build he had said "things
          look a bit thrown together again instead of carefully designed". ═══ */}
      <div className="daily-col-mobile hs" style={{ "--hs-colmax": `${COL_W}px` }}>
      {(() => {
        const ko = countdownText(msToNextLocalMidnight(now));
        return (
          <>
            {/* THE TITLE'S ROW. "History" with the countdown as its one grey line,
                and the gear (after a signed-in player's bell) as tiles on the SAME
                row: the strip App.jsx drew over this tab is not drawn any more,
                and the big title line that stood under it is gone (Alex: "a bit
                too large and clumsy"). In a browser tab the website's own bar
                carries notifications and Settings, so there the row has no tiles
                (showSettings is false), as on the Multiplayer tab. */}
            {/* No greeting here (2026-09-06): the tab is History; the header anchor lives on Home. */}
            <div className="hs-top">
              <div className="hs-id">
                <div className="hs-title">{t("tab.daily")}</div>
                <div className="hs-count">{t("hi.newIn")} <b>{ko}</b></div>
              </div>
              {showSettings && (
                <div className="hs-tools">
                  {onOpenNotifs && (
                    <button type="button" onClick={onOpenNotifs} className="icon-btn hdr-ic hs-btn" aria-label={notifCount > 0 ? t("nav.notificationsNew", { count: notifCount }) : t("nav.notifications")}>
                      <Bell size={20} strokeWidth={2} aria-hidden="true" />
                      {notifCount > 0 && <span className="notif-dot" aria-hidden="true" />}
                    </button>
                  )}
                  <button type="button" onClick={onOpenSettings} className="icon-btn hdr-ic hs-btn" aria-label={t("nav.settings")}><Settings size={20} strokeWidth={2} aria-hidden="true" /></button>
                </div>
              )}
            </div>
            {/* Streak-repair stays first: it is about today, and its pills are
                the way to repair. NO day-complete block on a phone, in any state
                (see DayComplete). */}
            <StreakRepairBanner repair={streakRepair} open={dayOpen} kit />
          </>
        );
      })()}

      {/* The streak card: the flame, "N day streak" over one grey line, and the
          last 14 days as squares.

          ALWAYS shown on a phone (26 Nov 2026), also at zero. From 6 Sept it was
          hidden until one of the 14 days was played, because "0 day streak, play
          one puzzle to light it" stood over 14 dim squares on a tab that offered
          nothing to play. The Today row under it now offers the four games, so
          the line has somewhere to send its reader. The wide window keeps its
          own gate (hasFormHistory, below). */}
      <section className="gp-list hs-streak" role="status" aria-label={t("hi.streakAria", { count: streak.unbeaten, n: streak.unbeaten, b: streak.bestUnbeaten })}>
        <div className="todays-seven-secondary is-still" style={{ "--mode": "#FF9B5A", "--mode-rgb": "255,138,60" }}>
          <span className="t7s-icon" aria-hidden="true"><Flame size={20} strokeWidth={2} /></span>
          <span className="t7s-body">
            <span className="t7s-title hs-num">{rich(t("hi.dayStreak", { count: streak.unbeaten }), { n: streak.unbeaten })}</span>
            <span className="t7s-sub">{t(streakNoteKey(streak.unbeaten, countedToday))}</span>
          </span>
        </div>
        <div className="hs-sq" role="group" aria-label={t("hi.formAria")}>
          {form14.map((d) => {
            const played = d.cls === "W" || d.cls === "D";
            const cls = played ? (d.arcOnly ? "is-on is-late" : "is-on") : d.isToday ? "is-due" : undefined;
            // role="img": a bare span may not carry a label (axe, aria-prohibited-attr,
            // CI 25 Nov 2026). The strip used to be hidden from a new player, so the
            // check never met these fourteen; it is always shown now.
            return <span key={d.ymd} className={cls} role="img" aria-label={d.aria} title={d.aria} />;
          })}
        </div>
        <div className="hs-ends"><span>{t("hi.2wk")}</span><span>{t("site.today")}</span></div>
      </section>

      {/* The label, alone on its line like every other label in the kit. */}
      <div className="home-section-title">{t("hi.recent")}</div>

      {/* ONE card for all days, a hairline between rows. Its first row heads
          the four columns with the four games' own icons. */}
      <section className={longDayNames(pastDays) ? "gp-list hs-list is-long" : "gp-list hs-list"}>
        <div className="hs-heads">
          <span aria-hidden="true" />
          {cols.map(c => <HeadTile key={c.key} mode={c.key} />)}
        </div>
        {todayRow && (
          <div className="hs-row" role="group" aria-label={rowAria(todayRow)}>
            <DayName m={todayRow} five={cols.length > 4} />
            {todayCells(todayRow, todayModes).map(c => (
              <DayCell key={c.key} c={c} glyph={headKeys.has(c.key) ? null : c.key} onTap={c.play} label={c.play ? c.aria : ""} />
            ))}
          </div>
        )}
        {pastDays.length === 0 ? (
          // A new player's list: Today, and one quiet line that says what the
          // card will hold. Nothing else, and nothing to tap but today's games.
          <div className="hs-gap hs-first">{t("hi.firstRow")}</div>
        ) : foldUnplayed(pastDays).map(m => {
          if (m.gap) {
            const newest = m.days[0], oldest = m.days[m.days.length - 1];
            const text = m.days.length === 1
              ? t("hi.gap1", { d: `${newest.dateLabel} ${newest.dateSub}` })
              : t("hi.gapN", { a: oldest.dateSub, b: newest.dateSub, n: m.days.length });
            return (
              // A quiet line between two days, inside the card (26 Nov 2026).
              // On 11 Nov it had already stopped being a dashed box reading
              // "Nov 8 to Nov 9 · 2 days not played": a list of the player's
              // absences, boxed. The dates stay for a screen reader, as words
              // only it gets: a label on a bare div is one the accessibility
              // check refuses and a reader may skip.
              <div key={`gap-${newest.ymd}`} className="hs-gap">
                <span className="sr-only">{m.days.length === 1 ? `${newest.dateLabel} ${newest.dateSub}: ` : `${oldest.dateSub} – ${newest.dateSub}: `}</span>{text}
              </div>
            );
          }
          const cells = rowCells(m);
          const catchUp = m.isYesterday && !m.t7Done && playDailyForDate;
          return (
            <div key={m.ymd} className="hs-row" role="group" aria-label={rowAria(m)}>
              <DayName m={m} five={cols.length > 4} />
              {cells.map(c => (
                c.key === "daily7" && catchUp ? (
                  // Comeback hook (opportunity-scan #8): yesterday's missed
                  // Daily 7 stays playable for one day, the same bare arrow as
                  // the other three, with its own label for screen readers.
                  <DayCell key={c.key} c={c} bare label={t("hi.catchUp")}
                    onTap={() => playDailyForDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))} />
                ) : (m.isYesterday && c.state === "none" && REPLAY_SCREEN[c.key] && playArchive) ? (
                  <DayCell key={c.key} c={c} bare
                    label={t("hi.playDay", { d: m.dateLabel, g: MODE_LABEL[c.key] })}
                    onTap={() => { const [ry, rm, rd] = m.ymd.split("-").map(Number); playArchive(REPLAY_SCREEN[c.key], new Date(ry, rm - 1, rd)); }} />
                ) : <DayCell key={c.key} c={c} glyph={headKeys.has(c.key) ? null : c.key} />
              ))}
            </div>
          );
        })}
      </section>

      {shieldCount > 0 && (
        <section className="gp-list">
          <div className="todays-seven-secondary is-still" style={modeVars("footle")}>
            <span className="t7s-icon" aria-hidden="true"><Shield size={20} strokeWidth={2} /></span>
            <span className="t7s-body">
              <span className="t7s-title hs-num">{rich(t("hi.shields", { count: shieldCount }), { n: shieldCount, s: shieldCount === 1 ? "" : "s" })}</span>
              <span className="t7s-sub">{t("hi.shieldSub")}</span>
            </span>
          </div>
        </section>
      )}
      </div>{/* /.daily-col-mobile — end of the phone layout */}

      {/* ═══ DESKTOP (>=1024) — two-column layout copied from the design handoff
          (screen 05 · Daily). Rendered always but display:none <1024, so mobile
          stays byte-identical; reset in the PWA-standalone killswitch so an
          installed desktop PWA also stays mobile-identical. All data comes from
          the same derivations the mobile markup uses (footleHistory, dailyDone/
          dailyScore, runStats, matchdays, form14) — nothing hardcoded. ═══ */}
      <div className="daily-desktop">
        {(() => {
          const ko = countdownText(msToNextLocalMidnight(now));

          // 14-day form cells reuse the Home rail streak card's shape (done +
          // today), derived from the SAME form14 the mobile strip renders so
          // both breakpoints light identical days.
          const streakCells = form14.map(d => ({ done: d.cls === "W" || d.cls === "D", isToday: d.isToday }));

          // "This week" — last 7 local days. Puzzles solved now counts all four
          // modes, not just Footle + Daily 7; leaving Trail and Mystery out
          // would under-report the week the moment they appear in the table
          // right above this card.
          const weekMid = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
          let solved = 0, d7sum = 0, d7count = 0;
          for (let i = 0; i < 7; i++) {
            const ymd = dateToYMD(new Date(weekMid - i * 86400000));
            if (footleHistory.get(ymd)?.status === "won") solved++;
            if (trailHistory.get(ymd)?.status === "won") solved++;
            if (mysteryHistory.get(ymd)?.status === "won") solved++;
            const sc = dailyHistory?.[ymd];
            if (typeof sc === "number") { solved++; d7sum += sc; d7count++; }
          }
          const avgDaily7 = d7count > 0 ? fmtFixed(d7sum / d7count, 1) : null;

          // Recent-days list = matchdays minus today (today lives in the two
          // hero cards above, matching the handoff).
          const recentDays = matchdays.filter(m => !m.isToday);

          const rowCard = { display: "flex", alignItems: "center", gap: 16, borderRadius: 16, padding: "18px 20px" };
          const iconBox = { width: 46, height: 46, flex: "0 0 auto", borderRadius: 12, display: "inline-flex", alignItems: "center", justifyContent: "center" };
          // Desktop has the room mobile doesn't, so its columns stay wider than
          // COL_W — but they're still driven by the same cols/rowCells.
          const DCOL_W = 62;
          const colHead = { width: DCOL_W, flexShrink: 0, textAlign: "center", fontSize: 9.5, fontWeight: 800, letterSpacing: "0.06em" };
          return (
            <>
              {/* Header: title + amber countdown pill */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ fontSize: 27, fontWeight: 800, letterSpacing: "-0.02em", color: "var(--t1)" }}>{t("tab.daily")}</div>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 999, background: "rgba(255,193,7,0.07)", border: "1px solid rgba(255,193,7,0.25)" }} aria-label={t("dd.newIn", { ko })}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--t2)" }}>{t("hi.newIn")}</span>
                  <span style={{ fontFamily: MONO, fontSize: 13, fontWeight: 800, color: "var(--gold)", fontVariantNumeric: "tabular-nums" }}>{ko}</span>
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.55fr 0.9fr", gap: 22, marginTop: 22, alignItems: "start" }}>
                {/* ── LEFT column ── */}
                <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
                  {/* Rows live on Home (2026-09-06); this column is the day's streak + history. */}
                  <StreakRepairBanner repair={streakRepair} open={dayOpen} wide />
                  {allDone && <DayComplete open={dayOpen} onSurvival={playSurvival} wide todayYMD={todayYMD} swept={allWon} />}

                  {/* Recent days */}
                  <div style={{ marginTop: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                      <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--t3)" }}>{t("hi.recent")}</span>
                      <span style={{ display: recentDays.length ? "flex" : "none", paddingRight: 16 }}>
                        {cols.map(c => (
                          <span key={c.key} style={{ ...colHead, color: c.theme.head }}>{c.label}</span>
                        ))}
                      </span>
                    </div>
                    {recentDays.length === 0 ? (
                      <div style={{ borderRadius: 13, background: "var(--s1)", border: "1px solid var(--border)", padding: "14px 16px", fontSize: 12.5, color: "var(--t3)" }}>
                        {t(playedCount > 0 ? "hi.fromTomorrow" : "hi.playFirst")}
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {recentDays.map(m => {
                          const cells = rowCells(m);
                          const catchUp = m.isYesterday && !m.t7Done && playDailyForDate;
                          return (
                            <div key={m.ymd} aria-label={rowAria(m)}
                              style={{ display: "flex", alignItems: "center", borderRadius: 13, background: "var(--s1)", border: "1px solid var(--border)", padding: "11px 16px" }}>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--t1)" }}>{m.dateLabel}</span>{" "}
                                <span style={{ fontSize: 11, color: "var(--t3)" }}>{m.dateSub}</span>
                              </div>
                              {cells.map(c => (
                                c.key === "daily7" && catchUp ? (
                                  // Same catch-up affordance and the same pill as
                                  // mobile.
                                  <ReplayCell key={c.key} w={DCOL_W} theme={c.theme} label={t("hi.catchUp")}
                                    onTap={() => playDailyForDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))} />
                                ) : (m.isYesterday && c.state === "none" && REPLAY_SCREEN[c.key] && playArchive) ? (
                                  <ReplayCell key={c.key} w={DCOL_W} theme={c.theme}
                                    label={t("hi.playDay", { d: m.dateLabel, g: MODE_LABEL[c.key] })}
                                    onTap={() => { const [ry, rm, rd] = m.ymd.split("-").map(Number); playArchive(REPLAY_SCREEN[c.key], new Date(ry, rm - 1, rd)); }} />
                                ) : <ScoreCell key={c.key} w={DCOL_W} state={c.state} text={c.text} theme={c.theme} glyph={headKeys.has(c.key) ? null : c.key} />
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* ── RIGHT rail ── */}
                <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
                  {/* Streak card — reuses the Home rail .hr-card.hr-streak markup +
                      tokens, fed with Daily's own streak (runStats) + form14 so
                      the mobile strip and this card never disagree. */}
                  {hasFormHistory && (
                  <div className="hr-card hr-streak" role="status" aria-label={t("hi.streakAria", { count: streak.unbeaten, n: streak.unbeaten, b: streak.bestUnbeaten })}>
                    <div className="hr-streak-head">
                      <div className="hr-streak-num"><span className="hr-flame" aria-hidden="true"><Flame size={18} strokeWidth={2.3} /></span>{streak.unbeaten}</div>
                      <div className="hr-streak-meta">
                        <div className="hr-streak-label">{t("home.rail.dayStreak")}</div>
                        <div className="hr-streak-best">{rich(t("home.rail.best"), { n: streak.bestUnbeaten })}</div>
                      </div>
                    </div>
                    <div className="hr-form" aria-hidden="true">
                      {streakCells.map((c, i) => (
                        <span key={i} className={`hr-form-cell${c.done ? " is-done" : ""}${c.isToday ? " is-today" : ""}`} />
                      ))}
                    </div>
                    <div className="hr-form-cap">{t("home.rail.last14")}</div>
                  </div>
                  )}

                  {/* This week */}
                  <div style={{ borderRadius: 18, border: "1px solid var(--border)", background: "var(--s1)", padding: "18px 20px" }}>
                    <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--t3)", marginBottom: 12 }}>{t("hi.week")}</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 14, color: "var(--t2)" }}>{t("hi.solved")}</span>
                        <span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 800, color: "var(--t1)", fontVariantNumeric: "tabular-nums" }}>{solved}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 14, color: "var(--t2)" }}>{t("hi.avg7")}</span>
                        <span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 800, color: avgDaily7 ? "var(--t1)" : "var(--t3)", fontVariantNumeric: "tabular-nums" }}>{avgDaily7 ? `${avgDaily7} / 7` : "—"}</span>
                      </div>
                    </div>
                  </div>
                  {/* Mates' leagues (phase 1, web only: the App passes this on the web). */}
                  {onStartLeague && (
                    <button type="button" onClick={onStartLeague} style={{ alignSelf: "center", padding: "6px 0", border: 0, background: "none", fontFamily: "inherit", fontSize: 13, fontWeight: 700, color: "var(--t2)", WebkitTextFillColor: "var(--t2)", textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer" }}>
                      {t("hi.league")}
                    </button>
                  )}
                </div>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
}
export const DailyTabScreen = React.memo(DailyTabScreenImpl);
