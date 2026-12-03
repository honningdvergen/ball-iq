// The quiz engine — Classic, Speed, Survival, Legends, Chaos, the Daily 7, club
// and league quizzes. Extracted from App.jsx on 2026-09-06 (review E16, brick
// 9). Everything it needs arrives as a prop; app-level helpers come along the
// seam the lazy screens already use.
import { markBadReviewMoment } from "../lib/review.js";
import { useModalA11y } from "../useModalA11y.js";
import { questionSeconds } from "../lib/quiz.js";
import { Results } from "../screens/ResultsScreen.jsx";
import * as Sentry from "@sentry/react";
import { Lightbulb, Flame, Flag, ArrowRight, Check, X, Trophy, Timer, Heart, CircleHelp, CircleAlert } from "lucide-react";
import ReportButton from "../components/ReportButton.jsx";
import { QUIZ_LEAGUE_FLAGS, QUIZ_TOPIC_ICONS, LEGENDS_ICON, topicAnswersQuestion } from "../lib/quizTopicMarks.js";
import { questionCardStyle } from "../lib/questionAccent.js";
import "./quizQuestion.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { catLabel, chipLabel, clubHexToRgba, clubReadableText, LETTERS, TIMINGS, checkTyped, getACSuggestions, norm } from "../App.jsx";
import { haptic, playSound } from "../lib/feedback.js";
import { qTagStyle, qCardStyle } from "../lib/ballIqCard.js";
import { noBreakScores } from "../lib/noBreakScore.js";
import { loadDailyRun, saveDailyRun, clearDailyRun } from "../lib/dailyRun.js";
import { useT } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { useLiveQuestion } from "../i18n/questionText.js";
import { rich } from "../i18n/rich.jsx";
import BackArrow from "../components/BackArrow.jsx";
import GameHeader from "../components/GameHeader.jsx";
import { useFits } from "../lib/useFits.js";
import { abbrDisc, abbrInk, swatchEdge } from "../lib/colourMath.js";
import { CLUB_SHORT_NAMES, clubCardStyle } from "../lib/clubCard.js";

// A category's chip label: App.jsx's catLabel (the cat.* keys, else CAT_LABELS).
export { catLabel };

// ─── HARD RIGHT BURST ────────────────────────────────────────────────────────
// Lightweight, quick particle burst used when a user gets a HARD question right.
// Different from full Confetti — faster, more focused, emanates from center-bottom.
export function HardRightBurst({ onComplete }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    // Honor prefers-reduced-motion: skip the burst but keep the flow moving.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onComplete?.(); return; }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.visualViewport?.width ?? window.innerWidth;
    canvas.height = window.visualViewport?.height ?? window.innerHeight;
    // Origin: center of screen, slightly above middle (where the answer would be)
    const ox = canvas.width / 2;
    const oy = canvas.height * 0.55;
    // 40 particles burst outward and upward
    const pieces = Array.from({length: 40}, (_, i) => {
      const angle = (i / 40) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const speed = 6 + Math.random() * 6;
      return {
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,  // bias upward
        w: Math.random() * 8 + 4,
        h: Math.random() * 4 + 2,
        r: Math.random() * Math.PI * 2,
        dr: (Math.random() - 0.5) * 0.3,
        life: 1,
        color: ["#58CC02", "#FFC800", "#FBBF24", "#16a34a"][Math.floor(Math.random() * 4)],
      };
    });
    let alive = true;
    let frame = 0;
    const draw = () => {
      if (!alive) return;
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let anyAlive = false;
      pieces.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25;  // gravity
        p.vx *= 0.99;  // air resistance
        p.r += p.dr;
        p.life -= 0.015;
        if (p.life > 0) {
          anyAlive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.r);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
          ctx.restore();
        }
      });
      if (anyAlive && frame < 90) requestAnimationFrame(draw);
      else { alive = false; if (onComplete) onComplete(); }
    };
    requestAnimationFrame(draw);
    return () => { alive = false; };
  }, [onComplete]);
  return <canvas ref={canvasRef} aria-hidden="true" style={{position:"fixed",top:0,right:0,bottom:0,left:0,inset:0,pointerEvents:"none",zIndex:500}} />;
}


// ─── TYPED INPUT WITH AUTOCOMPLETE ───────────────────────────────────────────
export function TypedInput({ question, diff, hintsEnabled, onAnswer }) {
  const t = useT();
  const [val, setVal] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [state, setState] = useState(null);
  const [showHint, setShowHint] = useState(false);

  // Derive the hint: first letter of the correct answer
  const correctAnswer = question.o ? question.o[question.a] : "";
  const firstLetter = correctAnswer ? correctAnswer[0].toUpperCase() : "";

  useEffect(() => {
    if (val.length >= 2 && !state) setSuggestions(getACSuggestions(val));
    else setSuggestions([]);
  }, [val, state]);

  const submit = useCallback((v) => {
    const answer = (v || val).trim();
    if (!answer || state) return;
    setSuggestions([]);
    const correct = checkTyped(answer, question);
    setState(correct ? "correct" : "wrong");
    setVal(v || val);
    onAnswer(correct, answer);
  }, [val, state, question, onAnswer]);

  const pick = (s) => { setVal(s); setSuggestions([]); setTimeout(() => submit(s), TIMINGS.AUTOCOMPLETE_DEBOUNCE); };

  const highlight = (s) => {
    const v = norm(val);
    const sn = norm(s);
    const i = sn.indexOf(v);
    if (i === -1) return s;
    return <>{s.slice(0, i)}<span className="ac-hi">{s.slice(i, i + v.length)}</span>{s.slice(i + v.length)}</>;
  };

  return (
    <div>
      <div className="typed-outer">
        <input
          className={`typed-inp${state ? ` ${state}` : ""}`}
          placeholder={t("quiz.typeAnswer")}
          value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => e.key === "Enter" && submit()}
          disabled={!!state}
          autoFocus
          /* Sprint #77 SS1: kill iOS autocorrect / spell-suggest on
             typed answers. Without these, iOS would helpfully replace
             "Mbappé" / "Sterling" / "Eusébio" with common-word
             substitutions (or auto-accept a suggestion on Enter),
             actively breaking gameplay. Capitalize="words" preserves
             the natural casing of name entries (the autocomplete
             below shows them title-cased) but the autocorrect engine
             stays off. */
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          autoComplete="off"
        />
        {suggestions.length > 0 && (
          <div className="ac-list">
            {suggestions.map((s, i) => (
              <div key={i} className="ac-row" onMouseDown={() => pick(s)}>{highlight(s)}</div>
            ))}
          </div>
        )}
      </div>
      {hintsEnabled !== false && diff === "easy" && !state && val.length === 0 && firstLetter && (
        <div className="hint-note"><Lightbulb size={12} strokeWidth={2.5} aria-hidden="true" /> {t("quiz.startsWith", { l: firstLetter })}</div>
      )}
      <button className="typed-btn" onClick={() => submit()} disabled={!val.trim() || !!state}>{t("quiz.submit")}</button>
    </div>
  );
}

// ─── QUIZ ENGINE ──────────────────────────────────────────────────────────────
// How long a timed question sits with a full clock before it starts to drain.
export const READ_GRACE_MS = 800;

// Display only: a no-break space before a sentence's last word, so that word is never alone on
// the last line. The sentence itself is untouched.
const lastTwoTied = (s) => String(s).replace(/ (\S+)$/, "\u00a0$1");

// The figure a right answer sends to your step. A number, the same in every language.
const PLUS_ONE = "+1";

// THE PHONE AND THE WIDE WINDOW (26 Nov 2026). Under 1024 wide the question and
// the reveal are the drawing Alex approved ("Yes, build it": ball-iq-audit/
// 2026-11-24/finish/quiz-question-3.png, the right phone, and quiz-answer-3.png):
// the card in its topic's colour; four filled tiles; a plain "Why?"; the one
// solid Next. Its styles are quizQuestion.css, in this chunk. Its top is the
// header every game has (components/GameHeader.jsx) since 30 Nov 2026, with the
// steps in a row of their own under it ("Yes, build it": app-pass/header/
// quiz-before-after-393.png): the header names the quiz that was chosen and
// says where you are, so the card's own topic line and "1 of 10" went.
// The wide window (1024 and up: the website's rail, the installed app's sidebar)
// was not part of the drawing and keeps today's markup exactly, so it is drawn
// by its own branch below rather than re-styled. Same breakpoint as the Quiz
// topic screen (QuizScreen.jsx). Only the drawing differs: every handler, timer
// and record is the same code in both.
const WIDE = "(min-width: 1024px)";
function useWide() {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(WIDE).matches);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return wide;
}

// What a round that is not a club, a league or a theme is called on the
// header's second line.
const MODE_TOPIC = { classic: "qz.classic", chaos: "qz.chaos", legends: "cat.Legends", speed: "quiz.mode.speed" };
// The timer ring: r 15 in a 38 box (qq2.py's measures).
const RING_C = 2 * Math.PI * 15;

// The line under the header's name: what was chosen and where you are,
// "Premier League · 3 of 10". Where that does not fit it is "3/10", and the
// topic is never cut. The form is chosen by the LAST question's line, the
// widest one, so it is one form for the whole round.
function RoundLine({ topic, n, total }) {
  const t = useT();
  const lead = topic ? `${topic} · ` : "";
  const widest = lead + t("quiz.nOf", { n: total, total });
  const [box, sizer, fits] = useFits(widest);
  return (
    <div className="gh-sub" ref={box}>
      <span className="gh-p q-ctr">{lead}{fits ? t("quiz.nOf", { n, total }) : <span aria-hidden="true">{`${n}/${total}`}</span>}</span>
      {!fits && <span className="sr-only">{t("quiz.nOf", { n, total })}</span>}
      <span className="qq-sizer" aria-hidden="true" ref={sizer}>{widest}</span>
    </div>
  );
}

// A best run is beaten only by a LONGER one: App.jsx saves nothing on a tie and
// the finish says nothing, so a tie must not say "New best" (it did until
// 30 Nov 2026). A player with no best run yet has nothing to beat.
export const isNewBest = (streak, best) => best > 0 && streak > best;

// A club quiz's name: the club's badge, then the club ("Yes, build it":
// clubs-short-names-320 and clubs-with-bar-393). The badge is the Quiz picker's
// disc, squared: the same two colours, the same letters' size and the same faint
// edge on a club that is almost black. The club's short name stands in only
// where the whole one does not fit. Never a real crest, nor a shape like one.
function ClubName({ club }) {
  const [box, sizer, fits] = useFits(club.name);
  const short = fits ? "" : CLUB_SHORT_NAMES[club.name] || "";
  return (
    <span className="qq-club">
      <span className={`qq-badge${club.abbr.length > 3 ? " is-four" : ""}`} aria-hidden="true"
        style={{ background: abbrDisc(club.color), color: abbrInk(club.color), boxShadow: swatchEdge(club.color) || undefined }}>{club.abbr}</span>
      <span className="qq-club-n" ref={box}>
        <span aria-hidden={short ? true : undefined}>{short || club.name}</span>
        <span className="qq-sizer" aria-hidden="true" ref={sizer}>{club.name}</span>
      </span>
      {short && <span className="sr-only">{club.name}</span>}
    </span>
  );
}

// Survival's line (survival-states-v3.png, "Yes, build it"). Left to right it is
// always the run (the flame and its count, only once there is one), what the
// game says (before a run, the rule) and the best run, with a dot between them.
// What does not fit is hidden whole, and nothing else moves: the line is one
// line high and wraps, so the best goes first and then the words. At a new best
// it is the words that go first, so they and "New best" are packed to the LAST
// line of a box of their own. A screen reader reads every part at any width.
export function SurvivalLine({ streak, best = 0 }) {
  const t = useT();
  const says = t(streak === 0 ? "quiz.survRule" : streak === 1 ? "quiz.surv1" : streak < 5 ? "quiz.surv2" : streak < 10 ? "quiz.surv5" : "quiz.surv10");
  const run = streak > 0 && <span className="gh-p qq-run"><Flame size={16} strokeWidth={2.4} aria-hidden="true" /><b>{streak}</b></span>;
  const bestRun = best > 0 ? t("quiz.pb", { n: best }) : "";
  if (isNewBest(streak, best)) return (
    <div className="gh-sub">
      {run}<span className="gh-p">{" · "}</span>
      <span className="qq-last"><span className="gh-p">{`${says} · `}</span><span className="gh-p qq-new">{t("quiz.newPb")}</span></span>
      <span className="sr-only">{bestRun}</span>
    </div>
  );
  return (
    <div className="gh-sub">
      {run}<span className="gh-p">{run ? ` · ${says}` : says}</span>
      {bestRun && <span className="gh-p">{` · ${bestRun}`}</span>}
    </div>
  );
}

export function QuizEngine({ questions, mode, diff, timerEnabled, timerSecondsOverride, soundEnabled, hintsEnabled, onComplete, onBack, survivalBest, onReport, quizLabel, onHowToPlay, dailyDay, club }) {
  const t = useT();
  const wide = useWide(); // which drawing; nothing else reads it
  // 10 Nov 2026: leaving Daily 7 lost the run and let a player replay seen
  // answers. `dailyDay` (today's YMD, set by App for today's daily only) turns
  // on save-after-every-answer and resume; see lib/dailyRun.js. `qs` pins the
  // snapshot to the question array it was validated against.
  const [resume] = useState(() => {
    const s = dailyDay ? loadDailyRun(dailyDay, questions) : null;
    return s ? { ...s, qs: questions } : null;
  });
  const [idx, setIdx] = useState(resume ? Math.min(resume.answered, questions.length - 1) : 0);
  const [selected, setSelected] = useState(null);   // MCQ selected index
  const [typedResult, setTypedResult] = useState(null); // 'correct' | 'wrong' | null
  // ⚠️ Running out of time sets `selected` to the CORRECT index so the right
  // option lights up green in the reveal — but the verdict pill decides what to
  // say from `selected === q.a`, so a timeout congratulated the player with
  // "✓ Correct!" for a question they never answered. Everything else already
  // recorded it correctly (isCorrect:false, timedOut:true, red pip, streak
  // reset) — only the message lied, which is the worst kind of lie: the score
  // says one thing and the screen says another.
  const [timedOut, setTimedOut] = useState(false);
  // ⚠️ THE CLOCK MUST SCALE WITH HOW MUCH THERE IS TO READ. It was a flat 20s
  // for every question, so a 60-character stem and a 230-character one got the
  // same time — and the bank genuinely contains both. Watched on device: a
  // seven-line La Liga stem ("Which Catalan club shocked Spanish football in
  // 2023-24 by finishing third and qualifying for the Champions League for the
  // first time, under manager Míchel — beating Barcelona 4-2 home and away
  // that season?") plus four club names is ~270 characters; at a phone reading
  // pace that is 10 seconds of the 20 gone before you can start thinking. The
  // player is not being tested on reading speed.
  //
  // 25 chars/sec is a skim-read pace, not a careful one — deliberately
  // generous, because the failure mode we are fixing is running out of clock,
  // not having too much of it. Options count too: they are half the reading on
  // a "which of these four clubs" question. Capped at +10s so a pathological
  // row cannot hand out a minute, and the floor is the old 20s so no question
  // gets LESS time than it does today.
  // NB: reads questions[idx] directly — `q` is declared much further down and
  // this has to exist before the timeLeft useState below. The rule itself lives
  // in lib/quiz.js so it can be pinned by a test.
  const timerDuration = useMemo(
    () => questionSeconds(questions?.[idx], timerSecondsOverride || 20),
    [questions, idx, timerSecondsOverride],
  );
  const [score, setScore] = useState(resume ? resume.score : 0);
  const [streak, setStreak] = useState(resume ? resume.streak : 0);
  const [bestStreak, setBestStreak] = useState(resume ? resume.bestStreak : 0);
  // Mobile in-run streak beat (scouting panel): the qd-meta streak pill is
  // desktop-only, so on a phone a 5-in-a-row passed in silence until the
  // results screen. A transient fixed-position pill at 3 and 5 gives the
  // combo its moment without touching layout (fixed = zero reflow, unlike
  // mounting into the header, which visibly shifted the progress track).
  const [streakBeat, setStreakBeat] = useState(0);
  const streakBeatTimeoutRef = useRef(null);
  useEffect(() => () => clearTimeout(streakBeatTimeoutRef.current), []);
  const [timeLeft, setTimeLeft] = useState(timerDuration);
  const [done, setDone] = useState(!!resume && resume.answered >= questions.length);
  const timerRef = useRef(null);
  // The per-question auto-advance timeout must be cancellable the moment an
  // answer registers; otherwise it can fire during the result/hint dwell and
  // inject a phantom "timed out" record (skewing category ratings) + skip Next.
  const answerTimeoutRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);
  // Phase 6b Issue B: track previous timeLeft so the .timer-fill CSS
  // transition (width 0.9s linear, drain animation) can be suppressed
  // on reset (post-answer, advancing to next question). Without this,
  // the bar visibly fills from low → 100% over 0.9s when the question
  // changes; with this, width snaps instantly while drain animation
  // remains for the countdown direction.
  const prevTimeLeftRef = useRef(timerDuration);
  // timeLeftRef mirrors the live countdown so the Speed bonus (computed in
  // registerAnswer, whose deps deliberately exclude timeLeft to avoid recreating
  // the callback every tick) reads the REAL remaining time, not a stale closure.
  const timeLeftRef = useRef(timerDuration);
  // the final question's just-added bonus rather than a pre-bonus stale value.
  useEffect(() => { prevTimeLeftRef.current = timeLeft; timeLeftRef.current = timeLeft; }, [timeLeft]);
  const [showQuit, setShowQuit] = useState(false);
  // THE CLOCK STOPS UNDER THE LEAVE SHEET (3 Dec 2026, design ruling). The question's one
  // deadline lives here; while the sheet is open its remaining time is held and nothing counts,
  // and "Keep playing" starts the same time again. The sheet's scrim already blurs the board
  // (app.css .modal-overlay, blur 10), so the pause is no free look at the answers.
  const clockRef = useRef({ at: 0, held: null });
  // Focus trap + Escape + back-gesture for the quit sheet. The App-wide
  // dialog/hook count masked this sheet having none until the engine got its
  // own file (E16, brick 9) and the a11y-structure test counted it alone.
  const quitRef = useRef(null);
  useModalA11y({ isOpen: showQuit, onClose: () => setShowQuit(false), ref: quitRef });
  // The sheet's first button takes focus as it opens (the hook above), and WebKit drew the
  // keyboard's focus ring on it for a player who had only touched the screen. The ring is for
  // the keyboard: it shows when the last thing pressed was a key (2 Dec 2026).
  const [keyNav, setKeyNav] = useState(false);
  useEffect(() => {
    const onKey = () => setKeyNav(true), onPtr = () => setKeyNav(false);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPtr, true);
    return () => { window.removeEventListener("keydown", onKey, true); window.removeEventListener("pointerdown", onPtr, true); };
  }, []);
  // First-session audit 2026-08-30 (#4): coming from the untimed Daily 7, a
  // timed run's clock was already draining before the player could read Q1 —
  // the first ~2 seconds of every club quiz were stolen. Timed modes now hold
  // Q1 behind a tap-to-start gate (one tap, no 3-2-1 wait); the timer effect
  // below doesn't run until armed. Q2+ are mid-flow, so they start hot as
  // before. Untimed modes never see the gate.
  // No start gate (2026-09-06). There was a full-screen "Ready?" interstitial,
  // then for an hour a 3-2-1 count — Alex: "absolutely hated"; dropped. The
  // clock runs from the moment the first question is on screen, like every
  // quiz show. `armed` stays as state so the Q1-specific branches below (back
  // exits directly before the first answer, the timer effect) keep holding.
  const [armed, setArmed] = useState(true);
  const [showNext, setShowNext] = useState(false);
  // ⚠️ RE-ENTRY GUARD — a double-tap on "Next →" used to SKIP A QUESTION.
  // Found 2026-08-19 from Clarity: "Next →" was the most dead-clicked element
  // in the product (633), far ahead of anything else. The clicks were not
  // inert — they were landing on the button twice before React unmounted it,
  // and each call ran setIdx(i => i + 1), so the player jumped two questions
  // (reproduced: Q2 -> Q4). `total` is fixed, so a 7-question daily silently
  // became six questions scored out of seven: a lost point, on the one mode
  // that is shared and compared between players.
  //
  // Keyed on idx rather than a plain boolean so it self-clears: each question
  // may be advanced from exactly once, and the next question is free again.
  const advancedFromRef = useRef(-1);
  const advanceRef = useRef(null);
  // wrongAnswers is purely terminal — only emitted to onComplete, never
  // read for in-flight UI display. Using a ref instead of state avoids a
  // stale-closure bug where doAdvance captures the array before the most
  // recent setWrongAnswers had landed; the final-question wrong answer
  // was silently dropped from the array passed up to handleComplete.
  const wrongAnswersRef = useRef([]);
  // allAnswers — Phase 5x. Captures every answer (right or wrong, plus
  // timeouts) so the Daily review screen can render the user's full
  // game in order: question, options, what they picked, what was
  // correct. Same ref pattern as wrongAnswers.
  const allAnswersRef = useRef([]);
  // ⚠️ STATE, NOT A REF, AND DELIBERATELY SEPARATE FROM allAnswersRef. That ref
  // is terminal data — read once by the results screen, so a ref is right there
  // and avoids the stale-closure that loses the last answer. The pips are the
  // opposite case: they must repaint the instant an answer lands, and a ref
  // mutation does not re-render. Two stores, two jobs; cheap (one boolean per
  // question) and it keeps the ref's terminal-read contract intact.
  const [marks, setMarks] = useState([]);
  useEffect(() => {
    const r = resume && resume.qs === questions ? resume : null; // a resumed Daily 7 keeps its records
    wrongAnswersRef.current = r ? r.wrong : []; allAnswersRef.current = r ? r.all : []; setMarks(r ? r.all.map(a => a.isCorrect === true) : []);
  }, [questions]);
  useEffect(() => {
    Sentry.addBreadcrumb({ category: 'game', message: 'quiz started', level: 'info', data: { mode, diff: diff || null, total: questions?.length || 0 } });
    // Sprint #61 DD3: tag the mode for the duration of the quiz. On unmount
    // (back-out or quiz end) clear it so post-quiz errors don't keep stale
    // mode context. Question id is tagged per-question in the effect below.
    try { Sentry.setTag('mode', mode); } catch {}
    return () => { try { Sentry.setTag('mode', undefined); } catch {} };
  }, []);
  // Sprint #61 DD3: tag the current question id so any error during a quiz
  // (render crash, RPC fail, timer glitch) carries the exact question that
  // was on screen. Cleared on unmount.
  useEffect(() => {
    const qid = questions?.[idx]?.id;
    try { Sentry.setTag('question_id', qid || undefined); } catch {}
    return () => { try { Sentry.setTag('question_id', undefined); } catch {} };
  }, [idx, questions]);
  const [hardRightBurst, setHardRightBurst] = useState(false);
  const hardRightBurstTimerRef = useRef(null);
  useEffect(() => () => {
    if (hardRightBurstTimerRef.current) clearTimeout(hardRightBurstTimerRef.current);
  }, []);


  // Android hardware back mid-quiz — AppInner turns Capacitor's backButton
  // into a cancelable "biq:hw-back" window event while a game is mounted.
  // Claim it (preventDefault) and mirror the ← button exactly: Q1 backs out
  // directly, later questions raise the quit-confirm; a press while the
  // confirm is up dismisses it (same as the backdrop tap). The quit modal is
  // deliberately NOT on the useModalA11y stack, so the shell can't close it.
  const total = questions?.length || 0;
  const q = questions?.[idx];
  // What the player READS: the Spanish q, options and hint when the language
  // is es (i18n/questionText.js), else `q` itself. Everything that scores,
  // records or reports keeps using `q`.
  const qv = useLiveQuestion(q);
  // Phase 6b Issue A: Daily 7 is a leisurely review experience; the
  // auto-fail-after-20s signal was creating frustration on re-entry
  // (the timer-at-full initial render read as "stale state"). Daily
  // joins survival/legends/chaos in skipping the timer.
  // ⚠️ Declared ABOVE the hw-back effect below — its dep array reads `timed`
  // during render, and a dep array evaluates at the call site, not inside the
  // closure. Declaring it after the effect is a TDZ crash on first render
  // (caught by the browser verify pass, 2026-08-30).
  // Whether the ROUND has a clock: the header keeps the ring's place for all of
  // it, through a true or false (no clock) and an answered question (no ring).
  const roundTimed = (timerEnabled !== false) && mode !== "survival" && mode !== "legends" && mode !== "chaos" && mode !== "daily";
  const timed = roundTimed && q?.type !== "tf";

  useEffect(() => {
    const onHwBack = (e) => {
      e.preventDefault();
      if (showQuit) { setShowQuit(false); return; }
      // Q1 before the clock starts (or in an untimed mode) has nothing at
      // stake — exit instantly. Once a timed run is live, a back press is a
      // question with time draining: confirm it (audit #5 — a mis-tap on Q1
      // of a timed run killed the attempt with no warning).
      if (idx === 0 && (!timed || !armed)) { onBack(); return; }
      setShowQuit(true);
    };
    window.addEventListener("biq:hw-back", onHwBack);
    return () => window.removeEventListener("biq:hw-back", onHwBack);
  }, [idx, showQuit, onBack, timed, armed]);

  const isTyped = q?.type === "typed";
  const isTF = q?.type === "tf";
  const answered = selected !== null || typedResult !== null;
  // Your own right answer. A timeout also puts the right index in `selected` (so its tile can
  // show), which is why the tile's class alone cannot say whether you got it.
  const gotIt = answered && !timedOut && (isTF
    ? ((selected === 1) === (q?.a === true || q?.a === 1))
    : (selected === q?.a || typedResult === "correct"));

  // Bring the explanation to the player instead of hoping they scroll.
  //
  // The sticky Next button floats over the "Why?" panel on arrival and clips
  // it mid-sentence (see the panel's own comment). Scrolling it into view is
  // the smallest fix that actually changes behaviour — the alternative,
  // un-sticking the CTA, would trade a reachable button for a readable
  // paragraph, and both matter.
  //
  // ⚠️ `center`, NOT `end`. `end` aligns the panel's bottom edge with the
  // viewport bottom — which is precisely where the sticky CTA lives, so it put
  // the explanation straight back underneath the button this effect exists to
  // get it out from under. It also pushed Next off-screen, which stalled the
  // e2e daily-play helper and read as an unrelated flake for two days.
  // `center` parks the paragraph in open space with the CTA below it.
  // rAF because the panel has a 0.4s fadeIn and is not laid out at effect time.
  const whyRef = useRef(null);
  // The phone's reveal (see "THE REVEAL" over the phone's markup): the wrapper and the panel,
  // measured so the page gets bottom room equal to the panel's height; whether the explanation
  // scrolls inside the panel; and the "+1" of a right answer.
  const wrapRef = useRef(null);
  const panelRef = useRef(null);
  const hintRef = useRef(null);
  const [hintScrolls, setHintScrolls] = useState(false);
  // More of the explanation below the panel's fold: a 24px fade says so, gone at its end.
  const [hintMore, setHintMore] = useState(false);
  const [fly, setFly] = useState(null);
  // THE QUESTION STEPS DOWN ON A SMALL SCREEN (3 Dec 2026, Alex: "yes add the step down"). On a
  // phone under 700 tall the verdict panel takes about 182 (under 600) or 202 of the bottom, and
  // the reveal scrolls the page so the last answer clears it; with a long question and Larger Text
  // that pushed the question's first lines off the top. Before the answer, while the question
  // card plus every answer is taller than the room above the panel, the question goes 20, 18, 17:
  // never smaller than the answers (17). Decided once per question, so nothing moves at the reveal.
  const qRef = useRef(null);
  useEffect(() => {
    const el = whyRef.current;
    if (!answered || !el) return undefined;
    const id = requestAnimationFrame(() => {
      // ⚠️ INSTANT, not smooth. A smooth scroll keeps the page animating for
      // ~300ms after every single answer, which (a) fights a player who is
      // already scrolling and (b) made the e2e suite go from 1.0 to 4.0
      // minutes with seven unrelated timeouts — Playwright waits for elements
      // to stop moving before it will click them. A moving page is a slow page
      // for a person too; they just cannot file a bug about it.
      // ⚠️ MINIMUM SCROLL, NOT `center`. The 1.7.0 design review flagged that
      // answering "unmounts the entire header" — back button, progress pips and
      // counter all gone, ~90pt of content jump, ten times a session. The
      // header is NOT unmounted; it is rendered unconditionally. This scroll is
      // what removes it, and `center` is why: parking the panel in the middle
      // of the viewport moves the page much further than revealing the panel
      // requires, so the chrome above it leaves the screen even when there was
      // room to keep it.
      // `nearest`/`end` were both wrong for the original reason (they put the
      // panel back under the sticky CTA), so this computes the shortest scroll
      // that clears BOTH the viewport bottom and the CTA sitting on it. When
      // the panel already fits, it does not scroll at all — which is the common
      // case on a short explanation, and the header simply stays put.
      // A sticky .q-top was tried first and did not pin on device; rather than
      // ship CSS I could not prove, the scroll itself is the fix.
      try {
        // ⚠️ MEASURED, NOT ASSUMED. This was `96` — "sticky Next button + its margin" —
// tuned before the report link moved INSIDE .q-sticky-foot (A4, 2026-09-07).
// The footer is now ~160px on an iPhone 17 Pro (22px pad + report row + 10px
// gap + 54px Next + safe-area), so the shortest-scroll computation stopped
// 60-70px short and the last line of every 4-line "Why?" sat under the
// gradient — on the one element the comment below calls the thing that earns
// a return visit. Photographed by the 2026-09-08 critique (shots 12/25/27/29).
const CTA_INSET = (() => {
  try { const f = document.querySelector('.q-sticky-foot'); return f ? Math.ceil(f.getBoundingClientRect().height) + 8 : 160; }
  catch { return 160; }
})();
        const box = el.getBoundingClientRect();
        let overshoot = box.bottom - (window.innerHeight - CTA_INSET) + 12;
        // ⚠️ NEVER PAST THE BOX'S TOP (2 Dec 2026, groundwork batch 3). A box
        // taller than the room above the foot was scrolled until its bottom
        // cleared the foot, so its "Why?" and first lines went off the top
        // (measured at y -233 at 320 with large text). Then the top wins: the
        // reader starts at the heading and scrolls on for the rest.
        if (box.top - overshoot < 12) overshoot = box.top - 12;
        if (overshoot > 0) window.scrollBy({ top: overshoot, behavior: 'auto' });
      } catch { /* older WebViews */ }
    });
    return () => cancelAnimationFrame(id);
  }, [answered, idx]);
  // The page's bottom room is the panel's own height, kept true while the panel changes (a
  // report sent, the phone turned), so nothing ends behind it. And the explanation takes
  // keyboard focus only where it scrolls inside the panel.
  const panelUp = answered && !!showNext;
  useEffect(() => {
    const wrap = wrapRef.current, panel = panelRef.current;
    if (!wrap) return undefined;
    if (!panel) { wrap.style.removeProperty("--qq-room"); setHintScrolls(false); return undefined; }
    const measure = () => {
      try {
        wrap.style.setProperty("--qq-room", `${Math.ceil(panel.getBoundingClientRect().height)}px`);
        const h = hintRef.current;
        const scrolls = !!h && h.scrollHeight > h.clientHeight + 1;
        setHintScrolls(scrolls);
        setHintMore(scrolls && h.scrollTop + h.clientHeight < h.scrollHeight - 1);
      } catch { /* older WebViews */ }
    };
    measure();
    // No answer may end behind the panel. On most questions none does; a long question on a
    // small phone (seven lines at 320 by 568) leaves tiles under it. Then the page moves by the
    // least that brings the LAST tile 12 clear of the panel, so every answer shows, not only the
    // marked ones (3 Dec 2026, design review: at 320 a right tap on A scrolled A into view and left
    // three answers under the panel). At once, not smoothly (the note on the effect above says
    // why), and once per reveal.
    try {
      const top = window.innerHeight - panel.getBoundingClientRect().height;
      let low = 0;
      wrap.querySelectorAll(".qq-o").forEach((el) => { low = Math.max(low, el.getBoundingClientRect().bottom); });
      const over = low - (top - 12);
      if (low && over > 0) window.scrollBy({ top: Math.ceil(over), behavior: "auto" });
    } catch { /* older WebViews */ }
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(panel);
    window.addEventListener("resize", measure);
    return () => { ro?.disconnect(); window.removeEventListener("resize", measure); };
  }, [panelUp, idx]);
  useLayoutEffect(() => {
    const h = qRef.current, wrap = wrapRef.current;
    if (!h) return;
    h.style.removeProperty("font-size");
    if (!wrap || wide) return;
    try {
      const vh = window.innerHeight;
      if (vh >= 700) return;
      const room = vh - (vh < 600 ? 182 : 202) - 12;
      const card = h.closest(".qq-card") || h;
      const fits = () => {
        const tiles = wrap.querySelectorAll(".qq-os .qq-o");
        if (!tiles.length) return true;
        return tiles[tiles.length - 1].getBoundingClientRect().bottom - card.getBoundingClientRect().top <= room;
      };
      for (const px of [18, 17]) { if (fits()) break; h.style.fontSize = `${px}px`; }
    } catch { /* no window */ }
  }, [idx, wide]);
  // The "+1" of a right answer: from the right end of your tile to your step (Survival has no
  // steps: to its run's count in the header). Measured once, after the reveal has painted.
  // Never for a player who asked for less motion, and never when either end is missing (a
  // typed answer has no tile).
  useEffect(() => {
    if (!gotIt || wide) { setFly(null); return; }
    try {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const wrap = wrapRef.current;
      const tile = wrap?.querySelector(".qq-o.correct, .qq-o.is-ok");
      const to = wrap?.querySelector(".qq-steps i.is-new, .qq-run");
      if (!tile || !to || !to.getClientRects().length) return;
      const r = tile.getBoundingClientRect(), g = to.getBoundingClientRect();
      const midY = r.top + r.height / 2;
      // A step scrolled off the top (320 by 568) is no place to fly: the "+1" pops on the tile
      // and fades there, and the step lights on its own (3 Dec 2026, design review).
      if (g.bottom < 0 || g.top > window.innerHeight) { setFly({ stay: true, style: { left: r.right - 64, top: midY - 14 } }); return; }
      setFly({ stay: false, style: { left: r.right - 64, top: midY - 14, "--dx": `${g.left + g.width / 2 - (r.right - 44)}px`, "--dy": `${g.top - midY}px` } });
    } catch { /* no window */ }
  }, [gotIt, idx, wide]);

  // A NEW QUESTION STARTS AT THE TOP. The scroll above moves the page to show
  // the explanation, and nothing moved it back: the next question is shorter,
  // so the browser only clamped the scroll, and from question two on the back
  // button and the progress pips sat half under the status bar (seen on all of
  // questions 2 to 7 of a Daily 7 in the simulator, 12 Oct 2026).
  useEffect(() => {
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
    catch { try { window.scrollTo(0, 0); } catch { /* no window */ } }
  }, [idx]);

  // ── desktop-web-refresh (Quiz #02): derived values for the >=1024 desktop
  // chrome (top bar + thin progress + circular timer ring). Every element that
  // consumes these is render-always / CSS-revealed (base display:none), so this
  // math is inert on mobile — the mobile chrome (.q-top/.timer-row/.streak-bar/
  // .q-tag) stays byte-identical. quizLabel is the mode/club/league badge passed
  // from the mount site; the per-question category is the secondary label. ──
  // Mode names: quiz.mode.* in en.js; Daily 7 is a product name, Survival is Home's tile name.
  const QD_MODE_BADGE = { classic:"quiz.mode.classic", speed:"quiz.mode.speed", legends:"quiz.mode.legends", chaos:"quiz.mode.chaos", survival:"home.mode.survival", local:"quiz.mode.local" };
  const qdBadge = quizLabel || (mode === "daily" ? "Daily 7" : QD_MODE_BADGE[mode] ? t(QD_MODE_BADGE[mode]) : t("home.quiz.title"));
  const qdCat = q ? (chipLabel(t, q.cat) || "") : "";
  const qdCounter = mode === "survival" ? t("quiz.q", { n: idx + 1 }) : t("quiz.qOf", { n: String(idx + 1).padStart(2, "0"), total });
  const qdPct = total > 0 ? ((idx + (answered ? 1 : 0)) / total) * 100 : 0;
  const QD_RING_C = 2 * Math.PI * 33; // r=33 → circumference ≈ 207.35
  const qdRatio = timed ? Math.max(0, Math.min(1, timeLeft / timerDuration)) : 1;
  const qdRingColor = qdRatio > 0.5 ? "#58CC02" : qdRatio > 0.25 ? "#FFC107" : "#FF4747";

  const doAdvance = useCallback((ns, nb, correct) => {
    if (advancedFromRef.current === idx) return;   // see advancedFromRef
    advancedFromRef.current = idx;
    if (mode === "survival" && !correct) {
      Sentry.addBreadcrumb({ category: 'game', message: 'quiz ended (survival fail)', level: 'info', data: { mode, score: ns, answered: idx + 1 } });
      setDone(true); onCompleteRef.current({ score: ns, total: idx + 1, bestStreak: nb, wrongAnswers: wrongAnswersRef.current, allAnswers: allAnswersRef.current }); return;
    }
    if (idx + 1 >= total) {
      Sentry.addBreadcrumb({ category: 'game', message: 'quiz ended', level: 'info', data: { mode, score: ns, total } });
      if (dailyDay) clearDailyRun();
      setDone(true); onCompleteRef.current({ score: ns, total, bestStreak: nb, wrongAnswers: wrongAnswersRef.current, allAnswers: allAnswersRef.current }); return;
    }
    setIdx(i => i + 1); setSelected(null); setTypedResult(null); setTimedOut(false); setShowNext(false);
    if (timed) setTimeLeft(timerDuration);
  }, [idx, total, mode, timed, dailyDay]);

  const advance = useCallback((ns, nb, correct) => {
    if (mode === "survival" && !correct) { doAdvance(ns, nb, correct); return; }
    // ⚠️ Timeouts used to auto-advance after 800ms while wrong answers waited
    // for a Next tap — the one player who never even SAW the answer got the
    // shortest look at it (scouting panel, gameplay 7/B). The timer effect has
    // already revealed the correct option and set the timedOut flag, so the
    // "⏱ Time's up" pill, the explanation and the Next button all render;
    // give that player the same self-paced dwell everyone else gets.
    if (correct === "timeout") { setShowNext({ ns, nb, correct: false }); return; }
    setShowNext({ ns, nb, correct });
  }, [mode, doAdvance]);
  useEffect(() => { advanceRef.current = advance; }, [advance]);
  // All seven were answered but the last "Next" was never pressed: finish now,
  // exactly as that press would have (doAdvance's guard makes it fire once).
  useEffect(() => { if (resume && resume.answered >= total) doAdvance(resume.score, resume.bestStreak, true); }, []);

  const registerAnswer = useCallback((correct, userAnswerText, userIndex) => {
    clearInterval(timerRef.current);
    clearTimeout(answerTimeoutRef.current);
    const ns = correct ? score + 1 : score;
    const nst = correct ? streak + 1 : 0;
    const nb = Math.max(bestStreak, nst);
    setScore(ns); setStreak(nst); setBestStreak(nb);
    // Beat at exactly 3 and 5 — not every correct answer (that would be
    // noise) and not in Survival, whose streak-bar already narrates the run.
    if (correct && mode !== "survival" && (nst === 3 || nst === 5)) {
      setStreakBeat(nst);
      clearTimeout(streakBeatTimeoutRef.current);
      streakBeatTimeoutRef.current = setTimeout(() => setStreakBeat(0), 1600);
      haptic("hardCorrect");
    }
    // Sprint #61 DD3: breadcrumb every answer with question id + outcome
    // (no PII — id is a 6-char hash, no question text). Gives the launch-day
    // debugger a precise reconstruction of the user's session up to a crash.
    try {
      Sentry.addBreadcrumb({
        category: 'game',
        message: 'answer submitted',
        level: 'info',
        data: {
          qid: q?.id || null,
          idx,
          correct: correct === true,
          timeout: correct === 'timeout',
          type: q?.type || 'mcq',
        },
      });
    } catch {}
    if (!correct && q && correct !== "timeout") {
      // userAnswerText carries what the user picked so the missed-answers
      // review on the result screen can show "✗ X · ✓ Y". Typed inputs
      // don't pass it (different code path); those just show "✓ correct".
      wrongAnswersRef.current = [...wrongAnswersRef.current, { id: q.id, q: q.q, correct: q.type === "typed" ? q.typed_a : q.type === "tf" ? (q.a ? "TRUE" : "FALSE") : q.o[q.a], user: userAnswerText, cat: q.cat, hint: q.hint }];
    }
    // Phase 5x: capture the full answer record for the Daily review
    // screen. userIndex is the actual selected index passed from
    // handleMCQ (avoids fragile indexOf against duplicate option text).
    // Typed inputs pass userIndex=-1; userAnswerText carries the typed
    // string. Timeouts have their own capture path in the timer effect.
    if (q && correct !== "timeout") {
      const type = q.type === 'tf' ? 'tf' : (q.type === 'typed' ? 'typed' : 'mcq');
      const options = type === 'tf' ? ['FALSE', 'TRUE'] : (type === 'typed' ? null : q.o);
      const correctIdx = type === 'typed' ? -1 : (type === 'tf' ? (q.a ? 1 : 0) : q.a);
      const uIdx = (typeof userIndex === 'number') ? userIndex : -1;
      allAnswersRef.current = [...allAnswersRef.current, {
        q: q.q,
        type,
        cat: q.cat || null,
        realCat: q.realCat || null, // club quiz re-tags cat:"ClubQuiz"; this is the bank's — see faceCatFor
        club: q.club || null,       // routes a club question to its league's card face
        diff: q.diff || 'medium', // rating weight — see saveStats DIFF_CREDIT
        options,
        userIdx: uIdx,
        correctIdx,
        userText: type === 'typed' ? (userAnswerText || null) : null,
        correctText: type === 'typed' ? q.typed_a : (type === 'tf' ? (q.a ? 'TRUE' : 'FALSE') : q.o[q.a]),
        isCorrect: correct === true,
        timedOut: false,
      }];
    }
    // 10 Nov 2026: leaving Daily 7 lost the run and let a player replay seen
    // answers, so every answer is saved the moment it registers (Daily 7 is
    // untimed, so there is no timeout path and no clock to save).
    if (dailyDay && correct !== "timeout") saveDailyRun(dailyDay, questions, { answered: idx + 1, score: ns, streak: nst, bestStreak: nb, wrong: wrongAnswersRef.current, all: allAnswersRef.current });
    // A timeout is recorded by the timer effect's own capture path, not here.
    if (correct !== "timeout") setMarks(m => [...m, correct === true]);
    advance(ns, nb, correct);
  }, [score, streak, bestStreak, advance, mode, dailyDay]);

  const handleMCQ = useCallback((i) => {
    if (answered || done) return;
    setSelected(i);
    // T/F questions store answer as boolean OR number; MCQ stores as index
    const qAsBool = q.a === true || q.a === 1;
    const correct = q.type === "tf" ? ((i === 1) === qAsBool) : (i === q.a);
    // Capture user's chosen text for the missed-answers review.
    const userAnswerText = q.type === "tf" ? (i === 1 ? "TRUE" : "FALSE") : q.o[i];
    playSound(correct ? "correct" : "wrong");
    // Bigger celebration for HARD questions right
    if (correct && q.diff === "hard") {
      haptic("hardCorrect");
      setHardRightBurst(true);
      if (hardRightBurstTimerRef.current) clearTimeout(hardRightBurstTimerRef.current);
      hardRightBurstTimerRef.current = setTimeout(() => setHardRightBurst(false), TIMINGS.ANSWER_REVEAL);
    } else {
      haptic(correct ? "correct" : "wrong");
    }
    registerAnswer(correct, userAnswerText, i);
  }, [answered, done, q, registerAnswer, soundEnabled]);

  useEffect(() => {
    if (!timed || done || isTyped) return;
    if (idx === 0 && !armed) return; // Q1 waits for the tap-to-start gate
    setTimeLeft(timerDuration);
    clearInterval(timerRef.current);
    // ⚠️ ONE CLOCK, NOT TWO. This used to DECREMENT a counter on an interval
    // while a separate setTimeout owned the actual deadline — two independent
    // clocks for one question. Browsers coalesce setInterval callbacks that
    // could not run (a chunk parse, a GC pause, a backgrounded tab), so the
    // display quietly loses ticks; setTimeout still fires at its absolute
    // deadline. The two drift apart and the question dies with time visibly
    // left on the clock.
    //
    // Reproduced in the built app on 2026-08-23: a 12-second question, a
    // 6-second main-thread stall, and the deadline fired at 12.5s while the
    // countdown still read SIX. The player sees six seconds remaining and is
    // marked wrong — indistinguishable from the app cheating, on the core loop
    // of Classic, Club Quiz, League Quiz and the topical pack.
    //
    // Deriving the display from the same wall-clock deadline the timeout uses
    // makes drift impossible rather than unlikely: a stall now just skips the
    // display forward, which is honest.
    // ⚠️ A MOMENT TO READ BEFORE THE CLOCK DRAINS. The question card fades in
    // and the eye has to find it; the clock used to run from the first frame,
    // so a 20-second question was 19 by the time it could be read (first seen
    // in the 30 Aug audit, again on 9 and 12 Oct). Not a start gate: Alex
    // "absolutely hated" those (6 Sept). The bar simply stays full for
    // READ_GRACE_MS and then runs its whole length. Same single deadline for
    // the display and the timeout, as the note above requires.
    clockRef.current = { at: Date.now() + READ_GRACE_MS + timerDuration * 1000, held: null };
    let warned = false;
    timerRef.current = setInterval(() => {
      const c = clockRef.current;
      if (c.held != null) return; // the leave sheet is open: nothing counts
      const left = Math.min(timerDuration, Math.max(0, Math.ceil((c.at - Date.now()) / 1000)));
      // Fire the 5-second warning on the CROSSING, not on an exact equality —
      // a stall can jump straight past any single value.
      if (!warned && left <= 5 && left > 0) { warned = true; try { haptic("select"); } catch {} }
      if (left <= 0) clearInterval(timerRef.current);
      setTimeLeft(left);
    }, 250);
    // Separate effect watches for timeout (avoids stale closure entirely)
    const timeoutMs = READ_GRACE_MS + (timerDuration * 1000) + 100;
    const fire = () => {
      // The deadline can have moved (a pause under the leave sheet): wait on, never early.
      const c = clockRef.current;
      if (c.held != null) { answerTimeoutRef.current = setTimeout(fire, 250); return; }
      const wait = c.at + 100 - Date.now();
      if (wait > 0) { answerTimeoutRef.current = setTimeout(fire, wait); return; }
      // Phase 5x: capture timeout into allAnswers so the Daily review
      // screen renders this question with a "timed out" tag instead of
      // dropping it. Same shape as a wrong MCQ answer; userIdx=-1.
      const tq = questions[idx];
      if (tq) {
        const type = tq.type === 'tf' ? 'tf' : (tq.type === 'typed' ? 'typed' : 'mcq');
        const options = type === 'tf' ? ['FALSE', 'TRUE'] : (type === 'typed' ? null : tq.o);
        const correctIdx = type === 'typed' ? -1 : (type === 'tf' ? (tq.a ? 1 : 0) : tq.a);
        allAnswersRef.current = [...allAnswersRef.current, {
          q: tq.q,
          type,
          cat: tq.cat || null,
          // ⚠️ realCat AND club WERE MISSING FROM THE TIMEOUT RECORD ONLY.
          // Club quiz re-tags every row cat:"ClubQuiz", and faceCatFor uses
          // realCat/club to route the answer to the right face — so a question
          // you ANSWERED reached your Arsenal/EPL rating while the identical
          // question you TIMED OUT on landed on the generic ClubQuiz key. The
          // answered branch has carried both since the re-cut; this one never
          // did, so timeouts were quietly filed somewhere else.
          realCat: tq.realCat || null,
          club: tq.club || null,
          diff: tq.diff || 'medium', // rating weight — see saveStats DIFF_CREDIT
          options,
          userIdx: -1,
          correctIdx,
          userText: null,
          correctText: type === 'typed' ? tq.typed_a : (type === 'tf' ? (tq.a ? 'TRUE' : 'FALSE') : tq.o[tq.a]),
          isCorrect: false,
          timedOut: true,
        }];
        // ⚠️ AND into the missed-answers review, which timeouts were excluded
        // from (`correct !== "timeout"` guards the push in registerAnswer).
        // The result screen showed a red pip for every timed-out question but
        // never its explanation — so a player who ran out of time never learned
        // the answer they never even saw. Explanations are the differentiator;
        // withholding them from the one case where the player has NO idea what
        // the answer was is exactly backwards. `user` is deliberately omitted:
        // the review renders the "✗ picked" line only when it is set, so a
        // timeout shows the correct answer and the story, with nothing claimed
        // about what they chose.
        wrongAnswersRef.current = [...wrongAnswersRef.current, {
          id: tq.id,
          q: tq.q,
          correct: type === 'typed' ? tq.typed_a : (type === 'tf' ? (tq.a ? 'TRUE' : 'FALSE') : tq.o[tq.a]),
          cat: tq.cat,
          hint: tq.hint,
        }];
      }
      // Running out of time is a miss and must colour its pip red — otherwise
      // the row silently stops advancing and reads as a rendering bug.
      setMarks(m => [...m, false]);
      setScore(s => {
        setStreak(0);
        setBestStreak(b => {
          setSelected(questions[idx]?.a ?? -1);
          setTimedOut(true);
          advanceRef.current?.(s, b, "timeout");
          return b;
        });
        return s;
      });
    };
    answerTimeoutRef.current = setTimeout(fire, timeoutMs);
    return () => { clearInterval(timerRef.current); clearTimeout(answerTimeoutRef.current); };
  }, [idx, timed, done, isTyped, armed]);
  // Hold the clock while the leave sheet is open, and give the same time back when it closes.
  useEffect(() => {
    const c = clockRef.current;
    if (!timed || !c.at) return;
    if (showQuit && c.held == null) c.held = Math.max(0, c.at - Date.now());
    else if (!showQuit && c.held != null) { c.at = Date.now() + c.held; c.held = null; }
  }, [showQuit, timed]);

  if (done) return null;
  if (!q) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"60vh",gap:14,padding:"0 24px",textAlign:"center"}}>
      <span className="mark-well" aria-hidden="true"><CircleAlert size={24} strokeWidth={2.2} /></span>
      <div style={{fontFamily:"'Inter',sans-serif",fontSize:16,fontWeight:700,color:"var(--text)"}}>{t("quiz.loadFail")}</div>
      <div style={{fontFamily:"'Inter',sans-serif",fontSize:13,color:"var(--t2)",lineHeight:1.5}}>{t("quiz.tryAgain")}</div>
      <button onClick={onBack} className="btn-3d" style={{marginTop:6,maxWidth:240}}>{t("quiz.backHome")}</button>
    </div>
  );

  // The leave sheet: the same in both drawings.
  // Questions answered so far: the one on screen counts once it is answered or
  // timed out (2 Dec 2026: three answered read "1 right from 2 answered").
  const doneN = idx + (answered ? 1 : 0);
  const quitSheet = showQuit && (
        <div className="modal-overlay" onClick={() => setShowQuit(false)}>
          <div ref={quitRef} tabIndex={-1} className={`modal-box${keyNav ? "" : " qq-quiet"}`} role="dialog" aria-modal="true" aria-labelledby="quit-title" onClick={e => e.stopPropagation()}>
            <div className="modal-grab" aria-hidden="true" />
            {/* The stake, not a generic warning (2026-09-06, Alex: "this screen
                also looks dull"): a sheet in the app's vocabulary — icon well,
                what is actually on the line, one green primary, a quiet exit. */}
            <div className="modal-head">
              <div className="modal-title" id="quit-title">{t("quiz.leave")}</div>
              {/* lastTwoTied: the line's last word never stands alone on a line of its own
                  ("quit."). The words are the keys', unchanged. */}
              <div className="modal-body">{doneN > 0
                ? rich(lastTwoTied(t("quiz.leaveBody")), { score: <strong>{score}</strong>, n: <strong>{doneN}</strong> })
                : lastTwoTied(t("quiz.leaveLost"))}</div>
            </div>
            <div className="modal-btns">
              <button className="modal-btn modal-cancel" onClick={() => setShowQuit(false)}>{t("quiz.keepPlaying")}</button>
              {/* ⚠️ A rage-quit is a stated bad moment. The app already knows —
                  it rendered a confirm dialog and the player said yes — and it
                  did nothing with that. Abandoning mid-quiz is not the mood to
                  ask for five stars in. */}
              <button className="modal-btn modal-confirm" onClick={() => { try { markBadReviewMoment(); } catch {} onBack(); }}>{t("quiz.quit")}</button>
            </div>
          </div>
        </div>
  );

  // The round's banner over the WIDE window (moved here from App.jsx word for
  // word, 30 Nov 2026, so that window is as it was). On the website the rule in
  // app.css (.quiz-screen-wrap) hides Legends' and Chaos's, but not the club's,
  // whose display is its own; the installed shell at 1024 and up shows them all.
  // On a phone the header names the round.
  const wideBanner = wide && (
    <>
      {mode === "legends" && (
        <div style={{marginTop:14,marginBottom:4,textAlign:"center",padding:"10px 0 6px",background:"linear-gradient(135deg,rgba(251,191,36,0.08),rgba(251,191,36,0.03))",borderRadius:12,border:"1px solid rgba(251,191,36,0.15)"}}>
          <div style={{fontSize:10,fontFamily:"'Inter',sans-serif",color:"var(--gold)",fontWeight:700,letterSpacing:0.3,marginBottom:4}}>{t("qb.legends")}</div>
          <div style={{fontSize:12,color:"var(--t3)",fontStyle:"italic"}}>{t("qb.legendsSub")}</div>
        </div>
      )}
      {mode === "chaos" && (
        <div style={{marginTop:14,marginBottom:4,textAlign:"center",padding:"10px 0 6px",background:"linear-gradient(135deg,rgba(88,204,2,0.10),rgba(255,106,0,0.06))",borderRadius:12,border:"1px solid rgba(88,204,2,0.22)"}}>
          <div style={{fontSize:10,fontFamily:"'Inter',sans-serif",color:"var(--grn-soft)",fontWeight:700,letterSpacing:0.3,marginBottom:4}}>{t("qb.chaos")}</div>
          <div style={{fontSize:12,color:"var(--t3)",fontStyle:"italic"}}>{t("qb.chaosSub")}</div>
        </div>
      )}
      {club && (
        <div style={{marginTop:14,marginBottom:6,display:"flex",alignItems:"center",gap:14,padding:"12px 14px",background:clubHexToRgba(club.color, 0.14),border:`1px solid ${clubHexToRgba(club.color, 0.4)}`,borderRadius:14}}>
          <div style={{width:46,height:46,borderRadius:12,flexShrink:0,background:club.color,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 2px 8px ${clubHexToRgba(club.color, 0.45)}`}}>
            <span style={{fontWeight:900,fontSize:14,letterSpacing:0.3,color:clubReadableText(club.color)}}>{club.wideAbbr}</span>
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:11,color:"var(--t3)",fontWeight:600,marginBottom:2}}>{t("cat.ClubQuiz")}</div>
            <div style={{fontSize:17,fontWeight:800,color:"var(--t1)",letterSpacing:"-0.2px"}}>{club.name}</div>
          </div>
        </div>
      )}
    </>
  );

  // ── THE WIDE WINDOW (1024 and up): today's markup, unchanged (see useWide). ──
  if (wide) return (
    <>
    {wideBanner}
    <div className={`quiz-wrap qd-wrap${q?.cat ? ` cat-${q.cat}` : ""}`}>
      {hardRightBurst && <HardRightBurst />}
      {hardRightBurst && (
        <div style={{
          position:"fixed",
          // On the header, not at 28% of the height: there it landed on the
          // question's own words on a tall phone.
          top:"calc(env(safe-area-inset-top, 0px) + 46px)",
          left:"50%",
          transform:"translate(-50%, -50%)",
          background:"linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)",
          color:"#1a1a1a",
          padding:"10px 22px",
          borderRadius:100,
          fontSize:13,
          fontWeight:900,
          letterSpacing:0.2,
          boxShadow:"0 8px 32px rgba(251, 191, 36, 0.5), 0 2px 8px rgba(0,0,0,0.3)",
          zIndex:501,
          pointerEvents:"none",
          fontFamily:"'Inter',sans-serif",
          animation:"hardRightBadge 1.5s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        }}>
          {t("quiz.hardNailed")}
        </div>
      )}
      {/* ── desktop-web-refresh (Quiz #02): >=1024 chrome. Render-always,
          CSS-revealed (base display:none). The mobile chrome below (.q-top,
          .streak-bar, .timer-row, .q-tag) is hidden at desktop instead; the
          play area is centered via the .qd-play display:contents→block wrapper.
          All of it is display:none < 1024, so mobile is byte-identical. ── */}
      <div className="qd-topbar">
        <div className="qd-topbar-l">
          <span className="qd-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="7.5"></circle><path d="M12 13V9M9.5 2.5h5"></path></svg>
            {qdBadge}
          </span>
          {qdCat && <span className="qd-cat">{qdCat}</span>}
        </div>
        <div className="qd-topbar-r">
          <span className="qd-counter">{qdCounter}</span>
          <button className="qd-close" onClick={() => { if (idx === 0) { onBack(); return; } setShowQuit(true); }} aria-label={t("quiz.quitAria")}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18"></path></svg>
          </button>
        </div>
      </div>
      <div className="qd-progress" aria-hidden="true"><div className="qd-progress-fill" style={{ width: `${qdPct}%` }} /></div>

      <div className="qd-play">
      <div className="q-top">
        <button className="back-btn" onClick={() => {
          if (idx === 0 && (!timed || !armed)) { onBack(); return; }
          setShowQuit(true);
        }} aria-label={t("game.goBack")}><BackArrow /></button>
        {mode === "survival" ? (
          <div style={{flex:1}} />
        ) : (
          <div className="prog-pips" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <i key={i} className={i < marks.length ? (marks[i] ? "ok" : "no") : (i === marks.length ? "now" : "")} />
            ))}
          </div>
        )}
        <div className="q-top-right">
          {/* Rendered even at 0, just invisible. Mounting it on the first
              correct answer shrank the progress track mid-quiz — the bar
              visibly jumped sideways at exactly the moment the user was
              watching it for feedback. Reserve the space instead. */}
          <span className="q-score-live" aria-hidden={score === 0 || undefined} style={score === 0 ? {visibility:"hidden"} : undefined}>{score}<span className="q-score-tick"> ✓</span></span>
          <span className="q-ctr">{mode === "survival" ? t("quiz.qTight", { n: idx + 1 }) : `${idx + 1}/${total}`}</span>
          {onHowToPlay && <button className="icon-btn" onClick={onHowToPlay} aria-label={t("game.howTo")} title={t("game.howTo")}>?</button>}
        </div>
        {/* Over the header row, absolutely placed so nothing reflows (28 Oct 2026:
            as position:fixed at a guessed 66px it sat on the question card's edge). */}
        {streakBeat > 0 && (
          <div className="streak-beat" role="status"><Flame size={14} strokeWidth={2.4} aria-hidden="true" /> {t("quiz.inARow", { n: streakBeat })}</div>
        )}
      </div>

      {mode === "survival" && (
        <div className="streak-bar">
          <div className="streak-n"><Flame size={18} strokeWidth={2.4} aria-hidden="true" />{streak}</div>
          <div className="streak-info">
            {/* At nought this said "Survival Mode" in amber beside a flame and a
                zero: the mode's name, on the mode's own screen, read as a score
                of "0 Survival Mode". The rule is what a first run needs. */}
            <strong className={streak === 0 ? "is-rule" : undefined}>{t(streak === 0 ? "quiz.survRule" : streak === 1 ? "quiz.surv1" : streak < 5 ? "quiz.surv2" : streak < 10 ? "quiz.surv5" : "quiz.surv10")}</strong>
            {survivalBest > 0 && <span style={{fontSize:11,color:"var(--t3)",marginLeft:6}}>{t("quiz.pb", { n: survivalBest })}</span>}
            {isNewBest(streak, survivalBest) && <span style={{fontSize:11,color:"var(--gold)",marginLeft:4,fontWeight:700}}>{t("quiz.newPb")}</span>}
          </div>
        </div>
      )}

      {timed && !isTyped && (
        <div className="timer-row">
          <div className="timer-track">
            <div className="timer-fill" style={{
              width:`${(timeLeft/timerDuration)*100}%`,
              background: (timeLeft/timerDuration) > 0.5 ? "var(--accent)" : (timeLeft/timerDuration) > 0.25 ? "var(--gold)" : "var(--red)",
              // Phase 6b Issue B: suppress CSS width transition when
              // timeLeft jumps UP (post-answer reset to timerDuration).
              // Drain direction (decrement) keeps the .timer-fill class
              // transition for smooth animation.
              transition: timeLeft > prevTimeLeftRef.current ? 'none' : undefined,
            }}/>
          </div>
          <span className={`timer${(timeLeft/timerDuration)<=0.25?" urgent":""}`}>{timeLeft}s</span>
        </div>
      )}

      {/* Screen-reader countdown — announces only at thresholds (10s/5s/time's
          up), never every second, so AT users know time is draining in timed
          modes without a chatty per-second read. (medical accessibility HIGH.) */}
      <div className="sr-only" role="timer" aria-live="assertive" aria-atomic="true">
        {timed && !isTyped ? (timeLeft === 10 || timeLeft === 5 ? t("quiz.secsLeft", { n: timeLeft }) : timeLeft === 0 ? t("quiz.timesUp") : "") : ""}
      </div>

      {/* desktop-web-refresh (Quiz #02): streak · circular timer ring · correct.
          Desktop-only (base display:none); reuses the live streak/score/timeLeft
          state that drives the mobile chrome, so the two never disagree. */}
      <div className="qd-meta" aria-hidden="true">
        <span className="qd-pill qd-pill-streak"><span className="qd-pill-ic"><Flame size={13} strokeWidth={2.4} aria-hidden="true" /></span>{t("quiz.streak", { n: streak })}</span>
        {timed && !isTyped ? (
          <div className="qd-ring">
            <svg width="78" height="78" viewBox="0 0 78 78">
              <circle cx="39" cy="39" r="33" fill="none" stroke="#242730" strokeWidth="7"></circle>
              <circle cx="39" cy="39" r="33" fill="none" stroke={qdRingColor} strokeWidth="7" strokeLinecap="round"
                strokeDasharray={QD_RING_C} strokeDashoffset={QD_RING_C * (1 - qdRatio)}
                transform="rotate(-90 39 39)"
                style={{ transition: timeLeft > prevTimeLeftRef.current ? "none" : "stroke-dashoffset 0.9s linear, stroke 0.3s ease" }} />
            </svg>
            <span className="qd-ring-n">{timeLeft}</span>
          </div>
        ) : null}
        <span className="qd-pill qd-pill-correct"><span className="qd-pill-num">{score}</span>{t("quiz.correctWord")}</span>
      </div>
      <div className="qd-eyebrow" aria-hidden="true">{t("quiz.question", { n: idx + 1 })}</div>

      <div key={idx} className="q-card q-fade" style={qCardStyle(q.cat)}>
        {/* ⚠️ COLOUR IS DERIVED, NOT A CSS CLASS. The `.cat-* .q-tag` block
            that used to colour this was a THIRD hand-kept list of competition
            colours and it disagreed with the card and the picker on every one
            of them — La Liga and the Bundesliga were swapped outright, so a
            red LA LIGA chip sat under an orange LAL tile on the same screen.
            catColour() resolves the card's own colour; lift() keeps a dark
            brand hue readable on the dark chip. */}
        {/* A club round already names the club in the header above; a second
            "CLUB QUIZ" chip on every card said it twice (sim tour, 27 Oct). */}
        {q.cat !== "ClubQuiz" && <div className="q-tag" style={qTagStyle(q.cat)}>{chipLabel(t, q.cat)}</div>}
        {/* noBreakScores: display only (keeps "6-1" on one line); q.q itself is untouched. */}
        <div className="q-text" style={{fontSize:18}}>{noBreakScores(qv.q)}</div>
      </div>

      {isTF ? (
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:8}}>
          {[true, false].map(val => {
            const isAnswered = selected !== null;
            // T/F answers stored as either boolean (TF_STATEMENTS) or number (QB: a:1/0)
            const qAsBool = q.a === true || q.a === 1;
            const isCorrect = val === qAsBool;
            const isChosen = selected === (val ? 1 : 0);
            // Pre-answer: neutral — no colour bias toward TRUE or FALSE
            let bg = "var(--s1)";
            let border = "2px solid var(--border)";
            let color = "var(--t1)";
            if (isAnswered) {
              if (isCorrect) { bg = "var(--green)"; border = "2px solid var(--green)"; color = "#fff"; }
              else if (isChosen) { bg = "var(--red)"; border = "2px solid var(--red)"; color = "#fff"; }
              else { bg = "var(--s2)"; border = "2px solid var(--border)"; color = "var(--t3)"; }
            }
            return (
              <button key={`${idx}-${val}`} disabled={isAnswered}
                onClick={() => { haptic("select"); handleMCQ(val ? 1 : 0); }}
                onPointerDown={e => { if (!isAnswered) e.currentTarget.style.transform = "scale(0.97)"; }}
                onPointerUp={e => { e.currentTarget.style.transform = ""; }}
                style={{padding:"20px 8px",fontSize:17,fontWeight:800,borderRadius:16,
                  background:bg,border,color,cursor:isAnswered?"default":"pointer",transition:"all 0.2s",fontFamily:"inherit",
                  opacity: isAnswered && !isCorrect && !isChosen ? 0.55 : 1}}>
                {isAnswered && isCorrect ? "✓ " : isAnswered && isChosen && !isCorrect ? "✗ " : ""}{t(val ? "quiz.true" : "quiz.false")}
              </button>
            );
          })}
        </div>
      ) : !isTyped ? (
        <div className="opts">
          {qv.o.map((opt, i) => {
            const answered = selected !== null;
            const isCorrect = i === q.a;
            const isChosen = i === selected;
            let cls = "opt";
            if (answered) {
              if (isCorrect) cls += " correct";
              else if (isChosen) cls += " wrong";
              else cls += " neutral-after";
            }
            const icon = answered && isCorrect ? "✓" : answered && isChosen ? "✗" : LETTERS[i];
            return (
              // Measured 2026-07-28: after answering, all four options became
              // `disabled`, and a disabled button is a guaranteed dead click —
              // one of the two sources behind Clarity's 176 dead clicks (149 in
              // /play). Users tap the answered card expecting it to advance, so
              // now it does. aria-disabled (not `disabled`) keeps the control
              // focusable and clickable while still announcing it as unavailable
              // for answering; the paired CSS rules key off it for cursor/hover.
              <button key={`${idx}-${i}`} className={cls} aria-disabled={answered || undefined}
                onClick={() => {
                  if (!answered) { handleMCQ(i); return; }
                  if (showNext) doAdvance(showNext.ns, showNext.nb, showNext.correct);
                }}
                onPointerDown={e => { if (!answered) e.currentTarget.style.transform = "scale(0.97)"; }}
                onPointerUp={e => { e.currentTarget.style.transform = ""; }}
                onPointerLeave={e => { e.currentTarget.style.transform = ""; }}
              >
                <span className="opt-l">{icon}</span>{noBreakScores(opt)}
              </button>
            );
          })}
        </div>
      ) : (
        <TypedInput key={idx} question={q} diff={diff} hintsEnabled={hintsEnabled} onAnswer={(correct, userText) => {
          // ⚠️ iOS WKWebView strands the keyboard if a focused input unmounts
          // (key={idx} remounts on advance; Results replaces it on the last
          // question). Blur on submit — the reveal phase wants the keyboard
          // down anyway so the explanation is visible. Same fix as Trail.
          try { document.activeElement?.blur?.(); } catch {}
          setTypedResult(correct ? "correct" : "wrong");
          if (correct && q.diff === "hard") {
            haptic("hardCorrect");
            setHardRightBurst(true);
            if (hardRightBurstTimerRef.current) clearTimeout(hardRightBurstTimerRef.current);
            hardRightBurstTimerRef.current = setTimeout(() => setHardRightBurst(false), TIMINGS.ANSWER_REVEAL);
          }
          registerAnswer(correct, userText, -1);
        }} />
      )}

      {/* Verdict BEFORE explanation. These two used to be the other way round
          here while TrueFalseScreen rendered verdict-then-explanation — the
          same two pieces of information in opposite orders in one app. Verdict
          first is also the right reading order: the outcome, then the reason
          for it, then the way forward.

          role="status" is polite by implication — NOT assertive, which the quiz
          timer already owns; two assertive regions would clobber each other. */}
      {answered && (() => {
        // timedOut wins over the index comparison — see the state declaration.
        const gotIt = !timedOut && (isTF
          ? ((selected === 1) === (q?.a === true || q?.a === 1))
          : (selected === q?.a || typedResult === "correct"));
        return (
          // ⚠️ HEARD, NOT SEEN, WHEN A ROW ALREADY SAYS IT. The green or red answer
          // row is the verdict; this banner under it was the same shape and
          // size as an answer and read as a fifth one (Alex's recording of
          // his own Daily 7, 12 Oct 2026), and its 50pt is part of what makes
          // the page jump. It stays for a screen reader, and it stays visible
          // when no row can carry the news: time ran out, or a typed answer.
          <div role="status" className={`feedback ${gotIt ? "correct" : "wrong"}${!timedOut && !isTyped ? " sr-only" : ""}`}>
            <span style={{flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{
              gotIt ? t("quiz.right")
                : timedOut ? t("quiz.timesUp")
                : isTyped ? `✗ ${q.typed_a}`
                : t("quiz.wrong")
            }</span>
          </div>
        );
      })()}

      {/* Shown whether they got it right or wrong. It used to be wrong-only —
          so the hand-written explanations that are the whole differentiator
          only ever appeared as a consolation prize, and a player on a good run
          never saw one. 75% of the bank carries an explanation; getting it
          right is exactly when someone wants the story behind it.

          ⚠️ AND IT HAS TO BE SEEN, which is a separate problem from being
          rendered. `.next-btn-primary` is position:sticky (bottom:16px,
          z-index:5) so that the CTA is always reachable — correct on its own
          terms, but it means that on ARRIVAL the green button floats directly
          over the explanation and clips it mid-sentence. Observed on an iPhone
          17 simulator, 2026-08-23: "...making the display all" and then the
          button. The text was reachable by scrolling, but nothing told the
          player it was there, and the obvious action — the big green Next —
          skips it.
          That matters more here than it would elsewhere: the explanations are
          the differentiator no measured competitor has. Routing players past
          them by default wastes the one thing that earns a return visit.
          So the panel scrolls itself into view. */}
      {answered && qv?.hint && (
        <div ref={whyRef} style={{
          marginTop:10,
          padding:"10px 14px",
          background:"var(--s1)",
          border:"1px solid var(--border)",
          borderRadius:10,
          fontSize:13,
          lineHeight:1.5,
          color:"var(--t2)",
          animation:"fadeIn 0.4s ease-out"
        }}>
          <div style={{fontSize:10,fontWeight:700,color:"var(--t3)",letterSpacing:0.2,fontFamily:"'Inter',sans-serif",marginBottom:4,display:"flex",alignItems:"center",gap:4}}><Lightbulb size={11} strokeWidth={2.5} aria-hidden="true" /> {t("quiz.why")}</div>
          <div>{qv.hint}</div>
        </div>
      )}
      {/* THE REPORT LINK LIVES IN THE FOOTER (review A4, 2026-09-07).
          It used to precede the footer in flow, which read correctly in source
          and failed on screen: measured at 375x812 on a real Classic question,
          the link sat at y741-785 while the pinned footer occupied 722-812, so
          document.elementFromPoint at the link's own centre returned
          .next-btn-primary. Tapping the visible "Report a problem" advanced the
          question instead — you lost your place rather than reporting. They
          were sharing one band, so no z-index or pointer-events change could
          separate them; only not overlapping does.
          It is a distinct quiet ROW above the primary now, not a target beneath
          it, which is what A4 asked for in the first place. */}
      {answered && showNext && (
        <div className="q-sticky-foot">
        {answered && onReport && (() => {
          const rkey = q?._histKey || (q?.id != null ? String(q.id) : q?.q);
          return (
            <ReportButton
              // ⚠️ key is load-bearing. This element keeps its position in the
              // tree while `q` changes, so without it question 2 would inherit
              // question 1's "reported" state. The old code needed a keyed Set
              // for exactly this reason; remounting per question is simpler and
              // cannot go stale.
              key={rkey}
              onReport={onReport}
              idle={<><Flag size={13} strokeWidth={2.4} aria-hidden="true" /> {t("quiz.report")}</>}
              idleColor="var(--t3)"
              // A thunk, so picked/correct are read at press time rather than
              // recomputed on every render of the question.
              info={() => {
                const picked = isTF
                  ? (selected === 1 ? "True" : selected === 0 ? "False" : null)
                  : (typeof selected === "number" && Array.isArray(q?.o) ? q.o[selected] : null);
                const correct = isTF
                  ? ((q?.a === true || q?.a === 1) ? "True" : "False")
                  : (Array.isArray(q?.o) && typeof q?.a === "number" ? q.o[q.a] : (q?.typed_a || null));
                return { id: q?.id, q: q?.q, picked, correct, mode };
              }}
              // Was 12px var(--t3) — our DIMMEST token — borderless, on a screen
              // that auto-advances. Zero reports were ever filed. A control the
              // player cannot find is the same as no control, and playtesters have
              // a far better hit rate on real question defects than any audit we
              // run, so this is the highest-value thing on the screen after the
              // answer itself. Now t2 on a bordered chip at 13px, and a 44px min
              // height so it clears the touch-target floor.
              // ⚠️ Demoted 2026-08-23. A bordered chip sitting directly beneath
              // the primary CTA gave a RARE action the second-most prominent
              // position on the busiest screen in the app, competing with Next
              // for the same downward glance. It is a safety valve, not a step
              // in the flow. Now plain text at --t3: still a 44px tap target,
              // still perfectly findable by someone who wants it, no longer
              // shouting at everyone who does not.
              style={{
                display:"block", margin:"16px auto 0", padding:"12px 14px", minHeight:44,
                background:"transparent", border:"none", borderRadius:10,
                fontSize:12.5, fontWeight:600,
              }}
            />
          );
        })()}
        {/* Sticky FOOTER, not a sticky button (review 2026-09-06, A3/A4): the
            pinned button used to sit flat over the last "Why?" box, and "Report a
            problem" sat under it where mis-taps landed. The footer fades what it
            covers, and the report link now precedes it in flow. */}
          <button
            className="next-btn-primary"
            onClick={() => doAdvance(showNext.ns, showNext.nb, showNext.correct)}
          >
            {t(idx + 1 >= total ? "quiz.results" : "quiz.next")}
          </button>
        </div>
      )}
      </div>{/* /.qd-play */}

      {quitSheet}
    </div>
    </>
  );

  // ── THE PHONE (under 1024): the approved drawing. ──────────────────────────
  // The answer's handlers, the timer, the records and the advance are the same
  // calls as above, word for word; only the markup and its classes differ. The
  // tiles keep the class "opt" (and "correct", "wrong", "neutral-after") because
  // the e2e specs find answers by it and app.css gives the right answer its pop
  // and a wrong one its shake: the moment is today's (no new motion).
  const lastQ = idx + 1 >= total;
  const ratio = timed ? Math.max(0, Math.min(1, timeLeft / timerDuration)) : 1;
  // The bar's own thresholds, unchanged: green over half, yellow over a quarter, then red.
  const ringColor = ratio > 0.5 ? "var(--accent)" : ratio > 0.25 ? "var(--gold)" : "var(--red)";
  // The club's own colour in a club quiz (its questions are all filed under
  // "ClubQuiz"), the question's topic's everywhere else.
  const cardStyle = club ? clubCardStyle(club.color) : questionCardStyle(q.cat);
  const survival = mode === "survival";
  const daily = mode === "daily";
  // Survival is endless, so its header has no count, and its card keeps its
  // first line: the question's topic with its flag or icon, or the mode's own
  // where there is none or where the topic would answer the question
  // (quizTopicMarks.js says why).
  const quietTopic = survival && topicAnswersQuestion(q, chipLabel(t, q.cat));
  const flag = quietTopic ? null : QUIZ_LEAGUE_FLAGS[q.cat];
  const TopicIcon = quietTopic ? null : (QUIZ_TOPIC_ICONS[q.cat] || (q.cat === "Legends" ? LEGENDS_ICON : null));
  const LeadIcon = TopicIcon || Heart;
  const back = () => {
    if (idx === 0 && (!timed || !armed)) { onBack(); return; }
    setShowQuit(true);
  };
  // The steps say in words what their colours say: where you are and how many
  // are right (the running score that sat beside "1/10" before).
  const steps = !survival && (
    <div className="qq-steps is-row" role="img" aria-label={t("quiz.stepsAria", { n: idx + 1, total, right: score })}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < marks.length ? (marks[i] ? (answered && i === marks.length - 1 ? "ok is-new" : "ok") : "no") : (i === marks.length && !answered ? "cur" : "")} />
      ))}
    </div>
  );
  // The ring only where the engine runs a clock (the same test as the bar it
  // replaced), and only until the answer is in, as drawn. The seconds are its
  // text; the sentence is for a screen reader.
  const ring = timed && !isTyped && !answered && (
    <span className="qq-ring">
      <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
        <circle cx="19" cy="19" r="15" fill="none" stroke="#1E222C" strokeWidth="3.5" />
        <circle cx="19" cy="19" r="15" fill="none" stroke={ringColor} strokeWidth="3.5" strokeLinecap="round"
          strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - ratio)} transform="rotate(-90 19 19)"
          style={{ transition: timeLeft > prevTimeLeftRef.current ? "none" : "stroke-dashoffset 0.9s linear, stroke 0.3s ease" }} />
      </svg>
      <b aria-hidden="true">{timeLeft}</b>
      <span className="sr-only">{t("quiz.secsLeft", { n: timeLeft })}</span>
    </span>
  );
  const beat = streakBeat > 0 && (
    <div className="streak-beat" role="status"><Flame size={14} strokeWidth={2.4} aria-hidden="true" /> {t("quiz.inARow", { n: streakBeat })}</div>
  );
  const help = onHowToPlay && (
    <button className="gh-tile" onClick={onHowToPlay} aria-label={t("game.howTo")} title={t("game.howTo")}><CircleHelp size={20} strokeWidth={2.2} aria-hidden="true" /></button>
  );
  // What the player chose: the league or the theme, else the mode. Never the
  // question's own topic, which could answer it (lib/quizTopicMarks.js).
  // Daily 7 is the header's name, so its line is the count alone; a club is
  // too, so its line says what kind of round it is.
  const chosen = daily ? "" : club ? t("quiz.clubQuiz") : quizLabel || (MODE_TOPIC[mode] ? t(MODE_TOPIC[mode]) : "");
  const title = club ? <ClubName club={club} /> : daily ? "Daily 7" : t(survival ? "home.mode.survival" : "home.quiz.title");
  const reportInfo = () => {
    const picked = isTF
      ? (selected === 1 ? "True" : selected === 0 ? "False" : null)
      : (typeof selected === "number" && Array.isArray(q?.o) ? q.o[selected] : null);
    const correct = isTF
      ? ((q?.a === true || q?.a === 1) ? "True" : "False")
      : (Array.isArray(q?.o) && typeof q?.a === "number" ? q.o[q.a] : (q?.typed_a || null));
    return { id: q?.id, q: q?.q, picked, correct, mode };
  };

  // THE REVEAL (2 Dec 2026; quizQuestion.css, "THE ANSWER REVEAL"). One verdict for the tiles,
  // the card, the steps and the panel: right (your own right answer), miss, or out (of time).
  const verdict = !answered ? "" : gotIt ? "right" : timedOut ? "out" : "miss";
  const VerdictIcon = gotIt ? Check : timedOut ? Timer : X;

  return (
    <div ref={wrapRef} className={`quiz-wrap qq${verdict ? ` is-rev is-${verdict}` : ""}`}>
      {hardRightBurst && <HardRightBurst />}
      {/* The trophy is lucide's, not the 🏆 emoji the wide window still prints. */}
      {hardRightBurst && <div className="qq-hard"><Trophy size={14} strokeWidth={2.6} aria-hidden="true" />{t("quiz.hardNailedTxt")}</div>}

      {/* The header, then the steps in a row of their own. A round with a clock
          keeps the ring's place all the way through, so nothing beside it moves. */}
      <div className="qq-top">
        <GameHeader title={title} onBack={back} backLabel={t("game.goBack")}
          slot={<>{help}{roundTimed && <span className="qq-slot">{ring}</span>}</>}>
          {survival ? <SurvivalLine streak={streak} best={survivalBest} /> : <RoundLine topic={chosen} n={idx + 1} total={total} />}
        </GameHeader>
        {beat}
      </div>
      {steps}

      <div className="sr-only" role="timer" aria-live="assertive" aria-atomic="true">
        {timed && !isTyped ? (timeLeft === 10 || timeLeft === 5 ? t("quiz.secsLeft", { n: timeLeft }) : timeLeft === 0 ? t("quiz.timesUp") : "") : ""}
      </div>

      {/* The card: the topic's coloured edge (Alex: keep it) and a soft wash of
          the same colour (lib/questionAccent.js, or lib/clubCard.js); in Survival
          its mark and name and "Q 3"; then the question at 20/700 on 1.42, the
          live screen's lighter type. */}
      <section key={idx} className={`qq-card q-fade${cardStyle ? " has-k" : ""}${club ? " is-club" : ""}`} style={cardStyle}>
        {survival && <div className="qq-cat">
          {flag
            ? <img className="qq-flag" src={`/${flag}`} width="26" height="18" decoding="async" alt="" aria-hidden="true" onError={(e) => { e.currentTarget.style.display = "none"; }} />
            : <span className="qq-lead" aria-hidden="true"><LeadIcon size={18} strokeWidth={2.1} /></span>}
          <span className="qq-cat-n">{flag || TopicIcon ? chipLabel(t, q.cat) : t("home.mode.survival")}</span>
          <span className="q-ctr qq-n">{t("quiz.q", { n: idx + 1 })}</span>
        </div>}
        {/* noBreakScores: display only (keeps "6-1" on one line); q.q itself is untouched. */}
        <h2 ref={qRef} className="qq-q">{noBreakScores(qv.q)}</h2>
      </section>

      {isTF ? (
        // True or false: the same filled tiles, two of them, in today's order.
        <div className="qq-os">
          {[true, false].map((val, k) => {
            const isAnswered = selected !== null;
            // T/F answers stored as either boolean (TF_STATEMENTS) or number (QB: a:1/0)
            const qAsBool = q.a === true || q.a === 1;
            const isCorrect = val === qAsBool;
            const isChosen = selected === (val ? 1 : 0);
            const st = !isAnswered ? "" : isCorrect ? " is-ok" : isChosen ? " is-no" : " is-dim";
            return (
              // Sentence case and an empty well, no A or B (3 Dec 2026, Alex: "alright go ahead"); an
              // answered tile advances on a tap, as a multiple-choice one does.
              <button key={`${idx}-${val}`} className={`qq-o is-tf${st}`} aria-disabled={isAnswered || undefined}
                onClick={() => {
                  if (!isAnswered) { haptic("select"); handleMCQ(val ? 1 : 0); return; }
                  if (showNext) doAdvance(showNext.ns, showNext.nb, showNext.correct);
                }}
                onPointerDown={e => { if (!isAnswered) e.currentTarget.style.transform = "scale(0.97)"; }}
                onPointerUp={e => { e.currentTarget.style.transform = ""; }}
                onPointerLeave={e => { e.currentTarget.style.transform = ""; }}>
                <span className="qq-w">{isAnswered && isCorrect ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : isAnswered && isChosen ? <X size={16} strokeWidth={3} aria-hidden="true" /> : null}</span>
                <span className="qq-ot">{t(val ? "quiz.trueWord" : "quiz.falseWord")}</span>
              </button>
            );
          })}
        </div>
      ) : !isTyped ? (
        <div className="qq-os">
          {qv.o.map((opt, i) => {
            const answered = selected !== null;
            const isCorrect = i === q.a;
            const isChosen = i === selected;
            let cls = "opt qq-o";
            if (answered) {
              if (isCorrect) cls += " correct";
              else if (isChosen) cls += " wrong";
              else cls += " neutral-after";
            }
            return (
              // A tap on an answered tile advances, as before (see the wide branch).
              <button key={`${idx}-${i}`} className={cls} aria-disabled={answered || undefined}
                onClick={() => {
                  if (!answered) { handleMCQ(i); return; }
                  if (showNext) doAdvance(showNext.ns, showNext.nb, showNext.correct);
                }}
                onPointerDown={e => { if (!answered) e.currentTarget.style.transform = "scale(0.97)"; }}
                onPointerUp={e => { e.currentTarget.style.transform = ""; }}
                onPointerLeave={e => { e.currentTarget.style.transform = ""; }}
              >
                <span className="qq-w">{answered && isCorrect ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : answered && isChosen ? <X size={16} strokeWidth={3} aria-hidden="true" /> : LETTERS[i]}</span>
                <span className="qq-ot">{noBreakScores(opt)}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <TypedInput key={idx} question={q} diff={diff} hintsEnabled={hintsEnabled} onAnswer={(correct, userText) => {
          // Blur on submit: iOS strands the keyboard otherwise (see the wide branch).
          try { document.activeElement?.blur?.(); } catch {}
          setTypedResult(correct ? "correct" : "wrong");
          if (correct && q.diff === "hard") {
            haptic("hardCorrect");
            setHardRightBurst(true);
            if (hardRightBurstTimerRef.current) clearTimeout(hardRightBurstTimerRef.current);
            hardRightBurstTimerRef.current = setTimeout(() => setHardRightBurst(false), TIMINGS.ANSWER_REVEAL);
          }
          registerAnswer(correct, userText, -1);
        }} />
      )}

      {/* The "+1" of a right answer, on its way from your tile to your step. Decoration: the
          verdict below says it in words. */}
      {fly && gotIt && <span key={`fly-${idx}`} className={`qq-fly${fly.stay ? " is-stay" : ""}`} aria-hidden="true" style={fly.style} onAnimationEnd={() => setFly(null)}>{PLUS_ONE}</span>}

      {/* The verdict panel, pinned to the bottom: the icon and the word (seen now on every
          answer, and still a status for a screen reader), a typed miss's answer, the question's
          own explanation with no "Why?" over it, the flag in the corner, then the one solid
          Next. The old verdict line, the "Why?" card and the foot are not drawn on a phone. */}
      {answered && showNext && (
        <div ref={panelRef} className="qq-panel">
          <div role="status" className="qq-v">
            <span className="qq-v-i"><VerdictIcon size={18} strokeWidth={timedOut ? 2.6 : 3} aria-hidden="true" /></span>
            <span className="qq-v-w">
              <b className="qq-v-t">{t(gotIt ? "quiz.rightWord" : timedOut ? "quiz.timesUp" : "quiz.wrongWord")}</b>
              {isTyped && !gotIt && q?.typed_a && <span className="qq-v-a">{rich(t("quiz.theAnswer"), { answer: <strong>{q.typed_a}</strong> })}</span>}
            </span>
          </div>
          {/* A scrolling region must be reachable from a keyboard, so it takes focus only then. */}
          {qv?.hint && <p ref={hintRef} className={`qq-v-why${hintMore ? " is-more" : ""}`} tabIndex={hintScrolls ? 0 : undefined}
            onScroll={(e) => { const h = e.currentTarget; setHintMore(h.scrollTop + h.clientHeight < h.scrollHeight - 1); }}>{qv.hint}</p>}
          {onReport && (
            <ReportButton
              key={q?._histKey || (q?.id != null ? String(q.id) : q?.q)}
              onReport={onReport}
              idle={<><Flag size={18} strokeWidth={2.2} aria-hidden="true" /><span className="sr-only">{t("quiz.report")}</span></>}
              sending={<><Flag size={18} strokeWidth={2.2} aria-hidden="true" /><span className="sr-only">{t("report.sending")}</span></>}
              done={<><Check size={18} strokeWidth={2.6} aria-hidden="true" /><span className="sr-only">{t("report.done")}</span></>}
              idleColor="var(--t3)"
              info={reportInfo}
              style={{
                position:"absolute", top:6, right:6, display:"grid", placeItems:"center",
                width:44, height:44, minHeight:44, margin:0, padding:0,
                background:"transparent", border:"none", borderRadius:12,
              }}
            />
          )}
          <button
            className="next-btn-primary qq-next"
            onClick={() => doAdvance(showNext.ns, showNext.nb, showNext.correct)}
          >
            {t(lastQ ? "quiz.resultsGo" : "quiz.nextGo")}<ArrowRight size={18} strokeWidth={2.6} aria-hidden="true" />
          </button>
        </div>
      )}

      {quitSheet}
    </div>
  );
}

