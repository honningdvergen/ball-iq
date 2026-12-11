// The Quiz screen: one door for every ten-question topic (16 Oct 2026).
//
// Home used to carry five separate entries for "a quiz on a topic": the League
// Quiz row plus the Classic, Legends, Chaos and Stadiums tiles. Alex approved
// folding them into one Quiz row that opens this screen (mock-up and mapping in
// ball-iq-audit/2026-10-16/simplify/merge-proposal.md). Nothing about the
// quizzes themselves changed: every chip hands off to the SAME launcher the old
// entry called, so pools, scoring, XP, results, History rows and analytics are
// whatever they were.
//
//   Everything        -> startMode("classic")   (was the Classic tile)
//   Clubs             -> launchClubQuiz(club)   (was Home's club finder)
//   All N clubs       -> the all-clubs screen   (startMode("clubquiz"))
//   Leagues / Tournaments / Themes
//                     -> launchLeagueQuiz(cat)  (was the League Quiz picker)
//   Legends · pre-2000, last in Themes
//                     -> startMode("legends")   (was the Legends tile)
//   Stadiums row      -> the Stadiums screen    (was the Stadiums tile)
//
// ONE PICKER FOR EVERY QUIZ (30 Nov 2026). Alex: "we do not really have a
// general quiz picker so that will be it, quiz one. Pick your quiz, your club,
// your league whatever you know?", "i enjoy that you can search for your club
// inside the picker"; of the drawing (ball-iq-audit/2026-11-29/home-club/
// home-club-5.png, the right phone): "Yes, build it". The clubs came in from
// Home, whose finder went; Everything is a row as tall as the rest, with no
// "Mix" over it; Legends closes the Themes; and Chaos is not offered here ("i
// am not sure chaos and legends are good enough to be there as picking
// options"). The Chaos MODE is untouched: ?game=chaos, its share text and its
// scores are as they were.
//
// ⚠️ LEGENDS IS LISTED ONCE. It used to be two doors into one pool: the Legends
// tile (mode "legends") and the Legends row under Themes in the League Quiz
// picker (cat "Legends"). The row here starts the mode; the category's own row
// is dropped here only. LEAGUE_QUIZ_SECTIONS still carries it, because the
// /quiz/legends/ page's ?quiz=legends link and the card colours read it there.
//
// THE PHONE LIST (26 Nov 2026). Alex on the wrapping pills, then on a grid of
// coloured tiles drawn for him: "a 5 or 6", then "a bit overstimulating" and
// "primera liga gets its own full line but the others do not?"; flags were his
// idea. Of the third drawing (ball-iq-audit/2026-11-24/finish/quiz-picker-3.png,
// the right phone, "Calmer, with flags"): "Yes, build it". Under 1024 wide every
// topic is the same row in a plain card, one card per group: a lead mark, the
// name, and a green tick on the chosen one. Leagues lead with their country's
// flag, a static picture from public/flags/ (never a league's logo: those are
// the leagues' trademarks, and the app has no licence); the rest with a grey
// lucide icon. Colour comes only from the flags and the chosen row.
// The wide window (1024 and up: the website's rail and the installed app's
// sidebar) keeps its pills: it was not part of either drawing. Since 30 Nov
// 2026 it offers the same groups in the same order, because Home's finder left
// at every width and this screen is the clubs' way in there too.
// The rows keep the class qz-chip and the button qz-start, which the e2e specs
// tap by. Whatever starts a quiz is the same in both.
//
// Lazy on purpose: this file and quiz.css are off Home's eager budget
// (scripts/audit-home-budget.mjs); Home only carries the row that opens it.
import React from "react";
import { abbrDisc, abbrInk, swatchEdge } from '../lib/colourMath.js';
import { ArrowLeft, ArrowRight, Check, ChevronRight, LandPlot, ScrollText, Search, Shield, Timer, X } from "lucide-react";
import { CLUB_ABBR, CLUB_PACKS, discLetters } from "../data/clubPacks.js";
import { findClubs, pickerClubs } from "../lib/clubSearch.js";
import { useKeyboardAwareInput } from "../lib/useKeyboardAwareInput.js";
import { QUIZ_LEAGUE_FLAGS, QUIZ_TOPIC_ICONS } from "../lib/quizTopicMarks.js";
import { prefetchQuestions } from "../questions-loader.js";
import { faceAbbrForCat } from "../lib/ballIqCard.js";
import { LEAGUE_QUIZ_SECTIONS } from "../App.jsx";
import { haptic } from "../lib/feedback.js";
import { useT } from "../i18n/index.js";
import en from "../i18n/en.js";
import "./quiz.css";

// Reduce Motion: a scroll this file asks to glide jumps instead (motion audit, 11 Dec 2026).
const isCalm = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};

// The two topics that are modes, not categories: each is still started by its
// own mode so nothing downstream can tell the difference. Names and summaries
// are qz.<key> / qz.<key>Sum in src/i18n/en.js; `short` is the key of the name
// the footer uses when the pill's own is too long.
export const QUIZ_MODES = [
  { key: "classic", Icon: Timer },
  { key: "legends", short: "cat.Legends", Icon: ScrollText },
];
const [EVERYTHING, LEGENDS] = QUIZ_MODES;
const MODE_KEYS = new Set(QUIZ_MODES.map((m) => m.key));
// Legends is a mode here (above), last in Themes, so the category's row goes.
export const QUIZ_CAT_SECTIONS = LEAGUE_QUIZ_SECTIONS
  .map((s) => ({ label: s.label, items: s.items.filter((it) => it.cat !== "Legends") }))
  .filter((s) => s.items.length > 0);
const CAT_KEYS = new Set(QUIZ_CAT_SECTIONS.flatMap((s) => s.items.map((it) => it.cat)));
// The group the category's row was in (Themes): the Legends row closes it.
const LEGENDS_GROUP = LEAGUE_QUIZ_SECTIONS.find((s) => s.items.some((it) => it.cat === "Legends"))?.label;
const CLUB_KEYS = new Set(Object.keys(CLUB_PACKS));

// A club is the topic "club:<key>", the form scores.game_mode already uses.
const clubTopic = (key) => `club:${key}`;
const clubOf = (topic) => {
  const key = String(topic || "").startsWith("club:") ? topic.slice(5) : "";
  return CLUB_KEYS.has(key) ? key : null;
};

// Any id the app hands us lands on a real row. "Legends" (the cat, from a
// league-quiz Legends round) is the same pool as the Legends row. "chaos", a
// row here until 30 Nov 2026, is Everything, as any unknown id is.
export function normaliseQuizTopic(t) {
  if (MODE_KEYS.has(t) || CAT_KEYS.has(t) || clubOf(t)) return t;
  if (t === "Legends") return "legends";
  return "classic";
}

// A club's round disc, painted as Home's chips painted theirs: the club's own
// colour, moved only as far as its letters need (lib/colourMath.js).
const discStyle = (c) => ({ background: abbrDisc(c), color: abbrInk(c), boxShadow: swatchEdge(c) || undefined });
// Too wide for the phone list's smaller disc at its usual size (quiz.css).
const tightDisc = (letters) => letters.length > 3 || /[WM]/.test(letters);

// A chip's name: Spanish renames a few categories (cat.* in en.js); the
// competitions keep LEAGUE_QUIZ_SECTIONS' name, the same in both languages.
const chipName = (t, it) => (en[`cat.${it.cat}`] ? t(`cat.${it.cat}`) : it.name);

// A league's lead mark on the phone list: its country's flag; every other topic
// one plain grey line icon. Both tables live in lib/quizTopicMarks.js since 26
// Nov 2026, so the question card wears the same marks; re-exported here, where
// quiz-topic.test.js holds the flags in step with src/data/nationFlags.json.
export { QUIZ_LEAGUE_FLAGS, QUIZ_TOPIC_ICONS };

// 1024 is where app.css hands the app its wide layout (the rail, the sidebar).
const WIDE = "(min-width: 1024px)";
function useWide() {
  const [wide, setWide] = React.useState(() => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(WIDE).matches);
  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return wide;
}

export function QuizScreen({ initialTopic, onStartMode, onStartCat, onStartClub, onAllClubs, onStadiums, onBack, catStats, cardLeague }) {
  const t = useT();
  const [topic, setTopic] = React.useState(() => normaliseQuizTopic(initialTopic));
  const clubKey = clubOf(topic);
  // What is typed in the club search.
  const [q, setQ] = React.useState("");
  // The club that leads the three rows: the one this screen opened on, or the
  // last one picked from the search, so a chosen club still has a row to wear
  // the tick when the field is cleared. A tap on one of the three moves
  // nothing. It lasts as long as the screen is open (lib/clubSearch.js says why
  // there is no longer memory than that).
  const [lead, setLead] = React.useState(clubKey);
  // The keyboard's height on every platform, and "a drag puts it away".
  const { inputRef, kbInset } = useKeyboardAwareInput();
  React.useEffect(() => {
    // Landing here is play intent: warm the bank so the parse overlaps the
    // choice instead of colliding with the Start tap (as the old picker did).
    prefetchQuestions();
  }, []);
  const pick = (key) => { if (key !== topic) haptic("select"); setTopic(key); };
  const query = q.trim();
  const clubs = query ? findClubs(CLUB_PACKS, CLUB_ABBR, query) : pickerClubs(CLUB_PACKS, lead ? [lead] : []);
  const pickClub = (key) => {
    pick(clubTopic(key));
    if (!query) return;
    // Found by name: the keyboard goes, and "Start quiz" is in reach again.
    setLead(key);
    inputRef.current?.blur();
  };
  const mode = QUIZ_MODES.find((m) => m.key === topic);
  const catItem = QUIZ_CAT_SECTIONS.flatMap((s) => s.items).find((it) => it.cat === topic);
  // The per-row "Builds your EPL rating" line of the old picker, kept for the
  // chip that is picked. Per player: slot 0 of the card is THEIR league.
  const catSum = catItem ? (() => {
    const ab = faceAbbrForCat(catItem.cat, catStats, cardLeague);
    return ab ? t("qz.catSum", { ab }) : t("qz.catSumAll");
  })() : "";
  const label = mode ? t(mode.short || `qz.${mode.key}`) : clubKey ? CLUB_PACKS[clubKey].name : catItem ? chipName(t, catItem) : "";
  const start = () => {
    if (mode) onStartMode(mode.key, topic);
    else if (clubKey) onStartClub(clubKey, topic);
    else if (catItem) onStartCat(catItem.cat, topic);
  };
  const wide = useWide();
  const line = mode ? t(`qz.${mode.key}Sum`) : clubKey ? t("qz.clubSum") : catSum;
  // On the phone a summary too long for one line (the longer ones at 320) breaks
  // only between its parts, after a dot: never "10" from "questions", and no
  // line starts with "·".
  const parts = line.split(" · ");
  const phoneSum = parts.map((p, i) => (
    <React.Fragment key={i}>{" "}<span className="qz-seg">{p}{i < parts.length - 1 ? "\u00a0·" : ""}</span></React.Fragment>
  ));
  const tick = (on) => on && <Check className="qz-tick" size={18} strokeWidth={2.6} aria-hidden="true" />;
  // The club search: one field, its look given by each layout's class.
  const field = (className) => (
    <input
      ref={inputRef}
      type="search"
      className={className}
      value={q}
      onChange={(e) => setQ(e.target.value)}
      onFocus={(e) => {
        // On a phone the keyboard takes the lower half: bring the field to the
        // top, so the matches under it are above the keyboard.
        const el = e.currentTarget;
        if (!wide) setTimeout(() => { try { el.scrollIntoView({ block: "start", behavior: isCalm() ? "auto" : "smooth" }); } catch { /* old WebView */ } }, 280);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") { if (query && clubs[0]) pickClub(clubs[0]); else e.currentTarget.blur(); }
        if (e.key === "Escape") setQ("");
      }}
      placeholder={t("home.finder.label")}
      aria-label={t("home.finder.label")}
      autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="search"
    />
  );
  const clear = q && (
    <button type="button" className="qz-clear" aria-label={t("tp.clear")} onClick={() => { setQ(""); inputRef.current?.focus(); }}><X size={18} strokeWidth={2.2} aria-hidden="true" /></button>
  );
  const foot = (
    <>
      {/* Room for the fixed footer, so the last card can scroll clear of it. */}
      <div className="qz-pad" aria-hidden="true" />
      <div className="qz-foot">
        <div className="qz-foot-in">
          {wide
            ? <p className="qz-sum" aria-live="polite"><strong>{label}</strong> · {line}</p>
            : <p className="qz-sum" aria-live="polite"><span className="qz-seg"><strong>{label}</strong>{"\u00a0·"}</span>{phoneSum}</p>}
          <button type="button" className="next-btn-primary qz-start" onClick={start}>{t("qz.start")}</button>
        </div>
      </div>
    </>
  );
  if (!wide) return (
    <div className={`screen qz-screen is-list${kbInset > 0 ? " is-typing" : ""}`}>
      <header className="qz-top">
        <button className="back-btn" onClick={onBack} aria-label={t("game.goBack")}><ArrowLeft size={18} strokeWidth={2.25} aria-hidden="true" /></button>
        <div className="qz-id">
          <h1 className="qz-title">{t("home.quiz.title")}</h1>
          <p className="qz-line">{t("qz.pick")}</p>
        </div>
      </header>

      <div className="gp-list qz-card qz-every">
        <button type="button" className={`qz-chip qz-row${mode === EVERYTHING ? " is-on" : ""}`} aria-pressed={mode === EVERYTHING} onClick={() => pick("classic")}>
          <span className="qz-lead is-go" aria-hidden="true"><Timer size={20} strokeWidth={2.1} /></span>
          <span className="qz-txt is-line"><span className="qz-name">{t("qz.classic")}</span><span className="qz-era">{t("qz.classicTag")}</span></span>
          {tick(mode === EVERYTHING)}
        </button>
      </div>

      <section aria-labelledby="qz-h-Clubs">
        <h2 className="home-section-title" id="qz-h-Clubs">{t("qz.Clubs")}</h2>
        <div className="gp-list qz-card">
          <div className="qz-row qz-find">
            <span className="qz-lead is-quiet" aria-hidden="true"><Search size={20} strokeWidth={2.2} /></span>
            {field("qz-in")}
            {clear}
          </div>
          {clubs.map((key) => {
            const on = clubKey === key;
            return (
              <button key={key} type="button" className={`qz-chip qz-row${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => pickClub(key)}>
                <span className={`qz-disc${tightDisc(discLetters(key)) ? " is-tight" : ""}`} style={discStyle(CLUB_PACKS[key].color)} aria-hidden="true">{discLetters(key)}</span>
                <span className="qz-name">{CLUB_PACKS[key].name}</span>
                {tick(on)}
              </button>
            );
          })}
          {query && clubs.length === 0 && <p className="qz-row qz-none" role="status">{t("qz.noClub", { q: query })}</p>}
          <button type="button" className="qz-row qz-all" onClick={() => onAllClubs(topic)}>
            <span className="qz-lead is-quiet" aria-hidden="true"><Shield size={20} strokeWidth={2.2} /></span>
            <span className="qz-name">{t("qz.allClubs", { n: CLUB_KEYS.size })}</span>
            <ChevronRight className="qz-go" size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </section>

      {QUIZ_CAT_SECTIONS.map((section) => (
        <section key={section.label} aria-labelledby={`qz-h-${section.label}`}>
          <h2 className="home-section-title" id={`qz-h-${section.label}`}>{en[`qz.${section.label}`] ? t(`qz.${section.label}`) : section.label}</h2>
          <div className="gp-list qz-card">
            {section.items.map((it) => {
              const on = topic === it.cat;
              const flag = QUIZ_LEAGUE_FLAGS[it.cat];
              const Icon = QUIZ_TOPIC_ICONS[it.cat];
              return (
                <button key={it.cat} type="button" className={`qz-chip qz-row${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => pick(it.cat)}>
                  {flag
                    ? <img className="qz-flag" src={`/${flag}`} width="26" height="18" loading="lazy" decoding="async" alt="" aria-hidden="true" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    : <span className="qz-lead" aria-hidden="true">{Icon && <Icon size={18} strokeWidth={2.1} />}</span>}
                  <span className="qz-name">{chipName(t, it)}</span>
                  {tick(on)}
                </button>
              );
            })}
            {section.label === LEGENDS_GROUP && (
              <button type="button" className={`qz-chip qz-row${mode === LEGENDS ? " is-on" : ""}`} aria-pressed={mode === LEGENDS} onClick={() => pick("legends")}>
                <span className="qz-lead" aria-hidden="true"><ScrollText size={18} strokeWidth={2.1} /></span>
                <span className="qz-txt is-line"><span className="qz-name">{t("cat.Legends")}</span><span className="qz-era">{t("qz.legendsEra")}</span></span>
                {tick(mode === LEGENDS)}
              </button>
            )}
          </div>
        </section>
      ))}

      <section aria-labelledby="qz-h-runs">
        <h2 className="home-section-title" id="qz-h-runs">{t("qz.notTen")}</h2>
        <div className="gp-list qz-card">
          <button type="button" className="qz-row is-big qz-stadiums" onClick={() => onStadiums(topic)}>
            <span className="qz-lead" aria-hidden="true"><LandPlot size={18} strokeWidth={2.1} /></span>
            <span className="qz-txt"><span className="qz-name">{t("qz.stadiums")}</span><span className="qz-sub">{t("qz.stadiumsSub")}</span></span>
            <ChevronRight className="qz-go" size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </section>
      {foot}
    </div>
  );
  // A pill of the wide window: its mark, its name, the tick when it is chosen.
  const pill = (key, on, onClick, mark, name) => (
    <button key={key} type="button" className={`cf-chip qz-chip${on ? " is-on" : ""}`} aria-pressed={on} onClick={onClick}>
      {mark}
      <span className="cf-chip-name">{name}</span>
      {on && <Check className="qz-tick" size={15} strokeWidth={2.6} aria-hidden="true" />}
    </button>
  );
  const modePill = ({ key, Icon }) => pill(key, topic === key, () => pick(key), <span className="qz-well" aria-hidden="true"><Icon size={16} strokeWidth={2.2} /></span>, t(`qz.${key}`));
  return (
    <div className="screen qz-screen">
      <div className="page-hdr">
        <button className="back-btn" onClick={onBack} aria-label={t("game.goBack")}><ArrowLeft size={18} strokeWidth={2.25} aria-hidden="true" /></button>
        <h1 className="page-title">{t("home.quiz.title")}</h1>
      </div>
      <p className="qz-intro">{t("qz.intro")}</p>

      <div className="qz-group">
        <div className="cf-chips qz-chips">{modePill(EVERYTHING)}</div>
      </div>

      <section className="qz-group" aria-labelledby="qz-h-Clubs">
        <h2 className="qz-h" id="qz-h-Clubs">{t("qz.Clubs")}</h2>
        <div className="cf-field">
          <Search size={18} strokeWidth={2.25} aria-hidden="true" className="cf-icon" />
          {field("cf-input")}
          {clear}
        </div>
        <div className="cf-chips qz-chips">
          {clubs.map((key) => pill(key, clubKey === key, () => pickClub(key), <span className="cf-abbr" style={discStyle(CLUB_PACKS[key].color)} aria-hidden="true">{discLetters(key)}</span>, CLUB_PACKS[key].name))}
          {query && clubs.length === 0 && <p className="qz-none" role="status">{t("qz.noClub", { q: query })}</p>}
          <button type="button" className="cf-chip cf-chip-all qz-all" onClick={() => onAllClubs(topic)}>{t("qz.allClubs", { n: CLUB_KEYS.size })}<ChevronRight size={15} strokeWidth={2.4} aria-hidden="true" /></button>
        </div>
      </section>

      {QUIZ_CAT_SECTIONS.map((section) => (
        <section key={section.label} className="qz-group" aria-labelledby={`qz-h-${section.label}`}>
          <h2 className="qz-h" id={`qz-h-${section.label}`}>{en[`qz.${section.label}`] ? t(`qz.${section.label}`) : section.label}</h2>
          <div className="cf-chips qz-chips">
            {section.items.map((it) => pill(it.cat, topic === it.cat, () => pick(it.cat), <span className="cf-abbr" style={{ background: it.color, color: "#fff", boxShadow: swatchEdge(it.color) || undefined }} aria-hidden="true">{it.abbr}</span>, chipName(t, it)))}
            {section.label === LEGENDS_GROUP && modePill(LEGENDS)}
          </div>
        </section>
      ))}

      <section className="qz-group" aria-labelledby="qz-h-runs">
        <h2 className="qz-h" id="qz-h-runs">{t("qz.notTen")}</h2>
        <button type="button" className="qz-run" onClick={() => onStadiums(topic)}>
          <span className="qz-well" aria-hidden="true"><LandPlot size={20} strokeWidth={2.2} /></span>
          <span className="qz-run-body">
            <span className="qz-run-name">{t("qz.stadiums")}</span>
            <span className="qz-run-sub">{t("qz.stadiumsSub")}</span>
          </span>
          <span className="qz-run-go">{t("home.row.open")}<ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" /></span>
        </button>
      </section>

      {foot}
    </div>
  );
}
