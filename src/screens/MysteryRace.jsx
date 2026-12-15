// The Mystery Player race: pass and play's fifth mode. Two to six players on
// one phone take turns guessing one secret footballer on one shared board; the
// first to name the player wins. No hints.
//
// Drawn and approved on 28 Nov 2026 (ball-iq-audit/2026-11-28/mystery-race/
// mystery-race-1.png, measures in race-draw.cjs in ball-iq-audit/2026-11-24/
// finish/; Alex, "Yes, build it"). The brief is ball-iq-audit/2026-11-28/
// mystery-race-build-brief.md. The rules are pure functions in
// lib/mysteryRace.js (tests/unit/mystery-race.test.js).
//
// Built the way Top 10 in turns is (Top10Turns.jsx): its own lazy chunk,
// opened by LocalPlay.jsx's LocalGameScreen; the chips in that mode's approved
// style (top10Turns.css's .tt-sc, the ring on whoever is up) and its pinned
// top. The board is Mystery Player's own pieces, imported, not copied: the
// pitch card and the field (mystery.css), GuessRow, Face and the tiles
// (mysteryParts.jsx, lib/mysteryRules.js tileVerdicts), the ranking
// (lib/mysteryPlayer.js rankPool) and the pool (lib/usePlayerPool.js).
//
// ⚠️ NEVER A DAILY. The secret is never the daily's answer from yesterday to a
// month on (lib/mysteryRace.js barredDailyIds, read from the same schedules
// the daily plays from, lib/scheduleRemote.js). This screen never reads or
// writes a daily's save, counts toward no streak and no day, pays no XP and
// sends no daily-completed event.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CircleHelp, Search, Loader, CircleAlert } from "lucide-react";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { useT, fmtLocale } from "../i18n/index.js";
import { rankPool, bandFor, matchGuess, mysteryDayIndex, puzzleYear } from "../lib/mysteryPlayer.js";
import { careerOf, spellYears } from "../lib/mysteryCareer.js";
import { tileVerdicts, starterLine, primaryNation, flagOf, SLOT_WORD } from "../lib/mysteryRules.js";
import { loadMysteryRulesData, peekMysteryRulesData } from "../lib/mysteryRulesData.js";
import { mysteryAnswerIds } from "../lib/scheduleRemote.js";
import { photoView } from "../lib/photoCrop.js";
import { usePlayerPool } from "../lib/usePlayerPool.js";
import { rankPlayerSuggestions, SUGGEST_MAX } from "../lib/playerSearch.js";
import { useKeyboardAwareInput, useDropdownMaxHeight, visibleBottom } from "../lib/useKeyboardAwareInput.js";
import { haptic, playSound } from "../lib/feedback.js";
import {
  barredDailyIds, raceBank, pickSecret, newRace, playGuess, giveUpRace, closestBy, raceResult,
} from "../lib/mysteryRace.js";
import ANSWER_IDS from "../data/mysteryAnswers.json";
import DAILY_SCHEDULE from "../data/mysterySchedule.json";
import { PlayerDisc, playerVars } from "./passPlayParts.jsx";
import { fitChipNames, fitPlaceholder, useWidthFit } from "../lib/fitNames.js";
import { FitName } from "../components/FitName.jsx";
import { GuessRow, Face, FlagImg, CreditsSheet } from "./mysteryParts.jsx";
import "./passPlay.css";
import "./mystery.css";
import "./top10Turns.css";
import "./mysteryRace.css";

const isCalm = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};
// The field's hand-on (Top 10 in turns' cross-fade), the newest row's light,
// the chip's nudge and how long a refusal stays in the field.
const wait = { cross: 140, lit: 900, nudge: 320, note: 1400 };
// The caption over the chips gives way when there is less than this above the
// keyboard. At 393 wide the first name ends 353 down with the caption on
// (measured in WebKit); 400 is Mystery Player's own line (HEAT_ROOM).
const CAPTION_ROOM = 400;

// The header keeps one line each (4 Dec 2026, the Larger Text rule): the name
// steps from its size to 18, 16, then 13.5, and only then takes two lines; the
// line under it steps from 13.5 to 11. At 320 with Larger Text the two took
// four lines between them, and at 320 the line left "wins" alone on a second.
const NAME_STEPS = [18, 16, 13.5];
const SUB_STEPS = [11];
// The field's own size first (mystery.css .mq-search input), then the steps.
const PROMPT_STEPS = [16, 13.5, 11];

function Head({ onExit, onHelp, helpOpen }) {
  const t = useT();
  return (
    <div className="mq-top mpr-top">
      <button type="button" className="mq-tile" onClick={onExit} aria-label={t("game.goBack")}><ArrowLeft size={22} strokeWidth={2.2} aria-hidden="true" /></button>
      <div className="mq-title">
        <h1 className="mq-name mpr-h1"><FitName steps={NAME_STEPS} small={13.5}>{t("race.name")}</FitName></h1>
        <p className="mq-sub mpr-p"><FitName steps={SUB_STEPS}>{t("race.sub")}</FitName></p>
      </div>
      {onHelp && (
        <button type="button" className="mq-tile" onClick={onHelp} aria-label={t("game.howTo")} aria-expanded={helpOpen} title={t("game.howTo")}>
          <CircleHelp size={22} strokeWidth={2.1} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default function MysteryRace({ players, onExit, onChange }) {
  const t = useT();
  // The pool, the careers and the tiles' data arrive on open (none of it is on Home).
  const { pool, careers, ready, ensure } = usePlayerPool({ careers: true });
  const [rules, setRules] = useState(() => peekMysteryRulesData());
  const [failed, setFailed] = useState(false);
  // "Try again" under the failure line asks for the data once more: both
  // loaders forget a failed load, so a second ask goes to the network again.
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    Promise.all([ensure(), loadMysteryRulesData()])
      .then(([d, r]) => { if (!live) return; if (!d) setFailed(true); else setRules(r); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [ensure, tries]);
  const retry = useCallback(() => { setFailed(false); setTries((n) => n + 1); }, []);

  // The day, read once when the race opens: a race left open past midnight
  // keeps its bank (yesterday's daily is barred as well as today's).
  const dayIndex = useMemo(() => mysteryDayIndex(new Date()), []);
  const year = puzzleYear(dayIndex);
  const bank = useMemo(() => {
    if (!ready || !pool.length) return [];
    const held = new Set(pool.map((p) => p.id));
    // ⚠️ THE SECRETS ARE THE DAILY'S OWN PLAYERS, NOT THE WHOLE ANSWERS FILE
    // (28 Nov 2026, HQ's first play of the build). mysteryAnswers.json is the
    // list the ranking reads, 648 names; it still holds people the daily
    // itself refuses because nobody knows them as players. The first race
    // played was Sven-Göran Eriksson: four Swedish lower-division clubs, and
    // no hints to help. The schedule is the answers that passed the fame bar
    // (scripts/mystery-answer-bar.mjs): 400 players, past days and future.
    return raceBank(DAILY_SCHEDULE, barredDailyIds(dayIndex, (d) => mysteryAnswerIds(d)), (id) => held.has(id));
  }, [ready, pool, dayIndex]);

  const [round, setRound] = useState(null); // { secret, n }
  const raced = useRef([]);
  useEffect(() => {
    if (round || !bank.length) return;
    const secret = pickSecret(bank);
    raced.current = [secret];
    setRound({ secret, n: 1 });
  }, [bank, round]);
  const another = useCallback(() => {
    setRound((r) => {
      const secret = pickSecret(bank, { avoid: raced.current });
      raced.current = [...raced.current, secret];
      return { secret, n: r.n + 1 };
    });
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch { /* old engines */ }
  }, [bank]);

  if (!round || !rules || !careers) {
    const empty = ready && rules && !bank.length;
    // `.tt`: the wait block is Top 10 in turns' (.tt .tt-wait, top10Turns.css),
    // centred, in 13.5. Without it the line sat unstyled at the top left.
    return (
      <div className="pp pp-page mq mpr tt">
        <Head onExit={onExit} />
        <div className="tt-wait mpr-wait" role="status">
          {failed || empty
            ? <CircleAlert size={32} strokeWidth={1.8} aria-hidden="true" />
            : <Loader size={32} strokeWidth={1.8} aria-hidden="true" />}
          <p>{t(failed || empty ? "race.loadFail" : "mp.loadingPlayers")}</p>
          {failed && <button type="button" className="mpr-retry" onClick={retry}>{t("pf.retry")}</button>}
        </div>
      </div>
    );
  }
  return (
    <RaceBoard key={round.n} secretId={round.secret} players={players} pool={pool} careers={careers}
      rules={rules} year={year} onExit={onExit} onAnother={another} onChange={onChange} />
  );
}

function RaceBoard({ secretId, players, pool, careers, rules, year, onExit, onAnother, onChange }) {
  const t = useT();
  const num = (v) => v.toLocaleString(fmtLocale());
  const byId = useMemo(() => new Map(pool.map((p) => [p.id, p])), [pool]);
  const secret = byId.get(secretId);
  const ctx = useMemo(() => ({
    careers, byId, answers: ANSWER_IDS, nations: rules.nations, regions: rules.regions, flags: rules.flags, year,
  }), [careers, byId, rules, year]);
  // Ranked once per race, never per keystroke. A race is never a past day, so
  // it always pays for a shared national team, as the daily does from puzzle 136.
  const ranks = useMemo(() => rankPool(pool, secret, careers, year, rules.nations), [pool, secret, careers, year, rules.nations]);
  const photos = rules.photos || null;

  const order = useMemo(() => players.map((p) => p.id), [players]);
  const pById = useCallback((id) => players.find((p) => p.id === id) || null, [players]);
  const [game, setGame] = useState(() => newRace(order, secretId));
  const gameRef = useRef(game);
  gameRef.current = game;

  const [entry, setEntry] = useState("");
  const [focused, setFocused] = useState(false);
  const [note, setNote] = useState(null);       // { kind: "repeat" | "pick", name } in the field
  // The refused name is 16 on its own line; a name too long for the field at
  // 16 steps down to 13.5 (round 11, 4 Dec 2026). Measured before paint.
  const sayRef = useRef(null);
  useLayoutEffect(() => {
    const b = sayRef.current?.querySelector("b");
    if (!b) return;
    b.classList.remove("is-small");
    if (b.scrollWidth > b.clientWidth + 0.5) b.classList.add("is-small");
  }, [note]);
  const [shown, setShown] = useState(game.turn); // whose prompt the field shows (lags the turn by the fade)
  const [fading, setFading] = useState(false);
  const [fresh, setFresh] = useState(null);     // the newest row, lit for a moment
  const [bump, setBump] = useState(null);       // the chip whose number just changed
  const [helpOpen, setHelpOpen] = useState(false);
  const [armed, setArmed] = useState(false);    // "Give up" asked once
  const [sheet, setSheet] = useState(false);    // the photo credits
  const [said, setSaid] = useState("");         // for screen readers

  const timers = useRef([]);
  const later = (ms, fn) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const noteTimer = useRef(null);
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  const { inputRef, kbInset } = useKeyboardAwareInput();
  const entryRef = useRef(null);
  const dropMax = useDropdownMaxHeight(entryRef, { kbInset });
  const pinRef = useRef(null);
  const chipsRef = useRef(null);
  const listRef = useRef(null);
  // A player's name in a chip is never cut: it steps down, then wraps (lib/fitNames.js, 3 Dec 2026, round 7).
  // The race's chips keep their own layout: no narrow form here.
  useWidthFit(chipsRef, (el) => fitChipNames(el), [players, game.over]);
  // The field's prompt ("Player 1, your guess") is never cut: its words step
  // from the field's 16 to 13.5, then 11 (lib/fitNames.js fitPlaceholder). What
  // is typed stays 16: iOS zooms into a field under 16.
  const upName = pById(shown)?.name || "";
  useWidthFit(inputRef, (el) => fitPlaceholder(el, PROMPT_STEPS), [upName, game.over]);

  // ── The board ─────────────────────────────────────────────────────────────
  const guessed = useMemo(() => new Set(game.guesses.map((x) => x.id)), [game.guesses]);
  const rows = useMemo(() => game.guesses
    .map((x) => ({ id: x.id, name: byId.get(x.id)?.name || x.id, rank: x.rank, band: bandFor(x.rank, pool.length), by: x.by }))
    .sort((a, b) => a.rank - b.rank), [game.guesses, byId, pool.length]);
  const closest = closestBy(game);
  // Three to six players sit in a grid that never scrolls (round 11): three
  // across for three, five and six, two by two for four.
  const grid = players.length > 2;
  const three = grid && players.length !== 4;

  // The names offered: never a player already guessed (as in the daily). The
  // grey line is the birth year and the club of the longest senior spell, as
  // the daily's own list, never the pool's `club`.
  const suggestions = useMemo(
    () => (game.over || !entry ? [] : rankPlayerSuggestions(pool, entry, { limit: SUGGEST_MAX, exclude: guessed })),
    [game.over, entry, pool, guessed],
  );
  const subLine = (p) => {
    const line = starterLine(p, { careers, year });
    return [line.born, line.club].filter(Boolean).join(" · ");
  };

  const showNote = (n) => {
    clearTimeout(noteTimer.current);
    setNote(n);
    noteTimer.current = setTimeout(() => setNote(null), wait.note);
  };


  // After a guess: back to the top when the newest row shows from there (it is
  // the closest, or near it), else that row comes in just under the pinned top.
  // The field stays in reach either way: it is pinned.
  useEffect(() => {
    if (!fresh) return;
    const row = listRef.current?.querySelector(".is-new");
    if (!row) return;
    const top = row.getBoundingClientRect().top + window.scrollY;
    const head = Math.min(row.offsetHeight, 126); // the name and the first row of tiles
    const pinH = pinRef.current?.offsetHeight || 0;
    const y = top + head <= visibleBottom(kbInset) - 8 ? 0 : Math.max(0, top - pinH - 12);
    try { window.scrollTo({ top: y, left: 0, behavior: isCalm() ? "auto" : "smooth" }); } catch { window.scrollTo(0, y); }
    // Only when a new row lands, not when the keyboard moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh]);

  // The field takes focus when the board opens (no keyboard on a phone until tapped).
  useEffect(() => { try { inputRef.current?.focus({ preventScroll: true }); } catch { /* fine */ } }, [inputRef]);

  const send = (p) => {
    if (!p) return;
    setEntry("");
    try { inputRef.current?.focus({ preventScroll: true }); } catch { /* keep the keyboard */ }
    const g = gameRef.current;
    const r = playGuess(g, { id: p.id, rank: ranks.get(p.id) });
    if (r.kind === "over") return;
    if (r.kind === "repeat") {
      // Refused, the turn kept: one quiet line in the field.
      haptic("soft");
      showNote({ kind: "repeat", name: p.name });
      setSaid(`${p.name}: ${t("race.already")}`);
      return;
    }
    clearTimeout(noteTimer.current);
    setNote(null);
    setArmed(false);
    setGame(r.game);
    const rank = r.kind === "win" ? 1 : ranks.get(p.id);
    const by = pById(r.by);
    const next = r.game.turn != null ? pById(r.game.turn) : null;
    setSaid([t("race.said", { who: by?.name, name: p.name, r: num(rank) }), next ? t("race.yourGuess", { name: next.name }) : ""].filter(Boolean).join(" "));
    if (r.kind === "win") { haptic("hardCorrect"); playSound("correct"); }
    else if (rank <= 25) { haptic("correct"); playSound("correct"); }
    else { haptic("select"); playSound("soft"); }
    if (r.kind === "win") {
      // Blur before the field goes, or iOS can leave the keyboard up.
      try { document.activeElement?.blur?.(); } catch { /* fine */ }
      try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch { /* old engines */ }
      return;
    }
    setFresh(p.id);
    later(wait.lit, () => setFresh((f) => (f === p.id ? null : f)));
    if (isCalm()) { setShown(r.game.turn); return; }
    setBump(r.by);
    later(wait.nudge, () => setBump((b) => (b === r.by ? null : b)));
    // The hand-on: the prompt fades out and the next player's fades in.
    setFading(true);
    later(wait.cross, () => { setShown(r.game.turn); setFading(false); });
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const q = entry.trim();
    if (!q) return;
    const p = matchGuess(pool, q);
    if (p) { send(p); return; }
    if (suggestions.length === 1) { send(suggestions[0]); return; }
    if (q.length >= 2) {
      // Only an already-guessed player is called that: say so, the turn kept.
      const only = suggestions.length === 0 ? rankPlayerSuggestions(pool, q, { limit: SUGGEST_MAX })[0] : null;
      if (only && guessed.has(only.id)) { setEntry(""); showNote({ kind: "repeat", name: only.name }); setSaid(`${only.name}: ${t("race.already")}`); return; }
      showNote({ kind: "pick", name: q });
      setSaid(t("t10t.pick"));
    }
  };

  const giveUp = () => {
    if (game.over) return;
    // Android: arm, then let the keyboard go (see giveUp in MysteryPlayer.jsx).
    if (!armed) {
      setArmed(true);
      try { if (/Android/i.test(navigator.userAgent)) document.activeElement?.blur?.(); } catch { /* fine */ }
      return;
    }
    try { document.activeElement?.blur?.(); } catch { /* fine */ }
    setGame(giveUpRace(gameRef.current));
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch { /* old engines */ }
  };

  // Every photo on screen, with its author and licence (CC BY-SA asks for it).
  const credits = useMemo(() => {
    if (!photos) return [];
    const ids = game.over ? [secretId, ...rows.map((g) => g.id).filter((id) => id !== secretId)] : rows.map((g) => g.id);
    return ids.filter((id) => photoView(photos[id], 52)).map((id) => ({ id, name: byId.get(id)?.name || id, a: photos[id].a, l: photos[id].l, pg: photos[id].pg }));
  }, [photos, rows, game.over, secretId, byId]);

  const guessList = (lit) => (
    <>
      <h2 className="mq-label mpr-label">{t("race.guesses", { n: rows.length })}</h2>
      <div className="mq-key" aria-hidden="true">
        <span><i className="is-m" />{t("mq.keySame")}</span>
        <span><i className="is-c" />{t("mq.keyClose")}</span>
        <span><i className="is-n" />{t("mq.keyDiff")}</span>
      </div>
      <ol ref={listRef} className="mq-list mpr-list" aria-label={t("race.guesses", { n: rows.length })}>
        {rows.map((g) => {
          const p = byId.get(g.id);
          const who = pById(g.by);
          return (
            <GuessRow key={g.id} g={g} t={t} num={num} bandWord={(b) => t(`mp.${b}`)}
              v={p && secret ? tileVerdicts(p, secret, ctx) : null} photo={photos?.[g.id]} latest={false}
              note={who ? <span className="mpr-by"><PlayerDisc p={who} size={16} />{who.name}</span> : null}
              className={lit && fresh === g.id ? "is-new" : ""} vars={who ? playerVars(who) : null} />
          );
        })}
      </ol>
    </>
  );
  const creditsLink = credits.length > 0 && (
    <button type="button" className="mq-credits" onClick={() => setSheet(true)} aria-haspopup="dialog">{t("mq.credits")}</button>
  );
  const creditsSheet = sheet && <CreditsSheet items={credits} onClose={() => setSheet(false)} t={t} />;

  // ── The end: who won (or nobody), the secret player, the board ────────────
  const res = raceResult(game);
  if (res) {
    const w = res.kind === "win" ? pById(res.winner) : null;
    const nation = primaryNation(secret, rules.nations);
    const career = careerOf(secret, careers, year);
    return (
      <div className="screen foot-clear">
        <div className="pp pp-page pp-end mq mpr is-end">
          <Head onExit={onExit} />
          <section className="pp-win mpr-win">
            {w && <div className="pp-hero"><PlayerDisc p={w} size={72} glow /></div>}
            <h2>{w ? t("lp.wins", { name: w.name }) : t("race.nobody")}</h2>
            <p className="pp-meta">{w ? t("race.namedOn", { n: res.at }) : t("mq.revealed", { count: res.at })}</p>
            <div className="mpr-reveal" role="group" aria-label={t("mp.answer")}>
              <div className="mq-fin-face"><Face entry={photos?.[secret.id]} px={104} ring /></div>
              <h3 className="mq-fin-name mpr-fin-name">{secret.name}</h3>
              <p className="mq-fin-meta">
                {[
                  SLOT_WORD[secret.slot] ? t(`mq.slot.${secret.slot}`) : null,
                  nation ? <span key="n" className="mq-fin-nat"><FlagImg src={flagOf(nation, rules.flags)} />{nation}</span> : null,
                  secret.born ? t("mp.bornIn", { y: secret.born }) : null,
                ].filter(Boolean).map((part, i) => <React.Fragment key={i}>{i > 0 ? " · " : ""}{part}</React.Fragment>)}
              </p>
              {career.length > 0 && (
                <ol className="mq-fin-career" aria-label={t("mp.career")}>
                  {career.map((sp, i) => (
                    <li key={`${sp.club}-${sp.from}-${i}`}><b>{sp.club}</b><i>{spellYears(sp)}</i></li>
                  ))}
                </ol>
              )}
            </div>
            <button type="button" className="pp-go" onClick={onAnother}>{t("race.another")}<ArrowRight size={18} strokeWidth={2.6} aria-hidden="true" /></button>
            {onChange && <button type="button" className="pp-again" onClick={onChange}>{t("lp.changeSetup")}</button>}
          </section>
          {rows.length > 0 && guessList(false)}
          {creditsLink}
          {creditsSheet}
        </div>
      </div>
    );
  }

  // ── A turn in play ────────────────────────────────────────────────────────
  const up = pById(shown);
  const prompt = up ? t("race.yourGuess", { name: up.name }) : "";
  const compact = kbInset > 0;
  const short = compact && visibleBottom(kbInset) < CAPTION_ROOM;
  return (
    <div className={`pp pp-page mq mpr${compact ? " is-kb" : ""}${short ? " is-short" : ""}`} style={kbInset ? { paddingBottom: 24 + kbInset } : undefined}>
      <Head onExit={onExit} onHelp={() => setHelpOpen((v) => !v)} helpOpen={helpOpen} />
      {helpOpen && <p className="mq-rules mpr-rules">{t("race.rules")}</p>}
      <div ref={pinRef} className="tt-pin mpr-pin">
        {/* What the numbers are, once, above every chip (30 Nov 2026). It is
            the group's name too, so it is for the eye only: read out as both,
            a screen reader would say it twice in a row. */}
        <p className="mq-label mpr-cap" aria-hidden="true">{t("race.closestSoFar")}</p>
        {/* One chip per player: the disc, then the name over their best rank
            so far in their colour. The ring is on whoever is up. Three to six
            sit in a grid, every chip in view (round 11: the sideways strip
            ran past the edge with three). */}
        <div ref={chipsRef} className={`tt-scs mpr-scs${grid ? " is-grid" : ""}${three ? " is-three" : ""}`} role="group" aria-label={t("race.closestSoFar")}>
          {players.map((p) => {
            const c = closest[p.id];
            const on = game.turn === p.id;
            return (
              <div key={p.id} className={`tt-sc mpr-sc${on ? " is-turn" : ""}`} style={playerVars(p)}>
                <PlayerDisc p={p} size={three ? 22 : 28} />
                <span className="tt-sc-t mpr-sc-t">
                  <b>{p.name}</b>
                  <span key={c ?? "none"} className={`tt-sc-n mpr-sc-n${bump === p.id ? " is-nudge" : ""}${c == null ? " is-none" : ""}`}
                    role="img" aria-label={c == null ? t("race.noGuess") : t("race.closestAria", { r: num(c) })}>{c == null ? "–" : num(c)}</span>
                </span>
              </div>
            );
          })}
        </div>
        {/* The pitch card: "Who am I?" and the field, nothing else. */}
        <section className="mq-card mpr-card" aria-label={t("mq.who")}>
          <h2 className="mq-who">{t("mq.who")}</h2>
          <div ref={entryRef} className="mpr-entry">
            <form onSubmit={onSubmit} role="search" style={playerVars(up)}
              className={`mq-search mpr-search${focused ? " is-on" : ""}${fading ? " is-fade" : ""}${note ? " is-note" : ""}`}>
              <Search size={20} strokeWidth={2.2} aria-hidden="true" />
              <input
                ref={inputRef}
                value={entry}
                placeholder={prompt}
                aria-label={prompt || t("mp.guessAria")}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(e) => { if (note) { clearTimeout(noteTimer.current); setNote(null); } setEntry(e.target.value); }}
                autoCapitalize="words" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go"
              />
              <span ref={sayRef} className="mpr-say" aria-hidden="true">
                {note && <><b>{note.name}</b><i>{t(note.kind === "repeat" ? "race.already" : "t10t.pick")}</i></>}
              </span>
            </form>
            {suggestions.length > 0 && (
              <div className="tt-drop mpr-drop" style={{ maxHeight: dropMax }}>
                {suggestions.map((p) => (
                  <button key={p.id} type="button" className="tt-opt"
                    // The keyboard stays up between turns: refuse the focus change, the click still fires.
                    onPointerDown={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => send(p)}>
                    <span className="tt-opt-n">{p.name}</span>
                    <span className="tt-opt-s">{subLine(p)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
      {rows.length === 0 && <p className="tt-rule mpr-first">{t("mq.rule")}</p>}
      {rows.length > 0 && guessList(true)}
      {rows.length > 0 && (
        <button type="button" onClick={giveUp} className={`mq-give${armed ? " is-armed" : ""}`}
          // Arming must not take the focus from the guess box: the keyboard would
          // drop, the page would jump, and the second tap would miss (as in
          // Mystery Player, 4 Dec).
          onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
          {t(armed ? "mp.giveUpArmed" : "mp.giveUp")}
        </button>
      )}
      {creditsLink}
      {creditsSheet}
      <p className="sr-only" role="status" aria-live="polite">{said}</p>
    </div>
  );
}
