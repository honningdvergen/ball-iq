// The Daily 7 and club-quiz review screens — extracted from App.jsx on
// 2026-09-06 (review E16, brick 10).
import { dateToYMD } from "../lib/date.js";
import { Home, Share, Flame, Check, X } from "lucide-react";
import { useMemo } from "react";
import { DailyHeroCountdown, InstallBanner, ReviewQuestionCard, TIMINGS } from "../App.jsx";
import { useT, fmtLocale } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { useQuestionText } from "../i18n/questionText.js";
import { rich } from "../i18n/rich.jsx";
import GameHeader from "../components/GameHeader.jsx";
import { reviewNextStep } from "../lib/reviewNext.js";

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
// The score-only review's two ways on (round 11, 4 Dec 2026, the drawing in
// r10-out/7-norecord-next): a green pill 40 tall and at most 320 wide, then
// "Back to Home" as quiet text under it.
const NEXT_PILL = {
  display: "flex", alignItems: "center", justifyContent: "center", width: "min(100%, 320px)", height: 40, padding: "0 22px",
  borderRadius: 999, border: 0, background: "var(--accent)", color: "var(--grn-ink)", WebkitTextFillColor: "var(--grn-ink)",
  fontWeight: 800, fontSize: 14, lineHeight: 1, fontFamily: "inherit", cursor: "pointer",
};
const HOME_TEXT = {
  height: 40, padding: "0 22px", borderRadius: 999, border: 0, background: "none",
  color: "var(--t1)", WebkitTextFillColor: "var(--t1)", fontWeight: 700, fontSize: 14, lineHeight: 1, fontFamily: "inherit", cursor: "pointer",
};

export function DailyReviewScreen({ date, score, wrongAnswers, allAnswers, dailyHistory, loginStreak, onBack, nextUp, todayKeys, onWeek }) {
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
        // Nothing recorded for the day: say so, then what to do next. The green
        // pill is the next of today's dailies not yet finished, or the week
        // (History) once all are done (lib/reviewNext.js; round 11, 4 Dec 2026).
        // Under it the way out, as quiet text. onBack goes Home.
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
          {(() => {
            const step = reviewNextStep(nextUp, todayKeys);
            const go = step.kind === "play" ? step.onTap : onWeek;
            const label = step.kind === "play" ? t(step.open ? "dd.contToday" : "rw.playToday", { g: step.game }) : t("rw.week");
            return (
              <div style={{ marginTop: 18, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                {go && <button type="button" className="rf-pill" onClick={go} style={NEXT_PILL}>{label}</button>}
                {onBack && <button type="button" className="rf-pill" onClick={onBack} style={HOME_TEXT}>{t("quiz.backHome")}</button>}
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
