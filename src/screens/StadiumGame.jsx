import React, { useEffect, useMemo, useRef, useState } from "react";
import { useKeyboardAwareInput } from "../lib/useKeyboardAwareInput.js";
import { STADIUM_LEAGUES, matchStadium } from "../data/stadiums.js";
import { LEAGUE_QUIZ_BY_CAT } from "../App.jsx";
import { Confetti } from "../components/Confetti.jsx";
import { wonBefore } from "../lib/celebrate.js";
import { haptic, playSound } from "../lib/feedback.js";
import { CLUB_ABBR, CLUB_PACKS } from "../data/clubPacks.js";
import { clubColour, clubAbbr, packColourMap, tint, lift, onColour, crestPaint } from "../lib/clubColour.js";
import { Check, Lightbulb } from "lucide-react";
import { FitName } from "../components/FitName.jsx";
import "./stadiums.css";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { t, useT } from "../i18n/index.js";
import BackArrow from "../components/BackArrow.jsx";

// A name too long for its column tries this size on one line before it takes two
// lines of 11 (FitName): "Hill Dickinson Stadium" reads at 12, not 11.
const ONE_LINE_STEP = [12];
// The board's header keeps one line each with the phone's Larger Text (4 Dec
// 2026): the title steps 20 to 18 to 16, the league and season line 12.5 to 11.
// At 320 with Larger Text the title took two lines and the season split at its
// hyphen, leaving "27" alone on a third.
const TITLE_STEPS = [18, 16];
const SEASON_STEPS = [11];

// The words are t() since i18n step 7 (the sg.* keys); league, club and
// stadium names stay as they are.

// Stadiums — a Sporcle-style completion run: name every ground in the league.
// Alex's design (2026-08-20): start cold with just a counter; the FIRST hint
// reveals which clubs you're missing (alphabetical), and after that each
// unsolved row can reveal its stadium's letters one at a time. Finishing the
// set is the win; hints only shade the bragging rights, they never block the
// finish. Not a daily — the set changes once a season, not once a day.
//
// Matching is Sporcle-style too: one input, every keystroke is checked
// against every unsolved ground (alias-aware), so you never pick a row
// before answering — you just empty your head into the box.

const KEY_PREFIX = "biq_stadiums_v1_";

function loadState(leagueId) {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + leagueId);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === "object") return p;
    }
  } catch { /* fresh run */ }
  return { solved: [], clubsHidden: false, letters: {}, gaveUp: false };
}

function saveState(leagueId, state) {
  try { localStorage.setItem(KEY_PREFIX + leagueId, JSON.stringify(state)); } catch {}
}

// ⚠️ GIVING UP IS NOT A FULL SCORE (round 3, 2 Dec 2026). Giving up fills
// `solved` with every club so the board can show the answers, and the picker
// and the counter read that as "20/20" (the counter in green). `named` keeps
// the clubs the player named themselves, saved at the moment of giving up. A
// run given up before this field existed has no record of it: it reads "–".
function namedCount(state) {
  return Array.isArray(state.named) ? state.named.length : "–";
}

// Masked display: revealed letters stay letters, everything else becomes a
// dot — but spaces survive, so "······ ·····" still telegraphs word shape,
// which is itself part of the fun.
function mask(stadium, n) {
  let shown = 0;
  return [...stadium].map((ch) => {
    if (ch === " ") return " ";
    shown += 1;
    return shown <= n ? ch : "·";
  }).join("");
}

/**
 * League badges — colour and initials, never a crest.
 *
 * ⚠️ NOT THE REAL LOGOS, DELIBERATELY. Alex asked whether we could use the
 * actual league crests. We cannot: the Premier League lion, the La Liga and
 * Serie A marks and the rest are registered trademarks, and shipping them in a
 * paid-listing app without a licence is the kind of thing rights holders and
 * app review act on. A picker screen is not worth that exposure.
 *
 * The app already solved this problem once. Club Quizzes identifies 86 clubs
 * with a coloured tile and an abbreviation (ARS, MUN, RMA) rather than crests,
 * and the 1.7.0 design review called those rows the strongest visual in the
 * product. This is the same component pattern applied to leagues, so the two
 * pickers stop being two different screens.
 *
 * Colours are the leagues' own brand hues. A colour is not a trademark in the
 * way a logo is, and the app already assigns club colours the same way.
 */
// ⚠️ ONE SOURCE FOR A LEAGUE'S IDENTITY — this screen used to keep its own.
// It carried PL / LL / SA / BL and a yellow Ligue 1, while the League Quiz two
// taps away carried EPL / LAL / SEA / BUN and a navy Ligue 1: the same five
// competitions wearing different badges in one app (Alex, 2026-09-06: "the
// abbreviations are wrong here... look at the league quiz for reference").
//
// An earlier note here argued LAL and SEA read as the Lakers and Seattle when
// they stand alone. That was true of a bare badge; here — as in the League
// Quiz — the full league name is rendered immediately beside it, and matching
// the rest of the app matters more than a code being self-evident in isolation.
// Reading from LEAGUE_QUIZ_BY_CAT means the next league added is right here
// for free, and can never drift again.
const STADIUM_LEAGUE_CAT = {
  'premier-league': 'PL',
  'la-liga': 'LaLiga',
  'serie-a': 'SerieA',
  'bundesliga': 'Bundesliga',
  'ligue-1': 'Ligue1',
};
const badgeForLeague = (id) => {
  const lq = LEAGUE_QUIZ_BY_CAT[STADIUM_LEAGUE_CAT[id]];
  if (!lq) return null;
  return { abbr: lq.abbr, bg: lq.color, ink: onColour(lq.color) };
};
const FALLBACK_BADGE = { abbr: "—", bg: "var(--s3)", ink: "var(--t2)" };

export default function StadiumGame({ onExit, shareCard }) {
  useT();
  // League picker first — five leagues now, and a Board keyed by league.id
  // below so every hook re-initialises cleanly when the league changes.
  const [leagueId, setLeagueId] = useState(null);
  const league = STADIUM_LEAGUES.find((l) => l.id === leagueId) || null;
  if (!league) {
    return (
      <div style={{ minHeight: "100dvh", padding: "16px 0 32px", maxWidth: 560, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <button className="back-btn" onClick={onExit} aria-label={t("game.back")}><BackArrow /></button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: "-0.4px", color: "var(--text)" }}>{t("sg.title")}</div>
            <div style={{ fontSize: 12.5, color: "var(--t2)" }}>{t("sg.pick")}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {STADIUM_LEAGUES.map((l) => {
            const saved = loadState(l.id);
            const solvedN = (saved.solved || []).length;
            const done = !saved.gaveUp && solvedN === l.clubs.length;
              // The row wears its league's colour, exactly as the League Quiz
              // picker does (Alex, 2026-09-06: "we should have tile hues for
              // stadium and league too"). Same gradient, same alpha pair, same
              // readable-ink rule — two pickers of the same five competitions
              // should not look like two different products. A completed league
              // keeps the green "done" wash, which outranks its own colour.
              const bd = badgeForLeague(l.id);
              const light = bd ? onColour(bd.bg) === "#0B0C10" : false;
              const a1 = light ? 0.20 : 0.32, a2 = light ? 0.05 : 0.06;
              return (
              <button key={l.id} onClick={() => { haptic("select"); setLeagueId(l.id); }}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px", borderRadius: 13,
                  background: done ? "rgba(88,204,2,0.08)"
                    : bd ? `linear-gradient(90deg, ${tint(bd.bg, a1)} 0%, ${tint(bd.bg, a2)} 100%)` : "var(--s2)",
                  border: `1px solid ${done ? "rgba(88,204,2,0.35)" : bd ? tint(bd.bg, light ? 0.5 : 0.4) : "var(--border)"}`,
                  color: "var(--text)", fontFamily: "inherit", cursor: "pointer", textAlign: "left" }}>
                {(() => {
                  const b = badgeForLeague(l.id) || FALLBACK_BADGE;
                  return (
                    <span aria-hidden="true" style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 11,
                      background: b.bg, color: b.ink, display: "flex", alignItems: "center",
                      justifyContent: "center", fontWeight: 900, fontSize: 13, letterSpacing: 0.3 }}>{b.abbr}</span>
                  );
                })()}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15.5, fontWeight: 800 }}>{l.name}</div>
                  <div style={{ fontSize: 12, color: "var(--t2)" }}>{l.season}</div>
                </div>
                <span className="numeric-mono" style={{ fontSize: 13.5, fontWeight: 700, color: done ? "var(--accent)" : "var(--t2)" }}>
                  {done ? "✓ " : ""}{saved.gaveUp ? namedCount(saved) : solvedN}/{l.clubs.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  return <StadiumBoard shareCard={shareCard} key={league.id} league={league} onExit={() => setLeagueId(null)} />;
}

function StadiumBoard({ league, onExit, shareCard }) {
  useT();
  const total = league.clubs.length;
  const [state, setState] = useState(() => loadState(league.id));
  // CONFETTI FOR THE FIRST LEAGUE EVER COMPLETED, AS IT IS COMPLETED (motion batch E, item 10,
  // 14 Dec 2026). It fell on every completed board, and again on every look at one.
  const [finishedNow, setFinishedNow] = useState(false);
  const [leagueWonBefore] = useState(() => wonBefore(new RegExp(`^${KEY_PREFIX}`), KEY_PREFIX + league.id, (sv, k) => {
    const l = STADIUM_LEAGUES.find((x) => KEY_PREFIX + x.id === k);
    return !!l && !sv?.gaveUp && Array.isArray(sv?.solved) && sv.solved.length === l.clubs.length;
  }));
  const [text, setText] = useState("");
  const [shake, setShake] = useState(false);
  const [justSolved, setJustSolved] = useState(null);
  // A miss was a shake, a sound and a vibration, and nothing a screen reader
  // could hear (round 3, 2 Dec 2026). Each miss bumps this count; the live
  // region below says the line again, a no-break space added on every other
  // miss so the same words are announced twice in a row.
  const [missN, setMissN] = useState(0);
  // Two-tap confirm for the reset. A window.confirm() blocks the whole webview
  // and looks like a browser, not the app; a second tap on the same button is
  // lighter and undoable by simply not tapping again.
  const [confirmReset, setConfirmReset] = useState(false);
  // Shared keyboard handling (lib/useKeyboardAwareInput.js). This mode already
  // had the INSET half — content below the field could be scrolled clear of
  // the keyboard — but was missing the other half: as solved rows accumulate
  // ABOVE the input, the field itself slides under the keyboard. Both halves
  // are needed, which is exactly why this is one hook and not three copies.
  const { inputRef, kbInset, keepInputVisible } = useKeyboardAwareInput();
  const solvedSet = useMemo(() => new Set(state.solved), [state.solved]);
  // The season never splits at its hyphen. Kept as one element between renders,
  // so the header's fit (FitName) is not measured again on every keystroke.
  const seasonLine = useMemo(() => <>{league.name} · <span style={{ whiteSpace: "nowrap" }}>{league.season}</span></>, [league.name, league.season]);
  // After a give-up, the clubs the player named keep their green; the rest
  // were revealed and stay grey.
  const namedSet = useMemo(() => new Set(Array.isArray(state.named) ? state.named : []), [state.named]);
  // Every solved stadium inserts a row above the input.
  useEffect(keepInputVisible, [solvedSet.size, keepInputVisible]);
  const done = solvedSet.size === total;
  // ⚠️ Showing the clubs is NOT a hint any more, and this is a deliberate
  // reversal of the 2026-08-20 design ("start cold with just a counter").
  // That cold start meant a first-time player opened Stadiums to 0/20, an
  // empty box and nothing else, and had to spend a hint to find out what was
  // even being asked. The club list is the PROMPT, not a crutch: "Arsenal ->
  // Emirates" is a football question, "name 20 grounds from nothing" is a
  // memory test. The pure version is still one tap away via Hide the clubs.
  const showClubs = !state.clubsHidden;
  // Club identity on the rows, the same treatment Transfer Trail's ladder uses
  // — twenty identical grey bars is what this list was. Resolver + helpers are
  // shared (lib/clubColour.js) so the two screens cannot drift apart.
  // Coverage is 20/20 for the Premier League and 55/96 across all five
  // leagues; an unknown club deliberately gets a NEUTRAL chip rather than a
  // guessed one, because a football audience spots Everton in red instantly.
  const packColours = useMemo(() => packColourMap(CLUB_PACKS), []);
  const hintsUsed = Object.values(state.letters || {}).reduce((a, b) => a + b, 0);

  useEffect(() => { saveState(league.id, state); }, [league.id, state]);

  // ⚠️ The board is a LONG list under an always-focused input, so the software
  // keyboard covers its tail and the page has nothing left to scroll into —
  // the last grounds are simply unreachable (player-reported 2026-08-21: "you
  // can not scroll further down, the keyboard is blocking the list"). The page
  // cannot know the keyboard's height, but visualViewport does: the gap
  // between it and the layout viewport IS the keyboard. Pad the container by
  // exactly that so the final row can always be scrolled clear, and drop back
  // to 0 the moment it closes. Sibling bug to the Transfer Trail one, opposite
  // mechanism — there the input was pushed down, here the content below it
  // cannot come up.
  // Alphabetical board — Alex's spec: the club-list hint shows the table
  // alphabetically. Solved rows float within the same order so the board
  // reads as one stable list, not a shuffle.
  const rows = useMemo(
    () => [...league.clubs].sort((a, b) => a.club.localeCompare(b.club)),
    [league],
  );

  const finish = (nextSolved, gaveUp) => {
    // ⚠️ SOUND DEFAULTS ON FOR NATIVE IN 1.7.0 (App.jsx:8791), which is exactly
    // when this mode's silence starts being felt. Scouting report #4: App.jsx
    // carries 19 playSound calls, and Trail / Mystery / Stadiums carried ZERO
    // between them — so a native player hears Classic and Footle and then hits
    // a wall of silence in the newer modes. Paired with the haptics that were
    // already here, so the two channels always agree.
    if (gaveUp) { haptic("wrong"); playSound("wrong"); }
    else { haptic("hardCorrect"); playSound("correct"); }
    try {
      window.dispatchEvent(new CustomEvent("biq:stadiums-completed", {
        detail: { league: league.id, solved: nextSolved.length, total, hints: hintsUsed, gaveUp },
      }));
    } catch { /* celebration is best-effort */ }
  };

  // ⚠️ finish() fires ONLY on a full sweep or an explicit give-up, so a player
  // who names 12 of 20 and closes the app was completely invisible — Stadiums
  // had zero rows anywhere all-time despite shipping to five leagues. That is
  // how you end up shipping modes you cannot measure.
  // Abandonment goes to funnel_events rather than `scores` on purpose: a
  // partial run is not a score, and writing it as one would quietly skew every
  // average built on that table.
  const progressRef = useRef({ solved: 0, hints: 0, done: false });
  progressRef.current = { solved: solvedSet.size, hints: hintsUsed, done: done || state.gaveUp };
  useEffect(() => () => {
    const p = progressRef.current;
    if (p.done || p.solved === 0) return; // finished runs already report; untouched boards are noise
    try {
      window.dispatchEvent(new CustomEvent("biq:stadiums-exit", {
        detail: { league: league.id, solved: p.solved, total, hints: p.hints },
      }));
    } catch { /* telemetry must never block an exit */ }
  }, [league.id, total]);

  const onType = (v) => {
    setText(v);
    const hit = matchStadium(league, v, solvedSet);
    if (!hit) return;
    const nextSolved = [...state.solved, hit];
    setState((s) => ({ ...s, solved: nextSolved }));
    setText("");
    setJustSolved(hit);
    setTimeout(() => setJustSolved(null), 900);
    if (nextSolved.length === total) { setFinishedNow(true); finish(nextSolved, false); }
    else { haptic("correct"); playSound("correct"); }
  };

  const onEnter = (e) => {
    if (e.key !== "Enter") return;
    // Enter with no match = the "that's not it" beat; matches land on
    // keystroke so Enter only ever means a miss.
    if (text.trim()) { haptic("wrong"); playSound("wrong"); setShake(true); setTimeout(() => setShake(false), 420); setMissN((n) => n + 1); }
  };

  const toggleClubs = () => { haptic("select"); setState((s) => ({ ...s, clubsHidden: !s.clubsHidden })); };
  const revealLetter = (club) => {
    haptic("select");
    setState((s) => ({ ...s, letters: { ...s.letters, [club]: (s.letters?.[club] || 0) + 1 } }));
  };
  const giveUp = () => {
    const nextSolved = league.clubs.map((c) => c.club);
    setState((s) => ({ ...s, gaveUp: true, named: s.solved, solved: nextSolved }));
    finish(state.solved, true);
  };

  const share = async () => {
    const line = state.gaveUp
      ? t("sg.shareGaveUp", { league: league.name, n: state.solved.length, total })
      : t("sg.shareAll", { total, league: league.name, hints: hintsUsed === 0 ? t("sg.noHints") : t("sg.hints", { count: hintsUsed, n: hintsUsed }) });
    const url = "https://balliq.app/play";
    // In the app the result goes as a picture card (shareCardV2 "stadiums"),
    // the same family as every other mode's (23 Oct 2026).
    if (shareCard) {
      const toast = (m) => window.dispatchEvent(new CustomEvent("biq:show-toast", { detail: m }));
      await shareCard("stadiums", { league: `${league.name} · ${league.season}`, solved: state.solved.length, total, hints: hintsUsed, gaveUp: !!state.gaveUp, deepLink: "/play" }, { textFallback: `${line}\n${url}`, onToast: toast });
      return;
    }
    try {
      if (navigator.share) { await navigator.share({ text: `${line}\n${url}` }); return; }
    } catch { /* fall through to clipboard */ }
    try {
      await navigator.clipboard.writeText(`${line}\n${url}`);
      window.dispatchEvent(new CustomEvent("biq:show-toast", { detail: t("sg.copied") }));
    } catch {}
  };

  const resetRun = () => {
    setConfirmReset(false);
    setState({ solved: [], clubsHidden: false, letters: {}, gaveUp: false, named: [] });
    setFinishedNow(false);
    setText("");
    try { inputRef.current?.focus(); } catch {}
  };

  const boardTitle = t("sg.title");
  return (
    <div style={{ minHeight: "100dvh", padding: "16px 0 32px", paddingBottom: 32 + kbInset, maxWidth: 560, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
        <button className="back-btn" onClick={onExit} aria-label={t("game.back")}><BackArrow /></button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: "-0.4px", color: "var(--text)" }}><FitName steps={TITLE_STEPS} small={16}>{boardTitle}</FitName></div>
          <div style={{ fontSize: 12.5, color: "var(--t2)" }}><FitName steps={SEASON_STEPS}>{seasonLine}</FitName></div>
        </div>
        <div className="numeric-mono" aria-live="polite" style={{ fontSize: 16, fontWeight: 700, color: !state.gaveUp && solvedSet.size === total ? "var(--accent)" : "var(--t2)" }}>
          {state.gaveUp ? namedCount(state) : solvedSet.size}/{total}
        </div>
      </div>

      <div className="sr-only" role="status" aria-live="assertive" aria-atomic="true">
        {missN > 0 ? t("sg.missSr") + (missN % 2 ? "" : "\u00a0") : ""}
      </div>

      {!done && (
        <>
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={onEnter}
            placeholder={t("sg.inputPh")}
            autoFocus
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false"
            aria-label={t("sg.inputAria")}
            style={{
              width: "100%", padding: "13px 14px", marginTop: 10, borderRadius: 13,
              background: "var(--s2)", border: "1.5px solid var(--border)", color: "var(--text)",
              fontFamily: "inherit", fontSize: 16, fontWeight: 600, outline: "none",
              transform: shake ? "translateX(-4px)" : "none", transition: "transform .12s",
            }}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
            {/* Hard mode, not a hint. Hiding the clubs is the pure recall run
                the cold start used to force on everybody; it is now opt-in. */}
            {/* hit44 (app.css): 44 to the thumb, unchanged to the eye, on this
                screen's six text buttons (round 3, 2 Dec 2026: Hint was 29
                tall, this one 36, Start over 35, the answers link 32, Share and
                Run it again 43). */}
            <button className="hit44" onClick={toggleClubs} aria-pressed={state.clubsHidden}
              style={{ padding: "9px 14px", borderRadius: 11, background: "var(--s2)", border: "1px solid var(--border)", color: "var(--text)", fontFamily: "inherit", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Lightbulb size={13} strokeWidth={2.5} aria-hidden="true" />
              {showClubs ? t("sg.hideClubs") : t("sg.showClubs")}
            </button>
            <div style={{ flex: 1 }} />
            {/* ⚠️ RESET WAS ONLY REACHABLE ONCE YOU HAD FINISHED. `resetRun`
                has always existed, but it was rendered inside the `done`
                block — so a player stuck at 14 of 20, or one who wanted a
                clean run after peeking, had no way back. Stadiums is a
                completion run and progress is per-league in localStorage
                (biq_stadiums_v1_<leagueId>), so a reset here clears exactly
                this league and leaves the others alone. Alex: "it should be
                possible to reset the stadium gamemode, each league that is."
                Only shown once there is something to lose — an untouched
                board has nothing to reset and the control would be noise. */}
            {(solvedSet.size > 0 || hintsUsed > 0) && (
              <button
                className="hit44"
                onClick={() => {
                  if (!confirmReset) { setConfirmReset(true); return; }
                  setConfirmReset(false);
                  haptic("select");
                  resetRun();
                }}
                onBlur={() => setConfirmReset(false)}
                aria-label={confirmReset ? t("sg.confirmAria", { league: league.name }) : t("sg.startAria", { league: league.name })}
                style={{ padding: "9px 12px", borderRadius: 11, marginRight: 8,
                  background: confirmReset ? "rgba(239,68,68,0.14)" : "transparent",
                  border: `1px solid ${confirmReset ? "rgba(239,68,68,0.5)" : "var(--border)"}`,
                  color: confirmReset ? "#ef4444" : "var(--t2)", fontFamily: "inherit",
                  fontSize: 12.5, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                {confirmReset ? t("sg.tapAgain") : t("sg.startOver")}
              </button>
            )}
            <span style={{ fontSize: 12, color: "var(--t3, var(--t2))" }}>{hintsUsed === 0 ? t("sg.noHintsYet") : t("sg.hints", { count: hintsUsed, n: hintsUsed })}</span>
          </div>
        </>
      )}

      {done && (
        <div style={{ marginTop: 12, borderRadius: 16, padding: "18px 16px", textAlign: "center", background: state.gaveUp ? "var(--s2)" : "rgba(88,204,2,0.08)", border: `1px solid ${state.gaveUp ? "var(--border)" : "rgba(88,204,2,0.35)"}` }}>
          {!state.gaveUp && finishedNow && !leagueWonBefore && Confetti ? <Confetti /> : null}
          <div style={{ fontSize: 19, fontWeight: 900, color: "var(--text)" }}>
            {state.gaveUp ? t("sg.fullList") : hintsUsed === 0 ? t("sg.clean") : t("sg.every")}
          </div>
          <div style={{ fontSize: 13.5, color: "var(--t2)", marginTop: 5 }}>
            {state.gaveUp
              ? t("sg.staysBelow")
              : t("sg.allLine", { total, league: league.name, h: hintsUsed > 0 ? ` · ${t("sg.hints", { count: hintsUsed, n: hintsUsed })}` : "" })}
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 14, flexWrap: "wrap" }}>
            {!state.gaveUp && (
              <button className="hit44" onClick={share} style={{ padding: "12px 22px", borderRadius: 999, background: "var(--accent)", border: "none", color: "#0a1a00", fontFamily: "inherit", fontSize: 14, fontWeight: 800, cursor: "pointer" }}>
                {t("sg.shareBtn")}
              </button>
            )}
            <button className="hit44" onClick={resetRun} style={{ padding: "12px 18px", borderRadius: 12, background: "var(--s2)", border: "1px solid var(--border)", color: "var(--text)", fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
              {t("sg.again")}
            </button>
          </div>
        </div>
      )}

      {/* ⚠️ The board used to render all 20 rows as "•••" from the first frame:
          twenty identical featureless bars, no club, no letters, nothing to
          read (player-reported 2026-08-21: "this looks terrible"). It also
          leaked nothing useful, so it was pure noise — and it pushed the real
          content off-screen under the keyboard. Until the club table is
          unlocked the board now shows only what you have actually NAMED, so it
          fills as you play; "Show the clubs" still expands the full scaffold
          with its per-row letter hints, and giving up reveals everything. The
          hint ladder is unchanged — this only stops drawing empty rows. */}
      {!showClubs && !done && solvedSet.size === 0 && (
        <div style={{ marginTop: 18, padding: "22px 18px", borderRadius: 14, textAlign: "center",
                      background: "var(--s2)", border: "1px dashed var(--border)" }}>
          <div style={{ fontSize: 14.5, fontWeight: 800, color: "var(--text)" }}>
            {t("sg.toName", { n: total })}
          </div>
          <div style={{ fontSize: 13, color: "var(--t2)", marginTop: 6, lineHeight: 1.5 }}>
            {t("sg.typeAny", { league: league.name })}
          </div>
        </div>
      )}

      <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 7 }}>
        {(showClubs || done ? rows : rows.filter((c) => solvedSet.has(c.club))).map((c) => {
          const isSolved = solvedSet.has(c.club);
          const letters = state.letters?.[c.club] || 0;
          const flash = justSolved === c.club;
          // Only paint a club you are allowed to see — in hard mode the row is
          // "•••" and a Liverpool-red bar would hand the answer straight back.
          const named = isSolved || showClubs;
          const col = named ? clubColour(c.club, packColours) : null;
          // Solved stays GREEN. That is the mode's core feedback and club
          // colour must not compete with it, so identity lives on the chip and
          // the tint only dresses rows still to be named.
          const byPlayer = !state.gaveUp || namedSet.has(c.club);
          // ⚠️ AT THE FINISH THE ROWS GO NEUTRAL (round 7, 3 Dec 2026). The card above
          // ("Clean sweep") and all twenty rows were the same green, so the title and the
          // list read as one thing (Alex: "there has to be some design difference between
          // the title and the list no?"). The card keeps the green; a finished row is the
          // card surface with its club badge, and the green is only the tick on the grounds
          // the player named. After giving up, the revealed ones carry no tick. While
          // playing nothing changes: a solved row is green, the mode's own feedback.
          const settled = done && !flash;
          const bg = settled
            ? "var(--s1)"
            : isSolved
              ? (!byPlayer && !flash ? "var(--s2)" : "rgba(88,204,2,0.10)")
              : (col ? `linear-gradient(90deg, ${tint(lift(col), 0.22)} 0%, ${tint(lift(col), 0.04)} 100%)` : "var(--s2)");
          const bd = settled
            ? "var(--border)"
            : isSolved && byPlayer
              ? "rgba(88,204,2,0.35)"
              : (col ? tint(lift(col), 0.38) : "var(--border)");
          return (
            <div key={c.club} className="sg-row" style={{
              background: bg,
              border: `1px solid ${bd}`,
            }}>
              {named && (
                <span aria-hidden="true" className="sg-badge" style={{
                  background: col ? crestPaint(col).bg : "var(--s3, var(--s2))", color: col ? crestPaint(col).ink : "var(--t3, var(--t2))",
                  border: col ? "none" : "1px solid var(--border)",
                }}>{clubAbbr(c.club, CLUB_ABBR)}</span>
              )}
              {/* Every row is one height (round 7, 3 Dec 2026: Brentford's ground took
                  three lines at 320 and two at 393, "taking up too much vertical space").
                  A name is one line at its size; one too long for that tries 12 on one
                  line, then 11 on up to two, which the row is drawn tall enough to hold
                  (FitName, stadiums.css). Never "...". A hint mask ("Cov····· ········ …")
                  is not a name: it stays on one line. */}
              <div className="sg-club">
                {named ? <FitName steps={ONE_LINE_STEP}>{c.club}</FitName> : "•••"}
              </div>
              <div className={`sg-ground${isSolved ? " is-solved" : ""}`}>
                {isSolved ? <FitName steps={ONE_LINE_STEP}>{c.stadium}</FitName> : (letters > 0 ? mask(c.stadium, letters) : "")}
              </div>
              {settled && byPlayer && (
                <span className="sg-tick" aria-hidden="true"><Check size={11} strokeWidth={3.5} /></span>
              )}
              {!isSolved && showClubs && (
                /* ⚠️ THE LABEL SAYS "Hint", NOT "A…". It read "A…" — meaning
                   "reveal a letter" — and the aria-label spelled that out, so
                   screen readers were fine and sighted players were not: an
                   unsolved board is eighteen rows of the identical two-glyph
                   chip, which parses as text that failed to render rather than
                   as a control. It looked like a bug in the store screenshot
                   for the same reason it looked like one in the app.
                   "Hint" is also the word this screen already uses — the
                   counter below the input reads "No hints yet" / "3 hints" and
                   is fed by this exact button. */
                <button className="hit44" onClick={() => revealLetter(c.club)} aria-label={t("sg.hintAria", { club: c.club })}
                  style={{ flexShrink: 0, minHeight: 28, boxSizing: "border-box", padding: "0 10px", borderRadius: 9, background: "transparent", border: "1px solid var(--border)", color: "var(--t2)", fontFamily: "inherit", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Lightbulb size={11} strokeWidth={2.5} aria-hidden="true" />
                  {t("sg.hint")}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* ⚠️ GATED BEHIND ONE ATTEMPT, AND DEMOTED TO A LINK. This was a
          full-width bordered button above the fold on a board with nothing on
          it — the first thing offered to someone who had not yet typed a single
          ground was the way to stop playing. It now appears only once there is
          something to give up ON, and reads as a link rather than as one of the
          two things you came here to press.
          ⚠️ The review's other half of this item — twenty ghosted slots that
          fill in as you name grounds — is deliberately NOT implemented. That
          exact design shipped and was pulled after a player reported it
          (2026-08-21, "this looks terrible"): twenty identical featureless
          bars with nothing to read, which also pushed real content under the
          keyboard. See the note on the empty-board card above. */}
      {!done && solvedSet.size > 0 && (
        <button className="hit44" onClick={giveUp}
          style={{ marginTop: 16, display: "block", marginLeft: "auto", marginRight: "auto", padding: 8, background: "none", border: "none", color: "var(--t3)", fontFamily: "inherit", fontSize: 13, fontWeight: 700, textDecoration: "underline", cursor: "pointer" }}>
          {t("sg.answers")}
        </button>
      )}
    </div>
  );
}
