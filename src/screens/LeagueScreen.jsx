import React, { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Copy, Check, Trophy, Share, ClipboardList, Route, ListOrdered, UserRoundSearch, UserPlus, X, Ellipsis, Info, Plus, KeyRound, LogOut, Link, CalendarDays, Users, RefreshCw, Flag } from "lucide-react";
import { MODE_ACCENT, MODE_RGB } from "../lib/accents.js";
import "./league.css";
import {
  createLeague, joinLeague, leaveLeague, leagueInviteUrl, parseLeagueInviteToken,
  inviteShareText, h2hShareText, finalShareText, rankText, weekOfLabelEnglish,
  LABEL_COPY, errorText, membersBucket, clearLeagueInvite, h2hLeagueName,
  saveLeagueUi, readLeagueUi, announceLeagueOpen, leagueDays, tableSize, tableGap, shareCardLabels,
  getMyLeagues, cachedLeagues, homeCardLine, leaguesInOrder, isSoloLeague, finalUnseen, leagueDots, LEAGUE_CAP, leagueWordOf,
  ownerToolsOn, reportableRows, getLeagueMembers, removeLeagueMember, unblockLeagueMember, resetLeagueMemberName, reportLeagueName, rotateLeagueCode,
} from "../lib/leagues.js";
import { FitName } from "../components/FitName.jsx";
import { leagueWeeks } from "../lib/leagueWeeks.js";
import { leagueCard, playLabel, playText, headerLine, LEAGUE_MAX, LEAGUE_GAME } from "../lib/leagueCard.js";
import GameHeader from "../components/GameHeader.jsx";
import { NB_HYPHEN } from "../lib/noBreakScore.js";
import { isProfaneUsername } from "../lib/profanity.js";
import { useModalA11y } from "../useModalA11y.js";
import { useKeyboardAwareInput, visibleBottom, keyboardCover } from "../lib/useKeyboardAwareInput.js";
import { isNativeShell, leaguePoints, mysteryScoresOn } from "../lib/leagueResults.js";
import { dayIndexForDate } from "../lib/date.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { t, useT } from "../i18n/index.js";

// MATES' LEAGUES, PHASE 1 (web only; spec ball-iq-audit/2026-10-16/leagues).
// Three surfaces in one lazy chunk, so Home's eager budget never carries them:
//   LeagueScreen       the week's table
//   LeagueCreateSheet  name it, then share the link
//   LeagueJoinSheet    "Alex invited you to The Lads"
// One solid button per surface; everything else is a hairline link or a tint.
// Lucide icons only, sentence case, no eyebrows.

// The words are t() since i18n step 7 (the lg.* keys; lib/leagues.js has the
// rest).
//
// HOW POINTS WORK AS A SCORING TABLE (2 Dec 2026, part B for build 208; drawn
// in ball-iq-audit 2026-12-01/league/compose2/rules-table12, Alex: "yeah for
// sure an imporvmenet", after turning down two-line rows as "really dumb and
// clumsy... everything with different spacing too"). So EVERY GAME ROW IS ONE
// LINE AND 56 HIGH: the game's tile, its name, and the range on one right edge,
// lowest to most ("5 to 10"). No sentence in any row: what needs saying is in
// the two notes under it. On the "How points work" sheet and, for a league of
// one, on the page where the table would be. Nothing here scores anything: the
// figures are leaguePoints' (lib/leagueResults.js, pinned to the SQL).
//   Transfer Trail's most is the day's (9 on two opening clubs, 8 on three),
//   never a fixed 9: until the day's trail is known its range is left empty.
//   Mystery Player scores from Monday 7 Dec 2026 (mysteryScoresOn, the SQL's
//   start guard); before that its cell says so and the intro says four games.
// When a name cannot sit beside its range (very large text only) the WHOLE
// table stacks, the range under the name (data-stack, fitScoring).
const SCORED = [
  { key: "footle", lo: leaguePoints("footle", 6, true) },
  { key: "trail", lo: leaguePoints("trail", 6, true) },
  { key: "daily7", lo: leaguePoints("daily7", 1, true) },
  { key: "top10", lo: leaguePoints("top10", 1, true) },
  { key: "mystery", lo: leaguePoints("mystery", 6, true) },
];
const GAME_ICON = { trail: Route, daily7: ClipboardList, top10: ListOrdered, mystery: UserRoundSearch };
/** Does Mystery Player score today, on this phone's own day (the day its puzzle number is counted on)? */
const mysteryToday = () => mysteryScoresOn(dayIndexForDate(new Date()));
// Line breaks in the notes: no line ends on "A", and a sentence's last two words stay together.
const keepTogether = (s) => s.replace(/\bA (?=\S)/g, "A\u00A0").replace(/ (\S+[.!?])(?= |$)/g, "\u00A0$1");
// The intro keeps only its own last two words together (as drawn).
const keepEnd = (s) => s.replace(/ (\S+)$/, "\u00A0$1");

function ScoringTable({ trailMax, mystery }) {
  useT();
  return (
    <div className="lg-st" role="table" aria-label={t("lg.how")}>
      <div className="lg-st-h" role="row"><span role="columnheader">{t("lg.colGame")}</span><span role="columnheader">{t("lg.points")}</span></div>
      {SCORED.map(({ key, lo }) => {
        const Icon = GAME_ICON[key];
        const hi = key === "trail" ? trailMax : LEAGUE_MAX[key];
        return (
          <div key={key} className="lg-sr" role="row">
            <span className="lg-si" style={{ "--mr": MODE_RGB[key], "--m": MODE_ACCENT[key] }} aria-hidden="true">{Icon ? <Icon size={16} strokeWidth={2} /> : <span className="lg-sf">F</span>}</span>
            <span className="lg-sn" role="cell" lang="en">{LEAGUE_GAME[key]}</span>
            <span className="lg-sw" role="cell">
              {key === "mystery" && !mystery ? <span className="lg-to">{t("lg.mysteryFrom")}</span>
                : Number.isInteger(hi) ? <><span className="lg-fig">{lo}</span> <span className="lg-to">{t("lg.to")}</span> <span className="lg-fig">{hi}</span></>
                : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}
function RuleNote({ title, text }) {
  return <div className="lg-rn"><p className="lg-rn-t">{title}</p><p className="lg-rn-x">{keepTogether(text)}</p></div>;
}
/** The scoring table, then its two notes. */
function Scoring({ trailMax, mystery }) {
  useT();
  return (
    <>
      <ScoringTable trailMax={trailMax} mystery={mystery} />
      <RuleNote title={t("lg.moreT")} text={t(mystery ? "lg.scoreMore" : "lg.scoreMore4")} />
      <RuleNote title={t("lg.missT")} text={t("lg.miss")} />
    </>
  );
}

// How many lines a piece of text runs to, measured.
const lines = (el) => {
  const r = document.createRange();
  r.selectNodeContents(el);
  return new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
};
/** The whole scoring table stacks when any game's name cannot sit beside its range. */
function fitScoring(root) {
  root?.querySelectorAll(".lg-st").forEach((st) => {
    delete st.dataset.stack;
    if ([...st.querySelectorAll(".lg-sn")].some((nm) => lines(nm) > 1)) st.dataset.stack = "";
  });
}

// THE "HOW POINTS WORK" SHEET (part B, 2.2). Its title and a close tile; under
// them the intro, the scoring table and its notes, and what the league table's
// columns mean. Only the part under the title scrolls. No fades and no dimmed
// text: once scrolled, a hairline under the title and a hard clip; while
// anything is hidden below, a hairline over a 44 strip with a small arrow.
// WHERE THE CUT LANDS ON OPENING: the sheet is made a little shorter (never
// taller) so the strip's line lands on a game row's own line, or 12 under the
// last line of a whole note; if the nearest such place is more than 60 above,
// in the gap under the nearest whole block of text instead, 8 clear of it.
function fitRulesSheet(wrap) {
  const sheet = wrap?.closest(".lg-sheet");
  const body = wrap?.querySelector(".lg-rs-b");
  if (!sheet || !body) return;
  sheet.style.maxHeight = "";
  fitScoring(body);
  wrap.setAttribute("data-more", "");
  setStrip(wrap, body);
  if (!wrap.hasAttribute("data-more") || body.scrollTop > 1) return;
  const box = sheet.getBoundingClientRect();
  const z = box.height / (sheet.offsetHeight || box.height) || 1;
  const b = body.getBoundingClientRect();
  const cut = b.bottom;
  const ok = (y) => y <= cut + 0.5 && y > b.top + 8 * z;
  const rect = (sel) => [...body.querySelectorAll(sel)].map((e) => e.getBoundingClientRect());
  const best = (list) => list.filter(ok).sort((p, q) => q - p)[0];
  const rowLines = rect(".lg-sr").map((q) => q.bottom);
  let y = best([...rowLines, ...rect(".lg-rn").map((q) => q.bottom + 12 * z)]);
  if (y == null || cut - y > 60 * z) {
    // The gap under a whole block of text, 8 clear of it; a game row's own line is always one such
    // place (never a second line 8 under the table's closing one).
    const near = best([...rowLines, ...rect(".lg-intro, .lg-st-h, .lg-rn, .lg-rs-k").map((q) => q.bottom + 8 * z)]);
    if (near != null && (y == null || near > y)) y = near;
  }
  if (y != null && cut - y > 0.5) sheet.style.maxHeight = `${(box.height - (cut - y)) / z}px`;
  setStrip(wrap, body);
}
/** The strip shows while anything would still be hidden without it; the hairline under the title once scrolled. */
function setStrip(wrap, body) {
  const strip = wrap.hasAttribute("data-more") ? parseFloat(getComputedStyle(wrap).paddingBottom) || 0 : 0;
  const left = body.scrollHeight - body.clientHeight - body.scrollTop - strip;
  wrap.toggleAttribute("data-more", left > 1);
  wrap.toggleAttribute("data-scrolled", body.scrollTop > 1);
}

export function RulesSheet({ onClose, trailMax, mystery }) {
  useT();
  const wrap = useRef(null);
  const body = useRef(null);
  const [scrolls, setScrolls] = useState(false);
  const fit = useCallback(() => {
    fitRulesSheet(wrap.current);
    const b = body.current;
    if (b) setScrolls(b.scrollHeight > b.clientHeight + 1);
  }, []);
  // On opening, once the font is in, when the width changes, and when the day's Trail most arrives.
  useLayoutEffect(() => { fit(); }, [fit, trailMax, mystery]);
  useEffect(() => {
    let live = true;
    let w = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== w) { w = window.innerWidth; fit(); }
      else if (wrap.current && body.current) setStrip(wrap.current, body.current);
    };
    window.addEventListener("resize", onResize);
    document.fonts?.ready?.then(() => { if (live) fit(); });
    return () => { live = false; window.removeEventListener("resize", onResize); };
  }, [fit]);
  const onScroll = () => { if (wrap.current && body.current) setStrip(wrap.current, body.current); };
  return (
    <Sheet label={t("lg.how")} onClose={onClose} variant="is-rules" still={scrolls}>
      <div className="lg-rs-h">
        <h2 className="lg-rs-t">{t("lg.how")}</h2>
        <button type="button" className="lg-rs-x" onClick={onClose} aria-label={t("lg.close")}><X size={18} strokeWidth={2.4} aria-hidden="true" /></button>
      </div>
      <div className="lg-rs-w" ref={wrap}>
        {/* Focusable, so the part that scrolls can be scrolled from a keyboard too (it holds no control of its own). */}
        <div className="lg-rs-b" ref={body} onScroll={onScroll} tabIndex={0} role="region" aria-label={t("lg.how")}>
          <p className="lg-intro">{keepEnd(t(mystery ? "lg.rIntro" : "lg.rIntro4"))}</p>
          <Scoring trailMax={trailMax} mystery={mystery} />
          <p className="lg-rs-k">{t("lg.onTable")}</p>
          <RuleNote title={t("lg.today")} text={t("lg.todayD")} />
          <RuleNote title={t("lg.points")} text={t("lg.pointsD")} />
          <RuleNote title={t("lg.levelT")} text={t("lg.levelD")} />
        </div>
        <span className="lg-rs-more" aria-hidden="true"><ChevronDown size={18} strokeWidth={2.4} /></span>
      </div>
    </Sheet>
  );
}

// A phone BROWSER, not the app: the shell has a phone user agent too, and there
// the table told the player "points arrive in the next update" beside points
// that had just arrived (10 Nov 2026, simulator walk).
const isMobileWeb = () => { try { return !isNativeShell() && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || ""); } catch { return false; } };

// `text` carries the link already (the share lines end with it).
async function shareOrCopy({ text, files }) {
  try {
    if (files && navigator.canShare?.({ files })) { await navigator.share({ files, text }); return "share"; }
    if (navigator.share) { await navigator.share({ text }); return "share"; }
  } catch (e) {
    if (e && (e.name === "AbortError" || /cancel/i.test(e.message || ""))) return null;
  }
  try { await navigator.clipboard.writeText(text); return "copy"; } catch { return null; }
}

// ── THE TABLE ────────────────────────────────────────────────────────────────
// The fetch, then the view. The view is pure on its data, so it can be drawn
// from fixtures (tests/unit/league-screens.test.js).
export default function LeagueScreen({ leagueId, onBack, track, ...rest }) {
  useT();
  // undefined: loading. null: nothing loaded. { table, past }: the week on
  // screen, and whether it is a finished one with a newer week to go on to.
  // Which week, and in what order the answers may land: lib/leagueWeeks.js
  // (2 Dec 2026; the first open after a finished week shows its final).
  const [view, setView] = useState(undefined);
  const [retrying, setRetrying] = useState(false);
  const leagues = useMyLeagues();
  const viewed = useRef(false);
  const weeks = useRef(null);

  // Back from another app (the invite was just sent, a mate has just joined):
  // read the week on screen again, quietly. Until 10 Nov 2026 it stayed as it
  // was first drawn, "Just you so far" with two in the league, until the screen
  // was reopened.
  useEffect(() => {
    setView(undefined);
    const w = leagueWeeks(leagueId, (v) => {
      setView(v);
      setRetrying(false);
      if (v && !viewed.current) { viewed.current = true; track?.("league-table-view", { final: !!v.table.meta.is_final, members_bucket: membersBucket(tableSize(v.table)) }); }
    });
    weeks.current = w;
    w.load();
    const onVis = () => { if (document.visibilityState === "visible") w.load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { w.stop(); document.removeEventListener("visibilitychange", onVis); };
  }, [leagueId, track]);

  // Loading: the page in its real shape, filled blocks where the words will be
  // (2 Dec 2026). Who is in the league is not known yet, so this is the table
  // page's shape whoever opens it.
  if (view === undefined) return <LeagueLoading onBack={onBack} />;
  // Cannot load: no pitch card (a green centre behind an error would celebrate
  // nothing), the plain sentence and a way to try again.
  if (view === null) {
    const retry = () => { if (retrying) return; setRetrying(true); weeks.current?.load(); };
    return <LeagueMissing onBack={onBack} onRetry={retry} retrying={retrying} />;
  }
  return <LeagueTableView data={view.table} leagueId={leagueId} onBack={onBack} track={track} onThisWeek={view.past ? () => weeks.current?.thisWeek() : undefined} leagues={leagues} onReload={() => weeks.current?.load()} {...rest} />;
}

/**
 * Your leagues, for the switcher and Your leagues (10 Dec 2026): the answer this phone remembers at
 * once (lib/leagues.js cachedLeagues), then the server's. Asked again when a league is made, joined
 * or left. A failed fetch keeps what is there. null: nothing known yet.
 */
export function useMyLeagues() {
  const [list, setList] = useState(() => cachedLeagues());
  useEffect(() => {
    let alive = true;
    let asked = 0;
    const load = () => {
      const mine = ++asked;
      getMyLeagues().then((l) => { if (alive && mine === asked && Array.isArray(l)) setList(l); }).catch(() => {});
    };
    load();
    window.addEventListener("biq:leagues-changed", load);
    return () => { alive = false; window.removeEventListener("biq:leagues-changed", load); };
  }, []);
  return list;
}

// A toast from this lazy chunk: the app's own (App.jsx listens for biq:show-toast), its words
// already in the player's language, so neither App.jsx nor Home's English table grows.
const toast = (msg) => { try { window.dispatchEvent(new CustomEvent("biq:show-toast", { detail: { msg } })); } catch { /* old WebView */ } };

/**
 * The owner's two rows (v4_8, 16 Dec 2026), which go just before "How points work": "Manage members"
 * and "New invite code". Only on a server that sends refs (lib/leagues.js ownerToolsOn), and either
 * goes for the session once its function is found missing.
 */
export const ownerMenuKeys = ({ manage = false, code = false } = {}) => [manage ? "manage" : null, code ? "code" : null].filter(Boolean);

// onThisWeek: given only on a finished week with a newer one after it (its
// final, opened once after the whistle); it is the quiet way on.
//
// SEVERAL LEAGUES (10 Dec 2026; docs/impeccable-groundwork/leagues-multi, rules 7 to 17 and 25
// to 28). leagues: Your leagues (useMyLeagues), null while not known. With two or more the name
// opens the switcher; Start and Join are then at its foot, and in the menu with one.
//   onSwitch(id)  open another league's table      onStart()  the create sheet
//   onJoinCode()  the "Got a code?" box             onLeft(n)  left, with n leagues still yours
export function LeagueTableView({ data, leagueId, onBack, nextUp = [], isAnon = false, onSave, track, inviter = "", onThisWeek, leagues = null, onSwitch, onStart, onJoinCode, onLeft, onReload }) {
  useT();
  const [help, setHelp] = useState(false);
  // Looking after the league (v4_8, 16 Dec 2026): the owner's two sheets, the row a member is
  // reporting, and the actions this session found missing on the server (hidden, nothing said).
  const [managing, setManaging] = useState(false);
  const [newCode, setNewCode] = useState(false);
  // Report a name (round 2): the pick sheet, then the confirm for the row picked; Cancel there goes back to the pick.
  const [picking, setPicking] = useState(false);
  const [reporting, setReporting] = useState(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [missing, setMissing] = useState(() => new Set());
  const hide = useCallback((what) => setMissing((m) => new Set(m).add(what)), []);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [note, setNote] = useState("");
  // ONE note timer (motion audit item 29, 12 Dec 2026): a second note restarts the 2.2 s,
  // instead of the first note's timer clearing it early.
  const noteTimer = useRef(0);
  useEffect(() => () => clearTimeout(noteTimer.current), []);
  const [busy, setBusy] = useState(false);
  // Transfer Trail is worth 9 on a two-club day and 8 on a three-club day, so the card asks the
  // day's real trail before it promises anything (leagueCard.js playMax). The answer log loads in
  // the background with the table, never on Home's eager path; until it is in, no points are promised.
  const [trailMax, setTrailMax] = useState(null);
  useEffect(() => {
    let live = true;
    import("../lib/trail.js")
      .then((m) => { if (live) setTrailMax(leaguePoints("trail", m.openingFor(m.getTrailAnswer()), true)); })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  const meta = data?.meta;
  const rows = useMemo(() => data?.rows || [], [data]);
  // When the week on screen changes (the quiet button, or a week that ended
  // while it was open), the focus goes to the line that says which week it is.
  // Not on opening: the page starts as every other page does.
  const weekLine = useRef(null);
  const drawnWeek = useRef(meta?.week_start);
  useEffect(() => {
    if (drawnWeek.current === meta?.week_start) return;
    drawnWeek.current = meta?.week_start;
    weekLine.current?.focus();
  }, [meta?.week_start]);
  const url = meta ? leagueInviteUrl(meta.code, meta.name, inviter || meta.my_name) : null;
  const flash = (s) => { clearTimeout(noteTimer.current); setNote(s); noteTimer.current = setTimeout(() => setNote(""), 2200); };
  // The games that score today, in Today's order: the four, and Mystery Player from Monday 7 Dec 2026.
  const mystery = mysteryToday();
  const playable = nextUp.filter((n) => ["footle", "daily7", "trail", "top10", ...(mystery ? ["mystery"] : [])].includes(n.key === "daily" ? "daily7" : n.key));

  // The invite sheet's Share link: the share sheet, or the link on the clipboard where there is none.
  const invite = useCallback(async () => {
    if (!url) return null;
    const via = await shareOrCopy({ text: inviteShareText(meta.name, url) });
    if (via) track?.("league-invite-share", { via });
    return via;
  }, [url, meta, track]);
  const shareFinal = async () => {
    if (busy || !meta) return;
    setBusy(true);
    const text = finalShareText(meta, rows, !!data?.trimmed);
    try {
      let files;
      try {
        const { generateShareCard } = await import("../lib/shareCardRender.js");
        const joint = rows.filter((r) => r.labels?.includes("crown")).length > 1;
        const blob = await generateShareCard("league", {
          // The card image is English by design (lib/shareCardRender.js).
          name: meta.name, weekLine: `${weekOfLabelEnglish(meta.week_start)} · Final table`,
          rows: rows.slice(0, 8).map((r) => ({ rank: rankText(r.rank, r.tied), name: r.name, points: r.points, me: r.is_me,
            tags: shareCardLabels(r.labels, !!data?.trimmed).map((l) => (l === "crown" && joint ? "Joint winners" : LABEL_COPY[l])).filter(Boolean) })),
          link: `balliq.app/l/${meta.code}`,
        });
        files = [new File([blob], "ball-iq-league.png", { type: "image/png" })];
      } catch { files = undefined; }
      const via = await shareOrCopy({ text: url ? `${text} ${url}` : text, files });
      if (via) track?.("league-final-share", { via });
      if (via === "copy") flash(t("lg.copiedShort"));
    } finally { setBusy(false); }
  };
  const leave = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await leaveLeague(leagueId);
    setBusy(false);
    if (!ok) { setConfirmLeave(false); flash(t("lg.leaveFail")); return; }
    track?.("league-leave");
    // "You left Work lads", then Your leagues while any is left, else Home (rules 26 and 28). How
    // many are left: the remembered list, which leaving has just edited (lib/leagues.js forgetLeft).
    toast(t("lg.youLeft", { name: meta.name }));
    const left = (cachedLeagues() || (leagues || []).filter((l) => l.id !== leagueId)).length;
    if (onLeft) onLeft(left); else onBack?.();
  };

  const days = leagueDays(meta.today);
  const last = data.last_week;
  // Counted from the server's `members` (v4_3): a big table's rows are only some of its players.
  const total = tableSize(data);
  const alone = total === 1;
  // How many leagues are yours: the list once known, else this one. Two or more: the name opens
  // the switcher, and Start and Join leave the menu for the switcher's foot (rules 8 and 9).
  const count = Array.isArray(leagues) && leagues.length > 0 ? leagues.length : 1;
  const many = count > 1;

  // THE PITCH-CARD PAGE (2 Dec 2026, Alex: "Yes, build it"; drawn in
  // ball-iq-audit 2026-12-01/league/set-dec2): one page for every league.
  const first = playable[0];
  const playKey = first ? (first.key === "daily" ? "daily7" : first.key) : null;
  const play = playKey ? (playKey === "trail" ? { key: playKey, max: trailMax } : { key: playKey }) : null;
  const card = leagueCard({ rows, meta, canSeeWeek: !!onThisWeek, play, members: total, trimmed: !!data.trimmed });
  // A table without this player in it is never drawn (lib/leagueWeeks.js asks for the player's own).
  if (!card) return <LeagueMissing onBack={onBack} />;
  // The ⋯ menu (rule 9, leagueMenuKeys): its rows, each with its icon, words and what it does.
  const ITEM = {
    share: { icon: Share, label: t("lg.shareFinal"), go: shareFinal },
    week: { icon: CalendarDays, label: t("lg.thisWeek"), go: onThisWeek },
    how: { icon: Info, label: t("lg.how"), go: () => setHelp(true), dialog: true },
    start: { icon: Plus, label: t("lg.start"), go: onStart, dialog: true },
    join: { icon: KeyRound, label: t("lg.joinMenu"), go: onJoinCode },
    leave: { icon: LogOut, label: t("lg.leave"), go: () => setConfirmLeave(true), danger: true, dialog: true },
    manage: { icon: Users, label: t("lg.manage"), go: () => setManaging(true), dialog: true },
    code: { icon: RefreshCw, label: t("lg.newCode"), go: () => setNewCode(true), dialog: true },
    report: { icon: Flag, label: t("lg.reportMenu"), go: () => setPicking(true), dialog: true },
  };
  // The owner's tools only when the server sends refs (lib/leagues.js ownerToolsOn); either one
  // goes for the session if its function turns out to be missing.
  const owner = ownerToolsOn(data);
  // Report a name (HQ review, round 2, 16 Dec 2026): a member's own menu row, never a tap on a name in
  // the table (an idle tap on a mate's name must never ask "Report this name?"). The other members' rows
  // of the week now running; not for the owner (who resets a name in Manage members); gone if the
  // server has no such function.
  const toReport = owner || missing.has("report") ? [] : reportableRows(data, !onThisWeek);
  const ownerKeys = [...ownerMenuKeys({ manage: owner && !missing.has("manage"), code: owner && !missing.has("code") }), ...(toReport.length > 0 ? ["report"] : [])];
  const menu = leagueMenuKeys({ final: !!meta.is_final, scored: rows.some((r) => r.points > 0), many, start: !!onStart, join: !!onJoinCode, seeWeek: card.action === "share" && !!onThisWeek })
    .flatMap((key) => (key === "how" ? [...ownerKeys, key] : [key]))
    .map((key) => ({ key, ...ITEM[key] }));
  const report = async () => {
    if (reportBusy || !reporting) return;
    setReportBusy(true);
    const r = await reportLeagueName(leagueId, reporting.pos, reporting.name);
    setReportBusy(false);
    setReporting(null);
    setPicking(false);
    if (r.error === "unavailable") { hide("report"); return; }
    if (r.error === "rate_limited") { flash(errorText("rate_limited")); return; }
    if (r.error) { flash(t("lg.modFail")); onReload?.(); return; }
    track?.("league-name-reported");
    toast(t("lg.reportThanks"));
  };
  return (
    <LeaguePitchPage
      meta={meta} rows={rows} total={total} gap={tableGap(data)} trimmed={!!data.trimmed} card={card} play={play} onPlay={() => first?.onTap?.()} days={days} last={last} alone={alone}
      onBack={onBack} shareFinal={shareFinal} busy={busy} onThisWeek={onThisWeek} weekLine={weekLine}
      note={note} isAnon={isAnon} onSave={onSave} many={many} menu={menu}
      onInvite={() => setInviting(true)} onSwitcher={() => setSwitching(true)}
    >
      {help && <RulesSheet onClose={() => setHelp(false)} trailMax={trailMax} mystery={mystery} />}
      {inviting && <InviteSheet meta={meta} onShare={invite} track={track} onClose={() => setInviting(false)} />}
      {confirmLeave && <LeaveSheet name={meta.name} busy={busy} onStay={() => setConfirmLeave(false)} onLeave={leave} />}
      {managing && <ManageSheet leagueId={leagueId} track={track} onChanged={onReload} onClose={() => setManaging(false)} onUnavailable={() => { setManaging(false); hide("manage"); }} />}
      {newCode && (
        <NewCodeSheet
          meta={meta} inviter={inviter} track={track} onClose={() => setNewCode(false)}
          onRotate={() => rotateLeagueCode(leagueId)} onDone={onReload} onUnavailable={() => { setNewCode(false); hide("code"); }}
        />
      )}
      {picking && !reporting && <ReportPickSheet rows={toReport} onPick={setReporting} onClose={() => setPicking(false)} />}
      {reporting && <ReportSheet name={reporting.name} busy={reportBusy} onCancel={() => setReporting(null)} onReport={report} />}
      {switching && (
        <SwitcherSheet
          leagues={leagues} current={leagueId} onClose={() => setSwitching(false)}
          onOpen={(id) => { setSwitching(false); if (id !== leagueId) onSwitch?.(id); }}
          onStart={onStart ? () => { setSwitching(false); onStart(); } : undefined}
          onJoinCode={onJoinCode ? () => { setSwitching(false); onJoinCode(); } : undefined}
        />
      )}
    </LeaguePitchPage>
  );
}

// Cannot load: no pitch card (a green centre behind an error would celebrate
// nothing), the plain sentence and, from the screen, a way to try again.
function LeagueMissing({ onBack, onRetry, retrying = false }) {
  useT();
  return (
    <div className="lg-screen lg-pg">
      <GameHeader wrapName title={t("lg.matesLeague")} onBack={onBack} />
      <p className="lg-miss">{t("lg.missing")}</p>
      {onRetry && <div className="lg-pills"><button type="button" className={`lg-pl2${retrying ? " is-busy" : ""}`} onClick={onRetry} aria-busy={retrying || undefined}>{t(retrying ? "lg.retrying" : "lg.retry")}</button></div>}
    </div>
  );
}

// ── THE PITCH-CARD PAGE ──────────────────────────────────────────────────────
// 2 Dec 2026 (LEAGUE-BUILD-BRIEF.md part A; drawn in ball-iq-audit
// 2026-12-01/league/set-dec2). Top to bottom: the shared header with the
// league's name, the pitch card (where you stand, one small line, one action),
// the table card, the quiet lines and pills under it, "Leave league" last.
//
// What the card says is lib/leagueCard.js. What is decided here by measured
// width, never by screen size, all before the first paint and again on every
// resize (fitPitchPage, below): the card's stripes, whether the small line's
// two facts share a line, the headline's short form, the header line's.

// A rival's name in the headline, a span per word. Since 3 Dec 2026 (round 7) no
// word is shortened: the name wraps with the sentence, and a headline past two
// lines takes a smaller step (fitPitchPage, league.css .lg-hd[data-step]).
const headParts = (parts) => parts.map((p, i) => (typeof p === "string" ? p : (
  <span key={i}>{p.name.split(" ").map((w, j) => <React.Fragment key={j}>{j > 0 ? " " : null}<span className="lg-nw">{w}</span></React.Fragment>)}</span>
)));


/** Everything on the page that is decided by measured width. DOM only, so React never redraws over it. */
function fitPitchPage(root) {
  if (!root) return;
  const card = root.querySelector(".lg-pitch");
  if (card) {
    // An odd number of whole stripes, the odd number nearest the width over
    // 46 (the Multiplayer card's stripe): a stripe's middle on the card's
    // centre line and a whole dark stripe at each end.
    // The card's own width in its own pixels (the stripes are drawn in them), unrounded.
    const w = parseFloat(getComputedStyle(card).width) || card.offsetWidth;
    const n = Math.max(1, 2 * Math.round((w / 46 - 1) / 2) + 1);
    card.style.setProperty("--sw", `${w / n}px`);
    card.dataset.stripes = String(n);
    // Two facts on one line when that line clears the card's padding by 12
    // each side; otherwise one centred line each, broken between them.
    const small = card.querySelector(".lg-small");
    if (small) {
      delete small.dataset.two;
      const facts = [...small.querySelectorAll(".lg-f")];
      if (facts.length > 1) {
        const c = card.getBoundingClientRect();
        const z = c.width / w || 1;
        const edge = (20 + 12) * z;
        const tooWide = facts.some((f) => [...f.getClientRects()].some((q) => q.left < c.left + edge - 0.5 || q.right > c.right - edge + 0.5));
        if (tooWide || lines(small) > 1) small.dataset.two = "";
      }
    }
    // The headline's short form, only when the long one runs past two lines.
    const head = card.querySelector(".lg-hd");
    if (head && head.querySelector(".lg-hd-s")) {
      delete head.dataset.short;
      if (lines(head.querySelector(".lg-hd-l")) > 2) head.dataset.short = "";
    }
    // Still past two lines (a long name, large text): the 20 step, never "…" (3 Dec 2026, round 7).
    if (head) {
      delete head.dataset.step;
      const shown = head.dataset.short != null ? head.querySelector(".lg-hd-s") : head.querySelector(".lg-hd-l");
      if (shown && lines(shown) > 2) head.dataset.step = "";
    }
  }
  fitScoring(root);
  fitTable(root);
  // The league's name in the header: one line at 20, or the 16 step and as many lines as it needs.
  // With two or more leagues the name is the switcher's button, fitted by FitName (rule 8) instead.
  const nm = root.querySelector(".gh.is-wrap .gh-name");
  if (nm && !nm.querySelector(".lg-sw")) {
    delete nm.dataset.step;
    if (lines(nm) > 1) nm.dataset.step = "";
  }
  // The line under the name: the long form only if it fits on one line.
  const hl = root.querySelector(".lg-hl");
  if (hl && hl.querySelector(".lg-hl-s")) {
    delete hl.dataset.short;
    if (lines(hl.querySelector(".lg-hl-l")) > 1) hl.dataset.short = "";
  }
}

// The table's rows are one height (3 Dec 2026, round 7): if a name runs past one line, every name takes
// the 13.5 step, and a name still too long runs to two lines at 13.5 in the same 44 (league.css .lg-r[data-fit]). If a row still comes out
// taller than the others (very large text), every row takes the tallest one's height.
function fitTable(root) {
  const tb = root.querySelector(".lg-tb:not(.lg-tb-sk)");
  if (!tb) return;
  delete tb.dataset.tall;
  tb.style.removeProperty("--lg-rh");
  tb.style.removeProperty("--lg-plw");
  const rows = [...tb.querySelectorAll(".lg-r")];
  // One size for the whole table: if any name runs past one line, every name takes the 13.5 step.
  // A name "runs past one line" when its text's lines start more than half a line apart: the smaller
  // "You" tag beside a name sits a few pixels lower on the same line and is not a second line.
  const wraps = (r) => {
    const el = r.querySelector(".lg-nm");
    if (!el) return false;
    const g = document.createRange();
    g.selectNodeContents(el);
    const tops = [...g.getClientRects()].filter((q) => q.width > 0).map((q) => q.top);
    const half = (parseFloat(getComputedStyle(el).lineHeight) || 20) / 2;
    return tops.length > 1 && Math.max(...tops) - Math.min(...tops) > half * (el.getBoundingClientRect().height / (el.offsetHeight || 1) || 1);
  };
  // The steps, and what came of them: the tallest row, how many names are on two lines, whether any stepped down.
  const settle = () => {
    rows.forEach((r) => delete r.dataset.fit);
    if (rows.some(wraps)) {
      rows.forEach((r) => { r.dataset.fit = "s"; });
      rows.forEach((r) => { if (wraps(r)) r.dataset.fit = "w"; });
    }
    const hs = rows.map((r) => r.getBoundingClientRect().height);
    return { hs, top: Math.max(0, ...hs), two: rows.filter((r) => r.dataset.fit === "w").length, stepped: rows.some((r) => r.dataset.fit) };
  };
  let now = settle();
  // A BIG TABLE GIVES ITS NAMES THE ROOM ITS PLACES DO NOT USE, WHEN THAT HELPS (9 Dec 2026). Its place
  // column is drawn 44 wide so "=298" has air (league.css .lg-tb.is-big), which leaves a name 84 on a
  // 320 phone. A long name of three words ("Maximilian Hartmann 22", the 22 a name may have) then ran to
  // three lines, and one such row makes every row 60 high. So the column is tried at the width of its
  // widest place (never under a small league's 28), and kept ONLY if the rows come out lower, or every
  // name keeps one line that did not before. The app's own guest names gain nothing from it at any
  // width, so for them the table stays exactly as drawn.
  if (tb.classList.contains("is-big") && now.stepped) {
    const z = tb.getBoundingClientRect().width / (tb.offsetWidth || 1) || 1;
    const widest = Math.max(0, ...rows.map((r) => {
      const el = r.querySelector(".lg-pl");
      if (!el) return 0;
      const g = document.createRange();
      g.selectNodeContents(el);
      return g.getBoundingClientRect().width / z;
    }));
    if (widest > 0 && Math.ceil(widest) < 44) {
      tb.style.setProperty("--lg-plw", `${Math.max(28, Math.ceil(widest))}px`);
      const tight = settle();
      const better = tight.top < now.top - 0.5 || (Math.abs(tight.top - now.top) <= 0.5 && tight.two === 0 && now.two > 0) || (!tight.stepped && now.stepped);
      if (better) now = tight;
      else { tb.style.removeProperty("--lg-plw"); now = settle(); }
    }
  }
  const { hs, top } = now;
  if (hs.some((h) => top - h > 0.5)) {
    const z = tb.getBoundingClientRect().width / (tb.offsetWidth || 1) || 1;
    tb.style.setProperty("--lg-rh", `${top / z}px`);
    tb.dataset.tall = "";
  }
}

// Before the first paint, after every render, when the page's width changes and
// once the font is in. Only a change of WIDTH refits: the fit itself can change
// the page's height, and refitting on that would chase its own tail.
function usePitchFit(root) {
  useLayoutEffect(() => { fitPitchPage(root.current); });
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    let ro = null;
    let w = -1;
    try {
      ro = new ResizeObserver((entries) => {
        const nw = entries[0]?.contentRect?.width;
        if (nw === w) return;
        w = nw;
        fitPitchPage(el);
      });
      ro.observe(el);
    } catch { /* old WebViews: fitted on every render */ }
    let live = true;
    document.fonts?.ready?.then(() => { if (live) fitPitchPage(el); });
    return () => { live = false; ro?.disconnect(); };
  }, [root]);
}

// Loading: the page in its real shape, filled blocks where the words will be.
// Its pitch card has the real stripes from the first paint, so nothing moves
// when the table lands.
function LeagueLoading({ onBack }) {
  useT();
  const root = useRef(null);
  usePitchFit(root);
  return (
    <div className="lg-screen lg-pg" aria-busy="true" ref={root}>
      <GameHeader wrapName title={t("lg.matesLeague")} onBack={onBack}><div className="lg-sk lg-sk-line" /></GameHeader>
      <div className="lg-pitch is-act is-sk" aria-hidden="true"><div className="lg-skb lg-skb-h" /><div className="lg-skb lg-skb-s" /><div className="lg-skb lg-skb-b" /></div>
      <div className="lg-tb lg-tb-sk" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="lg-sk" />)}</div>
    </div>
  );
}

function LeaguePitchPage({ meta, rows, total, gap, trimmed, card, play, onPlay, days, last, alone, onBack, shareFinal, busy, onThisWeek, weekLine, note, isAnon, onSave, many = false, menu = [], onInvite, onSwitcher, children }) {
  useT();
  const root = useRef(null);
  usePitchFit(root);

  const final = !!meta.is_final;
  const n = total;
  const anyPts = rows.some((r) => r.points > 0);
  const line = headerLine(meta);
  // Today's column: the league's day as this phone also counts it. When the
  // two differ (a phone a zone away, near midnight), a 0 could stand beside a
  // game just played, so the whole column goes; nobody's playing is ever shown.
  const tdi = Number.isInteger(meta.today) ? meta.today - meta.week_start : -1;
  const showToday = !final && tdi >= 0 && tdi <= 6 && days.mine === meta.today;
  // On a final seen before its week is over (early on Sunday), the next one has not started.
  const early = !alone && final && !onThisWeek && Number.isInteger(meta.today) && meta.today <= meta.week_start + 6;
  // A trimmed table names no wooden spoon: everyone on the lowest score shares it, and most are left out (lib/leagues.js finalShareText).
  const spoon = final && !trimmed ? rows.filter((r) => r.labels?.includes("spoon")).map((r) => r.name) : [];
  const listNames = (a) => (a.length <= 1 ? a.join("") : t("lg.and", { a: a.slice(0, -1).join(", "), b: a[a.length - 1] }));

  const button = (icon, label, onClick, extra = {}) => (
    <button type="button" className="lg-go" onClick={onClick} {...extra}><span className="lg-bl">{icon}{label}</span></button>
  );
  // THE PANEL KEEPS ONE SOLID BUTTON (rule 10, 10 Dec 2026): Play, Share final or See this week, as
  // leagueCard picks it. Alone it is a solid Play: the invite is the header tile and the quiet row
  // under you, so it is not loud here too. No game left to play: no button, as the header tile is
  // the only invite on the screen (rule 7).
  const action = card.action === "play" ? button(null, playText(play), onPlay, { "aria-label": playLabel(play) })
    : card.action === "share" ? button(<Share size={18} strokeWidth={2.4} aria-hidden="true" />, t("lg.shareFinal"), shareFinal, { disabled: busy })
    : card.action === "week" ? button(null, t("lg.thisWeek"), onThisWeek)
    : card.action === "alone" && card.play ? button(null, playText(card.play), onPlay, { "aria-label": playLabel(card.play) })
    : null;
  // The header (rule 7): back, the name, then two tiles, the invite and ⋯. With two or more leagues
  // the name carries a chevron and opens the switcher (rule 8).
  const name = meta.name.replace(/-/g, NB_HYPHEN);
  const title = many ? (
    <h1 className="lg-h1">
      <button type="button" className="lg-sw" onClick={onSwitcher} aria-haspopup="dialog" aria-label={t("lg.switchAria", { name: meta.name })}>
        <FitName className="lg-sw-n" steps={[18, 16, 15]} small={15}>{name}</FitName>
        <ChevronDown size={18} strokeWidth={2.4} className="lg-sw-c" aria-hidden="true" />
      </button>
    </h1>
  ) : <h1 className="lg-h1">{name}</h1>;
  const slot = (
    <>
      <button type="button" className="gh-tile" onClick={onInvite} aria-haspopup="dialog" aria-label={t("lg.invite")}><UserPlus size={20} strokeWidth={2.2} aria-hidden="true" /></button>
      <LeagueMenu items={menu} />
    </>
  );

  return (
    <div className="lg-screen lg-pg" ref={root}>
      {/* The name's hyphens never end a line, so "Five-a-Side" stays whole (drawn only; 3 Dec 2026, round 7). */}
      <GameHeader wrapName title={title} onBack={onBack} slot={slot}>
        <p ref={weekLine} className="lg-hl lg-week" tabIndex={-1}><span className="lg-hl-l">{line.long}</span><span className="lg-hl-s">{line.short}</span></p>
      </GameHeader>

      <div className={`lg-pitch${action ? " is-act" : ""}`}>
        <p className={`lg-hd${card.won ? " is-won" : ""}`}>
          <span className="lg-hd-l">{headParts(card.head)}</span>
          {card.headShort ? <span className="lg-hd-s">{card.headShort}</span> : null}
        </p>
        {card.facts.length > 0 && (
          <p className="lg-small">
            {card.facts.map((f, i) => (
              <React.Fragment key={i}>
                {i > 0 ? <span className="lg-dot" aria-hidden="true"> · </span> : null}
                {/* The points on offer are said with the Play button, once. */}
                <span className="lg-f" aria-hidden={f.worth && action ? "true" : undefined}>{f.text}</span>
              </React.Fragment>
            ))}
          </p>
        )}
        {action}
      </div>

      {/* THE TABLE IS ALWAYS THERE (rule 11). Alone: you on row 1 with rank 1, then the quiet
          "Invite a mate" row, outside the table's own rows so a button is never one of them. */}
      <div className={`lg-tb${showToday ? "" : " no-today"}${trimmed ? " is-big" : ""}${alone ? " has-inv" : ""}`} role="table" aria-label={t(final ? "lg.ariaFinal" : "lg.ariaWeek", { name: meta.name })}>
        <div className="lg-lab" role="row">
          {/* Read by screen readers only (2 Dec 2026): the two columns had no name. */}
          <span role="columnheader"><span className="sr-only">{t("mp.position")}</span></span>
          <span role="columnheader"><span className="sr-only">{t("pf.player")}</span></span>
          {showToday && <span role="columnheader">{t("lg.today")}</span>}
          <span role="columnheader">{t(final ? "lg.finalPts" : "lg.points")}</span>
        </div>
        {rows.map((r, idx) => {
          const v = showToday ? r.per_day?.[tdi] || 0 : 0;
          return (
            <React.Fragment key={idx}>
            {/* A big table (v4_3): the first 10, "288 more" between dashed hairlines, then your rows, each with its own rank. */}
            {gap && idx === gap.after ? <div className="lg-gap" role="row"><span role="cell">{t("lg.more", { n: gap.count })}</span></div> : null}
            <div className={`lg-r${r.is_me ? " is-me" : ""}`} role="row">
              <span className="lg-pl" role="cell">{anyPts || alone ? rankText(r.rank, r.tied) : "–"}</span>
              <span className="lg-nm" role="cell">{r.name}{r.is_me ? <> <span className="lg-yo">{t("lg.youName")}</span></> : null}</span>
              {showToday && <span className={`lg-td${v > 0 ? "" : " is-z"}`} role="cell">{v > 0 ? `+${v}` : "0"}</span>}
              <span className={`lg-pt${r.rank === 1 && anyPts && n > 1 ? " is-first" : ""}`} role="cell">{r.points}</span>
            </div>
            </React.Fragment>
          );
        })}
      </div>
      {alone && (
        <button type="button" className="lg-inv" onClick={onInvite} aria-haspopup="dialog">
          <UserPlus size={18} strokeWidth={2.2} aria-hidden="true" />{t("lg.soloInvite")}
        </button>
      )}

      {/* The captions stay; the pills and the Leave link under the table went to the ⋯ menu (rule 12). */}
      {(() => {
        const caps = [];
        if (!final && last && last.winners?.length > 0 && !onThisWeek) caps.push(t(last.winners.length > 1 ? "lg.lastShared" : "lg.lastWon", { names: last.winners.join(t("lg.andJoin")), n: last.points }));
        if (spoon.length) caps.push(t("lg.spoon", { names: listNames(spoon) }));
        if (early) caps.push(t("lg.newWeek"));
        return caps.length ? <div className="lg-caps">{caps.map((c, i) => <p key={i} className="lg-cap">{c}</p>)}</div> : null;
      })()}

      {note && <p className="lg-note" role="status">{note}</p>}

      {(isAnon && onSave) || isMobileWeb() ? (
        <footer className="lg-foot2">
          {/* A guest (rule 13): one grey line, "Save them" a green text link 44 to the thumb. */}
          {isAnon && onSave && <p className="lg-cap lg-save2">{t("lg.phoneLine")} <button type="button" className="lg-tl" onClick={onSave}>{t("lg.saveThem")}</button></p>}
          {isMobileWeb() && <p className="lg-cap">{t("lg.appSoon")}</p>}
        </footer>
      ) : null}

      {children}
    </div>
  );
}

/**
 * What the ⋯ menu holds, in order (rule 9, 10 Dec 2026): on a final week where anyone scored, "Share
 * final table" first; "See this week" next when you won it (its solid button is then the share, and
 * the pill that led on went with the others); "How points work"; while this is your only league,
 * "Start a league" and "Join with a code or word" (with two or more they are at the switcher's foot);
 * then "Leave league", last, in red.
 */
export function leagueMenuKeys({ final = false, scored = false, many = false, start = true, join = true, seeWeek = false } = {}) {
  return [
    final && scored ? "share" : null,
    seeWeek ? "week" : null,
    "how",
    !many && start ? "start" : null,
    !many && join ? "join" : null,
    "leave",
  ].filter(Boolean);
}

// ── THE ⋯ MENU (rule 9, 10 Dec 2026) ─────────────────────────────────────────
// A tile in the header and a small card under it, right-aligned to it: a row per item, an icon
// and the words, Leave last in red under a hairline. Escape, a tap outside or a choice closes it;
// the focus goes to its first row on opening and back to the tile on Escape.
function LeagueMenu({ items }) {
  useT();
  const [open, setOpen] = useState(false);
  const tile = useRef(null);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    box.current?.querySelector("button")?.focus();
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); tile.current?.focus(); } };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open]);
  const pick = (it) => { setOpen(false); if (!it.dialog) tile.current?.focus(); it.go?.(); };
  return (
    <span className="lg-mw">
      <button ref={tile} type="button" className="gh-tile" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="lg-menu" aria-label={t("lg.options")}>
        <Ellipsis size={20} strokeWidth={2.4} aria-hidden="true" />
      </button>
      {open && (
        <>
          <span className="lg-mscrim" aria-hidden="true" onClick={() => setOpen(false)} />
          <div className="lg-menu" id="lg-menu" ref={box}>
            {items.map((it) => {
              const Icon = it.icon;
              return (
                <button key={it.key} type="button" className={`lg-mi${it.danger ? " is-danger" : ""}`} onClick={() => pick(it)}>
                  <Icon size={18} strokeWidth={2.2} aria-hidden="true" />{it.label}
                </button>
              );
            })}
          </div>
        </>
      )}
    </span>
  );
}

// ── A LEAGUE AS A ROW (Your leagues and the switcher, rules 8 and 19) ────────
// The name, its rank line, the league's own dots under the line, and a chevron; the league on
// screen in green with a tick. 72 high; with the dots under the line the name is never cut. A
// league of one says "Only you so far" and has no dots; an unseen final says so in yellow.
function LeagueRow({ l, current = false, onOpen }) {
  useT();
  const solo = isSoloLeague(l);
  const fin = finalUnseen(l);
  const dots = leagueDots(l);
  return (
    <button type="button" className={`lg-lr${current ? " is-cur" : ""}`} onClick={() => onOpen?.(l.id)} aria-current={current ? "true" : undefined}>
      <span className="lg-lr-b">
        <span className="lg-lr-n">{l.name}</span>
        <span className={`lg-lr-l${fin ? " is-fin" : ""}`}>{solo ? t("lg.soloLine") : homeCardLine(l)}</span>
        {!solo && (
          <span className="lg-dots" aria-hidden="true">
            {dots.on.map((on, i) => <i key={i} className={`${on ? "is-on" : ""}${i === dots.today ? " is-today" : ""}`} />)}
          </span>
        )}
      </span>
      {current ? <Check size={18} strokeWidth={2.6} className="lg-lr-c" aria-hidden="true" /> : <ChevronRight size={18} strokeWidth={2.4} className="lg-lr-c" aria-hidden="true" />}
    </button>
  );
}

// Start a league and Join a league, under the leagues (rules 20 and 21). At ten they stay, greyed,
// with no chevrons, each saying why; the server's too_many stays as a backstop.
function LeagueActions({ count = 0, onStart, onJoinCode }) {
  useT();
  const full = count >= LEAGUE_CAP;
  const row = (Icon, title, line, go) => (
    <button type="button" className={`lg-lr lg-act${full ? " is-off" : ""}`} onClick={go} disabled={full || !go}>
      <span className="lg-act-ic" aria-hidden="true"><Icon size={18} strokeWidth={2.4} /></span>
      <span className="lg-lr-b">
        <span className="lg-lr-n">{title}</span>
        <span className="lg-lr-l">{line}</span>
      </span>
      {full ? null : <ChevronRight size={18} strokeWidth={2.4} className="lg-lr-c" aria-hidden="true" />}
    </button>
  );
  return (
    <div className="lg-lcard">
      {row(Plus, t("lg.start"), full ? t("lg.capStart", { n: LEAGUE_CAP }) : t("home.league.sub"), onStart)}
      {row(KeyRound, t("lg.joinRow"), full ? t("lg.capJoin") : t("lg.joinRowSub"), onJoinCode)}
    </div>
  );
}

// ── THE SWITCHER (rule 8) ────────────────────────────────────────────────────
// "Your leagues", the league on screen in green with a tick, then Start and Join at the foot.
// You never have to go back out to change league.
export function SwitcherSheet({ leagues, current, onClose, onOpen, onStart, onJoinCode }) {
  useT();
  const list = leaguesInOrder(leagues);
  return (
    <Sheet label={t("lg.yourLeagues")} onClose={onClose} variant="is-list">
      <h2 className="lg-sheet-title lg-st-l">{t("lg.yourLeagues")}</h2>
      <div className="lg-lcard">{list.map((l) => <LeagueRow key={l.id} l={l} current={l.id === current} onOpen={onOpen} />)}</div>
      <LeagueActions count={list.length} onStart={onStart} onJoinCode={onJoinCode} />
    </Sheet>
  );
}

// ── THE INVITE SHEET (rules 14 to 17) ────────────────────────────────────────
// The header tile and the alone row both open it, and every member gets the same one. It prints
// the league's word big with its code under it, or the code big; then where mates type it, a grey
// Copy, and the solid Share link (the link stays the main way in). The server sends no word yet
// (get_league_table, v4_6): until it does, every league shows its code.
export function InviteSheet({ meta, onShare, onClose }) {
  useT();
  const word = leagueWordOf(meta);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(word || meta.code);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2200);
    } catch { /* the sheet prints it */ }
  };
  const share = async () => {
    const via = await onShare?.();
    if (via === "copy") { setShared(true); clearTimeout(timer.current); timer.current = setTimeout(() => setShared(false), 2200); }
  };
  const [pre, post] = t("lg.codeLine", { code: "\u0001" }).split("\u0001");
  return (
    <Sheet label={t("lg.inviteTo", { name: meta.name })} onClose={onClose} variant="is-invite">
      <h2 className="lg-sheet-title">{t("lg.inviteTo", { name: meta.name })}</h2>
      <div className="lg-iv">
        <p className="lg-iv-k">{t(word ? "lg.wordK" : "lg.codeK")}</p>
        <p className={`lg-iv-big${word ? " is-word" : ""}`}><FitName steps={[28, 24, 20]} small={20}>{word || meta.code}</FitName></p>
        {word && <p className="lg-iv-code">{pre}<b>{meta.code}</b>{post}</p>}
      </div>
      <p className="lg-sub lg-c">{t("lg.typeIt")}</p>
      <button type="button" className="lg-grey" onClick={copy}>
        {copied ? <Check size={18} strokeWidth={2.6} aria-hidden="true" /> : <Copy size={18} strokeWidth={2.2} aria-hidden="true" />}
        {copied ? t("lg.copiedShort") : t(word ? "lg.copyWord" : "lg.copyCode")}
      </button>
      <button type="button" className="lg-solid" onClick={share}><Link size={18} strokeWidth={2.4} aria-hidden="true" />{shared ? t("lg.linkCopied") : t("lg.shareLink")}</button>
    </Sheet>
  );
}

// ── LEAVING (rule 25) ────────────────────────────────────────────────────────
// A bottom sheet: "Leave Work lads?", what it does, then Stay and Leave with a red outline. The
// line is HQ's (10 Dec 2026): the drawing's "Your points stay on this week's table" is not so, as
// the table drops a member who left before the week's whistle; rejoining with the code restores it.
export function LeaveSheet({ name, busy, onStay, onLeave }) {
  useT();
  return (
    <Sheet label={t("lg.leaveTitle", { name })} onClose={onStay}>
      <h2 className="lg-sheet-title">{t("lg.leaveTitle", { name })}</h2>
      <p className="lg-sub lg-c">{t("lg.leaveLine")}</p>
      <div className="lg-two">
        <button type="button" className="lg-grey" onClick={onStay}>{t("lg.stay")}</button>
        <button type="button" className="lg-grey is-danger" onClick={onLeave} disabled={busy}>{t("lg.leaveYes")}</button>
      </div>
    </Sheet>
  );
}

// ── LOOKING AFTER A LEAGUE (v4_8_league_moderation.sql, 16 Dec 2026) ────────
// Brief: ball-iq-audit/2026-12-16/league-moderation/BRIEF.md. Built on the sheets above: a
// title, a line, then the choice. Nothing here appears unless the server has the migration
// (lib/leagues.js ownerToolsOn, canReportRow); a function found missing hides its action.

// The owner's list stops at this many rows; "Find a member" narrows a bigger league.
export const MANAGE_SHOWN = 100;
// The find field appears past this many members.
export const MANAGE_FIND_FROM = 30;
/** The members a search shows, in the server's order (by name), at most MANAGE_SHOWN. */
export function manageRows(members, q = "") {
  const k = String(q || "").trim().toLowerCase();
  const hit = k ? (members || []).filter((m) => String(m.name || "").toLowerCase().includes(k)) : (members || []);
  return { shown: hit.slice(0, MANAGE_SHOWN), total: hit.length };
}

/**
 * Manage members (owner). Every current member with Reset name and Remove (Remove asks first, in
 * the same sheet), then Blocked with Unblock. `load` is injectable so the sheet can be drawn from
 * fixtures (tests/unit/league-moderation.test.js).
 */
export function ManageSheet({ leagueId, onClose, onChanged, onUnavailable, track, load = getLeagueMembers, initial }) {
  useT();
  // undefined: loading. null: could not load. { members, blocked }: the list.
  const [list, setList] = useState(initial);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [gone, setGone] = useState(() => new Set());
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  // The parent's callbacks are fresh on every render; read them through a ref, so the list is
  // asked for once on opening, not again on every render.
  const away = useRef(onUnavailable);
  away.current = onUnavailable;
  const fetchList = useCallback(async () => {
    const r = await load(leagueId);
    if (!live.current) return;
    if (r?.error === "unavailable") { away.current?.(); return; }
    setList(r?.error ? null : r);
  }, [leagueId, load]);
  const asked = useRef(initial !== undefined);
  useEffect(() => { if (!asked.current) { asked.current = true; fetchList(); } }, [fetchList]);
  // One action's answer: 'unavailable' hides that action for the session; any other error says so.
  const act = async (what, fn, done) => {
    if (busy) return;
    setBusy(true); setErr("");
    const r = await fn();
    if (!live.current) return;
    setBusy(false);
    if (r?.error === "unavailable") { setGone((g) => new Set(g).add(what)); setConfirm(null); return; }
    if (r?.error) { setErr(t("lg.modFail")); setConfirm(null); return; }
    done(r);
    setConfirm(null);
    fetchList();
    onChanged?.();
  };
  const remove = (m) => act("remove", () => removeLeagueMember(leagueId, m.ref), () => { track?.("league-member-removed"); toast(t("lg.removedT", { name: m.name })); });
  const reset = (m) => act("reset", () => resetLeagueMemberName(leagueId, m.ref), (r) => toast(t("lg.resetT", { name: r.name || "" })));
  const unblock = (m) => act("unblock", () => unblockLeagueMember(leagueId, m.ref), () => toast(t("lg.unblockedT", { name: m.name })));

  if (confirm) {
    return (
      <Sheet label={t("lg.removeTitle", { name: confirm.name })} onClose={() => setConfirm(null)}>
        <h2 className="lg-sheet-title">{t("lg.removeTitle", { name: confirm.name })}</h2>
        <p className="lg-sub lg-c">{t("lg.removeLine")}</p>
        <div className="lg-two">
          <button type="button" className="lg-grey" onClick={() => setConfirm(null)}>{t("st.cancel")}</button>
          <button type="button" className="lg-grey is-danger" onClick={() => remove(confirm)} disabled={busy}>{t("lg.remove")}</button>
        </div>
      </Sheet>
    );
  }
  const members = list?.members || [];
  const blocked = list?.blocked || [];
  const { shown, total } = manageRows(members, q);
  return (
    <Sheet label={t("lg.manage")} onClose={onClose} variant="is-list is-manage">
      <h2 className="lg-sheet-title lg-st-l">{t("lg.manage")}</h2>
      {list === undefined && <p className="lg-sub" role="status">{t("lg.loadingMembers")}</p>}
      {list === null && (
        <>
          <p className="lg-sub">{t("lg.membersFail")}</p>
          <button type="button" className="lg-grey" onClick={() => { setList(undefined); fetchList(); }}>{t("lg.retry")}</button>
        </>
      )}
      {list && (
        <>
          {members.length > MANAGE_FIND_FROM && (
            <label className="lg-field">
              <span className="lg-field-k">{t("lg.findMember")}</span>
              <input className="lg-input" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" />
            </label>
          )}
          {err && <p className="lg-err" role="alert">{err}</p>}
          <div className="lg-lcard">
            {shown.map((m) => (
              <div key={m.ref} className="lg-mm">
                <span className="lg-mm-b">
                  <span className="lg-mm-n">{m.name}{m.is_me ? <> <span className="lg-yo">{t("lg.youName")}</span></> : null}</span>
                  {m.reports > 0 && <span className="lg-mm-l">{t("lg.reported", { count: m.reports, n: m.reports })}</span>}
                </span>
                {!m.is_owner && (
                  <span className="lg-mm-a">
                    {!gone.has("reset") && <button type="button" className="lg-pill" onClick={() => reset(m)} disabled={busy}>{t("lg.resetName")}</button>}
                    {!gone.has("remove") && <button type="button" className="lg-pill" onClick={() => setConfirm(m)} disabled={busy} aria-haspopup="dialog">{t("lg.remove")}</button>}
                  </span>
                )}
              </div>
            ))}
          </div>
          {total > shown.length && <p className="lg-sub">{t("lg.showing", { n: shown.length, total })}</p>}
          {blocked.length > 0 && (
            <section className="lg-mb" aria-labelledby="lg-mb-t">
              <h3 className="lg-mh" id="lg-mb-t">{t("lg.blocked")}</h3>
              <p className="lg-sub">{t("lg.blockedLine")}</p>
              <div className="lg-lcard">
                {blocked.map((m) => (
                  <div key={m.ref} className="lg-mm">
                    <span className="lg-mm-b"><span className="lg-mm-n">{m.name}</span></span>
                    {!gone.has("unblock") && <span className="lg-mm-a"><button type="button" className="lg-pill" onClick={() => unblock(m)} disabled={busy}>{t("lg.unblock")}</button></span>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </Sheet>
  );
}

/**
 * New invite code (owner). First what it does (the old code and every link stop working; a league
 * with a word keeps it), then the new code big with Copy code and the solid Share link.
 * onRotate() answers { code } | { error } (lib/leagues.js rotateLeagueCode).
 */
export function NewCodeSheet({ meta, inviter = "", onClose, onRotate, onDone, onUnavailable, track, initialCode = null }) {
  useT();
  const word = leagueWordOf(meta);
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const make = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    const r = await onRotate?.();
    setBusy(false);
    if (!r || r.error === "unavailable") { onUnavailable?.(); return; }
    if (r.error === "rate_limited") { setErr(t("lg.codeLimit")); return; }
    if (r.error) { setErr(t("lg.modFail")); return; }
    track?.("league-code-rotated");
    setCode(r.code);
    onDone?.();
  };
  const ping = (set) => { set(true); clearTimeout(timer.current); timer.current = setTimeout(() => set(false), 2200); };
  const copy = async () => { try { await navigator.clipboard.writeText(code); ping(setCopied); } catch { /* the sheet prints it */ } };
  const share = async () => {
    const url = leagueInviteUrl(code, meta.name, inviter || meta.my_name);
    const via = await shareOrCopy({ text: inviteShareText(meta.name, url) });
    if (via) track?.("league-invite-share", { via });
    if (via === "copy") ping(setShared);
  };
  if (!code) {
    return (
      <Sheet label={t("lg.newCodeTitle")} onClose={onClose}>
        <h2 className="lg-sheet-title">{t("lg.newCodeTitle")}</h2>
        <p className="lg-sub lg-c">{t("lg.newCodeLine")}</p>
        {word && <p className="lg-sub lg-c">{t("lg.newCodeWord", { word })}</p>}
        {err && <p className="lg-err" role="alert">{err}</p>}
        <button type="button" className="lg-solid" onClick={make} disabled={busy}>{t("lg.newCodeYes")}</button>
        <button type="button" className="lg-link lg-link-c" onClick={onClose}>{t("st.cancel")}</button>
      </Sheet>
    );
  }
  return (
    <Sheet label={t("lg.newCodeDone")} onClose={onClose} variant="is-invite">
      <h2 className="lg-sheet-title">{t("lg.newCodeDone")}</h2>
      <div className="lg-iv">
        <p className="lg-iv-k">{t("lg.codeK")}</p>
        <p className="lg-iv-big"><FitName steps={[28, 24, 20]} small={20}>{code}</FitName></p>
      </div>
      <p className="lg-sub lg-c">{t("lg.typeIt")}</p>
      <button type="button" className="lg-grey" onClick={copy}>
        {copied ? <Check size={18} strokeWidth={2.6} aria-hidden="true" /> : <Copy size={18} strokeWidth={2.2} aria-hidden="true" />}
        {copied ? t("lg.copiedShort") : t("lg.copyCode")}
      </button>
      <button type="button" className="lg-solid" onClick={share}><Link size={18} strokeWidth={2.4} aria-hidden="true" />{shared ? t("lg.linkCopied") : t("lg.shareLink")}</button>
    </Sheet>
  );
}

/**
 * Report a name, the pick (round 2): the other members' names in table order, each a row that opens
 * the confirm. A big table sends only some rows (v4_3), so only the names on the member's screen are here.
 */
export function ReportPickSheet({ rows, onPick, onClose }) {
  useT();
  return (
    <Sheet label={t("lg.reportMenu")} onClose={onClose} variant="is-list is-pick">
      <h2 className="lg-sheet-title lg-st-l">{t("lg.reportMenu")}</h2>
      <p className="lg-sub">{t("lg.pickLine")}</p>
      <div className="lg-lcard">
        {rows.map((r) => (
          <button key={r.pos} type="button" className="lg-lr lg-pk" onClick={() => onPick(r)} aria-haspopup="dialog">
            <span className="lg-lr-b"><span className="lg-pk-n">{r.name}</span></span>
            <ChevronRight size={18} strokeWidth={2.4} className="lg-lr-c" aria-hidden="true" />
          </button>
        ))}
      </div>
      <button type="button" className="lg-link lg-link-c" onClick={onClose}>{t("st.cancel")}</button>
    </Sheet>
  );
}

/** Report name (a member, about another member's row): the name, one line, Report name and Cancel. */
export function ReportSheet({ name, busy = false, onCancel, onReport }) {
  useT();
  return (
    <Sheet label={t("lg.reportTitle")} onClose={onCancel}>
      <h2 className="lg-sheet-title">{t("lg.reportTitle")}</h2>
      <p className="lg-rp-n">{name}</p>
      <p className="lg-sub lg-c">{t("lg.reportLine")}</p>
      <button type="button" className="lg-solid" onClick={onReport} disabled={busy}>{t("lg.report")}</button>
      <button type="button" className="lg-link lg-link-c" onClick={onCancel}>{t("st.cancel")}</button>
    </Sheet>
  );
}

// ── YOUR LEAGUES (rules 18 to 22) ────────────────────────────────────────────
// A screen, not a sheet, from the Home and Multiplayer row with two or more leagues: one card of
// league rows (leagues of one last), then Start and Join. Nothing on it is loud.
export function LeagueListScreen(props) {
  return <LeagueListView {...props} leagues={useMyLeagues()} />;
}
/** Your leagues drawn from a list (pure, so it can be drawn from fixtures). */
export function LeagueListView({ leagues, onBack, onOpen, onStart, onJoinCode }) {
  useT();
  const list = leaguesInOrder(leagues);
  return (
    <div className="lg-screen lg-pg lg-list">
      <GameHeader title={t("lg.yourLeagues")} onBack={onBack}>
        <p className="lg-hl">{t("lg.nLeagues", { count: list.length, n: list.length })}</p>
      </GameHeader>
      {list.length > 0 && <div className="lg-lcard">{list.map((l) => <LeagueRow key={l.id} l={l} onOpen={onOpen} />)}</div>}
      <LeagueActions count={list.length} onStart={onStart} onJoinCode={onJoinCode} />
    </div>
  );
}

// ── SHEET FRAME ──────────────────────────────────────────────────────────────
function Sheet({ label, onClose, full = false, calm = false, variant = "", still = false, children }) {
  const ref = useRef(null);
  // Focus trap, Escape and the back button, as every other sheet in the app.
  // calm: the sheet opens with the focus on itself (see the create sheet).
  useModalA11y({ isOpen: true, onClose, ref, focusContainer: calm });
  // 17 Nov 2026 (Alex's recording of build 181): he tried to swipe the sheet
  // away, and the gesture scrolled Home behind it instead. Two halves:
  // 1. league.css: a touch on the scrim or on the sheet pans nothing
  //    (touch-action:none), so the page behind stays still. A sheet that is
  //    taller than its box (the keyboard is up, or a small screen) gets
  //    .can-scroll and pans itself; `scrolls` is measured after every render
  //    and on every resize.
  // 2. Here: a bottom sheet that does not scroll follows a downward drag and
  //    closes when it is let go past a third of its height. No preventDefault
  //    anywhere, so a tap on a button is never swallowed.
  // 10 Nov 2026 (simulator walk): the first time these sheets ran in the app,
  // the name field took focus and the keyboard covered the whole sheet. The
  // scrim is position:fixed and the native shell never resizes the viewport
  // (Keyboard "resize":"none"), so a bottom-anchored sheet sits UNDER the
  // keyboard. Lift it by the keyboard's height, and cap it to what is left.
  //
  // 17 Nov 2026 (emulator walk of build 66): on ANDROID that lift counted the
  // keyboard twice. There the shell does resize the window (915 to 527 on the
  // walk's phone), so the sheet was already above the keyboard, and the lift
  // squeezed it into a 149 px strip with Create out of view. The lift is now
  // what the keyboard still covers of the window as it is (keyboardCover): the
  // keyboard's height on iOS and the web, nothing once Android has resized.
  // Drawn again on every resize, because the window can shrink a moment after
  // the keyboard is reported.
  const { kbInset: kbHeight } = useKeyboardAwareInput();
  const [, resized] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    window.addEventListener("resize", resized);
    return () => window.removeEventListener("resize", resized);
  }, []);
  const kbInset = typeof window === "undefined" ? 0 : keyboardCover(window.innerHeight, visibleBottom(kbHeight), kbHeight);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const measure = () => { const el = ref.current; if (el) setScrolls(el.scrollHeight > el.clientHeight + 1); };
    measure();
    // A turned phone, or a keyboard whose resize lands after its inset.
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [children, kbInset]);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // still: the rules sheet scrolls inside itself, so a drag there is a scroll, never a close.
  const swipe = !full && !scrolls && !still;
  useEffect(() => {
    const el = ref.current;
    if (!el || !swipe) return undefined;
    let y0 = null, dy = 0, dragging = false, timer = 0;
    const rest = () => { dragging = false; el.style.transition = "transform .18s ease-out"; el.style.transform = ""; };
    const start = (e) => {
      if (dragging) rest(); // a second finger: the sheet goes back
      y0 = null; dy = 0;
      if (e.touches.length !== 1 || e.target.closest?.("input, textarea, select")) return;
      y0 = e.touches[0].clientY;
    };
    const move = (e) => {
      if (y0 == null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      if (!dragging && dy < 6) return; // a tap that wobbles is still a tap
      // Once it follows the finger it follows it all the way back up too.
      dragging = true;
      el.style.transition = "none";
      el.style.transform = `translateY(${dy}px)`;
    };
    const end = () => {
      y0 = null;
      if (!dragging) return;
      if (dy <= Math.min(120, el.offsetHeight / 3)) { rest(); return; }
      dragging = false;
      // The app's one close speed for a sheet, 200ms on the house curve (motion audit item 34).
      el.style.transition = "transform .2s cubic-bezier(0.22,1,0.36,1)";
      el.style.transform = "translateY(105%)";
      timer = setTimeout(() => onCloseRef.current?.(), 190);
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      clearTimeout(timer);
      el.style.transition = ""; el.style.transform = "";
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [swipe]);
  return (
    <div className={`lg-scrim${full ? " is-full" : ""}${variant ? ` ${variant}` : ""}`} onClick={onClose} style={kbInset ? { paddingBottom: kbInset } : undefined}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className={`lg-sheet${scrolls ? " can-scroll" : ""}${variant ? ` ${variant}` : ""}`} onClick={(e) => e.stopPropagation()} style={kbInset && !full ? { maxHeight: `calc(92vh - ${kbInset}px)` } : undefined}>
        {children}
      </div>
    </div>
  );
}

// The step a sheet reached, kept across the app's remount (lib/leagues.js).
function useLeagueUi() {
  const [ui, setUi] = useState(() => readLeagueUi());
  useEffect(() => {
    const on = () => setUi(readLeagueUi());
    window.addEventListener("biq:league-ui", on);
    return () => window.removeEventListener("biq:league-ui", on);
  }, []);
  return ui;
}

const nameOk = (s, max) => { const v = String(s || "").replace(/\s+/g, " ").trim(); return v.length >= 1 && v.length <= max && !isProfaneUsername(v) ? v : null; };

// ── CREATE AND INVITE ────────────────────────────────────────────────────────
export function LeagueCreateSheet({ seed = "manual", vs = "", h2h = null, displayName = "", ensureSession, onClose, onOpenTable, track }) {
  useT();
  const ui = useLeagueUi();
  const [name, setName] = useState(() => (ui?.kind === "create" && ui.name) || (vs ? h2hLeagueName(vs, displayName) : t("lg.matesLeague")).slice(0, 32));
  const [made, setMade] = useState(() => (ui?.kind === "create" && ui.made) || null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(() => !!(ui?.kind === "create" && ui.creating));
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (ui?.kind === "create" && ui.made) { setMade(ui.made); setBusy(false); }
    else if (ui?.kind === "create" && !ui.creating) setBusy(false);
  }, [ui]);
  // No answer in 15 seconds (a network that hangs rather than fails): the button comes back and
  // says why. It used to come back in silence, so a tap looked like it did nothing (10 Dec 2026).
  useEffect(() => { if (!busy) return undefined; const timer = setTimeout(() => { setBusy(false); setErr(errorText("offline")); }, 15000); return () => clearTimeout(timer); }, [busy]);
  const close = () => { saveLeagueUi(null); onClose?.(); };
  const url = made ? leagueInviteUrl(made.code, made.name, displayName) : "";
  const text = made ? (h2h ? h2hShareText(h2h, url) : inviteShareText(made.name, url)) : "";

  const create = async () => {
    if (busy) return;
    const n = nameOk(name, 32);
    if (!n) { setErr(errorText("bad_name")); return; }
    setBusy(true); setErr("");
    saveLeagueUi({ kind: "create", seed, vs, h2h, name: n, creating: true });
    // No session (offline, or the guest sign-in failed): say so, as the join sheet does since 3 Dec.
    // Here it still returned in silence and the button simply stopped spinning (10 Dec 2026).
    if (!(await ensureSession?.())) { setBusy(false); saveLeagueUi({ kind: "create", seed, vs, h2h, name: n }); setErr(errorText("offline")); return; }
    const r = await createLeague({ name: n, displayName: nameOk(displayName, 22) || "Player", seed });
    setBusy(false); setErr("");
    if (r?.error) { saveLeagueUi({ kind: "create", seed, vs, h2h, name: n }); setErr(errorText(r.error)); return; }
    track?.("league-created", { seed });
    saveLeagueUi({ kind: "create", seed, vs, h2h, made: r });
    setMade(r);
  };
  const share = async () => {
    const via = await shareOrCopy({ text });
    if (via) { track?.("league-invite-share", { via }); if (via === "copy") { setCopied(true); setTimeout(() => setCopied(false), 2200); } }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2200); track?.("league-invite-share", { via: "copy" }); } catch { /* the field shows it */ }
  };

  // calm (17 Nov 2026): the name field is already filled in ("Mates' league"),
  // and giving it the first focus raised the keyboard the moment the sheet
  // opened: the sheet slid in, then jumped up over the keyboard, and the way
  // out ("Not now", the dimmed page) shrank to a strip. It now opens at rest
  // with Create one tap away; tapping the name still brings the keyboard.
  return (
    <Sheet label={made ? t("lg.inviteTitle") : t("lg.start")} onClose={close} calm={!made}>
      <span className="lg-well" aria-hidden="true"><Trophy size={22} strokeWidth={2.2} /></span>
      {!made ? (
        <>
          <h2 className="lg-sheet-title">{t("lg.start")}</h2>
          <label className="lg-field">
            <span className="lg-field-k">{t("lg.nameK")}</span>
            <input className="lg-input" value={name} maxLength={32} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") create(); }} autoComplete="off" enterKeyHint="go" />
          </label>
          <p className="lg-sub">{t("lg.rules")}</p>
          {err && <p className="lg-err" role="alert">{err}</p>}
          <button type="button" className="lg-solid" onClick={create} disabled={busy}>{busy ? t("lg.creating") : t("lg.create")}</button>
          <button type="button" className="lg-link lg-link-c" onClick={close}>{t("lg.notNow")}</button>
        </>
      ) : (
        <>
          <h2 className="lg-sheet-title">{t("lg.ready", { name: made.name })}</h2>
          <div className="lg-linkbox">
            {/* Out of the tab order, so the sheet's first focus is the Copy
                button rather than a field that selects itself on open. */}
            <input className="lg-input" value={url} readOnly tabIndex={-1} aria-label={t("lg.linkAria")} onFocus={(e) => e.target.select()} />
            <button type="button" className="lg-copy" onClick={copy} aria-label={t("lg.copyLink")}>{copied ? <Check size={18} strokeWidth={2.6} /> : <Copy size={18} strokeWidth={2.2} />}</button>
          </div>
          <p className="lg-sub">{t("lg.rules")}</p>
          <button type="button" className="lg-solid" onClick={share}><Share size={18} strokeWidth={2.4} aria-hidden="true" /> {copied ? t("lg.linkCopied") : t("lg.shareInvite")}</button>
          <div className="lg-links">
            <a className="lg-link" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" onClick={() => track?.("league-invite-share", { via: "wa" })}>{t("lg.wa")}</a>
            <button type="button" className="lg-link" onClick={() => { announceLeagueOpen(made.id); onOpenTable?.(made.id); }}>{t("lg.open")}</button>
          </div>
        </>
      )}
    </Sheet>
  );
}

// ── JOIN ─────────────────────────────────────────────────────────────────────
export function LeagueJoinSheet({ token, typed = false, displayName = "", isGuest = false, ensureSession, onClose, onJoined, track }) {
  useT();
  const invite = useMemo(() => parseLeagueInviteToken(token), [token]);
  const ui = useLeagueUi();
  const [name, setName] = useState(() => String((ui?.kind === "join" && ui.name) || displayName || "").slice(0, 22));
  // THE ANSWER IS KEPT WITH THE STEP (9 Dec 2026). A guest's first Join league
  // signs them in, and the app remounts while it does (lib/leagues.js), so the
  // sheet that asked is gone when the server answers: "not found" or "full"
  // went nowhere and the button simply stopped spinning. That is a fresh
  // install typing a league's code, the very player the code is for. The
  // error now rides in the saved step, and the sheet on screen shows it.
  const [err, setErr] = useState(() => (ui?.kind === "join" && ui.err ? errorText(ui.err) : ""));
  const [busy, setBusy] = useState(() => !!(ui?.kind === "join" && ui.joining));
  useEffect(() => {
    if (ui?.kind !== "join" || ui.joining) return;
    setBusy(false);
    if (ui.err) setErr(errorText(ui.err));
  }, [ui]);
  // No answer in 15 seconds (a network that hangs rather than fails, measured 10 Dec 2026): the
  // button comes back and says why, as it does offline. It used to come back in silence.
  useEffect(() => { if (!busy) return undefined; const timer = setTimeout(() => { setBusy(false); setErr(errorText("offline")); }, 15000); return () => clearTimeout(timer); }, [busy]);
  const seen = useRef(false);
  useEffect(() => { if (!seen.current) { seen.current = true; track?.("league-join-view", { guest: !!isGuest }); } }, [track, isGuest]);

  // A sheet opened from a league's word (typed, 9 Dec 2026) keeps saying so in its saved step,
  // or after a guest's sign-in remount it would read "A mate invited you to".
  const step = (v) => saveLeagueUi({ kind: "join", token, ...(typed ? { typed: true } : {}), ...v });
  const join = async () => {
    if (busy || !invite) return;
    const n = nameOk(name, 22);
    if (!n) { setErr(errorText("bad_display_name")); return; }
    setBusy(true); setErr("");
    step({ name: n, joining: true });
    // No session (offline, or the guest sign-in failed): say so. It used to return in silence and the
    // button simply stopped spinning (3 Dec 2026, design errors pass).
    if (!(await ensureSession?.())) { setBusy(false); step({ name: n, err: "offline" }); setErr(errorText("offline")); track?.("league-join-fail", { reason: "session" }); return; }
    const r = await joinLeague({ code: invite.code, displayName: n });
    setBusy(false);
    if (r?.error) {
      // A code typed in "Got a code?" (or a bare /l/CODE link) holds no invite and no link to ask
      // afresh: it is told the code opens nothing (9 Dec 2026). The count keeps the server's reason.
      // A word's sheet (typed) says the word or code opens nothing.
      const said = r.error === "not_found" && typed ? "no_word" : r.error === "not_found" && !invite.name && !invite.inviter ? "no_code" : r.error;
      step({ name: n, err: said }); setErr(errorText(said)); track?.("league-join-fail", { reason: r.error }); return;
    }
    clearLeagueInvite();
    track?.("league-joined", { guest: !!isGuest, seed: r.seed || "manual" });
    // "You're in Five-a-Side" over the table it opens (rule 24, 10 Dec 2026).
    toast(t("lg.youreIn", { name: r.name || invite.name || t("lg.theLeague") }));
    // Opens the table now, or on the app's next mount if this one has gone.
    announceLeagueOpen(r.id);
    onJoined?.(r);
  };
  const dismiss = () => { clearLeagueInvite(); saveLeagueUi(null); onClose?.(); };

  if (!invite) {
    return (
      <Sheet label={t("lg.inviteAria")} onClose={dismiss} full>
        <h2 className="lg-sheet-title">{t("lg.badLink")}</h2>
        <p className="lg-sub">{t("lg.badLinkSub")}</p>
        <button type="button" className="lg-solid" onClick={dismiss}>{t("su.backApp")}</button>
      </Sheet>
    );
  }
  // calm (2 Dec 2026), as the create sheet since 17 Nov: the first focus went to
  // the name field, so on a phone the keyboard came up over the first screen a
  // stranger sees. The sheet now opens at rest; tapping the name brings the keyboard.
  // A league's word typed in the box (typed) carries the league's name and no inviter: it reads
  // "Join Halverton", the bare form with the name in it (9 Dec 2026, v4_6).
  const bare = !invite.inviter && (typed || !invite.name);
  return (
    <Sheet label={t("lg.joinAria", { name: invite.name || t("lg.theLeague") })} onClose={dismiss} full calm>
      <span className="lg-well" aria-hidden="true"><Trophy size={24} strokeWidth={2.2} /></span>
      {/* A code typed in "Got a code?", or a bare /l/CODE link (the share card prints one), carries no
          name and no inviter (9 Dec 2026): "A mate invited you to a league" was said to someone who had
          typed a code from a bio. Then the sheet says only what it does, as its own name does. */}
      {bare ? null : <p className="lg-sub lg-c">{t("lg.invited", { name: invite.inviter || t("su.aMate") })}</p>}
      <h2 className={`lg-join-name${bare ? " is-bare" : ""}`}>{bare ? t("lg.joinAria", { name: invite.name || t("lg.theLeague") }) : invite.name || t("lg.aLeague")}</h2>
      <ul className="lg-facts">
        {/* Which games score: four until Sunday 6 Dec 2026, five (Mystery Player too) from Monday 7 Dec. */}
        <li>{t(mysteryToday() ? "lg.f1b" : "lg.f1")}</li>
        <li>{t("lg.f2")}</li>
        <li>{t("lg.f3")}</li>
      </ul>
      <label className="lg-field">
        <span className="lg-field-k">{t("lg.yourName")}</span>
        <input className="lg-input" value={name} maxLength={22} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") join(); }} autoComplete="nickname" enterKeyHint="go" />
      </label>
      {err && <p className="lg-err" role="alert">{err}</p>}
      <button type="button" className="lg-solid" onClick={join} disabled={busy}>{busy ? t("lg.joining") : t("lg.join")}</button>
      <button type="button" className="lg-link lg-link-c" onClick={dismiss}>{t("lg.notNow")}</button>
    </Sheet>
  );
}
