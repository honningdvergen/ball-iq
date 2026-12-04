// ── THE FRONT DOOR — balliq.app/ ──────────────────────────────────────────────
// A WEBSITE, not an app screen (Alex, 2026-09-03, on seeing the app shell at
// "/": "it looks like a copy of the app itself… designed for an app"). Built
// from a field study of 13 quiz and sports-puzzle sites (memory:
// project_quiz_sites_field_study). The three things that separated a website
// from an app screen in that study, and the blocks that carry them here:
//   1. It says what day it is            → the date line, edition numbers, a
//                                          countdown, "N of 5 played today" (4 on a day with no Top 10).
//   2. Everything is on the page, linked → today's four as cards, every mode
//                                          as a card, every club and league
//                                          and list as a link, a sitemap footer.
//   3. (Other people — PARKED by Alex until the user base is bigger. No fake
//       counts, no "trending".)
// Rules from the same study: one-row header with search and NO marketing
// button (none of the 13 has one); 0–2 sentences above the fold; app badges in
// the footer only; the browser owns the scroll; one accent (the brand green)
// spent on Play and on "correct", nothing else.
//
// Nothing here imports the game bundle. Clubs come from the generated
// clubIndex.js, lists from the generated listsIndex.js, edition numbers from
// the tiny pure-math libs. Every daily Play is a URL into the app at /play, which
// App.jsx's boot handles (?game=… / ?club=… / ?quiz=…) and which bypasses
// onboarding for a visitor who has already chosen a game.
// Clubs are the exception since 2026-09-05: a club tile goes to the club's own
// page, /quiz/<slug>/, because that page IS the club quiz on the web. The
// critique of that day found the same club reachable as two products — tile →
// app, every other link → page — and Alex decided to retire the web /play game
// routes rather than keep both.
import '../design/report.css';
import '../design/front.css';
import React, { useState, useEffect, useMemo } from 'react';
import { SiteHeader } from './SiteHeader.jsx';
import { DISCOVER, MORE, FOOT_QUIZ_LINKS } from './siteNav.js';
import { CLUB_INDEX } from './clubIndex.js';
import { LISTS_INDEX } from './listsIndex.js';
import { getFootleNumber } from '../lib/footleNumber.js';
import { getTrailNumber, loadTrailDay } from '../lib/trailDay.js';
import { mysteryNumber, MYSTERY_ENABLED, loadMysteryResult } from '../lib/mysteryPlayer.js';
import { isTop10Live, getTop10Number, loadTop10Day } from '../lib/top10.js';
import { readWordleTodayStatus, getWordleDateKey } from '../lib/wordleStatus.js';
import { MODE_ACCENT } from '../lib/accents.js';
import { FP_NUMBER } from './footlePractice.js';
import { keyForDate, dateToYMD, msToNextLocalMidnight, formatCountdown } from '../lib/date.js';
import { marketingEvent } from '../lib/marketingEvent.js';
import { untaggedInAppLanding } from '../lib/inAppBrowser.js';
import FootleBand from './FootleBand.jsx';
import { StoreBadge, detectStore } from '../components/StoreBadge.jsx';
// "Jonas played your Footle": the reply to a challenge this browser sent
// (components/MateReplyCard.jsx). Loaded only where one was sent lately; the
// key is read inline so this page's first load carries none of that library.
const MateReplyCard = React.lazy(() => import('../components/MateReplyCard.jsx'));
const hasSentChallenge = () => { try { const v = localStorage.getItem('biq_sent_challenges'); return !!v && v.length > 4; } catch { return false; } };

const PLAY = '/play';
// ⚠️ NO DAILY USES door() ANY MORE. All four now open their own served page —
// Footle, Trail and Mystery as generated static pages, Daily 7 through
// /daily-football-quiz/ (vercel.json rewrites it to api/daily-play).
//
// Daily 7 was the last one still on `door('daily')`, and it was the most-tapped
// door on this page: the Today strip is the lead block. That route loads the
// app shell — 512 KB of GameRoot plus a 2.4 MB question chunk — to play seven
// questions the served page renders in one document with no bundle and no
// session. It was an unfinished cut, not a decision; the comment that used to
// sit here said "the other dailies still open in the app until theirs exist",
// and Daily 7's had existed for days.
//
// The swap is state-safe, verified on prod: the served page carries
// data-daily="<today's YMD>" and writes biq_daily_<that> with {score}, which is
// exactly the key keyForDate() builds and the shape readState() below reads —
// so "N of 4 played today" and the per-card done state survive it.
const door = (game) => `${PLAY}?game=${game}`;

// Leagues with a static page each (scripts/seo/leagues.mjs slugs).
export const LEAGUES = [
  { s: 'premier-league', n: 'Premier League' }, { s: 'la-liga', n: 'La Liga' },
  { s: 'serie-a', n: 'Serie A' }, { s: 'bundesliga', n: 'Bundesliga' },
  { s: 'ligue-1', n: 'Ligue 1' }, { s: 'super-lig', n: 'Süper Lig' },
  { s: 'primeira-liga', n: 'Primeira Liga' }, { s: 'champions-league', n: 'Champions League' },
  { s: 'world-cup', n: 'World Cup' }, { s: 'euros', n: 'Euros' },
];

// The clubs people actually play, in 30-day order (club_quiz_results,
// 2026-09-03: Arsenal 113 … PSG 11). The rest are one tap away.
const MOST_PLAYED = ['arsenal', 'liverpool', 'barcelona', 'chelsea', 'manchester-city', 'real-madrid', 'everton',
  'tottenham', 'celtic', 'leeds-united', 'rangers', 'besiktas', 'newcastle', 'manchester-united', 'psg', 'bayern-munich'];

// Top 10 has no static page yet; /top10 redirects into the game (vercel.json).
const TOP10_HREF = '/top10';

// Every mode as a card. `line` is one line, never a sentence about us.
// Mystery Player is a daily every day, as it is in the app (five dailies since
// 1 Dec 2026), so it keeps the Daily tag even on a Top 10 day. The Today strip
// below shows it every day too: five cards on a day Top 10 has a list.
// ⚠️ EVERY card's line is 24 characters at most ("Guess the surname in six" is
// the measure), the Games grid included. A longer one wraps on a phone and at
// tablet widths, and the card that wraps is the odd one out: "Seven questions,
// the same for everyone" was (Alex, 12 Oct 2026), and "Name the line-up from a
// famous match" was again (Alex, 1 Dec 2026, a taller row on a desktop). A test
// holds all of them to the length.
const gamesFor = (top10Live) => [
  { k: 'footle', n: 'Footle', line: 'Guess the surname in six', href: '/football-wordle/', daily: true },
  { k: 'daily', n: 'Daily 7', line: 'Seven questions a day', href: '/daily-football-quiz/', daily: true },
  { k: 'trail', n: 'Transfer Trail', line: 'Whose career is this?', href: '/transfer-trail/', daily: true },
  ...(top10Live ? [{ k: 'top10', n: 'Top 10', line: 'Name all ten on the list', href: TOP10_HREF, daily: true }] : []),
  { k: 'mystery', n: 'Mystery Player', line: 'Guess who from the clues', href: '/mystery-player/', daily: true },
  { k: 'clubquiz', n: 'Club Quiz', line: 'Ten on the club you pick', href: door('clubquiz') },
  { k: 'leaguequiz', n: 'League Quiz', line: 'A competition’s history', href: door('leaguequiz') },
  { k: 'classic', n: 'Classic', line: 'Ten mixed questions', href: door('classic') },
  { k: 'survival', n: 'Survival', line: 'One wrong answer ends it', href: door('survival') },
  { k: 'hotstreak', n: 'Hot Streak', line: 'Answer fast for a minute', href: door('hotstreak') },
  { k: 'stadiums', n: 'Stadiums', line: 'Name every ground', href: door('stadiums') },
  { k: 'lineup', n: 'Guess the XI', line: 'Name a famous line-up', href: '/xi/' },
  { k: 'legends', n: 'Legends', line: 'Pre-2000 greats only', href: door('legends') },
  { k: 'chaos', n: 'Chaos', line: 'Quotes and madness', href: door('chaos') },
  { k: 'online', n: 'Play a friend', line: 'Live rooms, up to eight', href: door('online') },
];

// Stroke icons, one style, 20px grid. Never emoji.
const Icon = ({ k }) => {
  const p = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  switch (k) {
    case 'footle': return <svg {...p}><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></svg>;
    case 'daily': return <svg {...p}><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M8 2v4M16 2v4M3 10h18" /></svg>;
    case 'trail': return <svg {...p}><circle cx="5" cy="6" r="2" /><circle cx="19" cy="18" r="2" /><path d="M7 6h6a4 4 0 0 1 0 8h-2a4 4 0 0 0 0 8h6" /></svg>;
    case 'top10': return <svg {...p}><path d="M10 6h11M10 12h11M10 18h11M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" /></svg>;
    case 'mystery': return <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /><path d="M17 3l1.5 1.5" /></svg>;
    case 'clubquiz': return <svg {...p}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg>;
    case 'leaguequiz': return <svg {...p}><path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0z" /><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" /></svg>;
    case 'classic': return <svg {...p}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></svg>;
    case 'survival': return <svg {...p}><path d="M12 21s-7-4.5-7-11a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 6.5-7 11-7 11z" /></svg>;
    case 'hotstreak': return <svg {...p}><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4 1-6 1-9z" /></svg>;
    case 'stadiums': return <svg {...p}><ellipse cx="12" cy="12" rx="9" ry="5" /><path d="M3 12v3c0 2.8 4 5 9 5s9-2.2 9-5v-3" /></svg>;
    case 'lineup': return <svg {...p}><rect x="3" y="3" width="18" height="18" /><path d="M3 12h18M12 3v18" /><circle cx="12" cy="12" r="2.5" /></svg>;
    case 'legends': return <svg {...p}><path d="M6 3h12v6a6 6 0 0 1-12 0z" /><path d="M9 21h6M12 15v6" /></svg>;
    case 'chaos': return <svg {...p}><path d="M12 3l2 5 5 1-4 3.5 1.5 5.5L12 15l-4.5 3 1.5-5.5L5 9l5-1z" /></svg>;
    case 'online': return <svg {...p}><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2 20a6 6 0 0 1 12 0M14 20a5 5 0 0 1 8 0" /></svg>;
    case 'search': return <svg {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
    case 'list': return <svg {...p}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>;
    default: return null;
  }
};

const fmtDate = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtVerified = (ymd) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || '');
  if (!m) return '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
};

// Today's four, read from the same localStorage the app writes. Guests
// included — every daily persists locally before any account exists.
function readToday() {
  const out = { footle: 'new', daily: 'new', trail: 'new', mystery: 'new', dailyScore: null };
  try {
    const ws = readWordleTodayStatus();
    out.footle = ws.kind === 'won' ? 'done' : ws.kind === 'lost' ? 'done' : ws.kind === 'in-progress' ? 'open' : 'new';
    out.footleWon = ws.kind === 'won';
  } catch {}
  try {
    const raw = localStorage.getItem(keyForDate(new Date()));
    if (raw) { const p = JSON.parse(raw); if (p && typeof p.score === 'number') { out.daily = 'done'; out.dailyScore = p.score; } }
  } catch {}
  try { const t = loadTrailDay?.(); if (t && ['won', 'lost'].includes(t.status)) { out.trail = 'done'; out.trailWon = t.status === 'won'; } else if (t && t.status) out.trail = 'open'; } catch {}
  try { if (loadMysteryResult?.(new Date())?.won) out.mystery = 'done'; } catch {}
  try {
    const t = loadTop10Day(dateToYMD(new Date()));
    out.top10 = t?.status === 'done' ? 'done' : t?.picks?.length ? 'open' : 'new';
    out.top10Score = t?.status === 'done' ? (t.score || 0) : null;
  } catch { out.top10 = 'new'; }
  return out;
}

// ── A RETURNING PLAYER'S STREAK (2026-10-05) ────────────────────────────────
// The homepage a player saw on day two was identical to the one a stranger
// sees: the streak existed in storage and showed only inside a result or the
// profile tab (product walkthrough, shots j7-01, j7-04). Retention is the
// site's weakest number, and the cheapest reason to play today is "you played
// yesterday". So: consecutive days, ending yesterday or today, on which ANY of
// the four dailies was finished on this device. A day counts the way
// readToday() counts it, so the two never disagree. A first-time visitor has
// no such days and sees nothing new. Local dates, like the games themselves.
function finishedOn(date) {
  try {
    const w = JSON.parse(localStorage.getItem(`biq_wordle_${getWordleDateKey(date)}`) || 'null');
    if (w && (w.status === 'won' || w.status === 'lost')) return true;
  } catch {}
  try { if (localStorage.getItem(keyForDate(date))) return true; } catch {}
  try { const t = loadTrailDay?.(date); if (t && ['won', 'lost'].includes(t.status)) return true; } catch {}
  try { const m = loadMysteryResult?.(date); if (m && (m.won || m.gaveUp)) return true; } catch {}
  return false;
}
function readStreak(today) {
  const day = (back) => { const d = new Date(today); d.setDate(d.getDate() - back); return d; };
  const playedToday = finishedOn(day(0));
  let before = 0;
  while (before < 400 && finishedOn(day(before + 1))) before += 1;
  return { days: before + (playedToday ? 1 : 0), playedToday, before };
}

// The lead card's board is the player's REAL board — the same guesses the game
// stores under biq_wordle_<date>, graded the same way. A newcomer sees six
// empty rows and a ringed first tile; a returning player sees their colours.
// It is a picture of today, which is why Footle leads the block: a quiz card
// cannot be a picture, a board can (2026-09-04, Today A/B — Alex chose B).
// The Footle chip on the Today card is the app's F mark since 2026-09-05; the
// worked-example board this used to compute lives on /football-wordle/.

function useCountdown() {
  const [ms, setMs] = useState(() => msToNextLocalMidnight());
  useEffect(() => { const t = setInterval(() => setMs(msToNextLocalMidnight()), 1000); return () => clearInterval(t); }, []);
  return formatCountdown(ms);
}

export default function FrontDoor() {
  const today = useMemo(() => new Date(), []);
  const [state, setState] = useState(() => readToday());
  useEffect(() => { setState(readToday()); }, [today]);
  const top10Live = useMemo(() => { try { return isTop10Live(today); } catch { return false; } }, [today]);
  const GAMES = useMemo(() => gamesFor(top10Live), [top10Live]);
  const streak = useMemo(() => readStreak(today), [today, state]);
  // The practice board (an archive puzzle, nothing about today's given away)
  // used to be its own section under Today — a second Footle door on one
  // page. It now opens from the lead card, on request.
  const go = (name, href) => { try { marketingEvent(name, { href }); } catch {} };
  const [practice, setPractice] = useState(false);
  const togglePractice = () => { setPractice((p) => !p); go(practice ? 'fd-practice-close' : 'fd-practice-open'); };
  const countdown = useCountdown();
  const [allClubs, setAllClubs] = useState(false);

  useEffect(() => {
    marketingEvent('fd-view');
    // Who sent this visitor: a short link's tag (/fb, /ig, /t … land here with
    // utm_source since 7 Dec 2026, so people meet every daily, not Footle
    // alone), or, for a bare balliq.app tap from a bio, the in-app browser.
    try {
      const tag = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40);
      const app = tag ? null : untaggedInAppLanding({ ua: navigator.userAgent, search: location.search, session: sessionStorage });
      const src = tag || app;
      if (src) marketingEvent('utm-landing', { utm_source: src, path: '/', ...(app ? { via: 'inapp' } : {}) });
    } catch { /* measurement never breaks the page */ }
  }, []);
  // Land on the section the link named (4 Dec 2026). 650 static-page links
  // point at /#clubs, but this page renders after the browser has looked for
  // the anchor, so a cold load stayed at the top with the clubs 845px down.
  useEffect(() => {
    let id = '';
    try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { /* bad hash */ }
    const el = id && document.getElementById(id);
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }, []);

  const dailies = [
    { k: 'footle', n: 'Footle', no: getFootleNumber(today), line: 'Guess the surname in six', st: state.footle, done: state.footle === 'done', doneText: state.footleWon ? 'Solved' : 'Missed it', lost: state.footle === 'done' && !state.footleWon, href: '/football-wordle/' },
    { k: 'daily', n: 'Daily 7', no: null, line: 'Seven questions a day', st: state.daily, done: state.daily === 'done', doneText: state.dailyScore != null ? `${state.dailyScore} of 7` : 'Played', href: '/daily-football-quiz/' },
    { k: 'trail', n: 'Transfer Trail', no: getTrailNumber(today), line: 'Whose career is this?', st: state.trail, done: state.trail === 'done', doneText: state.trailWon ? 'Solved' : 'Missed it', lost: state.trail === 'done' && !state.trailWon, href: '/transfer-trail/' },
    ...(top10Live
      ? [{ k: 'top10', n: 'Top 10', no: getTop10Number(today), line: 'Name all ten on the list', st: state.top10, done: state.top10 === 'done', doneText: state.top10Score != null ? `${state.top10Score} of 10` : 'Played', lost: state.top10Score === 0, href: TOP10_HREF }]
      : []),
    // Mystery Player is a daily every day, as in the app, so it is a card every
    // day too: five on a Top 10 day (Alex, 7 Dec 2026, from his phone: "I was
    // expecting to see at least 5"), four on a day with no list.
    ...(MYSTERY_ENABLED ? [{ k: 'mystery', n: 'Mystery Player', no: mysteryNumber(today), line: 'Guess who from the clues', st: state.mystery, done: state.mystery === 'done', doneText: 'Solved', href: '/mystery-player/' }] : []),
  ];
  const playedCount = dailies.filter((d) => d.done).length;
  const heroStore = detectStore(); // 'ios' | 'android' | null (a computer)

  const clubBySlug = useMemo(() => Object.fromEntries(CLUB_INDEX.map((c) => [c.s, c])), []);
  const featured = MOST_PLAYED.map((s) => clubBySlug[s]).filter(Boolean);
  const latestLists = LISTS_INDEX.slice(0, 8);

  return (
    <div className="fd">
      <a className="fd-skip" href="#today">Skip to today's games</a>
      <SiteHeader />

      <main className="fd-w" id="main">
        {/* 0 · who we are, in one visible line, and the way to the app. The h1
            used to be screen-reader only, so nothing on the first screen said
            what Ball IQ is or that there is an app (website review, 15 Oct
            2026). A phone gets its own store's badge, a computer both. "Get app"
            in the phone header is quiet text since 4 Dec 2026 (no call to
            action in the header, DESIGN.md). */}
        <div className="fd-hero">
          <h1 className="fd-h1">Daily football games, and quizzes for {CLUB_INDEX.length} clubs</h1>
          <p className="fd-hero-sub">
            <span>Free to play here. Streaks, reminders and 1v1 in the app.</span>
            <span className="fd-hero-badges">
              {(heroStore ? [heroStore] : ['ios', 'android']).map((s) => (
                <StoreBadge key={s} store={s} onClick={() => go(`fd-hero-${s}`)} style={{ minHeight: 38, padding: '0 14px', fontSize: 13.5 }} />
              ))}
            </span>
          </p>
        </div>

        {/* 1 · the date line: the page proves it changes every day */}
        <div className="fd-date" id="today">
          <span className="fd-date-d">{fmtDate(today)}</span>
          <span className="fd-date-eds">Footle No. {getFootleNumber(today)} · Transfer Trail No. {getTrailNumber(today)}{top10Live ? ` · Top 10 No. ${getTop10Number(today)}` : MYSTERY_ENABLED ? ` · Mystery Player No. ${mysteryNumber(today)}` : ''}</span>
        </div>

        {/* 2 · today's four, as a strip with progress */}
        <section className="fd-sec" aria-labelledby="fd-today-h">
          <div className="fd-sec-head">
            <h2 id="fd-today-h">Today</h2>
            <span className="fd-progress"><b>{playedCount} of {dailies.length}</b> played · new ones in <span className="fd-tnum">{countdown}</span></span>
          </div>
          {streak.days >= 1 && (
            <p className="fd-streak" role="status">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" /></svg>
              {streak.playedToday
                ? (streak.days === 1
                  ? <span><b>Day 1 of a streak.</b> Tomorrow makes it 2.</span>
                  : <span><b>{streak.days} days in a row.</b> Safe for today.</span>)
                : <span><b>{streak.before} {streak.before === 1 ? 'day' : 'days'} in a row.</b> Play one today to make it {streak.before + 1}.</span>}
            </p>
          )}
          {hasSentChallenge() && (
            <React.Suspense fallback={null}><MateReplyCard /></React.Suspense>
          )}
          <div className="fd-today">
            {/* ⚠️ FOUR EQUAL ROWS, BY DECISION. This morning's A/B chose B — Footle
                as a lead card with a live board. By evening Alex had seen it on
                his phone: "assembled and not designed", and the board it led
                with was forty-two empty outlines. He went back to A: "the
                simpler design… we can spice it up a bit though." So: A's shape,
                with two things it lacked. Each row's icon chip carries its
                mode's colour from the app's own MODE_ACCENT set. Footle's chip
                was a two-row worked example graded by the real engine; at 38px
                on his phone Alex read it as "a bit bad" (2026-09-05), so it is
                now the app's own Footle mark — an F on the green tile, the same
                one the app home draws. The worked example lives on the Footle
                page itself. */}
            {/* The next unplayed game is the one tinted Play (calmer Home, 28 Oct
                2026); "Get app" in the header is quiet text (4 Dec 2026). */}
            {dailies.map((d) => (
              <a key={d.k} className={`fd-card fd-daily${d.done ? ' is-done' : ''}${d.k === dailies.find((x) => !x.done)?.k ? ' is-next' : ''}`} href={d.href} onClick={() => go(`fd-today-${d.k}`, d.href)} style={{ '--mode': MODE_ACCENT[d.k === 'daily' ? 'daily7' : d.k] }}>
                {d.k === 'footle' ? (
                  <span className="fd-card-ic fd-fmark" aria-hidden="true">F</span>
                ) : (
                  <span className="fd-card-ic"><Icon k={d.k} /></span>
                )}
                <span className="fd-card-body">
                  <span className="fd-card-n">{d.n}</span>
                  <span className="fd-card-line">{d.line}</span>
                </span>
                <span className={`fd-state${d.done ? (d.lost ? ' is-lost' : ' is-done') : d.st === 'open' ? ' is-open' : ''}`}>{d.done ? d.doneText : d.st === 'open' ? 'In progress' : 'Not played'}</span>
                <span className="fd-play">{d.done ? 'Review' : d.st === 'open' ? 'Continue' : 'Play'}</span>
              </a>
            ))}
          </div>
          <button type="button" className="fd-lead-alt" aria-expanded={practice} aria-controls="fd-practice" onClick={togglePractice}>
            {practice ? 'Hide the practice board' : `Or practise on No. ${FP_NUMBER} from the archive — nothing about today's is given away`}
          </button>
        </section>

        {/* 3 · the practice board, on request from the lead card */}
        {practice && (
          <section className="fd-sec fd-practice" id="fd-practice" aria-label="Practice Footle">
            <FootleBand />
          </section>
        )}

        {/* 4 · find your club, find your league */}
        <section className="fd-sec" id="clubs" aria-labelledby="fd-clubs-h">
          <div className="fd-sec-head"><h2 id="fd-clubs-h">Your club</h2><span className="fd-sec-sub">{CLUB_INDEX.length} clubs on file, each with its own quiz</span></div>
          <div className="fd-leagues" aria-label="Leagues">
            {LEAGUES.map((l) => <a key={l.s} className="fd-chip" href={`/quiz/${l.s}/`} onClick={() => go('fd-league', l.s)}>{l.n}</a>)}
          </div>
          <div className="fd-clubs">
            {(allClubs ? CLUB_INDEX : featured).map((c) => (
              <a key={c.s} className="fd-club" href={`/quiz/${c.s}/`} onClick={() => go('fd-club', c.s)} style={c.h ? { '--club': c.h } : undefined}>
                <span className="fd-club-body"><span className="fd-club-n">{c.n}</span><span className="fd-club-c">{c.c}</span></span>
              </a>
            ))}
          </div>
          <div className="fd-more">
            {!allClubs ? (
              <button type="button" className="fd-btn" onClick={() => { setAllClubs(true); go('fd-all-clubs'); }}>Every club on file</button>
            ) : (
              <a className="fd-btn" href="/quiz/clubs/">Club pages, by league</a>
            )}
            <button type="button" className="fd-btn fd-btn-q" onClick={() => document.querySelector('.fd-find-in')?.focus()}>Search for one</button>
          </div>
        </section>

        {/* 5 · every game, on the page */}
        <section className="fd-sec" id="games" aria-labelledby="fd-games-h">
          <div className="fd-sec-head"><h2 id="fd-games-h">Every game</h2><span className="fd-sec-sub">Free, in the browser, no account needed</span></div>
          <div className="fd-games">
            {GAMES.map((g) => (
              <a key={g.k} className="fd-card fd-game" href={g.href} onClick={() => go(`fd-game-${g.k}`, g.href)}>
                <span className="fd-card-ic"><Icon k={g.k} /></span>
                <span className="fd-card-body"><span className="fd-card-n">{g.n}{g.daily ? <span className="fd-tag">Daily</span> : null}</span><span className="fd-card-line">{g.line}</span></span>
                <span className="fd-play" aria-hidden="true">→</span>
              </a>
            ))}
          </div>
        </section>

        {/* 6 · latest lists, with their verified dates */}
        <section className="fd-sec" aria-labelledby="fd-lists-h">
          <div className="fd-sec-head"><h2 id="fd-lists-h">Lists and records</h2><a className="fd-sec-link" href="/lists/">All {LISTS_INDEX.length} lists</a></div>
          <div className="fd-lists">
            {latestLists.map((l) => (
              <a key={l.s} className="fd-list" href={`/lists/${l.s}/`} onClick={() => go('fd-list', l.s)}>
                <span className="fd-list-ic"><Icon k="list" /></span>
                <span className="fd-list-body"><span className="fd-list-n">{l.h}</span><span className="fd-list-meta">{l.n} entries{l.u ? ` · checked ${fmtVerified(l.u)}` : ''} · with a quiz</span></span>
              </a>
            ))}
          </div>
        </section>

        {/* 7 · how it works — below the catalogue, where playfootball.games puts it */}
        <section className="fd-sec fd-how" aria-labelledby="fd-how-h">
          <h2 id="fd-how-h">How it works</h2>
          <dl className="fd-faq">
            <div><dt>Is it free?</dt><dd>Yes. Every game and every quiz plays in the browser with no account. An account keeps your streaks and rating across devices.</dd></div>
            <div><dt>What resets each day?</dt><dd>Footle, the Daily 7, Transfer Trail, Mystery Player{top10Live ? ' and Top 10' : ''}. Everyone in the world gets the same ones, at local midnight.</dd></div>
            <div><dt>Where do the questions come from?</dt><dd>Researched against sources and fact-checked, not scraped. Most answers come with the reason they are the answer.</dd></div>
            <div><dt>Can I play with friends?</dt><dd>Yes. Live rooms for up to eight online, or pass one phone around.</dd></div>
          </dl>
        </section>
      </main>

      {/* 8 · the footer is a sitemap */}
      <footer className="fd-foot">
        <div className="fd-w fd-foot-in">
          <div className="fd-foot-col">
            <h3>Games</h3>
            {GAMES.map((g) => <a key={g.k} href={g.href}>{g.n}</a>)}
          </div>
          {/* Four columns, not eight (critique 2026-09-05): Games · Quizzes ·
              Discover · Ball IQ. Same shape as the static shell footer. */}
          <div className="fd-foot-col">
            <h3>Quizzes</h3>
            {LEAGUES.map((l) => <a key={l.s} href={`/quiz/${l.s}/`}>{l.n}</a>)}
            <a href="/quiz/clubs/">Clubs by league</a>
            <a href="/football-quiz/">Football quiz</a>
          </div>
          <div className="fd-foot-col">
            <h3>Discover</h3>
            {DISCOVER.filter(([, h]) => !FOOT_QUIZ_LINKS.has(h)).map(([n, h]) => <a key={h} href={h}>{n}</a>)}
            {LISTS_INDEX.slice(0, 4).map((l) => <a key={l.s} href={`/lists/${l.s}/`}>{l.h.replace(/^Every /, '')}</a>)}
            <a href="/lists/">All lists</a>
          </div>
          <div className="fd-foot-col">
            <h3>Ball IQ</h3>
            <a href="/about/">About</a><a href="/contact/">Contact</a>{MORE.map(([n, h]) => <a key={h} href={h}>{n}</a>)}<a href="/privacy">Privacy</a><a href="/terms/">Terms</a>
            {/* Badges, not "iOS and Android" in prose — the critique's two
                17px footer words, and the same badge the row after Today draws. */}
            <span className="fd-foot-app">
              <StoreBadge store="ios" onClick={() => go('fd-foot-ios')} style={{ minHeight: 40, padding: '0 14px', fontSize: 13.5 }} />
              <StoreBadge store="android" onClick={() => go('fd-foot-android')} style={{ minHeight: 40, padding: '0 14px', fontSize: 13.5 }} />
            </span>
          </div>
        </div>
        <div className="fd-w fd-foot-line">An independent football quiz, made by one person.</div>
      </footer>
    </div>
  );
}
