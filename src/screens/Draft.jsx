// Draft — eleven spins, eleven real seasons, one league table.
//
// Each spin lands on a real club in a real season. Take one man from it. He
// brings that season with him: the games he played, the goals he scored, his
// club's defence. The games he missed are played by a stand-in from a
// relegated side. Then the eleven plays 38 matches (src/lib/draftModel.js).
//
// Built on the same seams as Top10: no import from App.jsx, services arrive as
// a prop, and the squads (src/data/draftSquads.json) are import()ed when the
// screen opens, so none of it weighs on Home.
//
// Everything that decides anything lives in draftModel.js as plain functions
// (the board, a game in progress, what is saved and whether it can be trusted,
// the season). This file draws what they return. Keep it that way: the repo
// has no DOM test environment, so a rule written in here is a rule no test
// can hold.
//
// ⚠️ NUMBERED, BUT NOT ONE OF THE FOUR DAILIES (16 Oct 2026). Each day is
// Draft No. N with its own par, everyone on the same data gets the same board
// and the same luck, and a start and a finish reach the funnel (App.jsx,
// draft-start / draft-finish). It still sends no daily-completed event, so it
// feeds no streak, no day bar and no "Next up": an optional bonus. See the
// note on board() in draftModel.js for why it is not a full daily yet.
import GameHeader, { GameLine } from "../components/GameHeader.jsx";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { pitchName, shortName } from "../lib/draftNames.js";
import { Info, RefreshCw } from "lucide-react";
import { dayIndexForDate } from "../lib/date.js";
import {
  POS, FORMATION, SPINS, GAMES,
  prepare, strength, playSeason, dayLuck, standing, ordinal, expectedPoints, seasonLabel,
  freshGame, restoreGame, settleSpin, respin, takePick, picksOf, openIn, squadKeyAt,
  draftNumber, parPoints, buildDraftShareText, lineUp, shortSeason, shortClub,
} from "../lib/draftModel.js";
import { resolveDailyServices } from "../games/dailyServices.js";
import { MODE_ACCENT, MODE_RGB } from "../lib/accents.js";
import "./draft.css";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { t as tNow, useT } from "../i18n/index.js";
import { rich } from "../i18n/rich.jsx";
import { ordinalText } from "../i18n/names.js";
import BackArrow from "../components/BackArrow.jsx";

const SKIN = { "--dr": MODE_ACCENT.draft, "--dr-rgb": MODE_RGB.draft };
// The screen's words are t() (i18n step 7): the dr.* keys. A position's line
// is dr.pos.<GK|DF|MF|FW>, its pitch label dr.ab.<…>; ordinals go through
// ordinalText ("3rd" / "3.º").
const ord = (n) => ordinalText(n, ordinal);
const LINES = ["FW", "MF", "DF", "GK"]; // the pitch, attack at the top
const TICK_MS = 85;                      // one match of the season
const KEEP_DAYS = 7;                     // saved boards older than this are cleared
const isCalm = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};
// The games a player played, as one number. It was "29+1" (starts plus games
// off the bench), football-stats shorthand that read as a sum to work out
// (Alex, playing build 146: "I am a bit confused by the +3"). The split still
// drives the season: the result line says how many a stand-in had to start.
const games = (p, sq) => `${p.st + (sq.split && p.su ? p.su : 0)}`;

// ⚠️ THE SPIN SPINS (14 Oct 2026). The button said Spin and the club simply
// appeared; every game in this family is built on the reveal. The season rolls
// for about half a second, lands, then the club drops in with a tick. It runs
// once per spin (the block is keyed by spin), and not at all under Reduce
// Motion.
const REEL = Array.from({ length: 30 }, (_, i) => seasonLabel(1995 + i));
function SpinTitle({ club, season, onLand }) {
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [shown, setShown] = useState(reduce ? season : REEL[0]);
  const [landed, setLanded] = useState(!!reduce);
  useEffect(() => {
    if (reduce) return undefined;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      if (i >= 10) { clearInterval(id); setShown(season); setLanded(true); try { onLand?.(); } catch { /* no haptics here */ } }
      else setShown(REEL[(i * 7 + season.length) % REEL.length]);
    }, 55);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // ⚠️ THE ROLL IS HIDDEN FROM SCREEN READERS (4 Dec 2026, crash hunter on
  // Android 78): ten text changes in half a second flooded Android's WebView
  // accessibility bridge, and the player rows that arrive with the landing were
  // dropped from TalkBack's tree (0 rows; 25 with the roll hidden). Readers get
  // the club and season once, when it has landed (the heading is hidden
  // only while it rolls, which is what was proved on 78).
  return (
    <h2 className="dr-spin-club" aria-hidden={landed ? undefined : "true"}>
      <span className={landed ? "dr-club-in" : "dr-club-wait"}>{club}</span>{" "}
      <span className={`dr-spin-season${landed ? " is-landed" : " is-rolling"}`}>{shown}</span>
    </h2>
  );
}
const PREFIX = "biq_draft_";
const load = (day) => { try { return JSON.parse(localStorage.getItem(PREFIX + day) || "null"); } catch { return null; } };
const save = (day, g) => { try { localStorage.setItem(PREFIX + day, JSON.stringify(g)); } catch { /* private window: play on unsaved */ } };
// One saved board a day would otherwise pile up for ever.
const prune = (today) => {
  try {
    const old = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX) && !(+k.slice(PREFIX.length) > today - KEEP_DAYS)) old.push(k);
    }
    for (const k of old) localStorage.removeItem(k);
  } catch { /* nothing to clear */ }
};

function useSquads() {
  const [state, setState] = useState({ D: null, failed: false });
  useEffect(() => {
    let live = true;
    // The lanes (which side each man played, for the pitch) ride with the squads.
    Promise.all([import("../data/draftSquads.json"), import("../data/draftLanes.json")])
      .then(([m, l]) => { if (live) setState({ D: prepare(m.default || m, l.default || l), failed: false }); })
      .catch(() => { if (live) setState({ D: null, failed: true }); });
    return () => { live = false; };
  }, []);
  return state;
}

export default function Draft({ date, onBack, services }) {
  const t = useT();
  const { D, failed } = useSquads();
  // The day is read ONCE, when the screen opens. A game being played as the
  // clock passes midnight is finished on the board it started on, rather than
  // being swapped for tomorrow's under the player's thumb.
  const [today] = useState(() => dayIndexForDate(date || new Date()));
  // A practice board is another day's board, played without being saved.
  const [practice, setPractice] = useState(0);
  useEffect(() => { prune(today); }, [today]);
  if (!D) {
    return (
      <div className="screen dr" style={{ ...SKIN, padding: 24, textAlign: "center" }} aria-busy={!failed}>
        {onBack && <button className="back-btn" onClick={onBack} aria-label={t("game.back")}><BackArrow /></button>}
        <div style={{ marginTop: 60, fontSize: 20, fontWeight: 800, color: "var(--t1)" }}>Draft</div>
        <div style={{ fontSize: 14, color: "var(--t2)", marginTop: 8 }}>
          {failed ? t("dr.loadFail") : t("dr.loading")}
        </div>
      </div>
    );
  }
  const day = today + practice * 1000;
  return (
    <DraftGame key={day} D={D} day={day} isPractice={practice > 0} onBack={onBack} services={services}
      onAnother={() => setPractice((n) => n + 1)} />
  );
}

function DraftGame({ D, day, isPractice, onBack, services, onAnother }) {
  const t = useT();
  const { haptic, playSound, Confetti, shareCard } = resolveDailyServices(services);
  const number = isPractice ? 0 : draftNumber(day);
  // What was saved, if all of it still makes sense; otherwise a fresh deal.
  // Either way the spin on show is one somebody can be taken from.
  const [g, setG] = useState(() => settleSpin((isPractice ? null : restoreGame(load(day), D)) || freshGame(D, day), D));
  const update = useCallback((fn) => setG((cur) => settleSpin(fn(cur), D)), [D]);
  useEffect(() => { if (!isPractice) save(day, g); }, [day, g, isPractice]);
  const [chosen, setChosen] = useState(null);
  const [info, setInfo] = useState(false);

  const picks = useMemo(() => picksOf(g, D), [g, D]);
  const onCourse = useMemo(() => (g.hard ? null : expectedPoints(picks, D)), [picks, D, g.hard]);
  // The squad's names wait for the reel to land, or the spin gives itself away.
  const [landedAt, setLandedAt] = useState(null);
  const reduceMotion = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const at = picks.length;
  const done = at >= SPINS;
  const sq = done ? null : D.byKey.get(squadKeyAt(g, at));
  const spinLanded = reduceMotion || (sq ? landedAt === `${at}:${sq.k}` : true);
  const open = useMemo(() => openIn(picks), [picks]);

  const onRespin = useCallback(() => { haptic("soft"); setChosen(null); update(respin); }, [haptic, update]);
  const take = useCallback(() => {
    if (!chosen) return;
    haptic("hardCorrect"); playSound("correct");
    update((cur) => takePick(cur, D, chosen.id));
    setChosen(null);
  }, [chosen, D, haptic, playSound, update]);

  // Back to the top for every new squad and for the season, AFTER the new
  // content is on the page. ⚠️ `behavior: "instant"` is the point: the page
  // scrolls smoothly by rule (app.css), and a smooth scroll started in the tap
  // was cut short by the re-render, leaving the next squad's name 600pt above
  // the screen (measured in WebKit, 10 Oct 2026: the player could not see where
  // the spin had landed).
  const spinKey = sq ? sq.k : "season";
  useEffect(() => {
    if (!g.started) return;
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch { try { window.scrollTo(0, 0); } catch { /* nothing to scroll */ } }
  }, [at, spinKey, g.started]);

  // ── The season ──────────────────────────────────────────────────────────────
  const result = useMemo(() => {
    if (!done) return null;
    const se = playSeason(strength(picks, D), D.league, dayLuck(day));
    return { se, stand: standing(se.pts, D.table), par: parPoints(D, day) };
  }, [done, picks, D, day]);
  // How many of the 38 matches have been shown. A season already watched, or a
  // player who asked for less motion, gets all of them at once.
  const [shown, setShown] = useState(() => (g.seen || isCalm() ? GAMES : 0));
  useEffect(() => {
    if (!done || shown >= GAMES) return undefined;
    const timer = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 500 : TICK_MS);
    return () => clearTimeout(timer);
  }, [done, shown]);
  // ⚠️ `done &&` is load-bearing. Without it a player with Reduce Motion on
  // (shown starts at 38) was "played out" before the first pick, and the effect
  // below read a result that did not exist: the screen crashed on Spin, and
  // again on every reload (found in review, 10 Oct 2026).
  const played = done && shown >= GAMES;
  useEffect(() => {
    if (!played || !result || g.seen) return;
    setG((cur) => ({ ...cur, seen: true }));
    haptic(result.se.pts >= 80 ? "hardCorrect" : "soft");
    // Tells the app the game was finished, not walked away from. Deliberately
    // its own event: `biq:daily-completed` would count this as a daily.
    try { window.dispatchEvent(new CustomEvent("biq:draft-completed", { detail: { points: result.se.pts, par: result.par, no: number, practice: isPractice } })); } catch { /* best effort */ }
  }, [played, result, g.seen, haptic, isPractice, number]);

  if (!g.started) {
    return (
      <div className="screen dr" style={SKIN}>
        {/* A practice board has no number, so its line must fit whole on its own:
            the words it ends on ("Practice board"), where "Eleven spins. One
            season." does not fit at 320 (HQ, 30 Nov 2026). */}
        <Head no={number} sub={t(isPractice ? "dr.practice" : "dr.introSub")} intro onBack={onBack} info={info} onInfo={() => setInfo((v) => !v)} />
        {info && <DraftInfo onClose={() => setInfo(false)} />}
        <div className="dr-intro">
          <h2>{t("dr.introH")}</h2>
          <ol>
            {/* Four EQUAL rows: a title and one short line each (10 Nov 2026). They
                were sentences of two and three lines with a bold lead-in that ran
                into the grey text, so no two rows had the same shape. Alex: "the
                4 point list just looks untidy". */}
            {[1, 2, 3, 4].map((i) => <li key={i}><b>{t(`dr.i${i}b`)}</b><span>{t(`dr.i${i}`)}</span></li>)}
          </ol>
          <label className="dr-hard">
            <input type="checkbox" checked={g.hard} onChange={(e) => { const hard = e.target.checked; update((cur) => ({ ...cur, hard })); }} />
            <span>{rich(t("dr.hard"), { b: <b>{t("dr.hardB")}</b> })}</span>
          </label>
          <button className="dr-cta" onClick={() => {
            haptic("soft");
            update((cur) => ({ ...cur, started: true }));
            // The start, once per board: a board restored mid-game opens past
            // this card and never comes back to it. App.jsx records it.
            try { window.dispatchEvent(new CustomEvent("biq:draft-started", { detail: { no: number, practice: isPractice } })); } catch { /* best effort */ }
          }}>{t("dr.spin")}</button>
          <p className="dr-source">{t("dr.source")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`screen dr${done ? " is-done" : ""}`} style={SKIN}>
      {played && result.se.pts >= 90 && Confetti ? <Confetti /> : null}
      <Head no={number} sub={done ? (isPractice ? t("dr.practice") : t("dr.today")) : t("dr.spinOf", { n: at + 1, total: SPINS })} onBack={onBack}
        info={info} onInfo={() => setInfo((v) => !v)}
        right={!done && (
          /* Its icon alone (30 Nov 2026; Alex, on the drawing: "Yes, build it").
             The words it printed are its name. Once used it stays where it is,
             grey and disabled, so nothing beside it moves. */
          <button type="button" className="gh-tile dr-respin" onClick={onRespin} disabled={g.respun}
            aria-label={t(g.respun ? "dr.respun" : "dr.respin")} title={t(g.respun ? "dr.respun" : "dr.respin")}>
            <RefreshCw size={20} strokeWidth={2.4} aria-hidden="true" />
          </button>
        )} />
      {info && <DraftInfo onClose={() => setInfo(false)} />}

      <Pitch picks={picks} chosen={chosen} />
      {/* Not before the first pick (28 Nov 2026): "On course for 34 points" over
          eleven empty places is what a relegated side's stand-ins would score,
          and read as a verdict on a team nobody had picked yet. */}
      {!done && onCourse != null && picks.length > 0 && (
        <div className="dr-course" aria-live="polite">{rich(t("dr.onCourse"), { n: <b>{onCourse}</b> })}</div>
      )}

      {!done && sq && (
        <>
          <div className="dr-spin" key={`${at}:${sq.k}`}>
            {/* The season is half of what is being drafted, so it is set at the
                club's own size beside it, not as a 13px label above (Alex, on
                build 145: "the season font is a bit small"). It wraps under a
                long club name as one piece. */}
            <SpinTitle club={sq.club} season={sq.season} onLand={() => { haptic("soft"); setLandedAt(`${at}:${sq.k}`); }} />
            {/* ⚠️ A NEW NODE WHEN THE SPIN LANDS (4 Dec 2026, crash hunter on
                Android 77): the rows wait as visibility:hidden and only flip a
                class on landing, and Android's WebView accessibility bridge never
                picked that change up, so TalkBack had no player rows. Keying on
                the landing re-inserts them, which the bridge does see (proved by
                re-inserting them over DevTools). The look is the same: dr-in's
                rise plays on insert either way. */}
            <div key={spinLanded ? "in" : "wait"} className={`dr-spin-meta${spinLanded ? " dr-in" : " dr-wait"}`}>
              {t("dr.meta", { pos: ord(sq.pos), pts: sq.pts, gf: sq.gf, ga: sq.ga })}
            </div>
          </div>

          {[...POS].sort((a, b) => (open.left[b] > 0) - (open.left[a] > 0) || POS.indexOf(b) - POS.indexOf(a)).map((pos) => {
            const free = open.left[pos];
            let rows = sq.players.filter((p) => p.p === pos);
            if (g.hard) rows = [...rows].sort((a, b) => a.n.localeCompare(b.n));
            return (
              <section key={`${pos}${spinLanded ? ":in" : ":wait"}`} className={`dr-line${free > 0 ? "" : " is-full"}${spinLanded ? " dr-in" : " dr-wait"}`}>
                <h3>{t(`dr.pos.${pos}`)}<span>{free > 0 ? t("dr.open", { count: free, n: free }) : t("dr.full")}</span></h3>
                {/* ONE CARD PER LINE (12 Nov 2026). Every player was his own
                    bordered box, fifteen and more down the screen, with his
                    numbers as a grey sentence ("33 of 38 · 24 goals"). The
                    line's players now share a card, and games and goals stand
                    in two columns so they can be read down as well as across. */}
                {free > 0 && <div className="dr-rows">{rows.map((p) => {
                  const ok = open.can(p);
                  return (
                    <button key={p.id} type="button" disabled={!ok}
                      className={`dr-row${chosen?.id === p.id ? " is-chosen" : ""}`}
                      onClick={() => { haptic("soft"); setChosen(chosen?.id === p.id ? null : p); }}>
                      <span className="dr-row-name">{p.n}</span>
                      {!ok ? <span className="dr-row-num">{t("dr.yours")}</span>
                        : g.hard ? null
                          : <span className="dr-row-num"><span className="dr-n">{rich(t("dr.of", { total: GAMES }), { n: <b>{games(p, sq)}</b> })}</span>{pos === "GK" ? null : <span className="dr-n dr-n-g">{rich(t("dr.goals", { count: p.g }), { n: <b>{p.g}</b> })}</span>}</span>}
                    </button>
                  );
                })}</div>}
              </section>
            );
          })}
          <div className="dr-pad" />
          <div className={`dr-take${chosen ? " is-on" : ""}`}>
            <button className="dr-cta" disabled={!chosen} onClick={take}>
              {chosen ? t("dr.take", { name: chosen.n }) : t("dr.pick")}
            </button>
          </div>
        </>
      )}

      {done && result && (
        <Season shareCard={shareCard} result={result} number={number} picks={picks} shown={shown} played={played} hard={g.hard}
          isPractice={isPractice} onSkip={() => setShown(GAMES)} onAnother={onAnother} onBack={onBack} />
      )}
    </div>
  );
}

// The header every game has (components/GameHeader.jsx, 30 Nov 2026), with two
// tiles in its slot while a spin can be swapped: Re-spin, then (i). The spin
// always shows, so where both do not fit it is the number that goes (keepText).
// The opening card has no spin to keep, and at 320 its words do not fit even
// alone (180 in Spanish, 168 of room): there, as in every game, the number
// stays and the words go whole. The card's first row says them.
function Head({ no, sub, onBack, right, info, onInfo, intro = false }) {
  const t = useT();
  return (
    <GameHeader title="Draft" onBack={onBack} slot={(
      <div className="dr-tiles">
        {right}
        <button type="button" className="gh-tile dr-info-btn" onClick={onInfo} aria-expanded={info} aria-label={t("dr.infoAria")} title={t("dr.infoAria")}>
          <Info size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    )}>
      <GameLine no={no} text={sub} keepText={!intro} />
    </GameHeader>
  );
}

// What the mode is and how the points are made (asked for 22 Oct 2026). Every
// line here is what draftModel.js does; change one and change the other.
function DraftInfo({ onClose }) {
  const t = useT();
  return (
    <section className="dr-info" aria-label={t("dr.infoH")}>
      <h2>{t("dr.infoH")}</h2>
      {["Pts", "Luck", "Par", "Spin"].map((k) => <p key={k}>{rich(t(`dr.info${k}`), { b: <b>{t(`dr.info${k}B`)}</b> })}</p>)}
      <p className="dr-source">{t("dr.source")}</p>
      <button type="button" className="dr-info-close" onClick={onClose}>{t("dr.infoClose")}</button>
    </section>
  );
}

// A name with a word under 9 letters that has soft hyphens in it (lib/draftNames.js)
// is drawn twice, one shown at a time (draft.css .dr-nm): with that word whole,
// and as it was. The drafting pitch shows the whole one unless no size fits it
// (Pitch adds .is-brk). Not CSS hyphens on the word: WebKit did not lay a name
// out again when its word's hyphens changed after the first layout.
const SOFT = "\u00AD";
const isShortSoft = (p) => p.includes(SOFT) && [...p].length - p.split(SOFT).length + 1 < 9;
const keepShortWhole = (label) => {
  const parts = label.split(/(\s+|-)/);
  if (!parts.some(isShortSoft)) return label;
  const whole = parts.map((p) => (isShortSoft(p) ? p.split(SOFT).join("") : p)).join("");
  return <><span className="dr-nm is-whole">{whole}</span><span className="dr-nm is-soft">{label}</span></>;
};

// The eleven so far, attack at the top. A place lights up when it is filled;
// the man being considered shows where he would go. Each man stands on his own
// side of the pitch (lineUp, draftModel.js), not just the next place along.
function Pitch({ picks, chosen }) {
  const t = useT();
  const ref = useRef(null);
  // THE PITCH NEVER CUTS A NAME (design session, 2 Dec 2026, for the finished
  // pitch; while drafting too since 4 Dec 2026, round 10 item 1, option B). Each
  // name is hyphenated at its syllables (lib/draftNames.js) and may take two
  // lines; one that still overflows its chip or needs a third line steps to 11,
  // then to 10.5 with -0.01em: the one written exception to the 12 floor (ruling
  // about 23:30), on this pitch only, for the few names that need it at that width.
  // While drafting the names were one line at 11.5 with "...": 2 of 8 cut at 393,
  // 4 at 320 and with Larger Text, where the pitch also ran 47 past the screen.
  // While drafting a name under 9 letters breaks only where no size fits it whole
  // (round 11): at 320 "van Aanholt" read "van Aan- holt" and Woodgate "Wood- gate".
  // The finished pitch is unchanged (.is-brk changes nothing there).
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const fit = () => {
      for (const b of ref.current.querySelectorAll(".dr-slot.is-on b")) {
        let ok = false;
        for (const brk of [false, true]) {
          b.classList.toggle("is-brk", brk);
          for (const [size, track] of [["12px", ""], ["11px", ""], ["10.5px", "-0.01em"]]) {
            b.style.fontSize = size; b.style.letterSpacing = track;
            const lines = Math.round(b.getBoundingClientRect().height / (parseFloat(size) * 1.1));
            if (b.scrollWidth <= b.clientWidth + 0.5 && lines <= 2) { ok = true; break; }
          }
          if (ok) break;
        }
      }
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [picks]);
  return (
    <div ref={ref} className="dr-pitch" role="list" aria-label={t("dr.xi")}>
      {LINES.map((pos) => {
        const men = picks.filter((x) => x.p.p === pos).map((x) => ({ x, lane: x.p.lane }));
        if (chosen?.p === pos) men.push({ ghost: true, lane: chosen.lane });
        const at = lineUp(pos, men);
        return (
          <div key={pos} className="dr-pitch-row">
            {Array.from({ length: FORMATION[pos] }, (_, i) => {
              const x = at[i]?.x;
              const ghost = !!at[i]?.ghost;
              return (
                <div key={i} role="listitem" className={`dr-slot${x ? " is-on" : ghost ? " is-ghost" : ""}`}>
                  {x ? <><b>{keepShortWhole(pitchName(x.p.id, shortName(x.p.id, x.p.n)))}</b><i>{x.sq.season.slice(2)}</i></>
                    : ghost ? <b>{shortName(chosen.id, chosen.n)}</b>
                      : <span>{t(`dr.ab.${pos}`)}</span>}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// The share's words in the sharer's language (draftModel.js keeps no imports).
const DRAFT_SHARE_WORDS = {
  head: (number) => tNow("share.draftHead", { n: number > 0 ? tNow("share.draftNo", { n: number }) : "" }),
  line: (se) => tNow("share.draftLine", { pts: se.pts, w: se.w, d: se.d, l: se.l }),
  par: (par) => tNow("share.draftPar", { par }),
  url: () => tNow("share.draftUrl"),
};

function Season({ shareCard, result, number, picks, shown, played, hard, isPractice, onSkip, onAnother, onBack }) {
  const t = useT();
  const { se, stand, par } = result;
  const sofar = se.matches.slice(0, shown);
  const w = sofar.filter((m) => m.r === "w").length, d = sofar.filter((m) => m.r === "d").length, l = shown - w - d;
  const last = sofar[sofar.length - 1];
  // The one thing that cost most: the man who was on the pitch least.
  const absent = [...picks].sort((a, b) => a.p.on - b.p.on)[0];
  const top = [...picks].sort((a, b) => b.p.g - a.p.g)[0];
  const verdict = stand.titles >= stand.seasons ? t("dr.vAll", { pts: se.pts })
    : stand.titles > 0 ? t("dr.vSome", { pts: se.pts, n: stand.titles, total: stand.seasons })
      : stand.down >= stand.seasons / 2 ? t("dr.vDown", { pts: se.pts, n: stand.down, total: stand.seasons })
        : t("dr.vNever", { pts: se.pts, pos: ord(stand.place) });
  // The same share as Top 10 and the Trail: the text through the sheet, or the
  // clipboard where there is no sheet. The text is built in draftModel.js.
  const share = useCallback(async () => {
    // In the sharer's language (i18n step 6; its head and link line, step 7).
    const text = buildDraftShareText({ number, se, par, words: DRAFT_SHARE_WORDS });
    // In the app the share is a picture (lib/shareCardRender.js "draft"): the
    // text's emoji squares come out as big touching blocks in Snapchat and
    // Messages (23 Oct). The text stays as the fallback, and on the web pages.
    if (shareCard) {
      const toast = (m) => window.dispatchEvent(new CustomEvent("biq:show-toast", { detail: m }));
      return shareCard("draft", { num: number, pts: se.pts, w: se.w, d: se.d, l: se.l, par, matches: se.matches.map((m) => m.r), deepLink: "/play?game=draft" }, { textFallback: text, onToast: toast });
    }
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return false; }
    try {
      await navigator.clipboard.writeText(text);
      window.dispatchEvent(new CustomEvent("biq:show-toast", { detail: tNow("share.pasteAnywhere") }));
    } catch { /* nothing to copy to */ }
  }, [se, number, par, shareCard]);

  return (
    <div className={`dr-season${played ? " is-played" : ""}`}>
      <div className="dr-record">
        <span className="dr-record-n">{w}<i>–</i>{d}<i>–</i>{l}</span>
        <span className="dr-record-l">{t("dr.wdl")}</span>
      </div>
      <button type="button" className="dr-ticker" onClick={onSkip} aria-label={played ? t("dr.matchesAria") : t("dr.skipAria")}>
        {se.matches.map((m, i) => <i key={i} className={i < shown ? `is-${m.r}` : undefined} />)}
      </button>
      {/* The strip's key, once the season has played (2 Dec 2026): the record
          above it is small now, and the squares say which was which. */}
      {played && (
        <div className="dr-key" aria-hidden="true">
          {["w", "d", "l"].map((r) => <span key={r}><i className={`is-${r}`} />{t(`dr.r.${r}`)}</span>)}
        </div>
      )}
      {!played && (
        <div className="dr-tick-note" aria-hidden="true">
          {last ? t(last.home ? "dr.mdHome" : "dr.mdAway", { n: shown, r: t(`dr.r.${last.r}`), f: last.f, a: last.a, pos: ord(last.place) }) : t("dr.kickoff")}
          {t("dr.tapSkip")}
        </div>
      )}

      {played && (
        // Announced once, when the season is over: the running record above
        // changes 38 times in three seconds and would be read out each time.
        <div className="dr-final" aria-live="polite">
          <div className="dr-points">{se.pts}<small>{t("dr.ptsSmall")}</small></div>
          <div className="dr-goals">{t("dr.goalsLine", { w: se.w, d: se.d, l: se.l, gf: se.gf, ga: se.ga })}</div>
          {/* What the regulars-only eleven scores on this board with this luck
              (parPoints, draftModel.js). One quiet line, never a crowd number. */}
          {par != null && <div className="dr-par">{t(isPractice ? "dr.parPractice" : "dr.parToday", { par })}</div>}
          <p className="dr-verdict">{verdict}</p>
          <p className="dr-why">
            {absent.p.on < 0.8
              // Starts and games off the bench told apart (2 Dec 2026): "started 13"
              // beside "35 played" in the list read as a contradiction.
              ? (absent.sq.split && absent.p.su > 0
                ? t("dr.whyStartedBench", { name: absent.p.n, n: absent.p.st, su: absent.p.su, season: absent.sq.season })
                : t(absent.sq.split ? "dr.whyStarted" : "dr.whyPlayed", { name: absent.p.n, n: absent.p.st, rest: 38 - absent.p.st, season: absent.sq.season }))
              : <>{t("dr.whyNobody")} {top.p.g > 0 ? t("dr.top", { name: top.p.n, g: top.p.g, season: top.sq.season }) : ""}</>}
          </p>

          {/* THE LIST OF ELEVEN (approved 30 Nov 2026, Alex: "Yes go ahead then").
              Share comes straight after the verdict, once. The list fits the
              phone: a long name takes two balanced lines, every row is as tall
              as the tallest (draft.css), the season line is the chips' two-digit
              season and a short club name where the whole one does not fit
              (draftModel.js DRAFT_SHORT_CLUBS), and the numbers stack on the
              right: "34 played" (starts and games off the bench, the same
              number as before) over the goals. A screen reader hears the whole
              club and season. */}
          <button className="dr-cta dr-share" onClick={share}>{t("dr.share")}</button>

          <h3 className="dr-xi-h">{t("dr.xi")}</h3>
          <div className="dr-xi">
            {[...picks].sort((a, b) => POS.indexOf(b.p.p) - POS.indexOf(a.p.p)).map(({ p, sq }) => (
              <div key={p.id} className="dr-xi-row">
                <span className="dr-xi-pos">{t(`dr.ab.${p.p}`)}</span>
                <span className="dr-xi-who">
                  <b>{p.n}</b>
                  {/* The word joiner keeps "18–19" whole if the line ever wraps. */}
                  <i aria-hidden="true">{t("dr.xiFinished", { season: shortSeason(sq.season).replace("–", "–\u2060"), club: shortClub(sq.club), pos: ord(sq.pos) })}</i>
                  <span className="sr-only">{t("dr.xiFinished", { season: sq.season, club: sq.club, pos: ord(sq.pos) })}</span>
                </span>
                <span className="dr-xi-num">
                  <span>{games(p, sq)}<small>{t("dr.playedSmall", { count: +games(p, sq) })}</small></span>
                  {p.p !== "GK" && <span>{p.g}<small>{t("dr.goalSmall", { count: p.g })}</small></span>}
                </span>
              </div>
            ))}
          </div>
          {hard && <p className="dr-source dr-hard-note">{t("dr.hardNote")}</p>}

          <button className="dr-quiet" onClick={onAnother}>{t("dr.another")}{isPractice ? "" : t("dr.practiceTag")}</button>
          {onBack && <button className="dr-quiet" onClick={onBack}>{t("quiz.backHome")}</button>}
          <p className="dr-source">
            {rich(t("dr.credit"), { link: <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> })}
          </p>
        </div>
      )}
    </div>
  );
}
