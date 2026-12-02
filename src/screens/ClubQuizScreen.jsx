// Club quiz picker — extracted from App.jsx on 2026-09-06 (review E16, brick 10).
// The club maps stay in App (they are the bank wiring) and come along the seam.
//
// Drawn with the Quiz screen's phone-list kit since 2 Dec 2026 (quiz.css,
// .qz-screen.is-list): it is one tap from that screen's "All N clubs" row and
// was still the older look (an outlined back button, a club-colour gradient on
// every row with a glowing badge, text arrows). A club's colour is now only its
// round badge, as on the Quiz screen (DESIGN.md: it never colours a button).
import { findClubs } from "../lib/clubSearch.js";
import { prefetchQuestions } from "../questions-loader.js";
import { useModalA11y } from "../useModalA11y.js";
import React, { useRef } from "react";
import BackArrow from "../components/BackArrow.jsx";
import { ChevronDown, ChevronRight, ChevronUp, Search, X } from "lucide-react";
import { haptic } from "../lib/feedback.js";
import { abbrDisc, abbrInk, swatchEdge } from "../lib/colourMath.js";
import { CLUB_ABBR, CLUB_LEAGUES, CLUB_LEAGUE_SECTIONS, CLUB_ORDER, CLUB_PACKS, discLetters } from "../data/clubPacks.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { useT } from "../i18n/index.js";
import "./quiz.css";

// The club's round badge, painted as the Quiz screen paints it (lib/colourMath.js).
const discStyle = (c) => ({ background: abbrDisc(c), color: abbrInk(c), boxShadow: swatchEdge(c) || undefined });
// Too wide for the badge at its usual size (quiz.css, is-tight).
const tightDisc = (letters) => letters.length > 3 || /[WM]/.test(letters);

// The words are t() since i18n step 7 (the cq.* keys). A section's heading is
// cq.sec.<key> (CLUB_LEAGUE_SECTIONS: countries); club names stay as they are.
export function ClubQuizScreen({ onStart, onBack }) {
  const t = useT();
  const [showProModal, setShowProModal] = React.useState(false);
  // Each league collapses to a short preview. The Premier League alone filled
  // more than a screen, so La Liga sat below the fold with nothing to suggest it
  // existed — someone looking for Barcelona had no reason to believe scrolling
  // would help (Alex, 2026-07-29). Previewing two per league puts EVERY league
  // in view at once, and it gets better rather than worse as club waves land.
  const CLUB_PREVIEW = 2;
  const [openLeagues, setOpenLeagues] = React.useState(() => new Set());
  // Playtester, via Alex: "this NEEDS to have drop down menus, or boxes to search
  // for a club so you don't have to scroll". 71 packs across 12 league sections,
  // each collapsed to 2 — finding one club meant scrolling AND expanding. A query
  // bypasses the grouping entirely and shows a flat ranked list.
  const [clubQuery, setClubQuery] = React.useState("");
  const inputRef = useRef(null);
  const toggleLeague = React.useCallback((key) => {
    setOpenLeagues((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }, []);
  // ⚠️ THE PER-CLUB COUNT IS GONE — do not put it back (Alex, 2026-08-06).
  // Each row read "Liverpool · 42 questions": the "N questions in this pack"
  // badge the no-counts rule names as the disguise it keeps returning in. It
  // also made the thinnest packs advertise their thinness — Hajduk Split's row
  // said 15. Same call as the web length picker's "42 Full set" the same day.
  // The crest, the name and the league grouping carry the row without it.
  //
  // Removing it also deleted the only reason this screen read the question
  // index, so it now does strictly less work on open. The prefetch stays and is
  // unrelated: landing here IS play intent, so warming the bank lets the parse
  // overlap navigation instead of colliding with the next tap.
  React.useEffect(() => {
    prefetchQuestions();
  }, []);
  // Sprint #68 JJ4: ESC + focus-trap on the upsell modal.
  const proModalRef = useRef(null);
  useModalA11y({ isOpen: showProModal, onClose: () => setShowProModal(false), ref: proModalRef });
  // One club: its badge, its name (a long one wraps: .qz-chip, quiz.css), the way in.
  const clubRow = (key, pack) => (
    <button key={key} type="button" className="qz-row qz-chip" onClick={() => { haptic("select"); onStart(key); }}>
      <span className={`qz-disc${tightDisc(discLetters(key)) ? " is-tight" : ""}`} style={discStyle(pack.color)} aria-hidden="true">{discLetters(key)}</span>
      <span className="qz-name">{pack.name}</span>
      <ChevronRight className="qz-go" size={18} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
  const q = clubQuery.trim().toLowerCase();
  // The Quiz picker's own rule (lib/clubSearch.js): the name, the short
  // code or a nickname, so "BVB", "spurs" and "manchester" all land.
  const matches = findClubs(CLUB_PACKS, CLUB_ABBR, clubQuery, Infinity).map((key) => ({ key, pack: CLUB_PACKS[key] }));
  return (
    <div className="screen qz-screen is-list cq-screen">
      <header className="qz-top">
        <button className="back-btn" onClick={onBack} aria-label={t("game.goBack")}><BackArrow /></button>
        <div className="qz-id">
          <h1 className="qz-title">{t("cq.title")}</h1>
        </div>
      </header>
      {/* A sentence, not the Quiz screen's one-line hint: under the title row. */}
      <p className="cq-intro">{t("cq.sub")}</p>
      {/* The search is a row of its own card, the Quiz screen's; its matches
          follow in the same card. */}
      <div className="gp-list qz-card cq-find">
        <div className="qz-row qz-find">
          <span className="qz-lead is-quiet" aria-hidden="true"><Search size={20} strokeWidth={2.2} /></span>
          <input
            ref={inputRef}
            type="search"
            className="qz-in"
            value={clubQuery}
            onChange={(e) => setClubQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") setClubQuery(""); }}
            placeholder={t("cq.searchPh", { n: Object.keys(CLUB_PACKS).length })}
            aria-label={t("tp.searchClubs")}
            // ⚠️ 16px is a HARD FLOOR (.qz-in): below it iOS auto-zooms on focus
            // and WKWebView never restores the scale (fixed three times, 2026-07-30).
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
          />
          {clubQuery && (
            <button type="button" className="qz-clear" aria-label={t("tp.clear")} onClick={() => { setClubQuery(""); inputRef.current?.focus(); }}><X size={18} strokeWidth={2.2} aria-hidden="true" /></button>
          )}
        </div>
        {q && matches.length === 0 && <p className="qz-row qz-none" role="status">{t("cq.none", { q: clubQuery })}</p>}
        {q && matches.map(({ key, pack }) => clubRow(key, pack))}
      </div>
      {/* League sections hide entirely while searching — two competing lists on
          one screen is worse than either alone. */}
      {!q && CLUB_LEAGUE_SECTIONS.map((section) => {
        // ⚠️ Sorted by CLUB_ORDER, not by CLUB_PACKS insertion order. Only the
        // first two show before "Show all", so insertion order meant the most
        // RECENTLY ADDED clubs fronted every section — which is how ten new
        // English clubs ended up above Arsenal and Liverpool.
        const clubs = Object.entries(CLUB_PACKS)
          .filter(([key]) => (CLUB_LEAGUES[key] || "other") === section.key)
          .sort(([a], [b]) => (CLUB_ORDER[a] ?? 1e6) - (CLUB_ORDER[b] ?? 1e6));
        if (!clubs.length) return null;
        const isOpen = openLeagues.has(section.key);
        const shown = isOpen ? clubs : clubs.slice(0, CLUB_PREVIEW);
        const hidden = clubs.length - shown.length;
        return (
          <section key={section.key} aria-labelledby={`cq-h-${section.key}`}>
            <h2 className="home-section-title cq-sec" id={`cq-h-${section.key}`}>
              <span>{t(`cq.sec.${section.key}`)}</span>
              <span className="cq-count">{clubs.length}</span>
            </h2>
            <div className="gp-list qz-card">
              {shown.map(([key, pack]) => clubRow(key, pack))}
              {/* Show all / Show fewer: the card's last row, 50 tall. */}
              {(hidden > 0 || isOpen) && (
                <button type="button" className="qz-row cq-more" aria-expanded={isOpen}
                  onClick={() => { haptic("select"); toggleLeague(section.key); }}>
                  <span className="qz-name">{isOpen ? t("cq.fewer") : t("cq.all", { n: clubs.length })}</span>
                  {isOpen
                    ? <ChevronUp className="qz-go" size={18} strokeWidth={2.2} aria-hidden="true" />
                    : <ChevronDown className="qz-go" size={18} strokeWidth={2.2} aria-hidden="true" />}
                </button>
              )}
            </div>
          </section>
        );
      })}
      {/* The card that used to sit here promised "Galatasaray, Benfica, Napoli,
          Fenerbahçe and more are on the way" — all four have been in the list
          directly above it since Wave A. It was telling users that clubs they
          could already play were missing. Replaced with something true. Now a
          plain card of the kit (it was an amber gradient off the tokens). */}
      <div className="gp-list qz-card cq-missing">
        <p className="cq-missing-h">{t("cq.missing")}</p>
        <p className="cq-missing-p">{t("cq.missingSub")}</p>
      </div>
      {showProModal && (
        <div style={{position:"fixed",top:0,right:0,bottom:0,left:0,inset:0,background:"rgba(0,0,0,0.75)",zIndex:999,display:"flex",alignItems:"flex-end"}} onClick={() => setShowProModal(false)}>
          <div ref={proModalRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("cq.soonAria")} style={{width:"100%",maxHeight:"85vh",overflowY:"auto",WebkitOverflowScrolling:"touch",background:"var(--bg)",borderRadius:"20px 20px 0 0",padding:"28px 24px calc(48px + env(safe-area-inset-bottom, 34px))"}} onClick={e => e.stopPropagation()}>
            <div style={{fontSize:36,textAlign:"center",marginBottom:12}}>🏟️</div>
            <div style={{fontSize:22,fontWeight:900,textAlign:"center",marginBottom:8}}>{t("cq.soon")}</div>
            <div style={{fontSize:14,color:"var(--t2)",textAlign:"center",lineHeight:1.7,marginBottom:24}}>{t("cq.soonSub")}</div>
            <button className="btn btn-p" onClick={() => setShowProModal(false)}>{t("cq.gotIt")}</button>
          </div>
        </div>
      )}
    </div>
  );
}


// League-quiz picker — mirrors ClubQuizScreen's colour-coded rows, grouped
// Leagues / Tournaments. Each row carries the rating hook, never a pool count.
