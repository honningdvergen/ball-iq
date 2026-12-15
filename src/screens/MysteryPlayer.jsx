import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { ArrowLeft, CircleHelp, Search } from 'lucide-react';
// Same kit the Trail takes (TransferTrail.jsx) — the scouting panel measured
// this file at ZERO haptic/sound/confetti: the hardest, longest-effort daily
// paid off with a mute green panel while Trail and Footle both celebrate.
// ⚠️ NO IMPORT FROM App.jsx: this screen also mounts as an island on the static
// /mystery-player/ page (src/islands/mystery.jsx). The kit arrives through
// `services` — src/games/dailyServices.js.
import { resolveDailyServices } from '../games/dailyServices.js';
import { DailyDone } from '../components/DailyDone.jsx';
import { StreakChip } from '../components/StreakChip.jsx';
import GameHeader, { GameLine } from '../components/GameHeader.jsx';
import ResultFoot from '../components/ResultFoot.jsx';
import {
  rankPool, bandFor, matchGuess, nationsForPuzzle,
  mysteryDayIndex, mysteryNumber, bandLimits,
  saveMysteryResult, loadMysteryResult, computeMysteryStreak, puzzleYear, mysteryXp,
} from '../lib/mysteryPlayer.js';
import { buildMysteryShareText, guessOrder, mysteryShareLine, newestFirst } from '../lib/mysteryShare.js';
import { careerOf, spellYears } from '../lib/mysteryCareer.js';
import {
  tileVerdicts, hintCards, heldHints, openRounds, hintsFromSave, saveHintFields, startersForDay, starterLine,
  primaryNation, flagOf, SLOT_WORD,
} from '../lib/mysteryRules.js';
import { loadMysteryRulesData, peekMysteryRulesData } from '../lib/mysteryRulesData.js';
import { photoView } from '../lib/photoCrop.js';
import { usePlayerPool } from '../lib/usePlayerPool.js';
import { rankPlayerSuggestions, suggestionSubtitle, SUGGEST_MAX } from '../lib/playerSearch.js';
import { MODE_ACCENT } from '../lib/accents.js';
import { dateToYMD } from '../lib/date.js';
import { wonBefore } from '../lib/celebrate.js';
import { useKeyboardAwareInput, visibleBottom } from '../lib/useKeyboardAwareInput.js';
// The day's answer: from the schedule the SITE serves when an installed app
// has kept a good copy (lib/scheduleRemote.js), else the bundled schedule.
import { mysteryAnswerIds } from '../lib/scheduleRemote.js';
import { t as tNow, useT, fmtLocale } from '../i18n/index.js';
import '../i18n/en.js'; // the full English table: not on Home's eager path
import './mystery.css';
import ANSWER_IDS from "../data/mysteryAnswers.json";
import { HeatBar, GuessRow, HintStrip, HintSheet, CreditsSheet, Face, FlagImg } from './mysteryParts.jsx';

// Reduce Motion: a scroll this file asks to glide jumps instead (motion audit, 11 Dec 2026).
const isCalm = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};

// Mystery Player — guess the secret footballer. Every guess returns a RANK
// against the whole pool; the answer is 1. Under each guess, four tiles say how
// it compares with the secret player (lib/mysteryRules.js tileVerdicts): a club
// both played for, the position, the nation and the birth year, each green
// (the same), yellow (close) or dark (different).
//
// THE PLAY SCREEN OF 26 NOV 2026 (Job B of the Mystery rebuild; the drawings
// Alex approved are ball-iq-audit/2026-11-24/finish/mystery-guesses-11.png and
// mystery-hint-7.png, the brief mystery-build-brief.md in 2026-11-26):
//   · the green pitch card holds "Who am I?", the rule line until the first
//     guess and the closest rank after it (on the heat bar since 29 Nov, the
//     drawing mystery-heat-2), the hint strip and the search field as a pill;
//   · NO FREE CLUES (R5): the position and the birth decade are no longer
//     given, before or during play. The tiles teach them;
//   · two rounds of hints (R1), each CHOSEN on a sheet, never shown unasked:
//     after 4 guesses something sideways, after 8 a step closer. A card whose
//     fact a green tile already gives is greyed (R4);
//   · every guess open, no card round the list (B3), the newest on top
//     (30 Nov 2026; closest first until then);
//   · three starters before the first guess, chosen without looking at the
//     answer's position or era (R5, R7);
//   · no "Yesterday it was" in any state.
//
// ⚠️ The ranking is computed ONCE per puzzle and memoised. Ranking nine
// thousand players is cheap, but doing it inside the guess handler would redo
// it on every keystroke of an autocomplete.
//
// ⚠️ `nat` IN THE POOL IS NOT A NATIONALITY (it collapses toward the club's
// country for many records). The Nation tile and hint read the senior national
// teams of lib/mysteryRules.js (mysteryNations.json), never `nat`.

/** The band words are mp.win / mp.hot / mp.warm / mp.cold in src/i18n/en.js. */
const bandWord = (t, band) => t(`mp.${band}`);

/**
 * A screen is short when it has less than this above its keyboard. In the app
 * the first name under the search ends 392 down with the whole heat bar above
 * it (measured in WebKit at 375 and 393 wide). An iPhone SE of 375x667 has
 * about 407 above its keyboard, one of 320x568 about 315.
 */
const HEAT_ROOM = 400;

/** The curated answers: the starters and teammate hints draw only from them. */
const KNOWN_PLAYERS = new Set(ANSWER_IDS);

export default function MysteryPlayer({ onExit, date = new Date(), services, embedded = false }) {
  const t = useT();
  // Ranks are grouped the language's way (3,571 / 3571); English keeps the
  // device default, except on a Spanish device, where it is British English
  // (fmtLocale).
  const num = (v) => v.toLocaleString(fmtLocale());
  const { haptic, playSound, Confetti, GetAppCTA, dailyDone, shareCard, paysXp } = resolveDailyServices(services);
  // `date` drives EVERYTHING dated in here — the answer, the saved result, the
  // puzzle number — so an archive replay of yesterday reads and writes
  // yesterday's slot and cannot overwrite today's board.
  const dayIndex = mysteryDayIndex(date);
  const isArchive = dayIndex !== mysteryDayIndex();
  // A running spell ("2023–now") counts up to the PUZZLE's year, not the
  // clock's: tiles, hints and ranks of a 2027 day count 2027.
  const year = puzzleYear(dayIndex);
  // Best first: the kept site copy's id, then the bundled one. Read once per
  // day, so a fetch landing mid-game never swaps the answer under the board.
  const answerIds = useMemo(() => mysteryAnswerIds(dayIndex), [dayIndex]);
  // The pool and the careers it is ranked against arrive on the first focus of
  // the guess box (usePlayerPool), or on open in the app; the nations, regions,
  // flags table and photo file the tiles read arrive with them
  // (lib/mysteryRulesData.js). None of it is on Home.
  const { pool: POOL, careers: CAREERS, ready, ensure: ensurePool } = usePlayerPool({ careers: true });
  const [rulesData, setRulesData] = useState(() => peekMysteryRulesData());
  const ensureData = useCallback(() => {
    ensurePool();
    if (!rulesData) loadMysteryRulesData().then(setRulesData).catch(() => { /* tiles wait; a later focus retries */ });
  }, [ensurePool, rulesData]);
  // The first id this build's pool holds: a player added to the pool after
  // this build cannot be played here, so that one day falls back to the bundle.
  const answer = useMemo(() => {
    for (const id of answerIds) { const p = POOL.find((x) => x.id === id); if (p) return p; }
    return null;
  }, [POOL, answerIds]);
  const byId = useMemo(() => new Map(POOL.map((p) => [p.id, p])), [POOL]);
  // Everything lib/mysteryRules.js reads, once all of it is here.
  const ctx = useMemo(() => (CAREERS && rulesData && POOL.length ? {
    careers: CAREERS, byId, answers: ANSWER_IDS, nations: rulesData.nations,
    regions: rulesData.regions, flags: rulesData.flags, year,
  } : null), [CAREERS, rulesData, byId, POOL.length, year]);
  const photos = rulesData?.photos || null;

  // Rank the pool once per puzzle, not per keystroke. From puzzle 136 the rank
  // also pays for a shared national team (NATION_SCORED_FROM), so it waits for
  // the nations table: ranking without it and again with it would move the
  // ranks of guesses already on the board.
  const needsNations = nationsForPuzzle(mysteryNumber(date), true) !== null;
  const rankNations = needsNations ? rulesData?.nations || null : null;
  const ranksWaiting = needsNations && !rankNations;
  const ranks = useMemo(
    () => (answer && CAREERS && !ranksWaiting ? rankPool(POOL, answer, CAREERS, year, rankNations) : null),
    [POOL, CAREERS, answer, year, ranksWaiting, rankNations],
  );

  // Restore today's game. Without this a refresh — or backgrounding the PWA
  // long enough for iOS to evict it — silently wipes a solved puzzle, and the
  // player cannot re-solve it because they already know the answer.
  const saved = useMemo(() => loadMysteryResult(date), [date]);
  // In the app everyone gets the data on open: the starters and the tiles read
  // it. On the static page (`embedded`) it waits for the guess box, for readers
  // who never play, unless there is a game to show.
  useEffect(() => {
    if (!embedded || saved?.guesses?.length || saved?.won || saved?.gaveUp) ensureData();
  }, [saved, ensureData, embedded]);
  const [text, setText] = useState('');
  const [guesses, setGuesses] = useState(() => saved?.guesses || []); // [{ id, name, club, rank, band, at? }]
  const [showRules, setShowRules] = useState(false);
  const [error, setError] = useState('');
  const [focused, setFocused] = useState(false);
  // The guess made in this visit, for "Latest guess" when an old save carries
  // no order (`at`, written since 26 Nov 2026).
  const [lastId, setLastId] = useState(null);
  const [won, setWon] = useState(() => !!saved?.won);
  const [wonNow, setWonNow] = useState(false);
  // Finished (solved or given up) before this visit: a look back, not a finish made now.
  const [doneAtMount] = useState(() => !!(saved?.won || saved?.gaveUp));
  // Confetti is for the player's first ever Mystery Player solve (motion batch E, item 10,
  // 14 Dec 2026): a solve saved on any other day makes this one an ordinary win.
  const [mysteryWonBefore] = useState(() => wonBefore(/^biq_mystery_\d{4}-\d{2}-\d{2}$/, `biq_mystery_${dateToYMD(date)}`, (sv) => !!sv?.won));
  // The heat bar fades in after the first guess, not over a game picked up again.
  const [startedEmpty] = useState(() => !saved?.guesses?.length);
  // ⚠️ THE TERMINAL STATE THIS MODE NEVER HAD (added 2026-08-17): without a
  // give-up, the hardest daily was the one where not solving cost the streak.
  const [gaveUp, setGaveUp] = useState(() => !!saved?.gaveUp);
  const [giveUpArmed, setGiveUpArmed] = useState(false);
  const rootRef = useRef(null);
  // HINTS (R1). One may be CHOSEN per round: after 4 guesses and after 8.
  // `taken` is what this game chose; an old-ladder save (the club and the
  // initials) keeps its count for the result line and shows no card
  // (hintsFromSave in lib/mysteryRules.js).
  const savedHints = useMemo(() => hintsFromSave(saved), [saved]);
  const [taken, setTaken] = useState(() => savedHints.taken);
  const legacyHints = savedHints.legacyCount;
  const hintCount = taken.length + legacyHints;
  const [sheet, setSheet] = useState(null); // 'hints' | 'credits' | null
  const [streak, setStreak] = useState(() => computeMysteryStreak());
  // ⚠️ Player-reported 2026-08-22: the keyboard sat on top of the board and the
  // page would not scroll. See lib/useKeyboardAwareInput.js.
  const { inputRef, kbInset, keepInputVisible } = useKeyboardAwareInput();
  const done = won || gaveUp;
  // ⚠️ THE FINISH SCROLLS AFTER THE RESULT IS DRAWN, NOT IN THE TAP (4 Dec 2026,
  // the round 14 hunter's frame sampler). The tap swaps the long guess list for
  // the shorter result card, and the page's scroll is clamped in that render.
  // Started inside the tap, a smooth scrollIntoView was cancelled by the clamp
  // in WebKit (Safari, the iOS app): the card stayed half above the screen,
  // photo and name hidden (y -156 at 390 wide, the name at -289 at 320).
  // Chromium carried on, so only iPhones saw it. The tap now asks for the
  // scroll; this effect runs it two frames after the card is in.
  const scrollToFinishRef = useRef(false);
  useEffect(() => {
    if (!done || !scrollToFinishRef.current) return undefined;
    scrollToFinishRef.current = false;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        try { if (rootRef.current?.scrollIntoView) rootRef.current.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' }); else window.scrollTo({ top: 0, behavior: isCalm() ? 'auto' : 'smooth' }); } catch { /* old WebView */ }
      });
    });
    return () => cancelAnimationFrame(id);
  }, [done]);
  // Each guess inserts a row. Pull the field back into view rather than
  // dropping the keyboard — staying focused is what lets a player guess
  // repeatedly without re-tapping, which this mode depends on.
  useEffect(keepInputVisible, [guesses.length, done, keepInputVisible]);

  // ⚠️ RANK AND BAND ARE READ LIVE, NOT FROM THE SAVE. A saved row carries the
  // rank it was given; when the ranking changes (it did on 14 Oct 2026) a
  // returning player would see old numbers above new tiles. The save keeps
  // its numbers as a fallback for the moment before the pool has loaded.
  const rows = useMemo(() => {
    const live = guesses.map((g) => {
      const rank = ranks?.get(g.id) ?? g.rank;
      return { ...g, rank, band: ranks ? bandFor(rank, POOL.length) : g.band };
    });
    return live.sort((a, b) => a.rank - b.rank);
  }, [guesses, ranks, POOL.length]);
  const n = guesses.length;
  // The newest guess: by the order saved with it, else the one made this visit.
  const latestId = useMemo(() => {
    let best = null;
    for (const g of guesses) if (g.at && (!best || g.at > best.at)) best = g;
    return best ? best.id : lastId;
  }, [guesses, lastId]);

  // The six cards for today's answer, what the player already holds (R4), and
  // which round may be chosen from now.
  const cards = useMemo(() => (answer && ctx ? hintCards(answer, ctx) : null), [answer, ctx]);
  const guessPlayers = useMemo(() => guesses.map((g) => byId.get(g.id)).filter(Boolean), [guesses, byId]);
  const held = useMemo(() => (cards ? heldHints(cards, guessPlayers, answer, ctx) : {}), [cards, guessPlayers, answer, ctx]);
  const open = done ? [] : openRounds(n, taken);

  // What every save writes besides the board: the hints in today's shape.
  const persist = ({ taken: tk = taken, ...state }) => saveMysteryResult(date, {
    ...state, ...saveHintFields(tk, legacyHints), ...(isArchive ? { arc: 1 } : {}),
  });
  const takeHint = (card) => {
    const round = open[0];
    if (round == null || card?.round !== round || !card.available || held[card.key]) return;
    const next = [...taken, { round, key: card.key }];
    setTaken(next);
    setSheet(null);
    haptic('select');
    // Persist at once: a hint taken and then the tab closed must not come back
    // unspent, or the count on the result lies.
    persist({ won, gaveUp, guesses, taken: next });
  };
  const closeSheet = useCallback(() => setSheet(null), []);

  // THREE FIRST MOVES (R5, R7). Three well-known curated answers, one from each
  // of three different lines, a different three each day, chosen WITHOUT
  // reading the answer's position or era; never the answer itself. The grey
  // line is the birth year and the club the player is known for (mainClub).
  const starters = useMemo(() => {
    if (!answer || !POOL.length) return [];
    const known = POOL.filter((p) => KNOWN_PLAYERS.has(p.id));
    return startersForDay(dayIndex, answer.id, known);
  }, [POOL, answer, dayIndex]);

  /* Ranked autocomplete. The scorer lives in lib/playerSearch.js because
     Transfer Trail uses the SAME one. */
  const suggestions = useMemo(
    () => rankPlayerSuggestions(POOL, text, { limit: SUGGEST_MAX, exclude: new Set(guesses.map((g) => g.id)) }),
    // POOL is a dependency now that it arrives after mount.
    [POOL, text, guesses],
  );

  // The grey line under a suggested name: the birth year and the club of the
  // longest senior spell, the same line the starters carry. The pool's own
  // `club` put Trabzonspor beside Mohamed Salah and Parma beside Buffon; until
  // the careers have arrived the line is the birth year alone.
  const suggestionLine = (p) => {
    if (!CAREERS) return suggestionSubtitle(p, { club: false });
    const line = starterLine(p, { careers: CAREERS, year });
    return [line.born, line.club].filter(Boolean).join(' · ');
  };

  // The finish: the senior career, oldest first, club and years.
  const career = useMemo(() => (answer && CAREERS ? careerOf(answer, CAREERS, year) : []), [answer, CAREERS, year]);

  // "Photo credits": every photo on screen, with its author and licence.
  const credits = useMemo(() => {
    if (!photos) return [];
    return rows.filter((g) => photoView(photos[g.id], 52)).map((g) => ({ id: g.id, name: g.name, a: photos[g.id].a, l: photos[g.id].l, pg: photos[g.id].pg }));
  }, [rows, photos]);

  if (ready && (!answer || (!ranks && !ranksWaiting))) {
    // No puzzle scheduled for today. The home card is gated on the same
    // condition, so this is a direct-navigation fallback.
    return (
      <div style={{ padding: "20px 0" }}>
        {onExit && (
          <button onClick={onExit} style={{ background: 'none', border: 'none', color: 'var(--t2)', cursor: 'pointer' }}>
            <ArrowLeft size={20} /> {t('game.back')}
          </button>
        )}
        <p style={{ color: 'var(--t2)', marginTop: 20 }}>{t('mp.none')}</p>
      </div>
    );
  }

  // ⚠️ GIVE UP IS GATED ON REAL ENGAGEMENT: the streak ticks on a give-up, so
  // an ungated button would be a one-tap way to farm it.
  const GIVE_UP_AFTER = 5;
  const canGiveUp = !done && n >= GIVE_UP_AFTER;

  // ⚠️ GIVING UP TAKES TWO TAPS AND LANDS ON THE ANSWER. One tap ended the
  // day's puzzle, and the reveal was drawn above the screen: the player was
  // left at the bottom of their guess list (play-test, 14 Oct 2026).
  const giveUp = () => {
    if (done) return;
    // ⚠️ ANDROID: arm, then let the keyboard go (crash hunter on Android 78,
    // 4 Dec 2026). The press keeps focus (preventDefault), but Android's
    // WebView then scrolls the still-focused guess box back into view, 1831px
    // to 76 in 50ms, and the armed line is off screen. A blur in this click
    // (never on the press: the button moves before the finger lifts) closes
    // the keyboard and the line stays on screen. iOS keeps focus: there the
    // blur itself was the jump.
    if (!giveUpArmed) {
      setGiveUpArmed(true);
      try { if (/Android/i.test(navigator.userAgent)) document.activeElement?.blur?.(); } catch { /* fine */ }
      return;
    }
    setGaveUp(true);
    // To the top of the game, not the page: on the static /mystery-player/ page
    // the game sits below the site's own header.
    scrollToFinishRef.current = true;
    persist({ won: false, gaveUp: true, guesses });
    // Same archive guard as the win path: replaying an old puzzle must never
    // touch today's habit metrics.
    if (!isArchive) {
      try {
        window.dispatchEvent(new CustomEvent('biq:daily-completed', {
          detail: { positive: false, game: 'mystery', won: false, attempts: n },
        }));
      } catch { /* best effort; never block the reveal */ }
    } else {
      try { window.dispatchEvent(new CustomEvent('biq:archive-completed', { detail: { game: 'mystery', ymd: dateToYMD(date) } })); } catch {}
    }
  };

  const submit = (player) => {
    setGiveUpArmed(false); // a guess means they are still playing
    if (done || !player || !ranks) return;
    if (guesses.some((g) => g.id === player.id)) { setError(t('mp.already', { name: player.name })); return; }
    const rank = ranks.get(player.id);
    const band = bandFor(rank, POOL.length);
    const at = guesses.reduce((m, g) => Math.max(m, g.at || 0), 0) + 1;
    const next = [{ id: player.id, name: player.name, club: player.club, rank, band, at }, ...rows]
      .sort((a, b) => a.rank - b.rank);
    setGuesses(next);
    setLastId(player.id);
    setText('');
    setError('');
    const isWin = rank === 1;
    // The warmth signal, made physical: a near miss should not sound like a
    // shrug. Cold guesses stay silent so the signal is not flattened to noise.
    if (isWin) { haptic('hardCorrect'); playSound('correct'); }
    else if (rank <= 25) { haptic('correct'); playSound('correct'); }
    else { haptic('select'); playSound('soft'); }
    if (isWin) { setWon(true); setWonNow(true); }
    // Persist EVERY guess, not just the win.
    persist({ won: isWin, guesses: next });
    if (isWin) {
      setStreak(computeMysteryStreak());
      // ⚠️ ARCHIVE PLAYS DO NOT COUNT toward the streak or XP; `attempts` is
      // guesses-to-solve, matching Footle and the Trail.
      if (!isArchive) {
        try {
          window.dispatchEvent(new CustomEvent('biq:daily-completed', {
            detail: { positive: true, game: 'mystery', won: true, attempts: next.length },
          }));
        } catch { /* best effort; never block the reveal */ }
      } else {
        try { window.dispatchEvent(new CustomEvent('biq:archive-completed', { detail: { game: 'mystery', ymd: dateToYMD(date) } })); } catch {}
      }
      scrollToFinishRef.current = true;
    }
  };

  const onSubmitText = (e) => {
    e.preventDefault();
    if (!ready) { ensureData(); setError(t('mp.loadingList')); return; }
    const p = matchGuess(POOL, text);
    if (!p) {
      // Something typed that only a guessed player matches is not "no such player".
      const guessedMatch = rankPlayerSuggestions(POOL, text, { limit: SUGGEST_MAX })[0];
      if (!guessedMatch) setError(t('mp.noSuch', { q: text.trim() }));
      return;
    }
    submit(p);
  };

  // "no hints", "1 hint": the finish line and the share text say the same.
  const hintWords = hintCount > 0 ? t('mq.hints', { count: hintCount }) : t('mq.noHints');
  // One share path for win and give-up. ⚠️ `date`, not today: an ARCHIVE win
  // must share under its own puzzle number. Dismissing the sheet REJECTS.
  const shareResult = async (w) => {
    const text = buildMysteryShareText({ number: mysteryNumber(date), guesses: rows, won: w, streak: w ? streak : 0, hintWords: w ? hintWords : '' });
    // In the app the result goes as a picture (shareCardRender "mystery"),
    // the guesses in the order they were made, as in the text (30 Nov).
    if (shareCard) {
      const toast = (m) => window.dispatchEvent(new CustomEvent('biq:show-toast', { detail: m }));
      const order = guessOrder(rows);
      // A finished game opened again may still be loading its players, and
      // their number is the chart's scale. With none (offline) the picture
      // refuses to draw, and shareCard sends the text.
      const pool = POOL.length || (await ensurePool())?.pool?.length || 0;
      return shareCard('mystery', {
        num: mysteryNumber(date), won: w,
        rows: order.rows.map(({ rank, band }) => ({ rank, band })), // no names: the picture needs none
        ordered: order.ordered, pool, limits: bandLimits(pool),
        line: mysteryShareLine({ won: w, count: rows.length }),
        streak: w ? streak : 0, deepLink: '/mystery',
      }, { textFallback: text, onToast: toast });
    }
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); try { window.dispatchEvent(new CustomEvent('biq:show-toast', { detail: tNow('game.copiedShort') })); } catch {} }
    } catch { return false; /* dismissed or blocked — nothing to recover */ }
  };
  // The finish card's facts. The position is the tiles' word for the line
  // (lib/mysteryRules.js SLOT_WORD), the nation the first senior national team
  // (never the pool's `nat`), the XP the app's rule (mysteryXp) and only where
  // the host really pays it: not on the static page, not on an archive day.
  const finishStreak = won ? (dailyDone?.streak || { count: streak, label: t('dd.l.mystery') }) : (dailyDone?.streak || { count: 0, label: t('dd.l.mystery') });
  const xp = won && paysXp && !isArchive ? mysteryXp(true, n) : 0;
  const nation = answer && rulesData ? primaryNation(answer, rulesData.nations) : null;
  // The XP is the panel's XP card under the list (28 Nov 2026), not a part of this card's line.
  const finishCard = answer ? {
    xp,
    render: (action) => (
      <section className="mq-card mq-fin" aria-label={t('mp.answer')}>
        <div className="mq-fin-face"><Face entry={photos?.[answer.id]} px={104} ring /></div>
        <h2 className="mq-fin-name">{answer.name}</h2>
        <p className="mq-fin-meta">
          {[
            SLOT_WORD[answer.slot] ? t(`mq.slot.${answer.slot}`) : null,
            nation ? <span key="n" className="mq-fin-nat"><FlagImg src={flagOf(nation, rulesData.flags)} />{nation}</span> : null,
            answer.born ? t('mp.bornIn', { y: answer.born }) : null,
          ].filter(Boolean).map((part, i) => <React.Fragment key={i}>{i > 0 ? ' · ' : ''}{part}</React.Fragment>)}
        </p>
        <p className="mq-fin-res">
          {won ? `${t('mp.solved', { count: n })} · ${hintWords}` : t('mq.revealed', { count: n })}
        </p>
        {career.length > 0 && (
          <ol className="mq-fin-career" aria-label={t('mp.career')}>
            {career.map((sp, i) => (
              <li key={`${sp.club}-${sp.from}-${i}`}><b>{sp.club}</b><i>{spellYears(sp)}</i></li>
            ))}
          </ol>
        )}
        {action}
      </section>
    ),
  } : null;
  const typing = focused && !done;
  const q = text.trim();
  // The hint strip steps out only while a name is being typed (that is when the
  // suggestions need the room). The field keeps its focus between guesses, so
  // hiding the strip on focus alone hid "Hint ready" from a player who never
  // put the keyboard away (found playing it in WebKit, 26 Nov 2026).
  const stripOut = typing && q.length > 0;
  // THE HEAT BAR GIVES WAY on a short screen while the keyboard is up: with it,
  // the first name under the search sat wholly behind the keyboard at 320x568.
  // Between guesses the row with the rank stays, as tall as the line it
  // replaced; while a name is typed the row steps out too, with the hint strip.
  // ⚠️ Read from the keyboard, not from the focus: the focus goes while a
  // finger is still down on "Hint ready", and the track coming back then would
  // move the button from under it. A browser that does not report its keyboard
  // gives way once a name is typed.
  const tight = (kbInset > 0 || stripOut) && visibleBottom(kbInset) < HEAT_ROOM;
  // Nothing to suggest for what is typed. Either nobody is called that, or the
  // only player who is has been guessed already (the list leaves guessed
  // players out). The second used to read "No player called … in today's
  // pool", which was untrue (the design session's live play, 26 Nov 2026).
  const noneLeft = !done && ready && q.length >= 2 && suggestions.length === 0;
  const repeatOf = noneLeft ? (rankPlayerSuggestions(POOL, text, { limit: SUGGEST_MAX })[0] || null) : null;
  const noMatch = noneLeft && !repeatOf;
  // The header's one slot: help while playing; once the result is up the streak
  // has this corner, as on the other finishes.
  const slot = !done ? (
    <button type="button" className={embedded ? 'mq-tile' : 'gh-tile'} onClick={() => setShowRules((v) => !v)}
      aria-label={t('game.howTo')} aria-expanded={showRules} title={t('game.howTo')}><CircleHelp size={22} strokeWidth={2.1} aria-hidden="true" /></button>
  ) : answer ? <StreakChip streak={finishStreak} isArchive={isArchive} floor /> : null;
  return (
    <div ref={rootRef} className={`mp mq${embedded ? ' is-embedded' : ''}`} style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', paddingBottom: kbInset ? 24 + kbInset : undefined }}>
      {/* The header every game has (components/GameHeader.jsx): the name over
          "No. N" (and "archive" on another day's board), the help tile, and once
          the result is up the streak chip. "Unlimited guesses" left it on
          30 Nov 2026. On the static page the page's H1 names the game, so there
          the line is the number alone, as it always was. */}
      {embedded ? (
        <div className={`mq-top${done && answer ? ' is-over' : ''}`}>
          {onExit && (
            <button type="button" onClick={onExit} aria-label={t('game.back')} className="mq-tile"><ArrowLeft size={22} strokeWidth={2.2} aria-hidden="true" /></button>
          )}
          <div className="mq-title">
            <div className="mq-sub">
              <b style={{ color: MODE_ACCENT.mystery }}>{t('game.no', { n: mysteryNumber(date) })}</b>
              {isArchive ? ` · ${t('mp.archive')}` : ''}
            </div>
          </div>
          {slot}
        </div>
      ) : (
        <GameHeader title="Mystery Player" onBack={onExit} slot={slot} over={done && !!answer}>
          <GameLine no={mysteryNumber(date)} text={isArchive ? t('mp.archive') : ''} />
        </GameHeader>
      )}

      {!done && showRules && <p className="mq-rules">{t('mq.rules')}</p>}

      {/* Only for a solve made now, as on the Trail: not on every look at a solved day. */}
      {/* The card here has no rise of its own, so the confetti starts with it. */}
      {wonNow && !mysteryWonBefore && Confetti ? <Confetti /> : null}
      {done && !answer && (
        <p style={{ margin: '4px 0 14px', color: 'var(--t3)', fontSize: 13 }}>{t('mp.loadingAnswer')}</p>
      )}
      {/* THE FINISH (Job C, 26 Nov 2026; the drawing mystery-finish-7, approved,
          measures in mf1.py). One green card: the face (the photo cropped on
          the head, or the shirt in a ring), the name, "Position · flag Nation ·
          born YEAR", one white line with only the XP in yellow, the career
          club by club, and the one Share button. No row of guesses. Under it,
          as on the other built finishes (DailyDone's layout "one"): the day's
          count and the countdown, the other games with their Play pills, the
          save line, Back to Home. A give-up reads "Revealed after N guesses". */}
      {done && answer && (
        <div className="mq-fin-wrap">
          <DailyDone game="mystery" fresh={!doneAtMount} edition={mysteryNumber(date)} won={won} bucket={won ? n : 0} isArchive={isArchive}
            layout="one" card={finishCard} streak={finishStreak} onShare={() => shareResult(won)}
            remind={dailyDone?.remind} nextUp={dailyDone?.nextUp || []} day={dailyDone?.day} save={dailyDone?.save} GetAppCTA={GetAppCTA} track={dailyDone?.track} promoted={dailyDone?.promoted} xpTotal={dailyDone?.xpTotal} />
          <ResultFoot onHome={onExit} pill />
        </div>
      )}

      {/* THE PITCH CARD (B1). Before the first guess the rule line; after it
          the heat bar. While a name is being typed the hint strip
          steps out so three suggestions fit above the keyboard (B5). */}
      {!done && (
        <section className="mq-card" aria-label={t('mq.who')}>
          <h2 className="mq-who">{t('mq.who')}</h2>
          {rows.length === 0
            ? <p className="mq-rule">{t('mq.rule')}</p>
            : !(tight && stripOut) && (
              <HeatBar rank={rows[0].rank} band={rows[0].band} poolSize={ranks ? POOL.length : 0}
                tight={tight} fade={startedEmpty && n === 1} t={t} num={num} bandWord={(b) => bandWord(t, b)} />
            )}
          {!stripOut && (
            <HintStrip n={n} taken={taken} cards={cards} held={held} open={open} t={t}
              onChoose={() => { ensureData(); setSheet('hints'); }} />
          )}
          <form onSubmit={onSubmitText} className={`mq-search${typing ? ' is-on' : ''}`} role="search">
            <Search size={20} strokeWidth={2.2} aria-hidden="true" />
            <input
              ref={inputRef}
              value={text}
              onFocus={() => { ensureData(); setFocused(true); }}
              onBlur={() => setFocused(false)}
              onChange={(e) => { ensureData(); setText(e.target.value); setError(''); }}
              placeholder={t('mp.search')}
              autoCapitalize="words" autoCorrect="off" autoComplete="off" spellCheck={false}
              aria-label={t('mp.guessAria')}
              /* ⚠️ 16px is a HARD FLOOR — iOS auto-zooms on focusing any input
                 below it and WKWebView never restores the scale on blur. */
            />
          </form>
        </section>
      )}

      {!done && q && (suggestions.length > 0 || !ready) && (
        <div className="mq-list-card mq-sug">
          {!ready && <div className="mq-loading" role="status">{t('mp.loadingPlayers')}</div>}
          {suggestions.map((p) => (
            /* Birth year then club: tells namesakes apart (the two Ronaldos). */
            <button key={p.id} type="button" className="mq-row" onClick={() => submit(p)}
              // The keyboard stays up between guesses: refuse the focus change,
              // the click still fires (Top 10 since 9 Oct, Trail since 12 Oct).
              onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
              <span className="mq-row-t"><b>{p.name}</b><i>{suggestionLine(p)}</i></span>
            </button>
          ))}
        </div>
      )}
      {/* A NAME THAT MATCHES NOBODY (B5): the app's own sentence in a card. */}
      {noMatch && (
        <div className="mq-nf" role="status">
          <b>{t('mp.noSuch', { q })}</b>
          <span>{t('mq.noSuchHelp')}</span>
        </div>
      )}
      {repeatOf && (
        <div className="mq-nf" role="status">
          <b>{t('mp.already', { name: repeatOf.name })}</b>
        </div>
      )}
      {error && !noMatch && !repeatOf && <div className="mq-err" role="alert">{error}</div>}

      {/* THREE FIRST MOVES, as kit rows with a soft Guess pill (B5). */}
      {!done && rows.length === 0 && !q && starters.length > 0 && (
        <>
          <div className="mq-label">{t('mq.startK')}</div>
          <div className="mq-list-card">
            {starters.map((p) => {
              const line = CAREERS ? starterLine(p, { careers: CAREERS, year }) : { born: p.born, club: null };
              return (
                // THE WHOLE ROW IS THE BUTTON (28 Nov 2026). Only the small Guess
                // pill used to be: in two weeks 31 taps on the web page landed on
                // a starter's name or its line and did nothing (Clarity, dead
                // clicks). The pill stays as the row's visible cue.
                // No aria-label: the row is named by what it shows ("Gianluigi
                // Buffon, 1978 · Juventus, Guess"), so the spoken name holds the
                // visible words (WCAG 2.5.3; a label of "Guess Buffon" over a row
                // that also prints his year and club failed that check).
                <button key={p.id} type="button" className="mq-row is-start" onClick={() => submit(p)}>
                  <span className="mq-row-t"><b>{p.name}</b><i>{[line.born, line.club].filter(Boolean).join(' · ')}</i></span>
                  <span className="mq-go">{t('mq.guess')}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* EVERY GUESS OPEN (B3), the newest on top since 30 Nov 2026: no folding,
          no table, no card round the list. Only what is listed is reordered:
          `rows` stays closest first, for the heat bar and the save. One key
          line under the label says what the three fills mean. */}
      {!done && rows.length > 0 && (
        <>
          <div className="mq-label">{t('mq.yourGuesses', { n })}</div>
          <div className="mq-key" aria-hidden="true">
            <span><i className="is-m" />{t('mq.keySame')}</span>
            <span><i className="is-c" />{t('mq.keyClose')}</span>
            <span><i className="is-n" />{t('mq.keyDiff')}</span>
          </div>
          <ol className="mq-list" aria-label={t('mq.yourGuesses', { n })}>
            {newestFirst(rows).map((g) => {
              const p = byId.get(g.id);
              return (
                <GuessRow key={g.id} g={g} t={t} num={num} bandWord={(b) => bandWord(t, b)}
                  v={p && answer && ctx ? tileVerdicts(p, answer, ctx) : null}
                  photo={photos?.[g.id]} latest={rows.length > 1 && g.id === latestId} />
              );
            })}
          </ol>
        </>
      )}

      {/* Below the guess list, not beside the input: a give-up at eye level
          competes with playing.
          ⚠️ THE TAP MUST NOT TAKE THE GUESS BOX'S FOCUS (4 Dec 2026, crash
          session's probe on iOS 214). A player who typed a guess, scrolled down
          and tapped Give up blurred the input; the blur re-rendered the search
          card and WKWebView threw the page back to the top, so "Tap again to
          give up" was off screen. Blurring first made the same tap arm in
          place. preventDefault on press keeps the focus where it is, as
          Transfer Trail's give up does; the click still fires. */}
      {canGiveUp && (
        <button type="button" onClick={giveUp} className={`mq-give${giveUpArmed ? ' is-armed' : ''}`}
          onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
          {t(giveUpArmed ? 'mp.giveUpArmed' : 'mp.giveUp')}
        </button>
      )}
      {!done && credits.length > 0 && (
        <button type="button" className="mq-credits" onClick={() => setSheet('credits')} aria-haspopup="dialog">{t('mq.credits')}</button>
      )}

      {sheet === 'hints' && open.length > 0 && cards && (
        <HintSheet round={open[0]} cards={cards} held={held} roundTwoOpen={open.includes(2)} onTake={takeHint} onClose={closeSheet} t={t} />
      )}
      {sheet === 'credits' && <CreditsSheet items={credits} onClose={closeSheet} t={t} />}
    </div>
  );
}
