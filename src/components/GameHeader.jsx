/**
 * THE ONE HEADER OF A GAME (30 Nov 2026). Drawn and approved:
 * ball-iq-audit 2026-11-30/app-pass/header/ (header-, trail-daily7- and
 * draft-before-after). Alex: "yeah corrected shared header".
 *
 * Every game drew its own: an outlined tile or a bare chevron at 20, 24 or 10,
 * the number beside the title, under it, or as "#10". Now: the back tile, the
 * name, one grey line under it, and ONE slot on the right (help, progress, the
 * streak). It stands where Mystery Player's did: 8 under the screen's top and
 * at the app's side gutter, and it is 44 high in every state but two: 50 with
 * a mate's score to beat, and a Stitch-up (`tall`). The look is in app.css
 * (.gh): the app only. The static pages keep their own masthead line,
 * so a screen that is also an island does not draw this when `embedded`.
 *
 * The name is not a heading: App.jsx has the screen's one <h1> (sr-only), and
 * Ballpark's is its question.
 *
 *   title     the game's name, always whole
 *   onBack    the game's own back behaviour; none = no tile
 *   backLabel the tile's name where it is not "Back" (the quiz's is "Go back")
 *   slot      what stands on the right; one lower than the tile goes in a
 *             .gh-mid, which keeps it level with the tile in a taller header
 *   over      the result is up and the slot is the streak chip, which takes
 *             what the title leaves (components/StreakChip.jsx)
 *   tall      a Stitch-up's only: its line is a sentence with a name in it,
 *             which is never cut. It wraps on whole words and the header grows
 *             downwards; the tile, the name and the slot stay where they are
 *   children  the second line: a <GameLine>, or a mate's score to beat
 *             (<ChallengeBanner> round it), which takes the whole line
 *   wrapName  THE LEAGUE PAGE ONLY (2 Dec 2026, screens/LeagueScreen.jsx): a
 *             league's own name, up to 32 characters, wraps and is never cut;
 *             past one line it takes a smaller step (3 Dec 2026, round 7).
 *             Everywhere else the name is one line. The tiles stay level with
 *             the top of the name (.gh > .gh-tile)
 */
import BackArrow from "./BackArrow.jsx";
import { useT } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path

export default function GameHeader({ title, onBack, backLabel, slot = null, over = false, tall = false, wrapName = false, children }) {
  const t = useT();
  return (
    <div className={`gh${over ? " is-over" : ""}${tall ? " is-tall" : ""}${wrapName ? " is-wrap" : ""}`}>
      {onBack && <button type="button" className="gh-tile" onClick={onBack} aria-label={backLabel || t("game.back")}><BackArrow /></button>}
      <div className="gh-t">
        <div className="gh-name">{title}</div>
        {children}
      </div>
      {slot}
    </div>
  );
}

/**
 * The line under the name: the number, then one short piece after a middle
 * dot. ONE LINE, AND A PIECE THAT DOES NOT FIT IS NOT SHOWN, never cut: Home's
 * own way (lib/rowLine.jsx), a row one line high that wraps, so nothing here
 * measures anything. A screen reader reads both pieces whatever the width.
 *
 * Normally the piece gives way and the number stays. With `keepText` (Draft,
 * whose spin must always show) it is the number that gives way: the row is
 * packed to its LAST line, and the dot rides with the number so that it goes
 * with it. `sr`: words for a screen reader alone.
 */
export function GameLine({ no = 0, text = "", keepText = false, sr = "" }) {
  const t = useT();
  const num = no > 0 ? t("game.no", { n: no }) : "";
  const both = num && text;
  return (
    <div className={`gh-sub${keepText ? " is-text" : ""}`}>
      {num ? <span className="gh-p">{both && keepText ? `${num} · ` : num}</span> : null}
      {text ? <span className="gh-p">{both && !keepText ? ` · ${text}` : text}</span> : null}
      {sr ? <span className="sr-only">{sr}</span> : null}
    </div>
  );
}
