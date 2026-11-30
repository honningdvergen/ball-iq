import { Flag } from "lucide-react";
import ReportButton from "./ReportButton.jsx";
import { t, useT } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path

/**
 * The foot of a finished daily: the way to tell us it is wrong, then the way out.
 *
 * ⚠️ ONE OF THESE, BECAUSE THERE WERE THREE. Footle had a quiet underlined
 * "⚑ Bad answer? Tell us" inside its result card and no way out but the arrow
 * at the top. Transfer Trail and Top 10 each had two full-width outlined pills,
 * "⚑ Career looks wrong? Tell us" and "⚑ List looks wrong? Tell us", over
 * "Back to Home": the rarest action on the screen drawn as large as the exit.
 * Three wordings, two sizes, one glyph that is not an icon (13 Oct 2026).
 *
 * Now: one sentence shape ("<Thing> looks wrong? Tell us"), set as the quiet
 * underlined link Alex chose for Footle on 9 Sept, with the app's own flag
 * icon; and one "Back to Home" button under it. Styles are inline on purpose:
 * Transfer Trail also mounts on a static page that does not load app.css.
 */
// The three sentences are the rf.Answer / rf.Career / rf.List keys in i18n/en.js.
export const reportLabel = (thing) => t(`rf.${thing}`);

const LINK = {
  margin: "0 auto", padding: "10px 12px", minHeight: 44, display: "flex", alignItems: "center", gap: 6,
  background: "none", border: 0, color: "var(--t3)", WebkitTextFillColor: "var(--t3)",
  textDecoration: "underline", textUnderlineOffset: 3, fontSize: 12.5, fontWeight: 700,
};
const HOME = {
  width: "100%", minHeight: 46, padding: "12px", borderRadius: 999, border: "1px solid var(--border)",
  background: "transparent", color: "var(--t2)", fontWeight: 700, fontSize: 14, fontFamily: "inherit", cursor: "pointer",
};
// The way out as a quiet FILLED pill, centred (round two of the Footle and
// Daily 7 finishes, 24 Nov 2026; Alex chose it over the outlined bar and over a
// bare link). 40 tall, the inset surface, no outline. A host asks with `pill`.
// 44 to the thumb: .rf-pill (dailyDone.css) lays an invisible box over it.
// ⚠️ That file is not imported here: every screen with the pill has it already
// (DailyDone, StreakChip), and an import here put resultCard.css after it in
// the built stylesheet they share, where it was before it (30 Nov 2026).
const PILL = {
  height: 40, padding: "0 22px", borderRadius: 999, border: 0, background: "var(--s2)",
  color: "var(--t1)", WebkitTextFillColor: "var(--t1)", fontWeight: 700, fontSize: 14, lineHeight: 1, fontFamily: "inherit", cursor: "pointer",
};

export function ReportLink({ thing, info, onReport, style }) {
  useT();
  if (!onReport || !info) return null;
  return (
    <ReportButton
      onReport={onReport}
      info={info}
      idle={<><Flag size={13} strokeWidth={2.4} aria-hidden="true" /> {reportLabel(thing)}</>}
      idleColor="var(--t3)"
      style={{ ...LINK, ...style }}
    />
  );
}

// `more` ({ label, onClick, accent }): one optional next step beside the exit
// (Top 10's "More Top 10 lists", 15 Oct 2026). Side by side and the same weight
// since the tidy pass of 16 Oct: stacked under the finish panel, a second
// full-width outlined pill in the mode colour was one more thing shouting.
export default function ResultFoot({ thing, info, onReport, onHome, more, pill = false }) {
  useT();
  if (pill) {
    // `more` rides beside the way out as a second pill of the same weight
    // (Top 10's "More Top 10 lists", 25 Nov 2026, when its finish took this
    // foot): no colour of its own, so nothing under the card competes with it.
    if (!onHome && !more) return null;
    return (
      <div style={{ marginTop: 18, display: "flex", justifyContent: "center", ...(more ? { flexWrap: "wrap", gap: 8 } : null) }}>
        {more && <button type="button" className="rf-pill" onClick={more.onClick} style={PILL}>{more.label}</button>}
        {onHome && <button type="button" className="rf-pill" onClick={onHome} style={PILL}>{t("quiz.backHome")}</button>}
      </div>
    );
  }
  const link = <ReportLink thing={thing} info={info} onReport={onReport} />;
  if (!onHome && !more && (!onReport || !info)) return null;
  return (
    <div style={{ marginTop: 10, display: "flex", flexDirection: "column", alignItems: "stretch", gap: 2 }}>
      {link}
      <div style={{ display: "flex", gap: 8 }}>
        {more && <button type="button" onClick={more.onClick} style={{ ...HOME, flex: 1, minWidth: 0, color: more.accent || "var(--t1)", WebkitTextFillColor: more.accent || "var(--t1)" }}>{more.label}</button>}
        {onHome && <button type="button" onClick={onHome} style={{ ...HOME, flex: 1, minWidth: 0 }}>{t("quiz.backHome")}</button>}
      </div>
    </div>
  );
}
