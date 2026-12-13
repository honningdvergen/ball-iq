// First-run onboarding — extracted from App.jsx on 2026-09-06 (review E16, brick 7).
import { supabase } from "../supabase.js";
import * as Sentry from "@sentry/react";
import { Check, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../lib/feedback.js";
import { loopEvent } from "../lib/funnel.js";
import { useT } from "../i18n/index.js";

// ─── ONBOARDING ───────────────────────────────────────────────────────────────
// ONE step, shown once per device after auth. Persists:
//   biq_onboarded    — "1" once completed OR skipped
//
// It has been trimmed twice, both times by deleting a screen that talked ABOUT
// the app instead of being it:
//
//   1. A pure-copy "Welcome to Ball IQ" step (which also had no skip control).
//   2. A "How's your football knowledge?" self-assessment. Its entire payload
//      was seeding biq_settings.defaultDiff — a setting that already lives in
//      Settings, only affects Classic, and that people are bad at choosing for
//      themselves before they have played a single question. Everyone now
//      starts on medium (what skippers already got) and moves it once they have
//      an opinion worth having. Activation, not configuration, is the thing
//      this screen is fighting for: it sits between "opened the app" and
//      "played anything", which is exactly where our funnel leaks.
//
// What survives is a question, because a question is the product.
//
// Legacy note: biq_skill_level is no longer written. It is still in the
// sign-out clear list in useAuth.jsx so devices carrying the old value shed it.
//
// One easy, universally-fun taster so a brand-new player tastes the trivia
// within seconds — kept deliberately light (still fully skippable, no login).
// Reviewer-facing first impression (App Review sees this screen on every fresh
// install) — keep it 100% free of competition/tournament branding.
export const ONBOARD_SAMPLE = { q: "Who has scored the most goals in men's international football?", o: ["Lionel Messi", "Cristiano Ronaldo", "Pelé", "Neymar"], a: 1 };

// Whatever the player already did to index.html's pre-boot shell.
//
// ⚠️ READ, NEVER CONSUME. This deleted the value on read for one revision, on
// the reasoning that a second adoption would replay a stale tap. It does the
// opposite: StrictMode mounts, unmounts and REMOUNTS, and the remount gets a
// fresh ref — so mount #1 ate the pick and mount #2, the one that stays on
// screen, found nothing and rendered unanswered. Caught by driving a real
// browser; every unit assertion still passed, because both halves were
// individually correct and only their ORDER was wrong.
//
// Re-reading is harmless: the value describes a tap made seconds ago in this
// same page load, so adopting it twice adopts the same truth twice. The one
// thing that must not repeat is the side-effecting skip/start replay, which
// carries its own module-level latch below.
export function readPrebootPick() {
  try {
    return (typeof window !== 'undefined' ? window.__biqPreboot : null) || null;
  } catch { return null; }
}

// The skip/start replay writes localStorage, fires a funnel event and leaves
// the screen — once per page load, no matter how many times React mounts it.
export let prebootActReplayed = false;

// The key letters on the four tiles, as on the Quiz's (App.jsx LETTERS; not
// imported, because App.jsx imports this file).
const KEYS = ["A", "B", "C", "D"];

// ─── THE FIRST SCREEN FITS ITS PHONE (round 2, 3 Dec 2026) ───────────────────
// Today's composition is kept: the mark at the top, the group (title, question,
// tiles, verdict) centred in the space between it and the buttons, which are
// held at the bottom. When the group does not fit (large text, small phones),
// in this order (Alex on the large-text drawing: "too crammed"):
//   1. The room under the step is the buttons' measured height + 8, so the
//      centred group never sits under them.
//   2. Tighten, only when the step overflows: the same rhythm, smaller
//      (.onboard-step.is-tight in app.css). Decided with the class off, and
//      never taken off again because the tightened screen now fits.
//   3. Only if the verdict still ends under the buttons after an answer,
//      scroll, and only to a clean edge: the mark's top, a title line, a
//      question line or a tile, 6 below the step's top (a second line of a
//      block at the top itself, so no sliver of the line above shows; the
//      step's 6px soft top edge in app.css takes the rest). The smallest such scroll
//      that clears the verdict (so the mark stays whenever it can), never past
//      the right answer's tile.
// Measured, not computed: large text is CSS zoom, where a unit of scrollTop and
// a pixel of getBoundingClientRect are not the same size, so the scroll moves,
// measures how far a tile really went, and corrects.
//
// ⚠️ index.html's pre-boot shell runs a copy of this (ES5, no app code there
// yet). Change one, change the other, or an answered shell jumps on handover.
export function fitSample(wrap, step, act, { recheck = false } = {}) {
  if (!wrap || !step || !act) return;
  step.style.paddingBottom = ""; // any room settleSample added last time
  wrap.style.setProperty("--ob-room", `${Math.ceil(act.offsetHeight) + 8}px`);
  if (recheck) step.classList.remove("is-tight");
  if (!step.classList.contains("is-tight") && step.scrollHeight > step.clientHeight + 1) step.classList.add("is-tight");
  settleSample(step, act);
}

export function settleSample(step, act) {
  const fb = step.querySelector(".onboard-sample-fb");
  const right = step.querySelector(".onboard-sample-opt.correct");
  if (!fb || !right || !fb.textContent.trim()) return;
  // From the top every time, so a second run (the fonts, a resize) lands on
  // the same edge instead of adding to the first scroll.
  step.scrollTop = 0;
  const R = (el) => el.getBoundingClientRect();
  const need = R(fb).bottom - (R(act).top - 4);
  if (need <= 0) return;
  const st = R(step).top;
  const lineTops = (el) => {
    const out = [];
    if (!el) return out;
    const r = document.createRange();
    r.selectNodeContents(el);
    for (const q of r.getClientRects()) if (!out.some((t) => Math.abs(t - q.top) < 3)) out.push(q.top);
    return out;
  };
  const tiles = [...step.querySelectorAll(".onboard-sample-opt")];
  const mark = step.querySelector(".onboard-mark");
  // A block's first line (and the mark, and a tile) goes 6 below the edge; a
  // second line of the same block goes to the edge itself, because the line
  // above it is only a few px away and would show as a sliver.
  const lines = (el) => lineTops(el).map((t, i) => (i ? t : t - 6));
  const offs = [
    // The mark's own top is an edge too: a scroll that keeps it whole is
    // preferred whenever it clears the verdict (it is the smallest).
    ...(mark ? [R(mark).top - 6] : []),
    ...lines(step.querySelector(".onboard-title")),
    ...lines(step.querySelector(".onboard-body")),
    ...tiles.map((e) => R(e).top - 6),
  ].map((t) => t - st).filter((o) => o > 0).sort((a, b) => a - b);
  const max = R(right).top - st;
  let pick = offs.find((o) => o >= need && o <= max);
  if (pick == null) pick = offs.filter((o) => o <= max).pop() || 0;
  if (!(pick > 0.5)) return;
  const probe = tiles[0];
  const y0 = R(probe).top;
  let k = 1; // rect px per unit of scrollTop
  for (let i = 0; i < 5; i++) {
    const moved = y0 - R(probe).top;
    const left = pick - moved;
    if (Math.abs(left) < 0.5) break;
    const before = step.scrollTop;
    step.scrollTop = before + left / k;
    const after = step.scrollTop;
    if (after === before) {
      // The step has run out of room (small phones: the edge is further down
      // than the content is tall). Add the shortfall as blank room under the
      // buttons, once, rather than stop half way through a line.
      if (step.style.paddingBottom) break;
      step.style.paddingBottom = `${parseFloat(getComputedStyle(step).paddingBottom) + Math.ceil(left / k) + 2}px`;
      continue;
    }
    const got = (y0 - R(probe).top) - moved;
    if (got) k = got / (after - before);
  }
}

export function OnboardingScreen({ onDone }) {
  const t = useT();
  // ⚠️ ADOPT THE TAP THE SHELL ALREADY TOOK.
  //
  // The pre-boot shell paints this exact screen from static HTML so LCP lands
  // at first paint instead of waiting for the lazy chunk — which means for the
  // seconds before this component exists, the player is looking at a real
  // onboarding question they can tap. They now CAN tap it (index.html answers
  // and records it); this is the other half, without which the answer would
  // vanish the instant React took over and the screen would reset to unanswered
  // in front of them — a worse bug than the dead tap, because it looks like the
  // app forgot.
  const prebootRef = useRef(null);
  if (prebootRef.current === null) prebootRef.current = readPrebootPick() || {};
  const [sampleAnswered, setSampleAnswered] = useState(
    typeof prebootRef.current.opt === 'number' ? prebootRef.current.opt : null,
  );
  const answered = sampleAnswered !== null;
  const wrapRef = useRef(null);
  const stepRef = useRef(null);
  const actRef = useRef(null);
  // An answer tapped HERE (not adopted from the shell, which drew its own): the
  // verdict fades in and "Let's play" arrives (app.css, .is-new), and Skip
  // slides to its new place from where it stood (motion batch D, item 41).
  const [answeredHere, setAnsweredHere] = useState(false);
  const skipRef = useRef(null);
  const skipFrom = useRef(null);

  // Fit before the first paint and again on every answer (an answer adopted
  // from the shell included, so the handover does not jump), on a resize, and
  // when the buttons change height (the fonts arriving can wrap them).
  useLayoutEffect(() => {
    const fit = (recheck) => { try { fitSample(wrapRef.current, stepRef.current, actRef.current, { recheck }); } catch { /* older WebViews */ } };
    fit(false);
    const onResize = () => fit(true);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => fit(false)) : null;
    if (actRef.current) ro?.observe(actRef.current);
    window.addEventListener("resize", onResize);
    let cancelled = false;
    try { document.fonts?.ready?.then(() => { if (!cancelled) fit(false); }); } catch { /* ignore */ }
    return () => { cancelled = true; ro?.disconnect(); window.removeEventListener("resize", onResize); };
  }, [answered]);

  // SKIP NEVER JUMPS (13 Dec 2026, motion batch D, item 41; EMIL-ADD-REMOVE A2's
  // alternative). The green button joins the row on the answer and Skip's label
  // turns to "Look around first", so Skip lands somewhere else: left of the
  // button at 393, above it at 320, where the row wraps. Reserving the button's
  // slot from the first frame would have kept it still, but it moved Skip off
  // centre before the answer (115px at 393), so instead Skip is drawn where it
  // stood and slides to its new place (centre to centre), 240ms on the house
  // curve, starting at the tap so it is mostly clear before the button arrives 100ms later (a 100ms wait let its new label sit under the fading-in button). Under Reduce Motion it
  // simply moves.
  useLayoutEffect(() => {
    const from = skipFrom.current;
    skipFrom.current = null;
    const el = skipRef.current;
    if (!answered || !from || !el?.animate) return;
    try {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const to = el.getBoundingClientRect();
      const dx = (from.left + from.width / 2) - (to.left + to.width / 2);
      const dy = (from.top + from.height / 2) - (to.top + to.height / 2);
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
        { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    } catch { /* an older WebView: Skip simply moves */ }
  }, [answered]);

  const persistAndFinish = (startGame) => {
    try {
      localStorage.setItem("biq_onboarded", "1");
    } catch {}
    // The other end of the activation chain: onboard-done-answered vs
    // onboard-done-skipped → first-game-started (fired in the app shell).
    // Split by taster engagement because "answered the taster" is the
    // panel's hypothesis for what predicts a first game — now measurable.
    loopEvent(sampleAnswered !== null ? "onboard-done-answered" : "onboard-done-skipped");
    // Sprint #26 X2: persist to profile so the flag survives across devices.
    // Guest users (no signed-in session) stay local-only; the migration on
    // first sign-in propagates the local flag to their profile.
    try {
      supabase.auth.getUser().then(({ data }) => {
        if (data?.user?.id) {
          supabase.from('profiles')
            .update({ onboarded_at: new Date().toISOString() })
            .eq('id', data.user.id)
            .then(({ error }) => {
              // Local storage already carries the flag, so there is nothing to
              // roll back and nothing worth interrupting the player for — but
              // it must not vanish. A silent failure here costs them a second
              // onboarding on their next device.
              if (error) {
                console.warn('[onboarding] onboarded_at write failed', error.message || error);
                Sentry.captureException(error, { tags: { area: 'onboarding-flag', site: 'onboard-done' } });
              }
            })
            .catch((e) => Sentry.captureException(e, { tags: { area: 'onboarding-flag', site: 'onboard-done' } }));
        }
      });
    } catch {}
    onDone?.(startGame === true);
  };

  // Both controls now do the same thing, and that is the point: with a single
  // step there is no flow left to skip THROUGH, only one to leave. Skip is kept
  // so a player who does not want to answer is never trapped.
  // persistAndFinish() writes biq_onboarded + profiles.onboarded_at, so neither
  // path is ever re-prompted.
  // ⚠️ "LET'S PLAY" MUST ACTUALLY PLAY SOMETHING.
  // Measured 2026-09-01: 48% of the last 30 days' accounts never played a
  // single game, and the web funnel says the drop is not a wall — 18 reached
  // acct-home and only 5 ever started (`home → first-play: NOT blocked, they
  // saw the app and did not start`). Watching it as a stranger showed why.
  // Onboarding spends three interactions building intent — asks a real
  // question, marks it right, says "Nice — you're a natural" — then the button
  // labelled "Let's play" dismissed to a Home screen offering FOURTEEN
  // choices, and asked them to decide all over again. The momentum died on a
  // menu.
  // So an ANSWERED sample now hands the player straight into Footle, which is
  // where the habit actually forms: 94% of players who reach three active days
  // got there through Footle (62 of 66). Skip still goes to Home untouched —
  // someone who declined to answer has told us they want to look around, and
  // launching a game at them would be the opposite of listening.
  //
  // ⚠️ AND THE PRIMARY ALWAYS PLAYS. It passed `sampleAnswered !== null` until
  // 2026-09-07, which made the button do the opposite of its own label in the
  // one case where the label is most explicit: unanswered, it reads "Start
  // playing" and dismissed to the menu, byte-for-byte what Skip does. The two
  // controls were the same control wearing different words.
  //
  // The reasoning above still holds and is untouched — it is about SKIP.
  // Declining to answer is told to us by tapping Skip, not by tapping the big
  // green button that says Start playing. Someone who taps the primary without
  // answering has not declined anything; they have said "get on with it", and
  // handing them the menu is the momentum death this whole block exists to
  // stop. Skip still goes to Home, exactly as before.
  // THE FIRST SCREEN WAS NEVER COUNTED (11 Nov 2026). Only leaving it by a
  // button wrote an event (onboard-done-answered / -skipped), so a player who
  // closed the app on this screen left no trace, and "do we need this question
  // at all?" (Alex) could not be answered from data. One row per showing.
  useEffect(() => { loopEvent("onboard-shown"); }, []);

  const next = () => {
    haptic("soft");
    persistAndFinish(true);
  };
  const skip = () => {
    haptic("soft");
    persistAndFinish(false);
  };

  // They already pressed Skip or Start playing on the shell. Honour it instead
  // of showing them the screen they just dismissed and asking again.
  //
  // No haptic on this path: the tap happened seconds ago, so a buzz now reads
  // as the phone doing something on its own. The analytics stay honest because
  // sampleAnswered was seeded above — a player who answered AND pressed start
  // still counts as onboard-done-answered.
  //
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount;
  // persistAndFinish closes over the seeded sampleAnswered, which is what we want.
  //
  // ⚠️ The ARGUMENT is the whole point. persistAndFinish(startGame) ends with
  // `onDone?.(startGame === true)`, so calling it bare passed undefined,
  // `undefined === true` was false, and the shell path landed on Home — the
  // exact menu this change exists to bypass. The React path got the Footle
  // handoff; anyone quick enough to tap the shell (a ~0.9s window on 4G, ~8.6s
  // on Slow 3G — i.e. precisely the impatient cohort the shell was built for)
  // still had their momentum die on a menu. Mirror `next`/`skip` instead:
  // act 'start' starts the game, 'skip' correctly does not.
  useEffect(() => {
    if (!prebootRef.current?.act || prebootActReplayed) return;
    prebootActReplayed = true;
    // Mirrors `next`/`skip` above: 'start' plays, 'skip' does not. The
    // `&& sampleAnswered !== null` that used to be here made the shell's own
    // "Start playing" dismiss to the menu — and the shell is tapped by the
    // impatient cohort it was built for, who never answer the sample first.
    persistAndFinish(prebootRef.current.act === 'start');
  }, []);

  return (
    // "is-sample" scopes this screen's look: .onboard-wrap, -step, -step-top,
    // -title, -body, -actions and -btn are shared with UsernameSetupModal,
    // which keeps its own.
    <div ref={wrapRef} className="onboard-wrap is-sample">
      <div className="onboard-viewport">
        <div className="onboard-track">
          {/* Taste it — one quick question (the casual hook). */}
          <div ref={stepRef} className="onboard-step">
            {/* The name, as the launch screen has just shown it, moved to the
                top: the first screen opened with its upper third empty and an
                emoji football closing its heading (13 Oct 2026). */}
            <div className="onboard-mark" aria-hidden="true">Ball <em>IQ</em></div>
            <div className="onboard-step-top">
              <div className="onboard-title">{t("ob.title")}</div>
              {/* ONBOARD_SAMPLE.q is the same question in English (ob.q); the
                  pre-boot shell in index.html paints that English one. */}
              <div className="onboard-body">{t("ob.q")}</div>
              <div className="onboard-sample-opts">
                {ONBOARD_SAMPLE.o.map((opt, i) => {
                  const isCorrect = i === ONBOARD_SAMPLE.a;
                  const isPicked = answered && sampleAnswered === i;
                  let cls = "onboard-sample-opt";
                  if (answered && isCorrect) cls += " correct";
                  else if (isPicked) cls += " wrong";
                  else if (answered) cls += " is-dim";
                  return (
                    <button
                      key={i}
                      className={cls}
                      // aria-disabled, not disabled, as on the Quiz's tiles: the
                      // step can scroll (large text, small phones), and a scroll
                      // area with nothing focusable in it cannot be scrolled from
                      // a keyboard (axe: scrollable-region-focusable).
                      aria-disabled={answered || undefined}
                      onClick={() => {
                        if (answered) return;
                        haptic(isCorrect ? "heavy" : "soft");
                        try { skipFrom.current = skipRef.current?.getBoundingClientRect() || null; } catch { skipFrom.current = null; }
                        setAnsweredHere(true);
                        setSampleAnswered(i);
                      }}
                    >
                      {/* The Quiz's tile (3 Dec 2026): a key well that takes the
                          tick or the cross on the reveal. A mark, not only a
                          colour (scouting panel, a11y): green and red are one
                          colour to red-green colour blindness, so the right tile
                          is filled and ticked and a wrong tap is ringed and
                          crossed, as on every tile in the real quiz. */}
                      <span className="onboard-key" aria-hidden="true">
                        {answered && isCorrect ? <Check size={18} strokeWidth={3} /> : isPicked ? <X size={16} strokeWidth={3} /> : KEYS[i]}
                      </span>
                      <span className="onboard-opt-t">{opt}</span>
                    </button>
                  );
                })}
              </div>
              {/* ⚠️ THIS IS THE THREE SECONDS THAT DECIDE RETENTION. A miss
                  teaches (it names the answer) and a right answer is told
                  plainly, in white. One loud thing per screen, and that is the
                  green button below: the tick disc, the lime ink and the pop
                  that sat here went on 3 Dec 2026, so the right tile and the
                  button are the only greens. A live region, so a screen reader
                  hears the verdict as soon as a tile is tapped (the tiles'
                  marks are aria-hidden). */}
              <div className={`onboard-sample-fb${answeredHere ? " is-new" : ""}`} role="status" aria-live="polite">
                {sampleAnswered === null ? "" : (sampleAnswered === ONBOARD_SAMPLE.a
                  ? <>{t("ob.right")}</>
                  : t("ob.wrong", { a: ONBOARD_SAMPLE.o[ONBOARD_SAMPLE.a] }))}
              </div>
            </div>
            {/* The label is the exit, so it names the destination rather than
                a step number — there is no next step to go to. Held at the
                bottom of the screen (3 Dec 2026), so "Let's play" is never
                below the fold. */}
            <div ref={actRef} className="onboard-actions">
              <button ref={skipRef} className="onboard-skip" onClick={skip}>{t(answered ? "ob.later" : "ob.skip")}</button>
              {/* THE QUESTION IS THE ONE THING TO DO (11 Nov 2026). A solid green
                  "Start playing" sat here from the first frame, louder than the
                  four answers above it, so the eye went to the way past the
                  question; about a third of first screens ended without an
                  answer (onboard-done-skipped, 30 days to 11 Nov). The green
                  button now arrives WITH the verdict, as the next step; before
                  that the only other control is a quiet Skip. */}
              {sampleAnswered !== null && (
                <button className={`onboard-btn onboard-btn-inline${answeredHere ? " is-new" : ""}`} onClick={next}>{t("ob.play")}</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



