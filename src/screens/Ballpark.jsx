// Ballpark (prototype, web only, 20 Nov 2026): three football numbers a day,
// one guess each. The rules and the scoring live in lib/ballpark.js; this file
// is the view.
//
// Three states of one screen, no routes inside it:
//   ask      the question, the figure being typed, our own keypad, "Lock it in"
//   reveal   a pitch-green card: the true number counting up, the track with
//            the guess on it, the miss in the band's colour ("7% too low") and
//            the band's word; under the card, how you could have got near it,
//            the source, "Next number"
//   done     the same card in the dailies' shape (29 Nov 2026): the count
//            ("3/3") beside "In the ballpark" and how the day stands against
//            everyone else's, the three guesses on the track, a quiet Share;
//            then the panel, Back to Home, and the three rows as the review
//
// No points anywhere (Alex, 28 Nov 2026: "i guess we scrap the points? the
// percentage you are is good"). The drawings this follows are
// ~/ball-iq-audit/2026-11-28/ballpark/ballpark-colour-1-results.png (a reveal)
// and ballpark-day-count-1.png, the right phone (the day).
//
// Our own keypad, not the phone's: the system number pad covers the lower half
// of the screen and pushes the question out of sight. The number is typed in
// full, blank (lib/ballpark.js says why there are no "million" buttons), and
// read back in words under the figure.
// One solid button per state; everything else is a hairline, a tint or a link.
// Lucide icons only, sentence case, no label above the heading.
//
// ⚠️ PROTOTYPE, HIDDEN. Nothing links here: App.jsx opens it from
// /play?ballpark=1 on the web only (never inside the native shell), so Alex can
// play it on his phone before anything is decided. The schedule is a short
// frozen list that repeats (lib/ballpark.js says what it needs before launch).
//
// A DAILY, BEHIND THE PREVIEW SWITCH (29 Nov 2026). Where BALLPARK_LIVE says
// so (lib/ballparkPreview.js: a test build only), a finished day is a daily
// like the other four: moving on from the third reveal sends
// biq:daily-completed once (App.jsx pays the XP, ticks the streak and writes
// the score row), the header carries the streak chip, and under the day's card
// comes the panel every daily ends on (components/DailyDone.jsx: the Today
// list, the XP card) and Back to Home. With the switch off the day ends as it
// did, on its card and Share. ?day=N (the web door) is a test play either way:
// it is never announced, and its panel is the one an old puzzle gets.
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Delete, ArrowRight, Share, Check, ArrowUpRight } from "lucide-react";
// The end card takes the dailies' own hero and quiet button (.rc-hero, .rc-num,
// .rc-v, .rc-act): their numbers, not a copy of them.
import "../components/resultCard.css";
import "./ballpark.css";
import { BALLPARK_LIVE } from "../lib/ballparkPreview.js";
import { resolveDailyServices } from "../games/dailyServices.js";
import { DailyDone } from "../components/DailyDone.jsx";
import { StreakChip } from "../components/StreakChip.jsx";
import GameHeader, { GameLine } from "../components/GameHeader.jsx";
import ResultFoot from "../components/ResultFoot.jsx";
import { getBallparkXP } from "../lib/dailyXp.js";
import { ballparkMoveOn, ballparkBackfill } from "../lib/ballparkSave.js";
import {
  BALLPARK_PER_DAY, BALLPARK_DAYS, BALLPARK_BLEND,
  ballparkSlot, ballparkSaveKey, ballparkDay, ballparkTier, ballparkMiss, ballparkMissKey, ballparkTierColour, ballparkTierInk,
  ballparkTrackX, TRACK_HALF, ballparkCount, ballparkShareText, keepLastTwo,
  pressKey, keypadValue, keypadShown, fullNumber, roundedParts, loadBallpark, saveBallpark,
} from "../lib/ballpark.js";
import { crowdStanding, crowdLine, dayStanding, dayLine } from "../lib/ballparkCrowd.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { t, useT, fmtLocale } from "../i18n/index.js";

export const BALLPARK_URL = "https://balliq.app/play?ballpark=1";
const SCALE_KEY = { 1000: "bp.thousand", 1000000: "bp.million", 1000000000: "bp.billion" };
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];
const COUNT_MS = 900;

const reducedMotion = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};

// The true number, counted up once. Ends on the exact figure, never a rounded
// one: the last frame sets the target itself.
function useCountUp(target, decimals) {
  const [shown, setShown] = useState(() => (reducedMotion() ? target : 0));
  useEffect(() => {
    if (reducedMotion()) { setShown(target); return undefined; }
    let raf = 0;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / COUNT_MS);
      const eased = p === 1 ? 1 : 1 - 2 ** (-10 * p);
      const v = target * eased;
      setShown(p === 1 ? target : decimals ? Number(v.toFixed(decimals)) : Math.round(v));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, decimals]);
  return shown;
}

const decimalsOf = (n) => { const s = String(n); const i = s.indexOf("."); return i === -1 ? 0 : s.length - i - 1; };
const money = (q, text) => (q.prefix ? `${q.prefix}${text}` : text);
// "3.59 million", in the player's language.
const inWords = (n, locale) => { const r = roundedParts(n, locale); return r ? `${r.n} ${t(SCALE_KEY[r.scale])}` : null; };

async function shareOrCopy(text) {
  try {
    if (navigator.share) { await navigator.share({ text }); return "sent"; }
  } catch (e) {
    if (e && (e.name === "AbortError" || /cancel/i.test(e.message || ""))) return null;
  }
  try { await navigator.clipboard.writeText(text); return "copied"; } catch { return null; }
}

function Pips({ at, done }) {
  return (
    <div className="bp-pips" role={at < 0 ? undefined : "img"} aria-hidden={at < 0 ? "true" : undefined} aria-label={at < 0 ? undefined : t("bp.of", { n: at + 1, m: BALLPARK_PER_DAY })}>
      {Array.from({ length: BALLPARK_PER_DAY }, (_, i) => (
        <span key={i} className={`bp-pip${i < done ? " is-done" : ""}${i === at ? " is-now" : ""}`} />
      ))}
    </div>
  );
}

// ── ASK ────────────────────────────────────────────────────────────────────
function Ask({ q, first, onLock }) {
  const locale = fmtLocale();
  const [text, setText] = useState("");
  const value = keypadValue(text);
  const press = useCallback((k) => setText((cur) => pressKey(cur, k)), []);
  const lock = useCallback(() => { if (value > 0) onLock(value); }, [value, onLock]);

  // A desk keyboard works too: digits, the point, Backspace, Enter.
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "." || e.key === ",") press(".");
      else if (e.key === "Backspace") press("back");
      else if (e.key === "Enter") {
        // Enter on Back (or any control that is not a key of the pad) is that
        // control's own. A held Enter must not run on into the reveal.
        const el = e.target instanceof HTMLElement ? e.target.closest("a,button") : null;
        if (el && !el.classList.contains("bp-key")) return;
        if (!e.repeat) lock();
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, lock]);

  const shown = money(q, keypadShown(text, locale) || "0");
  // The typed number read back in words ("3.6 million people"), so the zeros
  // can be checked without being counted. It says what was typed, nothing
  // about the answer. A money question already carries its sign: no "pounds".
  const words = value > 0 ? inWords(value, locale) : null;
  const under = words ? (q.prefix ? money(q, words) : `${words} ${q.unit}`) : q.prefix ? "" : q.unit;

  return (
    <>
      <h1 className="bp-q">{q.q}</h1>
      <div className="bp-fig" aria-live="polite" aria-atomic="true">
        <span className={`bp-fig-n${text ? "" : " is-empty"}${shown.length >= 12 ? " is-long" : ""}`}>{shown}</span>
        <span className="bp-fig-u">{under || "\u00a0"}</span>
      </div>
      <div className="bp-pad">
        {KEYS.map((k) => (
          <button key={k} type="button" className="bp-key" onClick={() => press(k)}
            aria-label={k === "back" ? t("bp.del") : k === "." ? t("bp.point") : k}>
            {k === "back" ? <Delete size={22} strokeWidth={2.2} aria-hidden="true" /> : k === "." ? (1.1).toLocaleString(locale).charAt(1) : k}
          </button>
        ))}
      </div>
      <div className="bp-actions">
        <button type="button" className="bp-solid" disabled={!(value > 0)} onClick={lock}>{t("bp.lock")}</button>
        {first ? <p className="bp-rule">{t("bp.rule")}</p> : null}
      </div>
    </>
  );
}

// The miss in words, long ("7% too low", "8 times too low") for the reveal's
// headline and the track's text alternative, short ("7% low", "8 times low")
// for the day's rows. lib/ballpark.js ballparkMissKey picks the words.
function missText(guess, answer, locale, short = false) {
  const { key, vars } = ballparkMissKey(ballparkMiss(guess, answer, locale), short);
  return t(key, vars);
}

// ── THE TRACK ──────────────────────────────────────────────────────────────
// One horizontal bar in place of the goal, its colours blended (29 Nov 2026,
// lib/ballpark.js BALLPARK_BLEND), mirrored about the answer (ballparkTrackX
// places a guess on it). Drawn in the approved drawing's own box: 292 units
// wide with the track 272 of them (14 tall, rounded ends), the answer at x 160.
// The box is one unit wider each side than the drawing's, so a dot in the red
// end cap stays whole. One dot with "You" over it on a reveal, sliding out from
// the middle; three numbered dots on the day, which do not move. A dot that
// would sit on an earlier one is lifted above the track on a short stem. The
// dots keep their band's flat colour: only the bar blends.
const MID = 160, TRACK_Y = 34, TRACK_H = 14, DOT_Y = TRACK_Y + TRACK_H / 2, DOT_R = 14.5, LIFT = 30;
function Track({ dots, slide = false, label }) {
  const [placed, setPlaced] = useState(!slide || reducedMotion());
  useEffect(() => {
    if (placed) return undefined;
    // Two frames: the first paints the dot in the middle, the second sends it.
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => setPlaced(true)); });
    return () => cancelAnimationFrame(id);
  }, [placed]);
  const at = [];
  for (const d of dots) {
    const x = MID + ballparkTrackX(d.guess, d.answer);
    let y = DOT_Y;
    while (at.some((u) => Math.abs(u.x - x) < LIFT && u.y === y)) y -= LIFT;
    at.push({ x, y, tier: ballparkTier(d.guess, d.answer) });
  }
  const top = Math.min(-6, ...at.map((u) => u.y - DOT_R - (dots.length === 1 ? 26 : 3)));
  // Two tracks can be on one page: the gradient's id is this track's own.
  const blendId = `bp-blend-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const x0 = MID - TRACK_HALF, span = TRACK_HALF * 2;
  return (
    <svg className="bp-track" viewBox={`13 ${top} 294 ${84 - top}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={blendId} gradientUnits="userSpaceOnUse" x1={x0} y1="0" x2={x0 + span} y2="0">
          {BALLPARK_BLEND.map(([x, c]) => <stop key={x} offset={(x - x0) / span} stopColor={c} />)}
        </linearGradient>
      </defs>
      <g className="bp-track-zones">
        <rect x={x0} y={TRACK_Y} width={span} height={TRACK_H} rx={TRACK_H / 2} fill={`url(#${blendId})`} />
      </g>
      <path d={`M${MID} 52l-6 9h12z`} className="bp-track-mark" />
      <text x={MID} y="78" textAnchor="middle" className="bp-track-answer">{t("bp.trackAnswer")}</text>
      <text x={MID - TRACK_HALF} y="78" className="bp-track-side">{t("bp.mapLow")}</text>
      <text x={MID + TRACK_HALF} y="78" textAnchor="end" className="bp-track-side">{t("bp.mapHigh")}</text>
      {/* Every stem before any dot (30 Nov 2026): drawn with its own dot, the top
          one's stem ran through the number of the dot under it. On a day with
          three exact guesses the 2 was struck out. */}
      {at.map((u, i) => (u.y !== DOT_Y
        ? <line key={`s${i}`} x1={u.x} y1={u.y + DOT_R} x2={u.x} y2={TRACK_Y} className="bp-track-stem" />
        : null))}
      {at.map((u, i) => {
        const x = placed ? u.x : MID;
        return (
          <g key={i}>
            <g className={`bp-dot${slide ? " is-slide" : ""}`} style={{ transform: `translate(${x}px, ${u.y}px)` }}>
              <circle r={DOT_R} className="bp-dot-edge" />
              <circle r="12.5" fill={ballparkTierColour(u.tier)} />
              <circle r="8.5" className="bp-dot-in" />
              {dots.length > 1 ? <text y="4" textAnchor="middle" className="bp-dot-n">{i + 1}</text> : null}
              {dots.length === 1
                ? <text x={Math.max(36, Math.min(284, u.x)) - u.x} y="-20" textAnchor="middle" className="bp-dot-you">{t("bp.trackYou")}</text>
                : null}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

// ── REVEAL ─────────────────────────────────────────────────────────────────
function Reveal({ q, guess, last, onNext }) {
  const locale = fmtLocale();
  const dec = decimalsOf(q.answer);
  const counted = useCountUp(q.answer, dec);
  const tier = ballparkTier(guess, q.answer);
  const band = t(`bp.band.${tier}`);
  const miss = missText(guess, q.answer, locale);
  const said = t("bp.you", { n: money(q, fullNumber(guess, locale)) });
  // Under the figure: the same number in words, with "about" only when the
  // words round something away. A money answer carries its sign, not "pounds".
  const parts = roundedParts(q.answer, locale);
  const words = parts ? `${parts.n} ${t(SCALE_KEY[parts.scale])}` : null;
  const worded = words ? (q.prefix ? money(q, words) : `${words} ${q.unit}`) : null;
  const truthUnder = !worded ? (q.prefix ? "" : q.unit) : parts.exact ? worded : t("bp.about", { n: worded });
  // Sized on the finished figure, so the line does not change size mid-count.
  const chars = money(q, fullNumber(q.answer, locale)).length;
  const size = chars >= 12 ? " is-long" : chars >= 9 ? " is-mid" : "";
  const dots = useMemo(() => [{ guess, answer: q.answer }], [guess, q.answer]);
  // How the guess stands against everyone else's. It arrives a moment after
  // the reveal; its line is held open on the card so nothing below it moves,
  // and stays empty if there is nothing true to say (offline, a test browser).
  const [crowd, setCrowd] = useState(null);
  useEffect(() => {
    let live = true;
    crowdStanding({ id: q.id, guess, answer: q.answer }).then((st) => { if (live) setCrowd(crowdLine(st)); });
    return () => { live = false; };
  }, [q.id, q.answer, guess]);
  // Enter moves on from a desk keyboard. The button is not focused for it: a
  // focused button fires on every repeat of a held key, and the Enter that
  // locked the guess would skip the reveal it had just opened.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Enter" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("a,button")) return; // its own Enter
      e.preventDefault();
      onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNext]);

  return (
    <>
      <h1 className="bp-q is-asked">{q.q}</h1>
      {/* Read out once, finished: the counting figure and the picture are for the eye. */}
      <p className="sr-only" role="status">
        {t("bp.spokenMiss", { answer: `${money(q, fullNumber(q.answer, locale))}${q.prefix ? "" : ` ${q.unit}`}`, miss, band, said })}
      </p>
      <div className="bp-card">
        <div className="bp-truth" aria-hidden="true">
          <span className={`bp-truth-n${size}`}>{money(q, counted.toLocaleString(locale, { minimumFractionDigits: dec, maximumFractionDigits: dec }))}</span>
          {truthUnder ? <span className="bp-truth-u">{truthUnder}</span> : null}
        </div>
        <Track dots={dots} slide label={t("bp.trackAria", { miss, band })} />
        {/* The miss is the headline, in its band's colour; the band's word
            under it (29 Nov 2026, the drawn fix). */}
        <div className="bp-verdict" aria-hidden="true">
          <span className="bp-miss" style={{ color: ballparkTierInk(tier), WebkitTextFillColor: ballparkTierInk(tier) }}>{miss}</span>
          <span className="bp-band">{band}</span>
        </div>
        <p className="bp-said" aria-hidden="true">{said}</p>
        {/* 16/700 white since 29 Nov 2026: the comparison is the mode's
            headline (Alex: "that is the most sharable thin gabout the mode"). */}
        <p className={`bp-crowd${crowd ? " is-in" : ""}`} aria-live="polite">
          {crowd ? t(crowd.key, { ...crowd.vars, n: (crowd.vars.n ?? 0).toLocaleString(locale) }) : "\u00a0"}
        </p>
      </div>

      <div className="bp-why">
        <p className="bp-why-t"><strong>{t("bp.how")}</strong> {q.how}</p>
        <a className="bp-src" href={q.source.url} target="_blank" rel="noopener noreferrer" aria-label={`${t("bp.source", { name: q.source.name })} (${t("bp.newTab")})`}>
          {t("bp.source", { name: q.source.name })}<ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
        </a>
      </div>

      <div className="bp-actions">
        <button type="button" className="bp-solid" onClick={onNext}>
          {t(last ? "bp.finish" : "bp.next")}<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

// ── DONE ───────────────────────────────────────────────────────────────────
// THE END CARD IN THE HOUSE SHAPE (29 Nov 2026; drawing ball-iq-audit
// 2026-11-29/ballpark/fix/ballpark-card-1.png, the right phone). Alex: "Yes,
// build it". The count is the dailies' own hero (components/resultCard.css):
// "3" at 72 with "/3" at half white, and at its right "In the ballpark" with
// the day line under it, how the whole day stands against everyone who
// finished the same three questions (lib/ballparkCrowd.js dayStanding). The
// sentence that repeated the score left the card. Then the three guesses on
// the track, and the share button INSIDE the card in the dailies' quiet style:
// on this screen the one loud thing is the Today list's first Play.
// The title is "In the ballpark" at 1, 2 and 3: it is the unit of the count.
// With none right it is "None in the ballpark" (30 Nov 2026; Alex, "Yes, all
// four"). No day line: the title stands alone, centred against the number,
// and nothing holds its place.
function DayCard({ slot, questions, guesses, track, forced = false }) {
  const locale = fmtLocale();
  const count = ballparkCount(guesses, questions);
  const tiers = questions.map((q, i) => ballparkTier(guesses[i], q.answer));
  // Never a guess: a test play (?day=N), a test browser, no backend, offline
  // or a function not yet in the database all leave the line out. Asked once,
  // after the third guess's own call has gone, so this device's three guesses
  // are stored first.
  const [standing, setStanding] = useState(null);
  useEffect(() => {
    if (forced) return undefined;
    let on = true;
    const last = questions.length - 1;
    const third = crowdStanding({ id: questions[last].id, guess: guesses[last], answer: questions[last].answer });
    dayStanding({ questions, guesses, after: third }).then((st) => { if (on) setStanding(st); });
    return () => { on = false; };
  }, [forced, questions, guesses]);
  const line = dayLine(standing);
  const lineText = line ? t(line.key, Object.fromEntries(Object.entries(line.vars).map(([k, v]) => [k, v.toLocaleString(locale)]))) : "";
  const [said, setSaid] = useState(null);
  // The share never waits for the line: what has arrived goes, else no line.
  const share = async () => {
    const text = ballparkShareText(t("bp.shareHead", { n: slot, count, m: BALLPARK_PER_DAY }), guesses, questions, BALLPARK_URL, lineText);
    const how = await shareOrCopy(text);
    if (how) { track?.("bp-share", { how }); setSaid(how); }
  };
  const dots = useMemo(() => questions.map((q, i) => ({ guess: guesses[i], answer: q.answer })), [questions, guesses]);
  const dayLabel = questions.map((q, i) => t("bp.trackDayItem", { n: i + 1, miss: missText(guesses[i], q.answer, locale), band: t(`bp.band.${tiers[i]}`) })).join(" ");

  return (
    <div className="bp-card is-score">
      <div className="rc-hero bp-hero">
        {/* Read out once, by the heading ("3/3 In the ballpark", "0/3 None in the ballpark"). */}
        <span className="rc-num" aria-hidden="true"><b>{count}</b><span>/{BALLPARK_PER_DAY}</span></span>
        <div className="rc-say bp-say">
          <h1 className="rc-v bp-total"><span className="sr-only">{count}/{BALLPARK_PER_DAY} </span>{t(count === 0 ? "bp.dayNone" : "bp.dayTitle")}</h1>
          {lineText ? <p className="bp-day-line">{lineText}</p> : null}
        </div>
      </div>
      <Track dots={dots} label={dayLabel} />
      <button type="button" className="rc-act bp-share" onClick={share}>
        {said === "copied" ? <Check size={18} strokeWidth={2.6} aria-hidden="true" /> : <Share size={18} strokeWidth={2.4} aria-hidden="true" />}
        {said === "copied" ? t("bp.copied") : t("dd.shareMine")}
      </button>
    </div>
  );
}

// THE REVIEW: the three questions with their misses, at the foot of the end
// screen as the other dailies end on theirs (the Daily 7's missed questions
// come after Back to Home), under a small heading in the same style.
function DayReview({ questions, guesses }) {
  const locale = fmtLocale();
  const tiers = questions.map((q, i) => ballparkTier(guesses[i], q.answer));
  return (
    <section className="bp-review">
      <h2 className="wr-head bp-review-h">{t("bp.review")}</h2>
      <ol className="bp-rows">
        {questions.map((q, i) => (
          <li key={q.id} className="bp-row">
            <span className="bp-row-n" aria-hidden="true">{i + 1}</span>
            <span className="bp-row-main">
              <span className="bp-row-q">{q.q}</span>
              <span className="bp-row-nums">
                <span>{t("bp.rowYou", { n: money(q, fullNumber(guesses[i], locale)) })}</span>
                <span>{t("bp.rowAnswer", { n: money(q, fullNumber(q.answer, locale)) })}</span>
              </span>
            </span>
            <span className="bp-row-miss">
              <strong style={{ color: ballparkTierColour(tiers[i]), WebkitTextFillColor: ballparkTierColour(tiers[i]) }}>{keepLastTwo(missText(guesses[i], q.answer, locale, true))}</strong>
              <span>{t(`bp.band.${tiers[i]}`)}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── THE SCREEN ─────────────────────────────────────────────────────────────
// `forced`: a day opened on purpose with ?day=N. A test play: never announced,
// and its panel is the one an old puzzle gets (no XP, "doesn't count").
function BallparkDay({ slot, saveKey, forced, onBack, track, services }) {
  const live = BALLPARK_LIVE;
  const { dailyDone, paysXp } = resolveDailyServices(services);
  const questions = useMemo(() => ballparkDay(slot), [slot]);
  // Read once. A day reopened part-way comes back where it was left: on the
  // reveal of a guess whose answer has not been moved on from, else on the first
  // question still unanswered; a finished day opens on its score.
  const [saved] = useState(() => loadBallpark(saveKey));
  const [guesses, setGuesses] = useState(saved.g);
  const [at, setAt] = useState(Math.min(saved.seen, BALLPARK_PER_DAY - 1));
  const [done, setDone] = useState(saved.seen >= BALLPARK_PER_DAY);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    track?.("bp-open", { day: slot, at: saved.g.length });
    // A day finished before the count was saved (guesses only) gets its count
    // now, for Home and History, and nothing else: it was finished before this
    // screen opened, so it is not announced again and pays nothing again.
    const backfill = questions.length >= BALLPARK_PER_DAY ? ballparkBackfill(saved, ballparkCount(saved.g, questions)) : null;
    if (backfill !== null) saveBallpark(saveKey, saved.g, saved.seen, undefined, backfill);
  }, [track, slot, saved, saveKey, questions]);

  const q = questions[at];
  const answered = guesses[at] > 0;

  // One guess a question. The counts live in refs as well as in state, so a
  // double tap inside one frame (two calls with the same stale state) cannot
  // lock twice, move on twice, save twice or send an event twice.
  const locked = useRef(saved.g.length);
  const moved = useRef(saved.seen);
  const lock = useCallback((value) => {
    if (locked.current !== at || !(value > 0)) return;
    locked.current = at + 1;
    const next = [...guesses.slice(0, at), value];
    saveBallpark(saveKey, next, at);
    setGuesses(next);
    track?.("bp-lock", { day: slot, q: at + 1, tier: ballparkTier(value, q.answer) });
    try { window.scrollTo?.(0, 0); } catch { /* fine */ }
  }, [at, slot, saveKey, q, guesses, track]);

  const next = useCallback(() => {
    if (moved.current !== at || locked.current <= at) return;
    moved.current = at + 1;
    // THE FINISH, ONCE A DAY (lib/ballparkSave.js ballparkMoveOn). Only on the
    // move on from the third reveal: a day already finished opens on its score
    // and never comes through here, and the refs above stop a double tap.
    // App.jsx pays the XP, ticks the streak and writes the score row.
    const step = ballparkMoveOn({ at, count: ballparkCount(guesses, questions), live, forced, slot });
    saveBallpark(saveKey, guesses, step.seen, undefined, step.count);
    if (step.count !== undefined) {
      track?.("bp-finish", { day: slot, count: step.count });
      setDone(true);
      if (step.event) {
        try { window.dispatchEvent(new CustomEvent("biq:daily-completed", { detail: step.event })); } catch { /* best effort; never block the score */ }
      }
    } else setAt(at + 1);
    try { window.scrollTo?.(0, 0); } catch { /* fine */ }
  }, [at, slot, saveKey, guesses, questions, track, live, forced]);

  if (questions.length < BALLPARK_PER_DAY) {
    return <div className="bp-screen"><p className="bp-rule">{t("bp.none")}</p></div>;
  }

  const count = done ? ballparkCount(guesses, questions) : 0;
  // The app's one streak, for the header's chip.
  const streak = dailyDone?.streak || { count: 0 };
  const dayCard = <DayCard slot={slot} questions={questions} guesses={guesses} track={track} forced={forced} />;
  const dayReview = <DayReview questions={questions} guesses={guesses} />;

  return (
    <div className={`bp-screen${done ? " is-done" : answered ? " is-reveal" : " is-ask"}`}>
      {/* The header every game has (components/GameHeader.jsx, 30 Nov 2026):
          "Ballpark" over "No. N". A finished live day: the streak's chip where
          the pips were, as on the other dailies (components/StreakChip.jsx).
          The name and the chip share the row evenly, as they did: beside so
          short a name (`over`) the chip would grow into its long words. */}
      <GameHeader title={t("bp.title")} onBack={onBack}
        slot={done && live ? <StreakChip streak={streak} isArchive={forced} floor /> : <Pips at={done ? -1 : at} done={guesses.length} />}>
        <GameLine no={slot} />
      </GameHeader>
      {done && live ? (
        <>
          {/* THE END OF A DAY IS THE SHARED PANEL (29 Nov 2026): the day's card
              with its own Share in it, handed to DailyDone as the card it draws
              itself (`card.render`; the panel's own Share button is not used,
              the day shares its squares), then the Today list, the XP card,
              Back to Home, and THEN the three questions as the review, the
              order every daily ends in. */}
          <DailyDone
            game="ballpark"
            card={{ render: () => dayCard, xp: forced || !paysXp ? 0 : getBallparkXP(count) }}
            layout="one"
            xpTotal={dailyDone?.xpTotal}
            edition={forced ? -slot : Number(saveKey.slice(1))}
            won={count >= 2}
            bucket={count}
            isArchive={forced}
            streak={streak}
            promoted={dailyDone?.promoted}
            remind={dailyDone?.remind}
            nextUp={dailyDone?.nextUp || []}
            day={dailyDone?.day}
            save={dailyDone?.save}
            track={dailyDone?.track}
          />
          <ResultFoot onHome={onBack} pill />
          {dayReview}
        </>
      ) : done
        ? (
          <>
            {dayCard}
            {dayReview}
            {/* When the next numbers come: the panel's caption says it under a
                live day ("New puzzles in ..."), so it is said here only without one. */}
            <div className="bp-actions"><p className="bp-rule">{t("bp.tomorrow")}</p></div>
          </>
        )
        : answered
          ? <Reveal key={`r${at}`} q={q} guess={guesses[at]} last={at >= BALLPARK_PER_DAY - 1} onNext={next} />
          : <Ask key={`a${at}`} q={q} first={at === 0} onLock={lock} />}
    </div>
  );
}

export default function Ballpark({ onBack, forceDay = null, track, services }) {
  useT();
  // A day opened on purpose (?day=N) keeps its own save, apart from the real
  // calendar day's: lib/ballparkSave.js ballparkSaveKey says why.
  const [day] = useState(() => {
    const f = Number(forceDay);
    return { slot: ballparkSlot(new Date(), forceDay), forced: Number.isInteger(f) && f >= 1 && f <= BALLPARK_DAYS.length };
  });
  const saveKey = ballparkSaveKey(day.slot, day.forced);
  return <BallparkDay key={saveKey} slot={day.slot} saveKey={saveKey} forced={day.forced} onBack={onBack} track={track} services={services} />;
}

