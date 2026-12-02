import React, { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { ChevronLeft, ChevronDown, Copy, Check, Crown, TrendingDown, Ghost, Trophy, Users, Share, Plus, ClipboardList, Route, ListOrdered, UserRoundSearch, Minus, UserPlus } from "lucide-react";
import { MODE_ACCENT, MODE_RGB } from "../lib/accents.js";
import "./league.css";
import {
  createLeague, joinLeague, leaveLeague, leagueInviteUrl, parseLeagueInviteToken,
  inviteShareText, h2hShareText, finalShareText, whistleLine, rankText, weekOfLabelEnglish, DAY_LETTERS,
  LABEL_COPY, labelText, errorText, membersBucket, clearLeagueInvite, h2hLeagueName,
  saveLeagueUi, readLeagueUi, announceLeagueOpen, leagueDays,
} from "../lib/leagues.js";
import { leagueWeeks } from "../lib/leagueWeeks.js";
import { leagueCard, playLabel, playText, headerLine } from "../lib/leagueCard.js";
import GameHeader from "../components/GameHeader.jsx";
import { isProfaneUsername } from "../lib/profanity.js";
import { useModalA11y } from "../useModalA11y.js";
import { useKeyboardAwareInput, visibleBottom, keyboardCover } from "../lib/useKeyboardAwareInput.js";
import { isNativeShell, leaguePoints } from "../lib/leagueResults.js";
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
// rest). How points work: lg.help.<n> and lg.help.<n>.d.
// How points work, a row a rule, each marked with the game it is about in that
// game's own colour, as Home draws it (18 Nov 2026: it was four paragraphs of
// grey text in a box). The last row is no game: a day you skip.
// One row a game, one mark a row (Alex, 18 Nov 2026, on Footle and Transfer
// Trail sharing a row with two marks side by side: "looks really bad").
// Mystery Player is in Today and is not scored, so it has a row that says so
// (1 Dec 2026), after the four that are. Nothing here scores anything.
const POINTS_HELP = [
  { n: 1, mark: "footle" },
  { n: 5, mark: "trail" },
  { n: 2, mark: "daily7" },
  { n: 3, mark: "top10" },
  { n: 6, mark: "mystery" },
  { n: 4, mark: null },
];
const MARK_ICON = { daily7: ClipboardList, trail: Route, top10: ListOrdered, mystery: UserRoundSearch };
function PointsMark({ mode }) {
  const Icon = MARK_ICON[mode];
  const rgb = MODE_RGB[mode];
  // Footle's mark is its solid green letter tile, as on Home.
  if (!Icon) return <span className="lg-mark is-f" aria-hidden="true">F</span>;
  return (
    <span className="lg-mark" aria-hidden="true" style={{ background: `rgba(${rgb},0.14)`, boxShadow: `inset 0 0 0 1px rgba(${rgb},0.34)`, color: MODE_ACCENT[mode], WebkitTextFillColor: MODE_ACCENT[mode] }}>
      <Icon size={15} strokeWidth={2.3} />
    </span>
  );
}
function PointsRules() {
  useT();
  return (
    <ul className="lg-help">
      {POINTS_HELP.map(({ n, mark }) => (
        <li key={n}>
          {mark ? <PointsMark mode={mark} /> : <span className="lg-mark is-none" aria-hidden="true"><Minus size={15} strokeWidth={2.3} /></span>}
          <span className="lg-help-text"><strong>{t(`lg.help.${n}`)}</strong><span>{t(`lg.help.${n}.d`)}</span></span>
        </li>
      ))}
    </ul>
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

function LabelChip({ label, joint }) {
  if (label === "crown") return <span className="lg-chip is-crown"><Crown size={12} strokeWidth={2.4} aria-hidden="true" />{joint ? t("lg.joint") : labelText("crown")}</span>;
  if (label === "bottled") return <span className="lg-chip"><TrendingDown size={12} strokeWidth={2.4} aria-hidden="true" />{labelText("bottled")}</span>;
  if (label === "ghost") return <span className="lg-chip"><Ghost size={12} strokeWidth={2.4} aria-hidden="true" />{labelText("ghost")}</span>;
  if (label === "spoon") return <span className="lg-chip">{labelText("spoon")}</span>;
  return null;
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
      if (v && !viewed.current) { viewed.current = true; track?.("league-table-view", { final: !!v.table.meta.is_final, members_bucket: membersBucket(v.table.rows.length) }); }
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
    return (
      <div className="lg-screen lg-pg">
        <GameHeader wrapName title={t("lg.matesLeague")} onBack={onBack} />
        <p className="lg-miss">{t("lg.missing")}</p>
        <div className="lg-pills"><button type="button" className={`lg-pl2${retrying ? " is-busy" : ""}`} onClick={retry} aria-busy={retrying || undefined}>{t(retrying ? "lg.retrying" : "lg.retry")}</button></div>
      </div>
    );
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
  const playable = nextUp.filter((n) => ["footle", "daily7", "trail", "top10"].includes(n.key === "daily" ? "daily7" : n.key));

  const invite = useCallback(async () => {
    if (!url) return;
    const via = await shareOrCopy({ text: inviteShareText(meta.name, url) });
    if (via) { track?.("league-invite-share", { via }); if (via === "copy") flash(t("lg.copied")); }
  }, [url, meta, track]);
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(url); flash(t("lg.copied")); track?.("league-invite-share", { via: "copy" }); } catch { flash(url); }
  };
  const shareFinal = async () => {
    if (busy || !meta) return;
    setBusy(true);
    const text = finalShareText(meta, rows);
    try {
      let files;
      try {
        const { generateShareCard } = await import("../lib/shareCardRender.js");
        const joint = rows.filter((r) => r.labels?.includes("crown")).length > 1;
        const blob = await generateShareCard("league", {
          // The card image is English by design (lib/shareCardRender.js).
          name: meta.name, weekLine: `${weekOfLabelEnglish(meta.week_start)} · Final table`,
          rows: rows.slice(0, 8).map((r) => ({ rank: rankText(r.rank, r.tied), name: r.name, points: r.points, me: r.is_me,
            tags: (r.labels || []).map((l) => (l === "crown" && joint ? "Joint winners" : LABEL_COPY[l])).filter(Boolean) })),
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

  const final = !!meta.is_final;
  const joint = rows.filter((r) => r.labels?.includes("crown")).length > 1;
  const maxDay = Math.max(0, ...rows.flatMap((r) => (r.per_day || []).filter((v) => typeof v === "number")));
  const days = leagueDays(meta.today);
  const cell = (r, i) => {
    const day = meta.week_start + i;
    const v = r.per_day?.[i];
    if (!final && day > days.last) return { cls: "is-future", t: "" };
    if (day < (r.joined_day ?? -Infinity)) return { cls: "is-before", t: "" };
    // A day still open, here or in the league's zone: nothing yet is not a miss.
    if (v == null && !final && day >= days.open) return { cls: "is-future", t: "" };
    if (v == null) return { cls: "is-miss", t: "·" };
    // 9 Nov 2026 (Alex: "not tidy and premium enough", then "still cluttery"):
    // each day is a thin bar shaded by its score against the best day on the
    // table, no number printed. The week reads as one streak; the number stays
    // for screen readers.
    return { cls: v >= 30 ? "is-big" : "", t: String(v), h: maxDay ? Math.max(0.12, Math.min(1, v / maxDay)) : 0 };
  };
  const last = data.last_week;
  // A LEAGUE OF ONE NEEDS A MATE BEFORE IT NEEDS A SCORE (18 Nov 2026). With
  // only the maker in it the solid button was "Play today's" and the way to
  // invite was a grey link; 12 of the first 14 leagues never got a second
  // member. Alone, the solid button is the invite, playing is the quiet one
  // under it, and the table shows the seats that are waiting.
  const alone = !final && rows.length === 1;
  // Alone there is no button to open the rules with, so they are simply there.
  const helpOpen = alone || help;
  const rulesShown = helpOpen && !confirmLeave;
  // The leave check and the rules, one each, drawn by whichever page is up.
  const leaveCheck = confirmLeave && (
    <div className="lg-confirm" role="group" aria-label={t("lg.leaveQ")}>
      <span>{t("lg.leaveBody", { name: meta.name })}</span>
      <span className="lg-confirm-links">
        <button type="button" className="lg-pill" onClick={() => setConfirmLeave(false)}>{t("lg.stay")}</button>
        <button type="button" className="lg-pill is-danger" onClick={leave} disabled={busy}>{t("lg.leaveYes")}</button>
      </span>
    </div>
  );
  const rulesBlock = rulesShown && (
    <section className="lg-rules">
      {alone && <h2 className="lg-rules-title">{t("lg.how")}</h2>}
      <PointsRules />
    </section>
  );

  // THE PITCH-CARD PAGE (2 Dec 2026, Alex: "Yes, build it"; drawn in
  // ball-iq-audit 2026-12-01/league/set-dec2) for a league with mates in it.
  // A league of one keeps the page below, whole, until its own new page is
  // approved (LEAGUE-BUILD-BRIEF.md 2.3): one boundary, on rows.length > 1
  // (leagueCard draws nothing for fewer, or without "you").
  const first = playable[0];
  const playKey = first ? (first.key === "daily" ? "daily7" : first.key) : null;
  const play = playKey ? (playKey === "trail" ? { key: playKey, max: trailMax } : { key: playKey }) : null;
  const card = leagueCard({ rows, meta, canSeeWeek: !!onThisWeek, play });
  if (card) {
    return (
      <LeaguePitchPage
        meta={meta} rows={rows} card={card} play={play} onPlay={() => first?.onTap?.()} days={days} last={last}
        onBack={onBack} invite={invite} shareFinal={shareFinal} busy={busy} onThisWeek={onThisWeek} weekLine={weekLine}
        note={note} isAnon={isAnon} onSave={onSave} leaveCheck={leaveCheck} rulesBlock={rulesBlock} rulesShown={rulesShown}
        help={help} setHelp={setHelp} confirmLeave={confirmLeave} setConfirmLeave={setConfirmLeave}
      />
    );
  }

  const solid = final
    ? <button type="button" className="lg-solid" onClick={shareFinal} disabled={busy}><Share size={18} strokeWidth={2.4} aria-hidden="true" /> {t("lg.shareFinal")}</button>
    : alone
      ? <button type="button" className="lg-solid" onClick={invite}><Users size={18} strokeWidth={2.4} aria-hidden="true" /> {t("lg.soloInvite")}</button>
    : playable.length
      ? <button type="button" className="lg-solid" onClick={() => playable[0].onTap?.()}>{t("lg.playToday")}</button>
      : <button type="button" className="lg-solid" onClick={invite}><Users size={18} strokeWidth={2.4} aria-hidden="true" /> {t("lg.invite")}</button>;

  return (
    <div className="lg-screen">
      <div className="lg-top">
        <button type="button" className="lg-back" onClick={onBack} aria-label={t("game.back")}><ChevronLeft size={22} strokeWidth={2.4} /></button>
      </div>
      <header className="lg-head">
        <h1 className="lg-title">{meta.name}</h1>
        <p ref={weekLine} className="lg-sub lg-week" tabIndex={-1}>{whistleLine(meta)}</p>
      </header>

      <div className="lg-table" role="table" aria-label={t(final ? "lg.ariaFinal" : "lg.ariaWeek", { name: meta.name })}>
        {rows.map((r, idx) => (
          <div key={idx} className={`lg-row${r.is_me ? " is-me" : ""}`} role="row">
            <span className={`lg-rank${alone ? "" : r.rank === 1 ? " is-first" : r.rank === 2 ? " is-second" : r.rank === 3 ? " is-third" : ""}`} role="cell">{rankText(r.rank, r.tied)}</span>
            <div className="lg-mid" role="cell">
              <div className="lg-name-line">
                <div className="lg-name">{r.name}{r.is_me ? <span className="lg-you">{t("lg.you")}</span> : null}</div>
                {final && r.labels?.length > 0 && (
                  <div className="lg-chips">{r.labels.map((l) => <LabelChip key={l} label={l} joint={joint} />)}</div>
                )}
              </div>
              <div className="lg-cells" aria-label={t("lg.cellsAria")}>
                {DAY_LETTERS.map((_, i) => { const c = cell(r, i); return <span key={i} className={`lg-cell ${c.cls}${!final && meta.week_start + i === days.mine ? " is-today" : ""}`} style={c.h ? { "--h": c.h.toFixed(2) } : undefined}>{c.t && c.t !== "·" ? <span className="lg-sr">{c.t}</span> : null}</span>; })}
              </div>
            </div>
            <span className={`lg-total${r.rank === 1 && r.points > 0 ? " is-first" : ""}`} role="cell">{r.points}</span>
          </div>
        ))}
        {/* The seats say what they are and take the tap (they were two dashed
            bars that read as something still loading). */}
        {alone && [2, 3].map((n) => (
          <button key={n} type="button" className="lg-row is-seat" onClick={invite} aria-label={`${t("lg.seat")}. ${t("lg.soloInvite")}`}>
            <span className="lg-seat-plus" aria-hidden="true"><Plus size={15} strokeWidth={2.6} /></span>
            <span className="lg-mid"><span className="lg-seat-name">{t("lg.seat")}</span></span>
            <span aria-hidden="true" />
          </button>
        ))}
        {rows.length === 1 && !alone && <p className="lg-alone">{t("lg.alone")}</p>}
      </div>

      <div className="lg-actions">
        {solid}
        {onThisWeek && <button type="button" className="lg-ghost" onClick={onThisWeek}>{t("lg.thisWeek")}</button>}
        {alone && playable.length > 0 && <button type="button" className="lg-ghost" onClick={() => playable[0].onTap?.()}>{t("lg.playToday")}</button>}
        {/* Two quiet buttons a thumb can hit (they were three grey words in a
            row, 32 px tall, with Leave beside the two you actually want). */}
        {/* Alone, the green button is already the invite and the rules are
            laid out below: no second row of buttons. */}
        {!alone && (
          <div className="lg-tools">
            <button type="button" className="lg-tool" onClick={copyLink}><Copy size={15} strokeWidth={2.3} aria-hidden="true" />{t("lg.copyLink")}</button>
            <button type="button" className="lg-tool" onClick={() => { setHelp(confirmLeave ? true : !help); setConfirmLeave(false); }} aria-expanded={rulesShown}>{t("lg.how")}<ChevronDown size={15} strokeWidth={2.3} aria-hidden="true" className={rulesShown ? "is-up" : ""} /></button>
          </div>
        )}
        {note && <p className="lg-note" role="status">{note}</p>}
        {leaveCheck}
        {rulesBlock}
        {/* Last and plain: the one thing here nobody should hit by accident. */}
        {!confirmLeave && <button type="button" className="lg-link lg-leave" onClick={() => setConfirmLeave(true)}>{t("lg.leave")}</button>}
      </div>

      <footer className="lg-foot">
        {/* On last week's own final, "Last week" would be the week before it. */}
        {last && last.winners?.length > 0 && !onThisWeek && (
          <p className="lg-sub"><Trophy size={13} strokeWidth={2.4} aria-hidden="true" /> {t(last.winners.length > 1 ? "lg.lastShared" : "lg.lastWon", { names: last.winners.join(t("lg.andJoin")), n: last.points })}</p>
        )}
        {isAnon && onSave && (
          <div className="lg-save">
            <span className="lg-sub">{t("lg.phoneOnly")}</span>
            <button type="button" className="lg-pill" onClick={onSave}>{t("lg.save")}</button>
          </div>
        )}
        {isMobileWeb() && <p className="lg-sub lg-quiet">{t("lg.appSoon")}</p>}
      </footer>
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

// A rival's name in the headline: each word may shorten on its own ("…") so a
// very long name never pushes the sentence off the card. The words stay whole
// in the page, so a screen reader says the name in full.
const headParts = (parts) => parts.map((p, i) => (typeof p === "string" ? p : (
  <span key={i}>{p.name.split(" ").map((w, j) => <React.Fragment key={j}>{j > 0 ? " " : null}<span className="lg-nw">{w}</span></React.Fragment>)}</span>
)));

const lines = (el) => {
  const r = document.createRange();
  r.selectNodeContents(el);
  return new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
};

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
  }
  // The line under the name: the long form only if it fits on one line.
  const hl = root.querySelector(".lg-hl");
  if (hl && hl.querySelector(".lg-hl-s")) {
    delete hl.dataset.short;
    if (lines(hl.querySelector(".lg-hl-l")) > 1) hl.dataset.short = "";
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

function LeaguePitchPage({ meta, rows, card, play, onPlay, days, last, onBack, invite, shareFinal, busy, onThisWeek, weekLine, note, isAnon, onSave, leaveCheck, rulesBlock, rulesShown, help, setHelp, confirmLeave, setConfirmLeave }) {
  useT();
  const root = useRef(null);
  usePitchFit(root);

  const final = !!meta.is_final;
  const n = rows.length;
  const anyPts = rows.some((r) => r.points > 0);
  const line = headerLine(meta);
  // Today's column: the league's day as this phone also counts it. When the
  // two differ (a phone a zone away, near midnight), a 0 could stand beside a
  // game just played, so the whole column goes; nobody's playing is ever shown.
  const tdi = Number.isInteger(meta.today) ? meta.today - meta.week_start : -1;
  const showToday = !final && tdi >= 0 && tdi <= 6 && days.mine === meta.today;
  const noGames = card.action === "invite";
  // On a final seen before its week is over (early on Sunday), the next one has not started.
  const early = final && !onThisWeek && Number.isInteger(meta.today) && meta.today <= meta.week_start + 6;
  const spoon = final ? rows.filter((r) => r.labels?.includes("spoon")).map((r) => r.name) : [];
  const listNames = (a) => (a.length <= 1 ? a.join("") : t("lg.and", { a: a.slice(0, -1).join(", "), b: a[a.length - 1] }));

  const button = (icon, label, onClick, extra = {}) => (
    <button type="button" className="lg-go" onClick={onClick} {...extra}><span className="lg-bl">{icon}{label}</span></button>
  );
  const action = card.action === "play" ? button(null, playText(play), onPlay, { "aria-label": playLabel(play) })
    : card.action === "share" ? button(<Share size={18} strokeWidth={2.4} aria-hidden="true" />, t("lg.shareFinal"), shareFinal, { disabled: busy })
    : card.action === "week" ? button(null, t("lg.thisWeek"), onThisWeek)
    : card.action === "invite" ? <div className="lg-pills"><button type="button" className="lg-qt" onClick={invite}><span className="lg-bl"><UserPlus size={16} strokeWidth={2.4} aria-hidden="true" />{t("lg.invite")}</span></button></div>
    : null;

  return (
    <div className="lg-screen lg-pg" ref={root}>
      <GameHeader
        wrapName
        title={<h1 className="lg-h1">{meta.name}</h1>}
        onBack={onBack}
        // No games left, the card carries the invite: the tile goes, its place stays, so nothing jumps.
        slot={noGames ? <span className="lg-keep" aria-hidden="true" /> : <button type="button" className="gh-tile" onClick={invite} aria-label={t("lg.invite")}><UserPlus size={20} strokeWidth={2.2} aria-hidden="true" /></button>}
      >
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

      <div className={`lg-tb${showToday ? "" : " no-today"}`} role="table" aria-label={t(final ? "lg.ariaFinal" : "lg.ariaWeek", { name: meta.name })}>
        <div className="lg-lab" role="row">
          <span role="columnheader" />
          <span role="columnheader" />
          {showToday && <span role="columnheader">{t("lg.today")}</span>}
          <span role="columnheader">{t(final ? "lg.finalPts" : "lg.points")}</span>
        </div>
        {rows.map((r, idx) => {
          const v = showToday ? r.per_day?.[tdi] || 0 : 0;
          return (
            <div key={idx} className={`lg-r${r.is_me ? " is-me" : ""}`} role="row">
              <span className="lg-pl" role="cell">{anyPts ? rankText(r.rank, r.tied) : "–"}</span>
              <span className="lg-nm" role="cell">{r.name}{r.is_me ? <> <span className="lg-yo">{t("lg.youName")}</span></> : null}</span>
              {showToday && <span className={`lg-td${v > 0 ? "" : " is-z"}`} role="cell">{v > 0 ? `+${v}` : "0"}</span>}
              <span className={`lg-pt${r.rank === 1 && anyPts && n > 1 ? " is-first" : ""}`} role="cell">{r.points}</span>
            </div>
          );
        })}
      </div>

      {(() => {
        const caps = [];
        if (!final && last && last.winners?.length > 0 && !onThisWeek) caps.push(t(last.winners.length > 1 ? "lg.lastShared" : "lg.lastWon", { names: last.winners.join(t("lg.andJoin")), n: last.points }));
        if (spoon.length) caps.push(t("lg.spoon", { names: listNames(spoon) }));
        if (early) caps.push(t("lg.newWeek"));
        return caps.length ? <div className="lg-caps">{caps.map((c, i) => <p key={i} className="lg-cap">{c}</p>)}</div> : null;
      })()}

      <div className="lg-ft">
        <div className="lg-pills">
          {final && card.won && onThisWeek && <button type="button" className="lg-pl2" onClick={onThisWeek}>{t("lg.thisWeek")}</button>}
          {/* A final where nobody scored has nothing worth sharing (review, 2 Dec 2026). */}
          {final && !card.won && rows.some((r) => r.points > 0) && <button type="button" className="lg-pl2" onClick={shareFinal} disabled={busy}><Share size={16} strokeWidth={2.4} aria-hidden="true" />{t("lg.shareFinal")}</button>}
          <button type="button" className="lg-pl2" onClick={() => { setHelp(confirmLeave ? true : !help); setConfirmLeave(false); }} aria-expanded={rulesShown}>{t("lg.how")}</button>
        </div>
        {note && <p className="lg-note" role="status">{note}</p>}
        {leaveCheck}
        {rulesBlock}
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
    </div>
  );
}

// ── SHEET FRAME ──────────────────────────────────────────────────────────────
function Sheet({ label, onClose, full = false, calm = false, children }) {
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
  const swipe = !full && !scrolls;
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
    <div className={`lg-scrim${full ? " is-full" : ""}`} onClick={onClose} style={kbInset ? { paddingBottom: kbInset } : undefined}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className={`lg-sheet${scrolls ? " can-scroll" : ""}`} onClick={(e) => e.stopPropagation()} style={kbInset && !full ? { maxHeight: `calc(92vh - ${kbInset}px)` } : undefined}>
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
export function LeagueJoinSheet({ token, displayName = "", isGuest = false, ensureSession, onClose, onJoined, track }) {
  useT();
  const invite = useMemo(() => parseLeagueInviteToken(token), [token]);
  const ui = useLeagueUi();
  const [name, setName] = useState(() => String((ui?.kind === "join" && ui.name) || displayName || "").slice(0, 22));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(() => !!(ui?.kind === "join" && ui.joining));
  useEffect(() => { if (ui?.kind === "join" && !ui.joining) setBusy(false); }, [ui]);
  useEffect(() => { if (!busy) return undefined; const timer = setTimeout(() => setBusy(false), 15000); return () => clearTimeout(timer); }, [busy]);
  const seen = useRef(false);
  useEffect(() => { if (!seen.current) { seen.current = true; track?.("league-join-view", { guest: !!isGuest }); } }, [track, isGuest]);

  const join = async () => {
    if (busy || !invite) return;
    const n = nameOk(name, 22);
    if (!n) { setErr(errorText("bad_display_name")); return; }
    setBusy(true); setErr("");
    saveLeagueUi({ kind: "join", token, name: n, joining: true });
    if (!(await ensureSession?.())) { setBusy(false); saveLeagueUi({ kind: "join", token, name: n }); track?.("league-join-fail", { reason: "session" }); return; }
    const r = await joinLeague({ code: invite.code, displayName: n });
    setBusy(false);
    if (r?.error) { saveLeagueUi({ kind: "join", token, name: n }); setErr(errorText(r.error)); track?.("league-join-fail", { reason: r.error }); return; }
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
  return (
    <Sheet label={t("lg.joinAria", { name: invite.name || t("lg.theLeague") })} onClose={dismiss} full>
      <span className="lg-well" aria-hidden="true"><Trophy size={24} strokeWidth={2.2} /></span>
      <p className="lg-sub lg-c">{t("lg.invited", { name: invite.inviter || t("su.aMate") })}</p>
      <h2 className="lg-join-name">{invite.name || t("lg.aLeague")}</h2>
      <ul className="lg-facts">
        <li>{t("lg.f1")}</li>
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
