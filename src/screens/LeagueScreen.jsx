import React, { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { ChevronDown, Copy, Check, Trophy, Share, ClipboardList, Route, ListOrdered, UserRoundSearch, UserPlus, X } from "lucide-react";
import { MODE_ACCENT, MODE_RGB } from "../lib/accents.js";
import "./league.css";
import {
  createLeague, joinLeague, leaveLeague, leagueInviteUrl, parseLeagueInviteToken,
  inviteShareText, h2hShareText, finalShareText, rankText, weekOfLabelEnglish,
  LABEL_COPY, errorText, membersBucket, clearLeagueInvite, h2hLeagueName,
  saveLeagueUi, readLeagueUi, announceLeagueOpen, leagueDays, tableSize, tableGap, shareCardLabels,
} from "../lib/leagues.js";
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
  return <LeagueTableView data={view.table} leagueId={leagueId} onBack={onBack} track={track} onThisWeek={view.past ? () => weeks.current?.thisWeek() : undefined} {...rest} />;
}

// onThisWeek: given only on a finished week with a newer one after it (its
// final, opened once after the whistle); it is the quiet way on.
export function LeagueTableView({ data, leagueId, onBack, nextUp = [], isAnon = false, onSave, track, inviter = "", onThisWeek }) {
  useT();
  const [help, setHelp] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [note, setNote] = useState("");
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
  const flash = (s) => { setNote(s); setTimeout(() => setNote(""), 2200); };
  // The games that score today, in Today's order: the four, and Mystery Player from Monday 7 Dec 2026.
  const mystery = mysteryToday();
  const playable = nextUp.filter((n) => ["footle", "daily7", "trail", "top10", ...(mystery ? ["mystery"] : [])].includes(n.key === "daily" ? "daily7" : n.key));

  const invite = useCallback(async () => {
    if (!url) return;
    const via = await shareOrCopy({ text: inviteShareText(meta.name, url) });
    if (via) { track?.("league-invite-share", { via }); if (via === "copy") flash(t("lg.copied")); }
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
    if (ok) { track?.("league-leave"); onBack?.(); } else flash(t("lg.leaveFail"));
  };

  const days = leagueDays(meta.today);
  const last = data.last_week;
  // A LEAGUE OF ONE NEEDS A MATE BEFORE IT NEEDS A SCORE (18 Nov 2026). 12 of
  // the first 14 leagues never got a second member. Alone, the solid button is
  // the invite and playing is the quiet one under it (lib/leagueCard.js), and
  // how points work is laid out where the table would be (part B, 2 Dec 2026).
  // Counted from the server's `members` (v4_3): a big table's rows are only some of its players.
  const total = tableSize(data);
  const alone = total === 1;
  // Alone, the rules are on the page; with mates they are a sheet behind the
  // "How points work" pill. Either way they step aside while leaving is asked.
  const helpOpen = alone || help;
  const rulesShown = helpOpen && !confirmLeave;
  const leaveCheck = confirmLeave && (
    <div className="lg-confirm" role="group" aria-label={t("lg.leaveQ")}>
      <span>{t("lg.leaveBody", { name: meta.name })}</span>
      <span className="lg-confirm-links">
        <button type="button" className="lg-pill" onClick={() => setConfirmLeave(false)}>{t("lg.stay")}</button>
        <button type="button" className="lg-pill is-danger" onClick={leave} disabled={busy}>{t("lg.leaveYes")}</button>
      </span>
    </div>
  );

  // THE PITCH-CARD PAGE (2 Dec 2026, Alex: "Yes, build it"; drawn in
  // ball-iq-audit 2026-12-01/league/set-dec2), and since part B (build 208) for
  // a league of one too (compose2/rules-table12): one page for every league.
  const first = playable[0];
  const playKey = first ? (first.key === "daily" ? "daily7" : first.key) : null;
  const play = playKey ? (playKey === "trail" ? { key: playKey, max: trailMax } : { key: playKey }) : null;
  const card = leagueCard({ rows, meta, canSeeWeek: !!onThisWeek, play, members: total, trimmed: !!data.trimmed });
  // A table without this player in it is never drawn (lib/leagueWeeks.js asks for the player's own).
  if (!card) return <LeagueMissing onBack={onBack} />;
  return (
    <LeaguePitchPage
      meta={meta} rows={rows} total={total} gap={tableGap(data)} trimmed={!!data.trimmed} card={card} play={play} onPlay={() => first?.onTap?.()} days={days} last={last} alone={alone}
      onBack={onBack} invite={invite} shareFinal={shareFinal} busy={busy} onThisWeek={onThisWeek} weekLine={weekLine}
      note={note} isAnon={isAnon} onSave={onSave} leaveCheck={leaveCheck} rulesShown={rulesShown} trailMax={trailMax} mystery={mystery}
      setHelp={setHelp} confirmLeave={confirmLeave} setConfirmLeave={setConfirmLeave}
    />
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
  const nm = root.querySelector(".gh.is-wrap .gh-name");
  if (nm) {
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

function LeaguePitchPage({ meta, rows, total, gap, trimmed, card, play, onPlay, days, last, alone, onBack, invite, shareFinal, busy, onThisWeek, weekLine, note, isAnon, onSave, leaveCheck, rulesShown, trailMax, mystery, setHelp, confirmLeave, setConfirmLeave }) {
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
  const noGames = card.action === "invite";
  // On a final seen before its week is over (early on Sunday), the next one has not started.
  const early = !alone && final && !onThisWeek && Number.isInteger(meta.today) && meta.today <= meta.week_start + 6;
  // A trimmed table names no wooden spoon: everyone on the lowest score shares it, and most are left out (lib/leagues.js finalShareText).
  const spoon = final && !trimmed ? rows.filter((r) => r.labels?.includes("spoon")).map((r) => r.name) : [];
  const listNames = (a) => (a.length <= 1 ? a.join("") : t("lg.and", { a: a.slice(0, -1).join(", "), b: a[a.length - 1] }));

  const button = (icon, label, onClick, extra = {}) => (
    <button type="button" className="lg-go" onClick={onClick} {...extra}><span className="lg-bl">{icon}{label}</span></button>
  );
  const quiet = (icon, label, onClick, extra = {}) => (
    <button type="button" className="lg-qt" onClick={onClick} {...extra}><span className="lg-bl">{icon}{label}</span></button>
  );
  const action = card.action === "play" ? button(null, playText(play), onPlay, { "aria-label": playLabel(play) })
    : card.action === "share" ? button(<Share size={18} strokeWidth={2.4} aria-hidden="true" />, t("lg.shareFinal"), shareFinal, { disabled: busy })
    : card.action === "week" ? button(null, t("lg.thisWeek"), onThisWeek)
    : card.action === "invite" ? <div className="lg-pills">{quiet(<UserPlus size={16} strokeWidth={2.4} aria-hidden="true" />, t("lg.invite"), invite)}</div>
    // Alone: the invite is the solid button and Play the quiet one under it, 12 apart, both as
    // wide as the wider and both on the card's centre line; never side by side, never full width.
    : card.action === "alone" ? (
      <div className="lg-act2">
        {button(<UserPlus size={18} strokeWidth={2.4} aria-hidden="true" />, t("lg.soloInvite"), invite)}
        {card.play ? quiet(null, playText(card.play), onPlay, { "aria-label": playLabel(card.play) }) : null}
      </div>
    )
    : null;
  // The tile on the right is the invite. No games left, the card carries it:
  // the tile goes and its place stays, so nothing jumps. Alone, the card's
  // solid button is the invite: no tile and no place kept.
  const slot = alone ? null
    : noGames ? <span className="lg-keep" aria-hidden="true" />
    : <button type="button" className="gh-tile" onClick={invite} aria-label={t("lg.invite")}><UserPlus size={20} strokeWidth={2.2} aria-hidden="true" /></button>;

  return (
    <div className="lg-screen lg-pg" ref={root}>
      {/* The name's hyphens never end a line, so "Five-a-Side" stays whole (drawn only; 3 Dec 2026, round 7). */}
      <GameHeader wrapName title={<h1 className="lg-h1">{meta.name.replace(/-/g, NB_HYPHEN)}</h1>} onBack={onBack} slot={slot}>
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
                <span className="lg-f" aria-hidden={f.worth ? "true" : undefined}>{f.text}</span>
              </React.Fragment>
            ))}
          </p>
        )}
        {action}
      </div>

      {alone ? (
        // Alone there is no table: how points work is laid out where it would be, and steps aside while leaving is asked.
        rulesShown && (
          <section className="lg-rc" aria-labelledby="lg-rc-t">
            <h2 className="lg-rc-t" id="lg-rc-t">{t("lg.how")}</h2>
            <p className="lg-intro">{keepEnd(t(mystery ? "lg.rIntro" : "lg.rIntro4"))}</p>
            <Scoring trailMax={trailMax} mystery={mystery} />
          </section>
        )
      ) : (
        <div className={`lg-tb${showToday ? "" : " no-today"}${trimmed ? " is-big" : ""}`} role="table" aria-label={t(final ? "lg.ariaFinal" : "lg.ariaWeek", { name: meta.name })}>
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
                <span className="lg-pl" role="cell">{anyPts ? rankText(r.rank, r.tied) : "–"}</span>
                <span className="lg-nm" role="cell">{r.name}{r.is_me ? <> <span className="lg-yo">{t("lg.youName")}</span></> : null}</span>
                {showToday && <span className={`lg-td${v > 0 ? "" : " is-z"}`} role="cell">{v > 0 ? `+${v}` : "0"}</span>}
                <span className={`lg-pt${r.rank === 1 && anyPts && n > 1 ? " is-first" : ""}`} role="cell">{r.points}</span>
              </div>
              </React.Fragment>
            );
          })}
        </div>
      )}

      {(() => {
        const caps = [];
        if (!final && last && last.winners?.length > 0 && !onThisWeek) caps.push(t(last.winners.length > 1 ? "lg.lastShared" : "lg.lastWon", { names: last.winners.join(t("lg.andJoin")), n: last.points }));
        if (spoon.length) caps.push(t("lg.spoon", { names: listNames(spoon) }));
        if (early) caps.push(t("lg.newWeek"));
        return caps.length ? <div className="lg-caps">{caps.map((c, i) => <p key={i} className="lg-cap">{c}</p>)}</div> : null;
      })()}

      <div className={`lg-ft${alone ? " is-solo" : ""}`}>
        {/* Alone: no pills; the rules are already on the page. */}
        {!alone && (
          <div className="lg-pills">
            {final && card.won && onThisWeek && <button type="button" className="lg-pl2" onClick={onThisWeek}>{t("lg.thisWeek")}</button>}
            {/* A final where nobody scored has nothing worth sharing (review, 2 Dec 2026). */}
            {final && !card.won && rows.some((r) => r.points > 0) && <button type="button" className="lg-pl2" onClick={shareFinal} disabled={busy}><Share size={16} strokeWidth={2.4} aria-hidden="true" />{t("lg.shareFinal")}</button>}
            <button type="button" className="lg-pl2" onClick={() => { setHelp(true); setConfirmLeave(false); }} aria-haspopup="dialog">{t("lg.how")}</button>
          </div>
        )}
        {note && <p className="lg-note" role="status">{note}</p>}
        {leaveCheck}
        {/* Last and plain: the one thing here nobody should hit by accident. */}
        {!confirmLeave && <button type="button" className="lg-lv" onClick={() => setConfirmLeave(true)}>{t("lg.leave")}</button>}
      </div>

      {(isAnon && onSave) || isMobileWeb() ? (
        <footer className="lg-foot2">
          {isAnon && onSave && (
            <div className="lg-save">
              <span className="lg-cap">{t("lg.phoneOnly")}</span>
              <button type="button" className="lg-pill" onClick={onSave}>{t("lg.save")}</button>
            </div>
          )}
          {isMobileWeb() && <p className="lg-cap">{t("lg.appSoon")}</p>}
        </footer>
      ) : null}

      {!alone && rulesShown && <RulesSheet onClose={() => setHelp(false)} trailMax={trailMax} mystery={mystery} />}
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
      el.style.transition = "transform .18s ease-out";
      el.style.transform = "translateY(105%)";
      timer = setTimeout(() => onCloseRef.current?.(), 170);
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
  useEffect(() => { if (!busy) return undefined; const timer = setTimeout(() => setBusy(false), 15000); return () => clearTimeout(timer); }, [busy]);
  const close = () => { saveLeagueUi(null); onClose?.(); };
  const url = made ? leagueInviteUrl(made.code, made.name, displayName) : "";
  const text = made ? (h2h ? h2hShareText(h2h, url) : inviteShareText(made.name, url)) : "";

  const create = async () => {
    if (busy) return;
    const n = nameOk(name, 32);
    if (!n) { setErr(errorText("bad_name")); return; }
    setBusy(true); setErr("");
    saveLeagueUi({ kind: "create", seed, vs, h2h, name: n, creating: true });
    if (!(await ensureSession?.())) { setBusy(false); saveLeagueUi({ kind: "create", seed, vs, h2h, name: n }); return; }
    const r = await createLeague({ name: n, displayName: nameOk(displayName, 22) || "Player", seed });
    setBusy(false);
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
  useEffect(() => { if (!busy) return undefined; const timer = setTimeout(() => setBusy(false), 15000); return () => clearTimeout(timer); }, [busy]);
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
