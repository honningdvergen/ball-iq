import React from "react";
import { swatchEdge } from '../lib/colourMath.js';
import { currentAvatarId } from '../lib/currentAvatar.js';
import { CircleCheck, CircleHelp, Flame, Zap, Trophy, Shield, ClipboardList, Route, ListOrdered, Heart, UserRoundSearch, Dices, Newspaper, Settings, Pencil, Search, Target, ChevronRight } from "lucide-react";
import { useAuth } from "../useAuth.jsx";
import { APP_NAME, MIN_RATED_ANSWERS } from "../lib/scoring.js";
import { getLevelInfo } from "../lib/scoring.js";
import { readWordleTodayStatus, getWordleDateKey } from "../lib/wordleStatus.js";
// lib/trailDay.js, never lib/trail.js: that one is every Trail career (Home's eager budget).
import { hasTrailOn, loadTrailDay, getTrailNumber } from "../lib/trailDay.js";
import { isTop10Live, getTop10Number, loadTop10Day } from "../lib/top10.js";
import { localDayNow } from "../lib/streak.js";
import { answerIdForDay, mysteryDayIndex, mysteryNumber, MYSTERY_ENABLED, loadMysteryResult } from "../lib/mysteryPlayer.js";
import MYSTERY_SCHEDULE from "../data/mysterySchedule.json";
import { dateToYMD, msToNextLocalMidnight } from "../lib/date.js";
import { dailyRunAnswered } from "../lib/dailyRun.js";
import { countdownText, levelName } from "../i18n/names.js";
import { ProfilePic } from '../components/ProfilePic.jsx';
import { computeCard, CARD_TIERS, tierPalette } from "../lib/ballIqCard.js";
import { TOPICAL_PACK } from "../lib/quiz.js";
import { QB_TAG_COUNTS } from "../questions-index-meta.js";
import { getFootleNumber } from "../lib/footleNumber.js";
import { MODE_ACCENT, MODE_RGB } from "../lib/accents.js";
import { playStoreUrl, appStoreUrl } from "../lib/links.js";
import { MultiplayerCard, PassPlayRow } from "../components/MultiplayerCard.jsx";
import { BALLPARK_LIVE } from "../lib/ballparkPreview.js";
// Today's Ballpark from its save alone: lib/ballparkSave.js has no question bank.
import { ballparkToday, BALLPARK_ACCENT, BALLPARK_RGB } from "../lib/ballparkSave.js";
import { LeagueStartRow } from "../components/LeagueStartRow.jsx";
import { HomeGreeting } from "../components/HomeGreeting.jsx";
import { useT, useLang, fmtLocale } from "../i18n/index.js";
import { rowLine } from "../lib/rowLine.jsx";
// Mates' leagues (phase 1, web): loaded only for a player who might be in one.
const LeagueHomeCard = React.lazy(() => import("../components/LeagueHomeCard.jsx"));
// "Jonas played your Footle": loaded only for a device that has sent a
// challenge link lately (lib/challengeReplies.js keeps the list under this
// key). Read inline so Home's eager path carries no part of that library.
const MateReplyCard = React.lazy(() => import("../components/MateReplyCard.jsx"));
const hasSentChallenge = () => { try { const v = localStorage.getItem("biq_sent_challenges"); return !!v && v.length > 4; } catch { return false; } };

// ── CLUB FINDER (front door, 2026-09-03) ─────────────────────────────────────
// Club quizzes are the largest single volume on the site — 763 anonymous plays
// in 30 days, Arsenal 113, Liverpool 73, Barcelona 51 — and until now the only
// way in from Home was one tile labelled "Pick your club" in the fourth screen
// of the mode grid. Alex's brief for the rethink: "you want to find the game
// mode or quiz you are looking for easily — maybe it is your club or your
// league". So: a search field at the top of Home that goes straight into a
// club's quiz, plus the twelve most-played clubs as chips. Search matches on
// name and the three-letter code, prefix before substring, same rule as the
// club picker sheet in App.jsx. clubPacks/clubAbbr arrive as props — importing
// them from App.jsx would be a circular import (App imports this screen).
// Eight, in 30-day play order (Arsenal 113 … Man Utd 11), so the row is two
// lines on desktop and one swipe on a phone; the rest are one tap away.
const FEATURED_CLUB_KEYS = [
  "Arsenal", "Liverpool", "Barcelona", "Chelsea", "ManCity", "RealMadrid", "Tottenham", "ManUtd",
];
// Badge text colour from the club colour's luminance: Real Madrid's white and
// Tottenham's navy cannot share one text colour.
const abbrInk = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!m) return "#fff";
  const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.62 ? "#14171A" : "#fff";
};
// withStrong (a value in <strong>) and rowLine (a row's grey line as pieces that
// keep to one line) live in lib/rowLine.jsx: the two mates rows use them too.

function ClubFinder({ clubPacks, clubAbbr, onPickClub, onAllClubs }) {
  const t = useT();
  const [q, setQ] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  if (!clubPacks) return null;
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const nq = norm(q.trim());
  const matches = !nq ? [] : Object.entries(clubPacks).map(([key, pack]) => {
    const name = norm(pack.name), abbr = norm(clubAbbr?.[key]);
    if (name.startsWith(nq) || abbr === nq) return { key, pack, rank: 0 };
    if (name.includes(nq) || abbr.startsWith(nq)) return { key, pack, rank: 1 };
    return null;
  }).filter(Boolean).sort((a, b) => a.rank - b.rank || a.pack.name.localeCompare(b.pack.name)).slice(0, 8);
  const pick = (key) => { setQ(""); onPickClub(key); };
  const total = Object.keys(clubPacks).length;
  return (
    <div className="club-finder" role="search">
      <div className="cf-field">
        <Search size={18} strokeWidth={2.25} aria-hidden="true" className="cf-icon" />
        <input
          type="search"
          className="cf-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={(e) => {
            setFocused(true);
            // On a phone the keyboard takes the lower half, and the matches open
            // under the field: bring the field to the top so they have the room.
            const el = e.currentTarget;
            if (typeof window !== "undefined" && window.matchMedia?.("(max-width:1023px)").matches) {
              setTimeout(() => { try { el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch { /* old WebView */ } }, 280);
            }
          }}
          onBlur={() => setTimeout(() => setFocused(false), 120)}
          onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) pick(matches[0].key); if (e.key === "Escape") setQ(""); }}
          placeholder={t("home.finder.placeholder")}
          aria-label={t("home.finder.label")}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="search"
        />
      {nq && focused && (
        <div className="cf-results" role="listbox" aria-label={t("home.finder.results")}>
          {matches.length === 0 && <div className="cf-empty">{t("home.finder.empty", { q: q.trim() })} <button type="button" className="cf-link" onClick={onAllClubs}>{t("home.finder.seeAll")}</button></div>}
          {matches.map(({ key, pack }) => (
            <button key={key} type="button" role="option" className="cf-row" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(key)}>
              <span className="cf-abbr" style={{ background: pack.color || "var(--s2)", color: abbrInk(pack.color), boxShadow: swatchEdge(pack.color) || undefined }}>{clubAbbr?.[key] || pack.name.slice(0, 3).toUpperCase()}</span>
              <span className="cf-name">{pack.name}</span>
              <span className="cf-go">{t("home.finder.play")}</span>
            </button>
          ))}
        </div>
      )}
      </div>
      <div className="cf-chips" aria-label={t("home.finder.chips")}>
        {FEATURED_CLUB_KEYS.filter((k) => clubPacks[k]).map((k) => (
          <button key={k} type="button" className="cf-chip" onClick={() => onPickClub(k)}>
            {/* Club colour on the badge (Alex, 2026-09-06: "should we not add
                color to the clubs?") — the finder sits below Today now, so the
                reds no longer compete with the first Play. */}
            <span className="cf-abbr" style={{ background: clubPacks[k].color || "var(--s2)", color: abbrInk(clubPacks[k].color), boxShadow: swatchEdge(clubPacks[k].color) || undefined }}>{clubAbbr?.[k] || k.slice(0, 3).toUpperCase()}</span>
            <span className="cf-chip-name">{clubPacks[k].name}</span>
          </button>
        ))}
        <button type="button" className="cf-chip cf-chip-all" onClick={onAllClubs}>{t("home.finder.all", { count: total })}</button>
      </div>
    </div>
  );
}

// The desktop Footle hero (an inline board at >=1024) and the mobile FootleHero
// card left the home on 2026-09-06: today's four are four equal rows, as on the
// website's Today block. The worked example lives on the Footle screen's ?.

// HomeScreen — Sprint #17 Stage 3 extract. Owns the Home tab layout:
// greeting strip, Daily zone (FootleHero + Today's 7 secondary), MP card,
// More-modes grid, Coming-soon shelf.
//
// desktop-web-refresh Phase 2b: at >=1024 the content reflows into a two-column
// grid (main + glanceable right rail) with a full-width row below, all via CSS.
// The mobile markup is preserved byte-for-byte — the new column wrappers are
// `display:contents` below 1024 (they generate no box, so margins/order are
// untouched) and the rail / inline-Footle / app-banner are `display:none` there
// (the "render always, CSS-reveal at desktop" pattern, like .home-stat-chip-
// desktop-only). The PWA-standalone killswitch resets all of it.
//
// Reads user/authProfile/isGuest via useAuth (same pattern as Profile
// and Daily). All other state + handlers come in as props — HomeScreen
// is a presentational orchestrator, not a state owner.
// HOW A "MORE MODES" ROW ENDS (25 Nov 2026). true: the grey arrow the "With your mates" rows end
// in. false: the soft pill in the row's own colour, the dailies' pill. Either way the whole row is
// the tap (a 68px button) and the icon well keeps its colour. Both were built because Alex asked
// of the pills, "does it not look messy with so many items in a list under each other like this?";
// he saw the two side by side and chose the arrows ("these both look like good upgrades to me").
// The pill is this one word away. A row with a state says it in its grey line, which is what is
// left to say it ("2 guesses in · keep hunting", "Done · guess who"). The Quiz row keeps its pill.
const MORE_MODES_ARROWS = true;

// The Draft's NEW label shows to everyone until this date (1.8.1, 15 Oct 2026).
const DRAFT_NEW_UNTIL = new Date('2026-11-15T00:00:00').getTime();

/**
 * "New in 5h 12m" on the all-done strip: the time to local midnight, when all
 * four dailies change (each one's day is the LOCAL date). ⚠️ IT TICKS ON ITS
 * OWN. It used to read `new Date()` inside Home's render, so it said whatever
 * it said when Home last rendered and then sat still (review, 14 Oct 2026).
 * Its own 30s clock, like DailyDone's: minute granularity, and only this span
 * re-renders, not Home.
 */
function NextDailiesIn() {
  const t = useT();
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  return <span className="dds-next">{t("home.done.next", { time: countdownText(msToNextLocalMidnight(now)) })}</span>;
}

function HomeScreenImpl({
  // False when the web app bar is on screen — it carries its own gear, and two
  // routes to Settings, stacked, is the clutter the wordmark used to hide.
  showSettings = true,
  profile,
  loginStreak,
  streakPulsing,
  bestLoginStreak,
  stats,
  xp,
  dailyHistory,
  dailyDone,
  dailyScore,
  setTab,
  setNameEditNonce,
  setScreen,
  showToast,
  viewPuzzleStatus,
  viewDailyScore,
  startMode,
  shareCard,
  challenge,
  onPlayChallenge,
  onDismissChallenge,
  setOnlineAutoCreate,
  notifCount = 0,
  onOpenNotifs,
  clubPacks,
  clubAbbr,
  launchClubQuiz,
  // First session on this device (App.jsx showFirstQuizTip). The banner that
  // used to carry the tip is gone (2026-09-06 critique): the Footle row says
  // "Start here" instead, so the tip and its target are the same tap.
  firstSession = false,
  // Mates' leagues: the App passes this on the web only (never in a native
  // shell, phase 1), so its absence hides the card everywhere else.
  onOpenLeague,
  onStartLeague,
}) {
  const { user, profile: authProfile } = useAuth();
  const t = useT();
  useLang(); // the dateline and the XP follow the language (fmtLocale)
  // The card fetches for a member on this browser, or once a session for a
  // signed-in player (a membership made on another device).
  // Drawn again when a league is made, joined or left in this session: the
  // member flag below is read from storage, which React does not watch.
  // A STREAK ALIVE BUT NOT YET KEPT TODAY (28 Nov 2026): the last day on the
  // stored record (the one the tick writes, App.jsx) is before today. The pill
  // is drawn unlit and the day line under it says what playing does. It
  // flips when a daily is finished (loginStreak moves) or the day turns.
  const todayNum = localDayNow();
  const streakOpen = React.useMemo(() => {
    if (!(loginStreak > 0)) return false;
    try {
      const rec = JSON.parse(localStorage.getItem("biq_login_streak") || "null");
      const last = Number(rec?.lastDay);
      return Number.isFinite(last) && last > 0 && last < todayNum;
    } catch { return false; }
  }, [loginStreak, todayNum]);
  const [, leaguesChanged] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => {
    window.addEventListener("biq:leagues-changed", leaguesChanged);
    return () => window.removeEventListener("biq:leagues-changed", leaguesChanged);
  }, []);
  const leagueMember = (() => { try { return localStorage.getItem("biq_league_member") === "1"; } catch { return false; } })();
  const leagueCardOn = !!onOpenLeague && (leagueMember || (() => {
    try { return !!user && sessionStorage.getItem("biq_league_checked") !== "1"; } catch { return false; }
  })());
  // THE LEAGUE ROW HOLDS ITS PLACE FROM THE FIRST FRAME (17 Nov 2026). The card
  // is a lazy chunk and then a fetch, and until both had answered it drew
  // nothing: on every cold start the row arrived about a second after the rest
  // of Home and pushed Multiplayer and "Find a quiz" down (Alex's recording of
  // build 181). What stands there meanwhile: the way in for a phone that is in
  // no league, which is also what the fetch nearly always answers. For a
  // member, an empty card of the same height, but only when the card has an
  // answer remembered to draw the moment its chunk arrives (lib/leagues.js,
  // cachedLeagues): a box that might be followed by nothing would be a jump
  // of its own.
  const leagueSeen = leagueMember && (() => { try { return !!localStorage.getItem("biq_league_home"); } catch { return false; } })();
  const leagueWait = leagueMember ? (leagueSeen ? <div className="lg-home-wait" aria-hidden="true" /> : null)
    : onStartLeague ? <LeagueStartRow onStart={onStartLeague} /> : null;

  // Cold-start race: on native the session restores from Preferences AFTER first
  // paint, so there's a brief guest window before `user` is set during which the
  // "set your name" CTA would flash for an already-signed-in user. Defer the CTA
  // past that startup transient — homeAuthLoading covers the profile-fetch window,
  // this covers the session-restore window.
  const [ctaSettled, setCtaSettled] = React.useState(false);
  React.useEffect(() => {
    const timer = setTimeout(() => setCtaSettled(true), 800);
    return () => clearTimeout(timer);
  }, []);

  // Which modes this device has already opened, so a NEW badge can retire
  // itself the moment it has done its job. Self-clearing beats a hard-coded
  // date: a badge that outlives the user's first visit stops meaning "new"
  // and starts meaning "this app decorates things at random".
  //
  // ⚠️ biq_modes_seen is a DEVICE-SCOPED UX dismiss-flag, so it must NOT go in
  // USER_SCOPED_STATIC_KEYS (useAuth.jsx) — signing out and back in on your own
  // phone should not re-announce a mode you have already played. Same reasoning
  // that biq_onboarded is documented as preserved there; the over-zealous
  // catch-all inclusion caused real replay reports last time.
  const [seenModes, setSeenModes] = React.useState(() => {
    try { return JSON.parse(localStorage.getItem('biq_modes_seen') || '{}') || {}; }
    catch { return {}; }
  });
  const markModeSeen = React.useCallback((key) => {
    setSeenModes((prev) => {
      if (prev[key]) return prev;
      const next = { ...prev, [key]: 1 };
      try { localStorage.setItem('biq_modes_seen', JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  }, []);

  // Display name for the desktop rail cards (mirrors the greeting's name logic;
  // plain consts, not hooks, so hook order is untouched). Placeholder usernames
  // (Player / player_xxxxx) fall back to a neutral label rather than being shown.
  // Whether Trail has a puzzle today. Read once here rather than inside the
  // daily-zone IIFE, because the entry point now lives in the More-modes grid.
  const trailLive = (() => { try { return hasTrailOn(); } catch { return false; } })();
  // Top 10 has a list today when the day falls inside its schedule. The lists
  // themselves stay in the lazy screen chunk; this reads one number.
  const top10Live = (() => { try { return isTop10Live(); } catch { return false; } })();
  // Cheap enough to compute inline: an array lookup against the frozen log,
  // no ranking work. The heavy pool/ranking import stays inside the lazy
  // screen chunk so the home screen never pays for it.
  // MYSTERY_ENABLED is the pull switch (see lib/mysteryPlayer.js) — the search
  // bank cannot find Ronaldo, so the mode is hidden rather than shipped broken.
  const mysteryLive = (() => {
    if (!MYSTERY_ENABLED) return false;
    try { return !!answerIdForDay(MYSTERY_SCHEDULE, mysteryDayIndex()); } catch { return false; }
  })();

  // Top 10 took Mystery Player's place as the fourth daily (Alex, 9 Oct 2026:
  // "We fully replace Mystery Player with top 10"). On a day Top 10 has a list,
  // Mystery is a side mode: one card at the top of More modes, not a row in
  // Today and not counted in the day's set. Before Top 10's first day, and on
  // any day its schedule has run dry, Mystery is the fourth daily as before,
  // so the Today block never drops to three.
  const mysteryDaily = mysteryLive && !top10Live;

  // BALLPARK, IN A PREVIEW BUILD (29 Nov 2026): one of the day's dailies
  // (BALLPARK_LIVE, lib/ballparkPreview.js). It counts on the day line and in
  // the fold to one strip, and its row stays under More modes for now: where
  // it finally lives is the owner's call. The row is one object in the shape
  // of the Today rows below, so moving it into that stack is a move (push it
  // onto `rows`), not a rewrite. With the switch off it is null and nothing
  // here counts it.
  const bp = BALLPARK_LIVE ? (() => { try { return ballparkToday(); } catch { return { state: "none", guessed: 0, count: null }; } })() : null;
  const ballparkRow = bp ? {
    key: "ballpark", name: "Ballpark", Icon: Target, accent: BALLPARK_ACCENT, rgb: BALLPARK_RGB,
    done: bp.state === "done", open: bp.state === "open",
    sub: bp.state === "done" ? (bp.count == null ? rowLine(t("ch.done")) : rowLine(t("home.row.doneScore"), { score: `${bp.count}/3` }))
      : bp.state === "open" ? rowLine(t("home.ballpark.open"), { n: bp.guessed })
      : rowLine(t("home.ballpark.sub")),
    onTap: () => setScreen("ballpark"),
    aria: bp.state === "done" ? t("home.row.ariaReview", { mode: "Ballpark" })
      : bp.state === "open" ? t("home.ballpark.ariaOpen", { n: bp.guessed })
      : t("home.row.ariaPlay", { mode: "Ballpark" }),
  } : null;

  // Same discipline as trailLive/mysteryLive: never advertise a mode that
  // cannot be played. Counted against the per-tag COUNTS (a few bytes), not the
  // index (562 KB) and never the bank (2.3 MB): Home decides, it does not play.
  // ⚠️ Importing questions-index.js statically here puts it in the Home chunk
  // the moment TOPICAL_PACK is non-null — scripts/audit-home-budget.mjs fails
  // the build on that shape. Retiring the pack is one constant away.
  const topicalLive = (() => {
    if (!TOPICAL_PACK?.tag) return false;
    try { return (QB_TAG_COUNTS[TOPICAL_PACK.tag] || 0) >= 10; } catch { return false; }
  })();

  // The end of a More modes row (MORE_MODES_ARROWS above): its pill, or the mates rows' arrow.
  const modeEnd = (label) => (MORE_MODES_ARROWS
    ? <span className="mp-row-chev" aria-hidden="true"><ChevronRight size={18} strokeWidth={2.4} /></span>
    : <span className="t7s-cta">{label}</span>);

  const isPlaceholderName = (n) => !n || n === "Player" || /^player_/i.test(n);
  const railUsername = authProfile?.username && !isPlaceholderName(authProfile.username) ? authProfile.username : null;
  const railName = railUsername || (profile?.name && !isPlaceholderName(profile.name) ? profile.name : t("home.rail.anonName"));

  return (
    <div className="screen tab-content home-screen">
      {/* ─────────── LEFT / MAIN COLUMN ─────────── */}
      <div className="home-col-main">
      {/* Greeting row — Sprint #11 Stage 3: streak chip relocated here
          (top-right of greeting), sub-text replaced with context-aware
          nudges keyed on what's still actionable today. */}
      {(() => {
        const homeAuthLoading = !!user && !authProfile;
        const homeLocalName = (profile?.name || "").trim();
        // Sprint #100: treat the server default usernames as "no real name"
        // so social sign-ups that landed on player_xxxxx (Apple Hide-My-Email
        // repeat / missing-name) get the set-your-name nudge instead of being
        // greeted as "player_13418". Real usernames suppress the CTA.
        const isDefaultName = (n) => !n || n === "Player" || /^player_/i.test(n);
        const homeRealUsername = authProfile?.username && !isDefaultName(authProfile.username) ? authProfile.username : null;
        const homeHasUsername = !!homeRealUsername;
        // The greeting line (time of day, no name) is components/HomeGreeting.jsx
        // since 2026-10-20: the i18n pilot. Its hour rules and their history
        // ("Still up", the retired "Good ebening" egg) moved with it.
        const ws = readWordleTodayStatus();
        const footleDone = ws.kind === "won" || ws.kind === "lost";
        // Sprint #12: when both daily rituals are complete, omit the
        // subtext entirely — the Daily zone's "2/2 done" status carries
        // the celebration, the greeting line stays calm.
        //
        // 2026-07-29: the both-OPEN case is that same situation mirrored, so it
        // is null too. "Daily puzzle is up." sat directly above a card reading
        // "0/2 today" and told the user nothing the card wasn't already saying
        // more precisely. The one-done cases stay: naming WHICH ritual is still
        // open is real information the chip's bare count can't give.
        // Sunday 6 September — the anchor NYT Games opens on. A guest saw
        // "Good evening" with no subject as the first line of the app.
        return (
          <div className="hg-block" style={{padding:"6px 0 8px"}}>
            {/* ⚠️ NO LOGO, NO WORDMARK. Alex, 2026-09-06: "why have ball iq app
                and logo top left here? does not make sense". He is right, and it
                is the same note he gave about the F mark a week earlier: inside
                the app nobody needs telling which app they are in. The website
                header carries the brand, because a visitor arrives there from a
                search result and needs to know where they landed; a player on
                the Home tab already knows, and the mark was spending the most
                valuable strip on screen to tell them.

                What earns the space is what changes: the day (this is a daily
                app — the date says which puzzles these are), then the streak,
                then the way out to Settings. The greeting is the time of day,
                no name (2026-09-09 — see HomeGreeting.jsx), with the date above it. */}
            <div style={{display:"flex", alignItems:"center", gap:10}}>
              <div style={{display:"flex", flexDirection:"column", alignItems:"flex-start", gap:6, flex:1, minWidth:0}}>
                {/* THE DATELINE (Alex, 2026-09-07, option D of the five he was
                    shown): the date is a small tracked label, and "Today" below
                    is the one real heading. Before this the date was 17px/800
                    in --t1 and "Today" was 15px/800 in --t1 -- two headings of
                    near-identical weight and colour, ten pixels apart, saying
                    the same thing. Demoting one of them was the fix; making the
                    date the quiet one keeps the word "Today" as the landmark
                    people scan for, and the date still says WHICH day's puzzles
                    these are, which is the job it was promoted for. */}
                {/* ONE HEADING (Alex, 2026-09-09, on build 121: "remove Today and
                    put the dateline under the greeting"). Three stacked headings
                    — date, greeting, Today — became two once the well anchored
                    the dailies. The greeting is the heading; the date sits under
                    it as the metadata line, with the 0/4 status on its right. */}
                <HomeGreeting />
              </div>
              {loginStreak > 0 && (
                <span className={`hst-streak${streakOpen ? ' is-open' : ''}${streakPulsing ? ' is-pulsing' : ''}`} aria-label={t(streakOpen ? "home.streakOpen" : "home.streak", { count: loginStreak })}>
                  <span className="hst-flame" aria-hidden="true"><Flame size={14} strokeWidth={2.4} /></span>
                  <span className="hst-num">{loginStreak}</span>
                </span>
              )}
              {/* Notification bell — the Home tab hides the shared header, so the
                  bell lives here (signed-in only; onOpenNotifs passed then). */}
              {onOpenNotifs && (
                <button onClick={onOpenNotifs} className="icon-btn hdr-ic" aria-label={notifCount > 0 ? t("nav.notificationsNew", { count: notifCount }) : t("nav.notifications")} style={{flexShrink:0, position:"relative"}}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
                  {notifCount > 0 && <span className="notif-dot" aria-hidden="true" />}
                </button>
              )}
              {/* 1.1: settings gear inline with the greeting (the shared header
                  row is hidden on Home) — one tidy top row, no dead space. */}
              {showSettings && (
                <button onClick={() => setScreen("settings")} className="icon-btn hdr-ic" aria-label={t("nav.settings")} style={{flexShrink:0}}><Settings size={18} strokeWidth={2.25} aria-hidden="true" /></button>
              )}
            </div>
          </div>
        );
      })()}


      {/* 1.1 async challenge: a friend's "beat my Daily 7" link landed here.
          Shown only when the challenge is for today and the user hasn't played
          yet (gated by the parent). Play routes into today's Daily 7; the
          head-to-head result toasts on completion. */}
      {challenge && (
        <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",marginBottom:10,background:"linear-gradient(135deg, rgba(88,204,2,0.16), rgba(88,204,2,0.05))",border:"1px solid rgba(88,204,2,0.30)",borderRadius:14}}>
          <span style={{display:"inline-flex",color:"var(--accent)"}} aria-hidden="true"><Trophy size={22} strokeWidth={2.2} /></span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13.5,fontWeight:800,color:"var(--t1)",lineHeight:1.25}}>
              {challenge.name ? t("home.challenge.by", { name: challenge.name }) : t("home.challenge.anon")}
            </div>
            <div style={{fontSize:12,color:"var(--t2)",marginTop:1}}>
              {t(challenge.date !== dateToYMD(new Date()).replace(/-/g, "") ? "home.challenge.beatYesterday" : "home.challenge.beat", { score: challenge.score })}
            </div>
          </div>
          <button
            onClick={onPlayChallenge}
            style={{flexShrink:0,minHeight:36,padding:"8px 14px",background:"var(--accent)",color:"var(--grn-ink)",border:"none",borderRadius:999,boxShadow:"0 8px 22px -8px rgba(88,204,2,0.55)",fontFamily:"inherit",fontSize:13.5,fontWeight:800,cursor:"pointer",WebkitTextFillColor:"var(--grn-ink)"}}
          >
            {t("common.play")}
          </button>
          <button
            onClick={onDismissChallenge}
            aria-label={t("home.challenge.dismiss")}
            style={{flexShrink:0,background:"none",border:"none",color:"var(--t3)",fontSize:18,cursor:"pointer",padding:"4px 2px",lineHeight:1}}
          >
            ×
          </button>
        </div>
      )}

      {/* The reply to a challenge this device sent, when there is one. */}
      {hasSentChallenge() && (
        <React.Suspense fallback={null}><MateReplyCard onStartLeague={onStartLeague} /></React.Suspense>
      )}

      {/* ── TODAY ZONE ──
          Four equal rows (Footle, Daily 7, Transfer Trail, Mystery Player) under
          a shared "TODAY" eyebrow and an X/4 counter — the same block the website
          renders. Since 2026-09-06 there is no hero card and no inline board here:
          the rows carry state (Play / Continue / Review) and the edition number. */}
      {(() => {
        const ws = readWordleTodayStatus();
        const footleDone = ws.kind === "won" || ws.kind === "lost";
        // Since 2026-09-06 nothing here is a hero: four equal rows, like the
        // website's Today block. The COUNT was already all four. It says "today", and since the
        // Daily tab now lists all four it has to mean all four — a Home reading
        // "0/2 today" beside a Daily tab reading "0 of 4 played" is the app
        // contradicting itself. So the fraction counts every live daily puzzle
        // and the whole status becomes the way through to the other two: it
        // promotes them without adding a card.
        const trailDone = ["won", "lost"].includes(loadTrailDay()?.status);
        const mysteryRes = loadMysteryResult(new Date());
        const mysteryDone = !!(mysteryRes?.won || mysteryRes?.gaveUp);
        const mysteryGuesses = mysteryDone ? 0 : (mysteryRes?.guesses?.length || 0);
        // 10 Nov 2026: an unfinished Daily 7 is kept (lib/dailyRun.js), so the
        // row says Continue with the count, like Footle's.
        const dailyAnswered = dailyDone ? 0 : dailyRunAnswered(dateToYMD(new Date()));
        const top10Day = top10Live ? loadTop10Day(dateToYMD(new Date())) : null;
        const top10Done = top10Day?.status === "done";
        const top10Found = top10Day?.score || 0;
        const top10Open = !top10Done && (top10Day?.picks?.length || 0) > 0;
        const total = 2 + (trailLive ? 1 : 0) + (top10Live ? 1 : 0) + (mysteryDaily ? 1 : 0) + (ballparkRow ? 1 : 0);
        const doneCount = (footleDone ? 1 : 0) + (dailyDone ? 1 : 0)
          + (trailLive && trailDone ? 1 : 0) + (top10Live && top10Done ? 1 : 0) + (mysteryDaily && mysteryDone ? 1 : 0)
          + (ballparkRow?.done ? 1 : 0);
        const allDone = doneCount === total;
        return (
          <div className="daily-zone" role="group" aria-label={t("home.today.label")}>
            <div className="daily-zone-head">
              {/* On the narrowest phones the streak line beside it leaves no room
                  for the long date ("SATURDAY, NOVEMB…"), so while that line is
                  up the date has a short form to fall back to (app.css,
                  .hg-d-short under 360px). */}
              <span className="hg-dateline">{streakOpen && !allDone
                ? <><span className="hg-d-full">{new Date().toLocaleDateString(fmtLocale(), { weekday: "long", day: "numeric", month: "long" })}</span><span className="hg-d-short">{new Date().toLocaleDateString(fmtLocale(), { weekday: "short", day: "numeric", month: "short" })}</span></>
                : new Date().toLocaleDateString(fmtLocale(), { weekday: "long", day: "numeric", month: "long" })}</span>
              {/* A STREAK NOT YET KEPT TODAY SAYS SO HERE (28 Nov 2026). This line
                  is about today's dailies as a group, and any one of them keeps
                  the streak, so the reminder is theirs together: "Make it 13
                  today", in the pill's yellow, right under the unlit pill. It
                  was first built on the Footle row, as drawn; Alex: "is it not
                  weird to have it on the footle card that reminder?" (it read
                  as Footle's job, and was cut off at 320). Once a daily is
                  finished the line is the count again. */}
              <button type="button" className={`daily-zone-status hit44${allDone ? " is-done" : ""}${streakOpen && !allDone ? " is-keep" : ""}`}
                onClick={() => setTab("daily")}
                aria-label={allDone ? t("home.today.allDoneAria", { total })
                  : streakOpen ? t("home.makeItAria", { n: loginStreak + 1 })
                  : t("home.today.progressAria", { done: doneCount, total })}>
                {allDone ? t("home.today.allDone", { total })
                  : streakOpen ? t("home.makeIt", { n: loginStreak + 1 })
                  : t("home.today.progress", { done: doneCount, total })}
                <span aria-hidden="true" style={{ marginLeft: 5, opacity: 0.7 }}>›</span>
              </button>
            </div>
            {/* THE WELL holds the TILES ONLY (2026-09-09, second look). With
                "Today · 0/4" inside it the box read as a card ABOUT today —
                every other section on this page keeps its title outside its
                content (Find a quiz, More modes), so this one does too. */}
            <div className="daily-well">
            {/* FOUR EQUAL ROWS (Alex, 2026-09-06, after seeing the app home beside the
                website's Today block): the Footle hero card carried a worked example
                the returning player has seen a hundred times, Mystery sat in the mode
                grid while the counter said "/4", and the Trail row wore the Daily 7's
                amber pill. One row shape for all four, each carrying its own mode
                colour in the icon well and the pill through --mode / --mode-rgb, the
                edition number beside the name, the state in the subline — the same
                block the website renders, so the app and the site are one product. */}
            {(() => {
              const rows = [
                {
                  key: "footle", name: "Footle", no: getFootleNumber(), accent: MODE_ACCENT.footle, rgb: MODE_RGB.footle,
                  icon: <span className="fh-tile fh-tile-green t7s-f" aria-hidden="true">F</span>,
                  done: footleDone, open: ws.kind === "in-progress",
                  sub: ws.kind === "won" ? rowLine(t("home.footle.solved"), { n: ws.used })
                    : ws.kind === "lost" ? rowLine(t("home.footle.lost"))
                    : ws.kind === "in-progress" ? rowLine(t("home.footle.inProgress"), { n: ws.used })
                    // ⚠️ ONE LINE EACH, ON EVERY PHONE. These four sub-lines must stay
                    // short enough not to wrap at 360pt: a row whose line wraps is
                    // taller than its neighbours, and the stack reads as uneven
                    // (seen in the simulator at 402pt, 13 Oct 2026: Footle and
                    // Transfer Trail wrapped, Daily 7 and Top 10 did not; Alex
                    // had flagged the same thing on the website the day before).
                    : firstSession ? rowLine(t("home.footle.start"))
                    : rowLine(t("mode.footle.short")),
                  // Done or not, the row opens the Footle screen: a finished board
                  // shows the result panel (DailyDone) — share, streak, the other
                  // open dailies. The separate status screen stays for the Daily
                  // tab's archive rows (2026-09-06).
                  onTap: () => setScreen("wordle"),
                  aria: t(footleDone ? "home.row.ariaReview" : "home.row.ariaPlay", { mode: "Footle" }),
                },
                {
                  key: "daily", name: "Daily 7", Icon: ClipboardList, accent: MODE_ACCENT.daily7, rgb: MODE_RGB.daily7,
                  done: dailyDone, open: dailyAnswered > 0,
                  sub: dailyDone ? rowLine(t("home.row.doneScore"), { score: `${dailyScore}/7` })
                    : dailyAnswered > 0 ? rowLine(t("home.daily7.inProgress"), { n: dailyAnswered })
                    : rowLine(t("home.daily7.sub")),
                  onTap: () => (dailyDone ? viewDailyScore(new Date(), dailyScore) : startMode("daily")),
                  aria: dailyDone ? t("home.daily7.ariaDone", { score: dailyScore })
                    : dailyAnswered > 0 ? t("home.daily7.ariaOpen", { n: dailyAnswered })
                    : t("home.daily7.ariaPlay"),
                },
                ...(trailLive ? [{
                  key: "trail", name: "Transfer Trail", no: getTrailNumber(), Icon: Route, accent: MODE_ACCENT.trail, rgb: MODE_RGB.trail,
                  done: trailDone,
                  sub: rowLine(trailDone ? t("home.trail.doneSub") : t("home.trail.sub")),
                  onTap: () => setScreen("trail"),
                  aria: t(trailDone ? "home.row.ariaReview" : "home.row.ariaPlay", { mode: "Transfer Trail" }),
                }] : []),
                ...(top10Live ? [{
                  key: "top10", name: "Top 10", no: getTop10Number(), Icon: ListOrdered, accent: MODE_ACCENT.top10, rgb: MODE_RGB.top10,
                  done: top10Done, open: top10Open,
                  sub: top10Done ? rowLine(t("home.row.doneScore"), { score: `${top10Found}/10` })
                    : top10Open ? rowLine(t("home.top10.found"), { n: top10Found })
                    : rowLine(t("home.top10.sub")),
                  onTap: () => setScreen("top10"),
                  aria: top10Done ? t("home.top10.ariaDone", { n: top10Found })
                    : top10Open ? t("home.top10.ariaOpen", { n: top10Found })
                    : t("home.row.ariaPlay", { mode: "Top 10" }),
                }] : []),
                ...(mysteryDaily ? [{
                  key:"mystery", Icon: UserRoundSearch, name: "Mystery Player", no: mysteryNumber(), accent: MODE_ACCENT.mystery, rgb: MODE_RGB.mystery,
                  // ⚠️ AN IN-PROGRESS MYSTERY READ AS UNTOUCHED. Every guess is
                  // persisted (saveMysteryResult writes on each one), so two
                  // guesses in you could close the app, come back, and Home
                  // still said "Play · Guess who from career clues" — the row
                  // hid work the player had already done. Footle's row has had
                  // the `open`/"Continue" state since launch; Mystery just
                  // never set it. Same anatomy, same word.
                  done: mysteryDone, open: mysteryGuesses > 0,
                  sub: rowLine(mysteryDone ? t("home.mystery.doneSub")
                    : mysteryGuesses > 0 ? t("home.mystery.guessesIn", { count: mysteryGuesses })
                    : t("home.mystery.sub")),
                  onTap: () => setScreen("mystery"),
                  aria: mysteryDone ? t("home.row.ariaReview", { mode: "Mystery Player" })
                    : mysteryGuesses > 0 ? t("home.mystery.ariaOpen", { count: mysteryGuesses })
                    : t("home.row.ariaPlay", { mode: "Mystery Player" }),
                }] : []),
              ];
              // ⚠️ ONCE ALL OF TODAY'S ARE DONE, THEY FOLD TO ONE STRIP. Four
              // grey "Review" rows used to hold the top of Home after the day
              // was finished, and everything still playable sat below the fold
              // (play-test, 14 Oct 2026). The strip keeps a way back into each
              // finished puzzle and lets the modes below move up a screen.
              if (allDone) {
                const SHORT = { footle: "Footle", daily: "Daily 7", trail: "Trail", top10: "Top 10", mystery: "Mystery" };
                return (
                  <div className="daily-done-strip">
                    <div className="dds-head">
                      <CircleCheck size={20} strokeWidth={2.2} aria-hidden="true" className="dds-tick" />
                      <span className="dds-title">{total === 4 ? t("home.done.titleFour") : t("home.done.title", { n: total })}</span>
                      <NextDailiesIn />
                    </div>
                    <div className="dds-chips">
                      {rows.map((r) => (
                        <button key={r.key} type="button" className="dds-chip" style={{ "--mode": r.accent, "--mode-rgb": r.rgb }} onClick={r.onTap} aria-label={r.aria}>
                          <span className="dds-chip-icon" aria-hidden="true">{r.Icon ? <r.Icon size={15} strokeWidth={2} /> : <span className="dds-f">F</span>}</span>
                          {SHORT[r.key] || r.name}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
              // The next unplayed game is the one tinted Play (calmer Home, 28 Oct).
              const nextKey = rows.find((x) => !x.done)?.key;
              return rows.map((r) => (
                <button
                  key={r.key}
                  className={`todays-seven-secondary is-mode ${r.key}-row${r.done ? " is-done" : ""}${r.key === nextKey ? " is-next" : ""}`}
                  style={{ "--mode": r.accent, "--mode-rgb": r.rgb }}
                  onClick={r.onTap}
                  aria-label={r.aria}
                >
                  <span className="t7s-icon" aria-hidden="true">{r.icon || <r.Icon size={22} strokeWidth={2} />}</span>
                  <span className="t7s-body">
                    <span className="t7s-title"><span className="t7s-name">{r.name}</span>{r.no ? <span className="t7s-no">{t("home.row.no", { n: r.no })}</span> : null}</span>
                    <span className="t7s-sub">{r.sub}</span>
                  </span>
                  <span className="t7s-cta">{t(r.done ? "home.row.review" : r.open ? "home.row.continue" : "common.play")}</span>
                </button>
              ));
            })()}
            </div>
          </div>
        );
      })()}

      {/* ── WITH YOUR MATES ── the league and Multiplayer under one heading
          (11 Nov 2026). They were two loose cards between the dailies and
          "Find a quiz". A heading, as "Find a quiz" and "More modes" have, and
          not a second bordered box: the box is what marks the dailies as the
          thing to do every day (Alex asked; this was the verdict). */}
      <div className="home-mates">
      <div className="home-section-title">{t("home.mates")}</div>
      {/* The league: the card for a member, the way in for everyone else. */}
      {leagueCardOn ? (
        <React.Suspense fallback={leagueWait}><LeagueHomeCard onOpen={onOpenLeague} onStart={onStartLeague} wait={leagueWait} /></React.Suspense>
      ) : onStartLeague ? (
        // In no league: the way in (LeagueStartRow says why it is here).
        <LeagueStartRow onStart={onStartLeague} />
      ) : null}

      {/* ── PLAY WITH FRIENDS — one row, same anatomy as the Today rows
          (2026-09-06 critique: it had the loudest button on the screen and the
          seventh position, 11 plays in 30 days). The whole row opens the Online
          tab; the quiet Invite pill that created a room from here left on 24
          Nov 2026 (MultiplayerCard.jsx says why), and creating a room is the
          first button on that tab. "Same phone" lives there too ("Local pass &
          play"), where couch play already was. */}
      <MultiplayerCard
        // Guests are deliberately NOT gated here — the Online tab is viewable
        // signed-out and gates on create/join, so sending them to an auth prompt
        // for a browse would be a harsher funnel than the buttons have.
        onOpen={() => setTab("online")}
        showToast={showToast}
      />
      {/* Pass and play, the card's last row (PassPlayRow says why it is here). */}
      <PassPlayRow onOpen={() => startMode("local")} />
      </div>
      </div>

      {/* ─────────── RIGHT RAIL (desktop-only, render-always/CSS-reveal) ─────────── */}
      <div className="home-rail" aria-label={t("home.rail.label")}>
        {/* Ball IQ rating card */}
        {(() => {
          const acc = (stats?.totalAnswered > 0 && (stats?.totalCorrect || 0) <= stats.totalAnswered)
            ? (stats.totalCorrect || 0) / stats.totalAnswered : 0.4;
          const card = computeCard(stats?.catStats || {}, acc, { c: stats?.totalCorrect || 0, a: stats?.totalAnswered || 0 }, stats?.cardLeague);
          const tm = tierPalette(card.tier);
          const lvl = getLevelInfo(xp || 0);
          return (
            <div className="hr-card hr-rating">
              <div className="hr-rating-glow" aria-hidden="true" />
              <div className="hr-rating-id">
                <div className="hr-avatar" style={{ borderColor: "var(--accent)" }}>
                  {/* One avatar component, not a hand-rolled <img> beside it. The
                      bespoke branch hid itself on a dead URL and left a hole;
                      ProfilePic now falls back to the person's monogram. */}
                  <ProfilePic value={currentAvatarId(authProfile, profile)} url={authProfile?.avatar_url} name={railName} />
                </div>
                <div className="hr-rating-idcol">
                  <div className="hr-rating-name">
                    <span className="hr-rating-nametext">{railName}</span>
                    <svg className="hr-rating-pencil" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
                  </div>
                  <span className="hr-rating-lvl"><lvl.level.Icon size={13} strokeWidth={2.3} /> {lvl.level.name ? `${levelName(lvl.level.name)} · ` : ""}{(xp || 0).toLocaleString(fmtLocale())} XP</span>
                </div>
              </div>
              {/* A rating you have not earned is not a rating. computeCard's
                  0.4 default produced "64 OVERALL SILVER" for a stranger who
                  had answered nothing — the same fabricated-number bug the
                  Profile tab fixed on 2026-08-28, still live on the desktop
                  rail, and now the first thing a front-door visitor reads.
                  Zero answers → an honest empty state; the card appears
                  after the first game. */}
              {(stats?.totalAnswered || 0) >= MIN_RATED_ANSWERS ? (
                <div className="hr-rating-score">
                  <div className="hr-rating-num">{card.overall}</div>
                  <div className="hr-rating-scap">
                    <div className="hr-rating-overall">{t("home.rail.overall")}</div>
                    <div className="hr-rating-tier">{tm.label}</div>
                  </div>
                </div>
              ) : (
                <div className="hr-rating-score hr-rating-empty">
                  <div className="hr-rating-num" aria-hidden="true">—</div>
                  <div className="hr-rating-scap">
                    <div className="hr-rating-overall">{t("home.rail.overall")}</div>
                    <div className="hr-rating-tier" style={{ color: "var(--t2)", textTransform: "none", letterSpacing: 0, fontWeight: 600 }}>{t("home.rail.unrated")}</div>
                  </div>
                </div>
              )}
              <button type="button" className="hr-rating-view" onClick={() => setTab("profile")}>
                {t("home.rail.viewProfile")}
              </button>
            </div>
          );
        })()}

        {/* Streak + 14-day form */}
        {(() => {
          // Drive the 14-cell bar from the SAME login streak the number above
          // shows (there's no per-day login history to map, and the old
          // dailyHistory cells tracked a DIFFERENT metric — daily-puzzle
          // completion — so a 3-day login streak lit 0 cells). i = days-ago
          // (0 = today); a streak of N lights the N most recent cells, so the
          // lit run always agrees with .hr-streak-num. Capped at the 14 shown.
          const streakDays = Math.max(0, loginStreak || 0);
          const cells = [];
          for (let i = 13; i >= 0; i--) {
            cells.push({ done: i < streakDays, isToday: i === 0 });
          }
          const best = Math.max(bestLoginStreak || 0, loginStreak || 0);
          return (
            <div className="hr-card hr-streak">
              <div className="hr-streak-head">
                <div className="hr-streak-num"><span className="hr-flame" aria-hidden="true"><Flame size={18} strokeWidth={2.3} /></span>{loginStreak || 0}</div>
                <div className="hr-streak-meta">
                  <div className="hr-streak-label">{t("home.rail.dayStreak")}</div>
                  <div className="hr-streak-best">{t("home.rail.best", { n: best })}</div>
                </div>
              </div>
              <div className="hr-form" aria-label={t("home.rail.formAria", { n: loginStreak || 0 })}>
                {cells.map((c, i) => (
                  <span key={i} className={`hr-form-cell${c.done ? " is-done" : ""}${c.isToday ? " is-today" : ""}`} />
                ))}
              </div>
              <div className="hr-form-cap">{t("home.rail.last14")}</div>
            </div>
          );
        })()}

        {/* Your form — quick-stats card (mock screen 01, 3rd rail card). Same
            real computation the Profile scouting report uses: overall accuracy,
            best classic score, and the strongest competition from the card model.
            Cold-start (no games yet) → a friendly prompt, never fake numbers. */}
        {(() => {
          const answered = stats?.totalAnswered || 0;
          const correct = stats?.totalCorrect || 0;
          const acc = answered > 0 && correct <= answered ? correct / answered : 0.4;
          const hasPlayed = answered >= MIN_RATED_ANSWERS;
          const card = computeCard(stats?.catStats || {}, acc, { c: stats?.totalCorrect || 0, a: stats?.totalAnswered || 0 }, stats?.cardLeague);
          const played = (card.ratings || []).filter((r) => r.answered >= MIN_RATED_ANSWERS).sort((a, b) => b.rating - a.rating);
          const strongest = played[0] || null;
          const best = stats?.bestScore || 0;
          return (
            <div className="hr-card hr-yf">
              <div className="hr-yf-title">{t("home.rail.yourForm")}</div>
              {hasPlayed ? (
                <div className="hr-yf-rows">
                  <div className="hr-yf-row"><span className="hr-yf-k">{t("home.rail.accuracy")}</span><span className="hr-yf-v">{Math.round(acc * 100)}%</span></div>
                  {best > 0 && <div className="hr-yf-row"><span className="hr-yf-k">{t("home.rail.bestScore")}</span><span className="hr-yf-v">{best} / 10</span></div>}
                  {strongest && <div className="hr-yf-row"><span className="hr-yf-k">{t("home.rail.strongest")}</span><span className="hr-yf-v hr-yf-v-green">{strongest.name}</span></div>}
                </div>
              ) : (
                <div className="hr-yf-empty">{t("home.rail.formEmpty")}</div>
              )}
            </div>
          );
        })()}
      </div>

      {/* ─────────── BELOW GRID (full-width) ─────────── */}
      <div className="home-col-below">
      {/* ── FIND A QUIZ ── The club finder moved here from the top of the screen
          (2026-09-06 critique, Alex: the search bar and the club scroller "do not
          belong where they sit"). On the return trip tap beats type: the four
          Today rows come first, the catalogue follows. The finder IS the club
          entry now — the Club Quiz tile below was the same door twice. */}
      <div className="home-section-title">{t("home.findQuiz")}</div>
      {/* FRONT DOOR: the club finder sits above everything but the greeting.
          Today's dailies follow; the modes grid stays below. */}
      <ClubFinder
        clubPacks={clubPacks}
        clubAbbr={clubAbbr}
        onPickClub={(key) => { if (launchClubQuiz) launchClubQuiz(key); else startMode("clubquiz"); }}
        onAllClubs={() => startMode("clubquiz")}
      />
      {/* ⚠️ THE LEAGUE DOOR BELONGS WITH THE CLUB DOOR. The grid below states
          the rule itself — "No Club Quiz tile: the finder above this grid is
          the club entry. Two doors to one room read as a longer list" — and
          League Quiz was breaking it from the other side: the league entry sat
          among the game MODES while the club entry sat here. They are the same
          kind of thing (pick a competition, get a quiz), they are what "Find a
          quiz" means, and League Quiz is the most-played mode in the grid over
          the last fortnight (44 plays / 9 players). Moving it also leaves the
          grid an even six, so the odd empty cell goes with it.
          Row anatomy, not a tile: mode colour on the well, one action.
          ⚠️ ONE QUIZ ROW, NOT FIVE ENTRIES (Alex, 16 Oct 2026). This row was
          League Quiz; it now also stands for the Classic, Legends, Chaos and
          Stadiums tiles that used to sit in the grid below. All five are chips
          (or, for Stadiums, a row) on the lazy Quiz screen, each still started
          by its own launcher. Do not put the tiles back next to it: two doors
          to one room read as a longer app, the rule the grid states itself.
          25 Nov 2026: the row sits in a plain card (.home-list, the dailies'
          card) and ends in the soft Play pill, in its own green; it keeps the
          pill while the More modes rows end in an arrow. */}
      <div className="home-list">
      <button
        type="button"
        className="todays-seven-secondary mp-row quiz-entry"
        onClick={() => setScreen("quiz-topics")}
        aria-label={t("home.quiz.aria")}
      >
        <span className="t7s-icon" aria-hidden="true"><CircleHelp size={22} strokeWidth={2} /></span>
        <span className="t7s-body">
          <span className="t7s-title"><span className="t7s-name">{t("home.quiz.title")}</span></span>
          <span className="t7s-sub">{rowLine(t("home.quiz.sub"))}</span>
        </span>
        <span className="t7s-cta">{t("common.play")}</span>
      </button>
      </div>
      {/* ── MORE MODES ── */}
      {/* Lucide icons replace emoji glyphs (2026-05-03). Stroke 2.25
          for a slightly bolder line that holds at the 20px size in
          the 36px rounded-square chip. Color = var(--accent) for a
          consistent green-on-dark identity across the grid.

          ⚠️ NO WORLD CUP 2026 ENTRY. Its tile left this grid on 22 Jul 2026
          (359f633b, Apple 5.2.1) and the mode has had 0 plays since 5 Aug;
          the tournament is over (return research, 16 Oct 2026). The
          wc2026-tagged questions still serve every other mode and the web
          /quiz/world-cup/ pages, so old links keep working. Do not bring a
          tile back for a finished event. */}
      <div className="home-section-title">{t("home.moreModes")}</div>
      {/* ONE CARD, THE DAILIES' KIT (25 Nov 2026, a proposal: three reviewers
          said Home changes style halfway down). Under this title sat a Draft
          card with a pink outline and a glow, two or three outlined cards and
          two outlined tiles. Now every mode is a row of one plain card with a
          hairline between rows (.home-list in app.css; phones, as the dailies'
          card is): the icon well in the row's own colour and, at its end, the
          grey arrow of the mates rows (MORE_MODES_ARROWS at the top of this
          file; the soft pill saying Play, Open, Continue or Review is the
          other setting). A tap does what it did.
          THE ORDER is Alex's, the same day, on the picture of this card: "let
          us put the best modes to the top yeah? probably top 10, ballpark and
          draft". So: Top 10 lists, Ballpark (preview builds only), Draft,
          Mystery Player, Survival. */}
      <div className="home-list">
      {/* Top 10 lists: the browser of club lists and past dailies (Alex, 15 Oct
          2026: a fan must be able to find their own club's lists). First in
          More modes since 25 Nov 2026. */}
      <button
        type="button"
        className="todays-seven-secondary mp-row"
        style={{ "--mode": MODE_ACCENT.top10, "--mode-rgb": MODE_RGB.top10 }}
        onClick={() => { markModeSeen("top10lists"); setScreen("top10lib"); }}
        aria-label={t("home.top10lists.aria")}
      >
        <span className="t7s-icon" aria-hidden="true"><ListOrdered size={22} strokeWidth={2} /></span>
        <span className="t7s-body">
          <span className="t7s-title"><span className="t7s-name">{t("home.top10lists.title")}</span>{!seenModes.top10lists && <span className="t7s-tag">{t("common.new")}</span>}</span>
          <span className="t7s-sub">{rowLine(t("home.top10lists.sub"))}</span>
        </span>
        {modeEnd(t("home.row.open"))}
      </button>
      {/* Ballpark, in a TEST build only (lib/ballparkPreview.js). BALLPARK_LIVE
          folds to the literal false in every normal build, so this row, its
          strings and the marker are not in the bundle. Since 29 Nov 2026 its
          line says the day's state, as the Today rows do (ballparkRow above). Same row as the others in this card, the
          NEW label's own look reading PREVIEW, in Ballpark's own colour
          (ballpark.css --bp). The data attribute is what the build's gate
          (scripts/audit-preview-build.mjs) and a release script look for. */}
      {BALLPARK_LIVE && ballparkRow && (
        <button
          type="button"
          className="todays-seven-secondary mp-row"
          data-preview="BALLPARK_PREVIEW_BUILD"
          style={{ "--mode": ballparkRow.accent, "--mode-rgb": ballparkRow.rgb }}
          onClick={ballparkRow.onTap}
          aria-label={ballparkRow.aria}
        >
          <span className="t7s-icon" aria-hidden="true"><ballparkRow.Icon size={22} strokeWidth={2} /></span>
          <span className="t7s-body">
            <span className="t7s-title"><span className="t7s-name">{ballparkRow.name}</span><span className="t7s-tag">{t("home.ballpark.tag")}</span></span>
            {/* Its state, as the Today rows say theirs (29 Nov 2026). */}
            <span className="t7s-sub">{ballparkRow.sub}</span>
          </span>
          {modeEnd(t(ballparkRow.done ? "home.row.review" : ballparkRow.open ? "home.row.continue" : "common.play"))}
        </button>
      )}
      {/* The Draft. Above Mystery Player, with a NEW label that stays until
          DRAFT_NEW_UNTIL whether or not it has been opened (Alex, 15 Oct 2026:
          "I see Draft as a way superior game mode to Mystery Player ... a new
          banner so people are more likely to see it"). It was first; since 25
          Nov 2026 Top 10 lists (and Ballpark, in a preview build) come before
          it, by the order above. Its outline and glow left that day with every
          other outline in this half; its pink and the label are what mark it.
          It is NOT in Today: it is not a daily, has no number and feeds no
          streak (see the note at the top of screens/Draft.jsx). */}
      <button
        type="button"
        className="todays-seven-secondary mp-row"
        style={{ "--mode": MODE_ACCENT.draft, "--mode-rgb": MODE_RGB.draft }}
        onClick={() => { markModeSeen("draft"); setScreen("draft"); }}
        aria-label={t("home.draft.aria")}
      >
        <span className="t7s-icon" aria-hidden="true"><Dices size={22} strokeWidth={2} /></span>
        <span className="t7s-body">
          <span className="t7s-title"><span className="t7s-name">Draft</span>{(Date.now() < DRAFT_NEW_UNTIL || !seenModes.draft) && <span className="t7s-tag">{t("common.new")}</span>}</span>
          <span className="t7s-sub">{rowLine(t("home.draft.sub"))}</span>
        </span>
        {modeEnd(t("common.play"))}
      </button>
      {/* Mystery Player, once Top 10 has its place in Today. A row and not a
          seventh tile, for two reasons: it is still one puzzle a day with a
          number and a state worth showing (five in six regulars play it), and
          a seventh tile would leave one tile alone on the last line. */}
      {mysteryLive && !mysteryDaily && (() => {
        const res = loadMysteryResult(new Date());
        const done = !!(res?.won || res?.gaveUp);
        const guesses = done ? 0 : (res?.guesses?.length || 0);
        return (
          <button
            type="button"
            className={`todays-seven-secondary mp-row${done ? " is-done" : ""}`}
            style={{ "--mode": MODE_ACCENT.mystery, "--mode-rgb": MODE_RGB.mystery }}
            onClick={() => setScreen("mystery")}
            aria-label={done ? t("home.row.ariaReview", { mode: "Mystery Player" })
              : guesses > 0 ? t("home.mystery.ariaOpen", { count: guesses })
              : t("home.row.ariaPlay", { mode: "Mystery Player" })}
          >
            <span className="t7s-icon" aria-hidden="true"><UserRoundSearch size={22} strokeWidth={2} /></span>
            <span className="t7s-body">
              <span className="t7s-title"><span className="t7s-name">Mystery Player</span><span className="t7s-no">{t("home.row.no", { n: mysteryNumber() })}</span></span>
              <span className="t7s-sub">{rowLine(done ? t("home.mystery.doneSub")
                : guesses > 0 ? t("home.mystery.guessesIn", { count: guesses })
                : t("home.mystery.sub"))}</span>
            </span>
            {modeEnd(t(done ? "home.row.review" : guesses > 0 ? "home.row.continue" : "common.play"))}
          </button>
        );
      })()}
      {/* Survival, the mode with a rule of its own (one miss and out). It was
          an outlined half-width tile in a grid under the rows; since 25 Nov
          2026 it is a row of this card like the ones above it. It has no
          colour of its own, so it takes the row's default, the green of the
          Quiz row it is a sibling of (a well with no colour reads as switched
          off, which Multiplayer's taught on 9 Sep).
          ⚠️ NO HOT STREAK ROW (25 Nov 2026). Alex, on the picture of this
          card: "hot streak is a poor mode nobody plays i think"; the numbers
          agree (16 plays by 11 players in 30 days; Survival 83, Mystery Player
          419). ONLY the row left. The mode is whole: startMode("hotstreak"),
          the ?game=hotstreak link (the website's own card opens it), its
          how-to sheet, its results and the best score on a profile. */}
        {[
          // No Club Quiz tile: the finder above this grid is the club entry
          // (search, chips, "All clubs"). Two doors to one room read as a longer
          // app, not a bigger one (2026-09-06).
          // The topical pack sits high on purpose: it is the only tile whose
          // value DECAYS, so burying it below the evergreen modes wastes it.
          // Gated on topicalLive, and retirable by nulling TOPICAL_PACK.
          ...(topicalLive ? [{ key: TOPICAL_PACK.key, Icon: Newspaper, name: TOPICAL_PACK.name, desc: TOPICAL_PACK.desc, isNew: true, onTap: () => startMode(TOPICAL_PACK.key) }] : []),
          // ⚠️ NO TRAIL TILE HERE. Transfer Trail is already a row in the daily
          // zone above, pointing at the SAME screen — one puzzle a day, listed
          // twice on one screen. A duplicate entry does not add a way in, it
          // just makes the grid look longer than the app is (Alex, 2026-09-04).
          // Same gate as the Trail: the card only exists if the frozen
          // schedule actually has a puzzle for today, so nothing advertises a
          // mode that cannot be played. mysteryLive is computed above.
          // Mystery Player is a row in the Today block above (2026-09-06), same rule
          // as the Trail: one puzzle a day, listed once.
          // ⚠️ NO STADIUMS, CLASSIC, LEGENDS OR CHAOS TILES (16 Oct 2026). They
          // moved behind the Quiz row above: Classic is the "Everything" chip,
          // Legends and Chaos sit beside it in Mix, Stadiums is the row under
          // "Not ten questions". What stays here are the two modes with rules
          // of their own (one miss and out, a 60-second clock), not topics.
          // A mode that earns a colour of its own passes accent and rgb (as the
          // rows above set --mode and --mode-rgb); nothing here does today.
          { key:"survival",  Icon: Heart,      name:t("home.mode.survival"),  desc:t("home.mode.survivalDesc") },
          // Ball IQ Test was killed 2026-08-10 (App.jsx side removed then).
          // This tile outlived the mode and silently started an unbranded
          // generic quiz — the grid entry goes too.
        ].map(({ key, Icon, name, desc, onTap, accent, rgb, isNew }) => (
          <button
            key={key}
            type="button"
            className="todays-seven-secondary mp-row"
            style={accent ? { "--mode": accent, "--mode-rgb": rgb } : undefined}
            onClick={() => { markModeSeen(key); (onTap || (() => startMode(key)))(); }}
          >
            <span className="t7s-icon" aria-hidden="true"><Icon size={22} strokeWidth={2} /></span>
            <span className="t7s-body">
              <span className="t7s-title"><span className="t7s-name">{name}</span>{isNew && !seenModes[key] && <span className="t7s-tag">{t("common.new")}</span>}</span>
              <span className="t7s-sub">{rowLine(desc)}</span>
            </span>
            {modeEnd(t("common.play"))}
          </button>
        ))}
      </div>
      {/* Coming-Soon shelf — teaser line for modes that aren't ready yet.
          Section auto-hides if the array is empty. Only list a mode here once
          it actually exists behind a flag and has a ship date; naming a mode
          with no implementation reads as a broken promise on first contact.
          (Tiki Taka Toe / Guess the Player were listed here with no route, no
          handler and no code — removed 2026-07-15.) True or False is
          intentionally NOT surfaced; its runtime logic stays in place but the
          entry point remains hidden. */}
      {(() => {
        const COMING_SOON = [];
        if (COMING_SOON.length === 0) return null;
        return (
          <div className="coming-soon-list">
            {t("home.comingSoon", { list: COMING_SOON.map(m => m.name).join(' · ') })}
          </div>
        );
      })()}

      {/* Take Ball IQ everywhere — app-download banner (desktop-web only).
          Hidden below 1024 and in installed PWAs/native (you're already in the
          app there). App Store badge uses the known-good Apple glyph
          (viewBox 0 0 384 512). Google Play went live 2026-07-27, so the
          former "Android coming soon" text is now a real badge. */}
      <div className="home-app-banner">
        <div className="hab-copy">
          <div className="hab-title">{t("home.appBanner.title", { app: APP_NAME })}</div>
          <div className="hab-sub">{t("home.appBanner.sub")}</div>
        </div>
        <div className="hab-actions">
          <a className="hab-store" href={appStoreUrl()} target="_blank" rel="noopener" aria-label={t("store.appStore.aria")}>
            <svg viewBox="0 0 384 512" width="20" height="20" aria-hidden="true">
              <path fill="currentColor" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
            </svg>
            <span className="hab-store-txt">
              <span className="hab-store-ey">{t("store.appStore.eyebrow")}</span>
              <span className="hab-store-nm">App Store</span>
            </span>
          </a>
          <a className="hab-store" href={playStoreUrl()} target="_blank" rel="noopener" aria-label={t("store.play.aria")}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path fill="currentColor" d="M4 3.5 20 12 4 20.5z" />
            </svg>
            <span className="hab-store-txt">
              <span className="hab-store-ey">{t("store.play.eyebrow")}</span>
              <span className="hab-store-nm">Google Play</span>
            </span>
          </a>
        </div>
      </div>
      </div>
    </div>
  );
}

// Memoized like its sibling tab screens (DailyTabScreen/ProfileScreen): all
// three Home tabs stay mounted and AppInner re-renders on every unrelated state
// change, so without this HomeScreen's whole tree re-rendered each time. Props
// are stable (useCallback handlers + setters; challenge is null or a stable ref;
// stats/xp/dailyHistory/bestLoginStreak are AppInner state refs, not inline
// literals — so memo still holds).
export const HomeScreen = React.memo(HomeScreenImpl);
