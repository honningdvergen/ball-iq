// The Daily 7 and club-quiz review screens — extracted from App.jsx on
// 2026-09-06 (review E16, brick 10).
import { dateToYMD } from "../lib/date.js";
import { Home, Share, Flame, Check, X } from "lucide-react";
import { useMemo, useCallback } from "react";
import { APP_NAME } from "../lib/scoring.js";
import { computeFootleStreak, getFootleNumber, getWordleAnswerForDayIndex, footleAnswerFor, gradeWordleGuess, footleShareHead } from "../lib/wordle.js";
import { CB_MODE, DailyHeroCountdown, FootleGetAppCTA, InstallBanner, ReviewQuestionCard, TIMINGS, shareCard } from "../App.jsx";
import { IS_NATIVE } from "../lib/platform.js";
import { useT, fmtLocale, fmtLocaleEnglish } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { useQuestionText } from "../i18n/questionText.js";
import { rich } from "../i18n/rich.jsx";
import GameHeader from "../components/GameHeader.jsx";
import ResultFoot from "../components/ResultFoot.jsx";

export function Mini7Strip({ history, today }) {
  const t = useT();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const firstDailyTime = (() => {
    const keys = history ? Object.keys(history) : [];
    if (!keys.length) return null;
    let earliest = Infinity;
    for (const k of keys) {
      const [Y, M, D] = k.split("-").map(Number);
      if (!Y || !M || !D) continue;
      const t = new Date(Y, M - 1, D).getTime();
      if (t < earliest) earliest = t;
    }
    return earliest === Infinity ? null : earliest;
  })();
  const cells = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(todayMid - i * TIMINGS.DAY_MS);
    const ymd = dateToYMD(d);
    const score = history?.[ymd];
    const isCompleted = typeof score === "number";
    const isToday = d.getTime() === todayMid;
    const isPreJoin = !isCompleted && firstDailyTime !== null && d.getTime() < firstDailyTime && !isToday;
    cells.push({ d, isCompleted, isToday, isPreJoin });
  }
  return (
    // A list with a label (2 Dec 2026): the label sat on a div with no role, so it
    // was not read, and played or missed showed by colour alone. Each day now
    // says which, for screen readers only.
    <div className="m7-strip" role="list" aria-label={t("rw.last7")}>
      {cells.map((c, i) => {
        let cls = "m7-cell";
        if (c.isCompleted) cls += " m7-done";
        else if (c.isPreJoin) cls += " m7-pre";
        else cls += " m7-miss";
        if (c.isToday) cls += " m7-today";
        // A missed day carries a cross as well as the red (round 6, 3 Dec 2026):
        // the 4% red tint alone was close to invisible. Today unplayed is pending,
        // not missed, so it has no cross.
        const missed = !c.isCompleted && !c.isPreJoin && !c.isToday;
        return (
          <div key={i} className="m7-col" role="listitem">
            <div className={cls}>{missed && <X className="m7-x" size={14} strokeWidth={3} aria-hidden="true" />}</div>
            <div className="m7-label">{c.d.toLocaleDateString(fmtLocale(), { weekday: "short" })}</div>
            <span className="sr-only">{t(c.isCompleted ? "rw.dayPlayed" : c.isPreJoin ? "hi.pre" : c.isToday ? "hi.pending" : "hi.missedDay")}</span>
          </div>
        );
      })}
    </div>
  );
}

// Phase 5x — single question card on the Daily review screen. Renders
// the question, options (or typed UI), highlighting the user's pick
// (red if wrong) and the correct answer (green).
// Calm review of a completed Daily 7. Used by:
// - Today's 7 done card on Home and Daily tab
// - Calendar past-completed-day tap on Daily tab
// Deliberately not the full Results screen: no celebration banner, no
// Play Again, no Share. Phase 5x renders the FULL ordered review when
// allAnswers is present; falls back to the wrongAnswers-only block for
// Phase 5u-5w days, or to score-card-only for pre-Phase-5u days.
export function DailyReviewScreen({ date, score, wrongAnswers, allAnswers, dailyHistory, loginStreak, onBack }) {
  const t = useT();
  const loc = useQuestionText();
  const todayYMD = dateToYMD(new Date());
  const dateYMD = dateToYMD(date);
  const isToday = dateYMD === todayYMD;
  const dayLabel = date.toLocaleDateString(fmtLocale(), { weekday: "long", month: "long", day: "numeric" });
  const dateLabel = isToday ? t("rw.today", { d: dayLabel }) : dayLabel;
  const hasAll = Array.isArray(allAnswers) && allAnswers.length > 0;
  const hasWrong = Array.isArray(wrongAnswers) && wrongAnswers.length > 0;
  const today = useMemo(() => new Date(), []);

  const streakLine = (() => {
    if (!loginStreak || loginStreak < 1) return null;
    if (loginStreak === 1) return <><Flame size={14} strokeWidth={2.4} aria-hidden="true" />{t("rw.streak1")}</>;
    return <><Flame size={14} strokeWidth={2.4} aria-hidden="true" />{rich(t("rw.streakN"), { n: loginStreak })}</>;
  })();

  // THE SHARED KIT (round 3, 2 Dec 2026): the header every game has
  // (components/GameHeader.jsx) in place of .page-hdr, type on the house set
  // 11 / 13.5 / 16 / 20 / 24 (the score at 24, the lines at 13.5, no italic),
  // and lucide marks in place of the text ticks.
  return (
    <div className="screen">
      <GameHeader title={t("rw.title")} onBack={onBack} />
      <div className="settings-card" style={{padding:"22px 20px", textAlign:"center", marginBottom:18}}>
        <div style={{fontSize:13.5, fontWeight:600, color:"var(--t2)", marginBottom:14}}>
          {dateLabel}
        </div>
        <div style={{fontSize:24, fontWeight:700, color:"var(--t1)", letterSpacing:"-0.4px", marginBottom:6}}>
          {rich(t("rw.scored"), { s: <span style={{color: score >= 5 ? "var(--accent)" : "var(--t1)", fontWeight:800}}>{score}/7</span> })}
        </div>
        <div style={{fontSize:13.5, color:"var(--t3)"}}>
          {rich(t("rw.nextIn"), { c: <DailyHeroCountdown /> })}
        </div>
        {streakLine && (
          <div style={{fontSize:13.5, color:"var(--t2)", marginTop:12, fontWeight:600}}>
            {streakLine}
          </div>
        )}
      </div>
      {/* Return-loop (1.4.0): web players finishing the Daily 7 are a prime
          value moment to convert to an installed shell — install is web's only
          path to the daily reminder. Renders nothing on native/installed. */}
      <InstallBanner />
      <Mini7Strip history={dailyHistory} today={today} />
      {hasAll ? (
        <>
          {/* The eyebrow and its count at 12px, the house minimum (round 6, were 11). */}
          <div className="ds-eyebrow settings-section-title" style={{display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, fontSize:12}}>
            <span>{t("rw.full")}</span>
            <span style={{color:"var(--t3)", fontSize:12, fontWeight:600, letterSpacing:0.4, textTransform:"none"}}>{rich(t("rw.correct7"), { n: score })}</span>
          </div>
          <div className="wrong-review">
            {allAnswers.map((a, i) => <ReviewQuestionCard key={i} a={a} index={i} />)}
          </div>
        </>
      ) : hasWrong ? (
        <>
          {/* Legacy Phase 5u–5w fallback: missed-answers-only block. */}
          <div className="ds-eyebrow settings-section-title" style={{fontSize:12}}>
            {rich(t("rw.missed"), { w: t("rs.answers", { count: wrongAnswers.length }) })}
          </div>
          <div className="wrong-review">
            {wrongAnswers.map((w0, i) => { const w = loc.missed(w0); return (
              <div key={i} className="wr-item">
                <div className="wr-q">{w.q}</div>
                {w.user && (
                  <div className="wr-user">
                    <X className="wr-x" size={12} strokeWidth={3} aria-hidden="true" style={{verticalAlign:"-1px", marginRight:4}} />{w.user}
                  </div>
                )}
                <div className="wr-a"><Check className="wr-tick" size={14} strokeWidth={3} aria-hidden="true" style={{verticalAlign:"-1px", marginRight:4}} />{w.correct}</div>
                {w.hint && <div className="wr-why">{w.hint}</div>}
              </div>
            ); })}
          </div>
        </>
      ) : (
        // Nothing recorded for the day: say so, then the way out the finishes
        // use, the quiet "Back to Home" pill (round 6, 3 Dec 2026; it was a
        // dead end with only the arrow at the top). onBack goes Home.
        <>
          <div style={{
            fontSize:13.5,
            color:"var(--t3)",
            textAlign:"center",
            padding:"4px 16px",
            lineHeight:1.5,
          }}>
            {t("rw.noRecord")}
          </div>
          <ResultFoot onHome={onBack} pill />
        </>
      )}
    </div>
  );
}

// Phase 5z — calm review of a completed Today's Puzzle (won or lost).
// Mirrors DailyReviewScreen philosophy: no celebration, no Play Again,
// just the calm "here's what you did" surface. Reuses the active
// puzzle's grid CSS (.wd-grid, .wd-row, .wd-tile, .wd-grid--ended) and
// share path (shareCard + the canonical FootballWordle shareText
// template). Wordle streak isn't tracked separately yet — no streak
// line until that's its own state.
export function PuzzleReviewScreen({ date, guesses, status, clue = false, hard = false, onBack }) {
  const t = useT();
  // J1/J2 fix: was using `WORDLE_PLAYERS[dayIndex % length]` here, which
  // disagrees with the stride formula used by the active game and the home
  // FootleHero. Result: Review re-graded the user's guesses against the
  // wrong answer — wrong colors AND, when the wrong answer was longer than
  // the user's guesses, an extra empty rightmost column from a too-wide
  // grades array. Now shares getWordleAnswerForDayIndex with the active game.
  const answer = useMemo(() => {
    const dayIndex = Math.floor(date.getTime() / TIMINGS.DAY_MS);
    // The answer the player met, if their record carries it (footleAnswerFor).
    return footleAnswerFor(date, getWordleAnswerForDayIndex(dayIndex));
  }, [date]);

  const won = status === "won";
  const lost = status === "lost";
  const hasData = Array.isArray(guesses) && guesses.length > 0;
  const cols = answer.length;

  const resultLine = won
    ? t("rw.solvedIn", { count: guesses.length })
    : lost ? t("rw.luck")
    : "";

  // Performance tier on won state. Skip on lost (the "Better luck
  // tomorrow" already covers tone). Calmly informative — no emoji.
  // One to six guesses: the rw.t1 … rw.t6 keys ("Incredible" … "Just made it").
  const tierLine = won && guesses.length >= 1 && guesses.length <= 6 ? t(`rw.t${guesses.length}`) : null;

  const dateLabel = useMemo(
    () => date.toLocaleDateString(fmtLocaleEnglish(), { weekday: "long", day: "numeric", month: "long" }), // the share card's date: English, like its text
    [date]
  );

  // Match the active puzzle's share text exactly so users sharing from
  // FootballWordle's "Share result" button vs this review screen get
  // identical output. One source of truth.
  const shareText = useMemo(() => {
    if (!hasData || (!won && !lost)) return "";
    const grid = guesses.map(g => {
      const grades = gradeWordleGuess(g, answer);
      return grades.map(c => c === "green" ? (CB_MODE() ? "🟧" : "🟩") : c === "yellow" ? (CB_MODE() ? "🟦" : "🟨") : "⬛").join("");
    }).join("\n");
    const streak = won ? computeFootleStreak(date) : 0;
    // Wordle-convention first line ("Footle #64 3/6") — the number + compact
    // score is what makes grids comparable between strangers in a feed. The
    // grid right below disambiguates "3/6" (the Sprint #99 concern), so the
    // explicit "guesses" wording lives only on the PNG card headline.
    const head = footleShareHead(APP_NAME, getFootleNumber(date), won, guesses.length, clue, hard);
    const streakLine = won && streak > 0 ? `\n${t("share.footleStreak", { count: streak, n: streak })}` : "";
    return `${head}${streakLine}\n\n${grid}\n\nballiq.app/footle`;
  }, [guesses, answer, won, lost, hasData, date, clue]);

  const onShare = useCallback(async () => {
    if (!shareText) return;
    const grades = guesses.map(g => gradeWordleGuess(g, answer));
    await shareCard("wordle", {
      score: guesses.length, total: 6, grades, dateLabel, failed: lost, num: getFootleNumber(date), clue,
      streak: won ? computeFootleStreak(date) : 0,
    }, { onToast: () => {}, textFallback: shareText });
  }, [shareText, guesses, answer, dateLabel, lost, won, date, clue]);

  // Read-only grid. Phase 5z polish: drop empty rows on won state —
  // show only the rows the user actually used. Lost state keeps all 6
  // rows since the user used them all (guesses.length === 6 by game
  // logic). No flip animation, no shake, no input.
  const totalRows = lost ? 6 : (hasData ? guesses.length : 0);
  const rows = [];
  for (let r = 0; r < totalRows; r++) {
    if (hasData && r < guesses.length) {
      const g = guesses[r];
      const grades = gradeWordleGuess(g, answer);
      rows.push(
        <div className="wd-row" key={r}>
          {Array.from({ length: cols }, (_, i) => (
            <div key={i} className={`wd-tile wd-${grades[i]}`}>{g[i]}</div>
          ))}
        </div>
      );
    } else {
      rows.push(
        <div className="wd-row" key={r}>
          {Array.from({ length: cols }, (_, i) => <div key={i} className="wd-tile" />)}
        </div>
      );
    }
  }

  return (
    <div className="screen">
      {/* Phase 5z polish: dropped the top back-btn chevron. Result
          screens get the bottom "Back to Home" pattern instead.
          Title stays in the page-hdr; left-aligns by default flex. */}
      <div className="page-hdr">
        <div className="page-title">Footle</div>
      </div>

      {hasData ? (
        <>
          <div style={{textAlign:"center", fontSize:15, fontWeight:700, color:"var(--t1)", letterSpacing:"-0.2px", marginBottom: tierLine ? 0 : 18}}>
            {resultLine}
          </div>
          {tierLine && (
            <div style={{textAlign:"center", fontSize:13, fontWeight:600, color:"var(--t2)", marginTop:8, marginBottom:18}}>
              {tierLine}
            </div>
          )}

          <div className="wd-grid wd-grid--ended" style={{ "--wd-cols": cols }}>
            {rows}
          </div>

          {lost && (
            <div style={{textAlign:"center", marginTop:14, fontSize:14, color:"var(--t2)"}}>
              {rich(t("rw.word"), { a: <strong style={{color:"var(--accent)", fontWeight:800, letterSpacing:"0.5px"}}>{answer}</strong> })}
            </div>
          )}

          {(won || lost) && (
            <div style={{display:"flex", flexDirection:"column", alignItems:"center", gap:10, marginTop:20}}>
              {/* width:min(310px, calc(100vw - 80px)) matches the
                  .wd-grid--ended .wd-row max-width — buttons edge-align
                  with the grid above on every viewport. padding:14px 22px
                  bumps height inline (base .wd-share keeps 10px 22px so
                  the active puzzle's share button stays unaffected).
                  marginTop:0 overrides .wd-share's baked-in margin:4px
                  auto 0 so Share and Back share an identical 10px gap
                  from the flex parent. */}
              <button onClick={onShare} className="wd-share" style={{width:"min(310px, calc(100vw - 80px))", padding:"14px 22px", marginTop:0}}>{t("dd.shareResult")}</button>
              {/* Web-only, same rationale as the active-game screen: native's
                  share sheet already offers WhatsApp with the PNG card. */}
              {!IS_NATIVE && shareText && (
                <a className="wd-share wd-share--wa" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" style={{width:"min(310px, calc(100vw - 80px))", padding:"14px 22px", marginTop:0}}>{t("rw.wa")}</a>
              )}
              {/* Same App Store nudge as the live puzzle's result (archive
                  visitors from the indexed /footle archive are pure web). */}
              <FootleGetAppCTA style={{width:"min(310px, calc(100vw - 80px))", padding:"14px 22px", marginTop:0}} />
              <button onClick={onBack} className="wd-back" style={{width:"min(310px, calc(100vw - 80px))", padding:"14px 22px"}}>{t("quiz.backHome")}</button>
            </div>
          )}

          <div style={{textAlign:"center", marginTop:14, fontSize:13, color:"var(--t3)"}}>
            {rich(t("rw.nextPuzzle"), { c: <DailyHeroCountdown /> })}
          </div>
        </>
      ) : (
        <>
          <div style={{textAlign:"center", padding:"40px 20px", fontSize:14, color:"var(--t3)", fontStyle:"italic"}}>
            {t("rw.noPuzzle")}
          </div>
          <div style={{display:"flex", flexDirection:"column", alignItems:"center", gap:10, marginTop:8}}>
            <button onClick={onBack} className="wd-back" style={{width:"min(310px, calc(100vw - 80px))", padding:"14px 22px"}}>{t("quiz.backHome")}</button>
          </div>
        </>
      )}
    </div>
  );
}

