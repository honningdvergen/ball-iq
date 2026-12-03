import { tierPalette, faceLabelType } from "../lib/ballIqCard.js";
import { MIN_RATED_ANSWERS } from "../lib/scoring.js";
import { tint, lift } from "../lib/colourMath.js";
import { useT } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { rich } from "../i18n/rich.jsx";
import { tierName, compName } from "../i18n/names.js";

/**
 * THE BALL IQ CARD — one implementation, three surfaces.
 *
 * ⚠️ THIS EXISTS BECAUSE THE CARD KEPT FORKING. It was built once on the
 * owner's profile and then re-approximated on a friend's profile, and Alex
 * caught the drift twice in a row:
 *
 *   "why does the card look like this with 2 sections? and not like on my
 *    profile? just use the same card design"
 *   "you see how my friends card still is not exactly like the one on my
 *    profile?"
 *
 * Both times the fix was to copy the markup across, and both times the next
 * restyle forked it again — because two copies of a layout is a promise that
 * somebody will edit one of them. So the layout lives here now, and the two
 * screens pass in only what genuinely differs: the owner's name and avatar are
 * editable controls, a friend's are plain.
 *
 * ⚠️ THE FOURTH SURFACE IS CANVAS AND CANNOT IMPORT THIS. generateShareCard's
 * `type === "iq"` branch in App.jsx draws this same design at 2× into a
 * 1080×1440 bitmap, because a saved PNG cannot be React. It adds a footer strip
 * ("Can you beat me?" / balliq.app) and nothing else — Alex: "that exact card
 * is what we want to see on our profile, we just add the 'can you beat me' and
 * balliq.app to the cards that are saved or shared." Change the geometry here
 * and you MUST change it there; the whole mechanism depends on a card in a
 * WhatsApp thread being recognisable as a place inside the app.
 *
 * Editorial, not a grid of tiles: one big numeral, one big face, and the six
 * competitions as an open list on hairlines. Six bordered chips out-weighed the
 * rating they were meant to support, which is what made the old card read as
 * assembled rather than designed.
 *
 * @param {object}    card     computeCard() result — { ratings, overall, tier }
 * @param {boolean}   played   has this player actually played? see the ⚠️ below
 * @param {ReactNode} avatar   the face, ringed by the caller (96px)
 * @param {ReactNode} name     display name — a button for the owner, text for a friend
 * @param {ReactNode} [subline] level badge, XP, IQ line…
 * @param {function}  [onPickLeague] owner only — makes the FIRST row (the
 *   league face) a button that opens the league picker. Omitted on a friend's
 *   card and in the canvas share render, which are read-only.
 * @param {boolean}   [kit] the Profile on a phone only (25 Nov 2026; a player who
 *   is not signed in has it too since 3 Dec 2026).
 *   The same card, the same parts in the same order, set in that screen's type
 *   sizes: 11 for the capitals, 16 for the six ratings, 24 for the name the
 *   caller passes, 92 for the rating; rows 36 high; padding 20 all round.
 *   (3 Dec 2026, round 8, Alex: "are the cards taking slightly too much
 *   vertical space or no?": the rows went from 40 to 36, the name 12 under
 *   the rating where it was 16, the six 16 under the line where they were 20,
 *   and the footer 16 under them where it was 20. The league row still has a
 *   44 high tap, .bq-pick::after in app.css.
 *   Some of its measures are CSS variables with those values as their
 *   fallbacks (--bq-pad, --bq-gap, --bq-rg, --bq-ls), so that screen's
 *   stylesheet can bring them in on the smallest phones, where "LEGENDS" and
 *   its rating did not fit one column at 320 wide. A row whose label is long
 *   ("BUNDESLIGA", which also carries the league row's arrow) has three of
 *   its own (--bq-ls-long, --bq-rg-long, --bq-chev): it was 2.4px short there.
 *   Alex approved that screen as a drawing ("Yes, build it":
 *   ball-iq-audit/2026-11-24/finish/profile-signed-in-8.png). A friend's card
 *   and a not-signed-in player's keep the sizes below, and the saved picture
 *   (lib/shareCardRender.js) mirrors THOSE, not these.
 *   The card without `kit` reads three variables of its own, with today's values as
 *   their fallbacks (--bq-face-pad, --bq-face-gap, --bq-face-rg). app.css brings them
 *   in under 360 wide only, where "RECORDS" (69.8) had a 59 box and was cut; the saved
 *   picture is drawn at its own fixed size and keeps the fallbacks.
 *   Its GROUND is the drawing's too, not the card's old one: dark, with one
 *   soft light from the top left in the tier's colour and a fine line of that
 *   colour inside the edge. No bright band from corner to corner, no corner
 *   glow, no shadow under the card (kitGround below has the values and where
 *   they come from).
 * @param {ReactNode} [footer] under the six ratings, inside the card: that
 *   screen's quiet "Share my card".
 */
export default function BallIqCardFace({ card, played, answered = 0, avatar, name, subline, style, onPickLeague, kit = false, footer }) {
  const t = useT();
  const pal = tierPalette(card.tier);
  // A measure that differs on the kit card: k(as it was, on the kit card).
  const k = (was, now) => (kit ? now : was);
  // The kit card's ground (25 Nov 2026). The approved drawing's gold card is
  // radial-gradient(120% 80% at 28% 12%, #4E3D10 0%, #2C2209 42%, #15120B 100%)
  // with an inside line of rgba(255,193,7,.38): dark gold, lit softly from the
  // top left. The built card had kept the old ground, whose bright sweep ran
  // from the top right to the bottom left behind the rating and the six rows.
  // Here the same three stops are the TIER'S colour at 28.4%, 14.4% and 5.3%
  // over #08080E, so silver and bronze get the same light in their own colour.
  // For gold that gives #4E3D0C, #2C230D and #15120E: within four steps of the
  // drawing's blue channel and exact on the other two.
  const kitGround = `radial-gradient(120% 80% at 28% 12%, ${tint(pal.accent, 0.284)} 0%, ${tint(pal.accent, 0.144)} 42%, ${tint(pal.accent, 0.053)} 100%), #08080E`;

  // The best of the six PLAYED competitions takes the tier accent, so the eye
  // lands on the player's strongest suit without needing a legend. null when
  // nothing is played, so no prior-seeded number can win a highlight it did
  // not earn.
  const playedRatings = card.ratings.filter(r => r.answered >= MIN_RATED_ANSWERS).map(r => r.rating);
  const best = played && playedRatings.length ? Math.max(...playedRatings) : null;

  return (
    <div style={{
      position: "relative", overflow: "hidden",
      background: k(pal.bg, kitGround), border: k(`1.5px solid ${tint(pal.accent, 0.33)}`, 0),
      borderRadius: k(22, 24), padding: k("22px var(--bq-face-pad, 20px) 18px", "var(--bq-pad, 20px)"),
      boxShadow: k("0 10px 30px rgba(0,0,0,0.42)", `inset 0 0 0 1.5px ${tint(pal.accent, 0.38)}`),
      ...style,
    }}>
      {kit ? null : <div style={{ position: "absolute", top: -50, left: -50, width: 200, height: 200, borderRadius: "50%", background: `radial-gradient(circle, ${tint(pal.accent, 0.15)} 0%, transparent 70%)`, pointerEvents: "none" }} />}
      {/* One diagonal foil sweep across the whole face. A single pass of light
          is what makes the card read as one material rather than parts arranged
          on a ground — the same sweep the canvas render draws. */}
      {kit ? null : <div style={{ position: "absolute", inset: 0, background: `linear-gradient(118deg, ${tint(pal.accent, 0)} 30%, ${tint(pal.accent, 0.12)} 47%, ${tint(pal.accent, 0)} 62%)`, pointerEvents: "none" }} />}

      {/* Numeral left, face right, both anchored to the TOP edge so they read
          as one composition rather than two separately-centred blocks. */}
      <div style={{ position: "relative", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 14 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* The tier rides on the label line, "BALL IQ · GOLD" (10 Nov 2026). As a
              pill beside the numeral it looked stuck on (Alex: "silver and gold
              looks a bit awkward like that"); the card's colour already says the
              tier, the word is kept for saying aloud and for eyes that cannot
              tell the tones apart. */}
          <div style={{ fontSize: k(10, 11), fontWeight: k(900, 800), letterSpacing: k(3.4, "0.3em"), lineHeight: k(undefined, 1), color: pal.text }}>
            <span style={{ opacity: 0.5 }}>BALL IQ</span>
            {played ? <><span style={{ opacity: 0.35 }}> · </span><span style={{ color: pal.accent }}>{tierName(card.tier)}</span></> : null}
          </div>
          {/* ⚠️ NO RATING BEFORE THE FIRST GAME. A profile with zero games was
              shown "64 · OVERALL · PROSPECT" as the largest number on the
              screen, directly above "No stats yet — play your first game". And
              64 was not their score, it was everyone's: compRating smooths
              toward a prior, so with no data it resolves to a constant —
              (0 + 0.4*2) / (0 + 2) = 0.4 → 40 + 0.4*59 = 63.6 → 64. Every new
              profile showed the identical number: a placeholder dressed as a
              measurement, attached to the app's central claim. */}
          {played ? (
            <>
              {/* Negative tracking: at this size the default gap between two
                  digits opens a hole in the middle of the card's loudest
                  element. Tightening it makes "87" one object. */}
              {/* NOTHING UNDER THE NUMBER (10 Nov 2026). Two more lines of spaced
                  capitals sat here, "OVERALL" and the tier, so the top of the
                  card was three labels round one number. Alex: "does overall
                  need to be there? it is kind of obvious". "BALL IQ" above
                  names the number and now carries the tier. Two lines shorter. */}
              <div style={{ fontSize: k(86, 92), fontWeight: 900, color: pal.accent, lineHeight: k(1.02, 0.9), letterSpacing: k(-4, "-0.05em"), marginTop: k(6, 10), fontVariantNumeric: "tabular-nums" }}>{card.overall}</div>
              {/* A gold number on a short record: say when the card turns, so the
                  hold reads as a goal and not as gold that failed to arrive. */}
              {card.goldIn > 0 && (
                <div style={{ fontSize: k(11.5, 11), fontWeight: 700, color: pal.text, opacity: 0.6, marginTop: k(4, 8) }}>{t("cf.goldIn", { count: card.goldIn, n: card.goldIn })}</div>
              )}
            </>
          ) : (
            <>
              {/* An em-dash set at the full numeral size renders as a long
                  horizontal bar and reads as a LOADING SKELETON, not as "no
                  value" — caught on the simulator, not in the markup. Two-thirds
                  the size reads as a dash again while the block keeps its
                  optical height. */}
              {/* Still read as a skeleton bar on the simulator on 27 Oct, at
                  58px too. A question mark says "not known yet" at any size. */}
              <div style={{ fontSize: 72, fontWeight: 900, color: pal.text, opacity: 0.3, lineHeight: 88 / 72, marginTop: 6 }} aria-label={t("cf.noRating")}>?</div>
              {/* "UNRATED" over six blank dashes is the first thing a new
                  player sees on their OWN profile, and it reads as broken
                  rather than as something to earn. The card is the app's
                  identity object; its empty state should point at the one
                  action that fills it. The gate is ten answered questions
                  (MIN_RATED_ANSWERS), so say how many are left. */}
              {/* NB: a bare truthiness check, deliberately. The rating gate is
                  MIN_RATED_ANSWERS and lives above; this only picks which of two
                  EMPTY states to show, and writing it as a comparison would trip
                  the guard that stops a rating appearing after one answer. */}
              {answered ? (
                <div style={{ marginTop: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                  <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 1.4, color: pal.text, opacity: 0.7 }}>
                    {rich(t("cf.more", { count: MIN_RATED_ANSWERS - answered }), { n: MIN_RATED_ANSWERS - answered })}
                  </div>
                  <div aria-hidden="true" style={{ width: 108, height: 4, borderRadius: 999, background: tint(pal.text, 0.18), overflow: "hidden" }}>
                    <div style={{ width: `${Math.round((answered / MIN_RATED_ANSWERS) * 100)}%`, height: "100%", background: pal.accent, borderRadius: 999 }} />
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 1.4, color: pal.text, opacity: 0.7, marginTop: 10 }}>
                  {rich(t("cf.answer"), { n: MIN_RATED_ANSWERS })}
                </div>
              )}
            </>
          )}
        </div>
        {avatar}
      </div>

      {/* Identity runs the FULL width under both columns — the name is the
          second thing you read, and boxing it under the numeral had it wrapping
          at ten characters. */}
      <div style={{ position: "relative", marginTop: k(14, 12) }}>
        {/* ⚠️ EACH ON ITS OWN BLOCK. The name is an inline-flex button (it
            carries an edit pencil) and the level line used to be an inline-flex
            pill, so they rendered SIDE BY SIDE — "Alex ✏️ (Champions League
            1,840 XP)" on one line. Wrapping here rather than asking every
            caller to remember it. */}
        <div>{name}</div>
        {subline ? <div style={{ marginTop: k(6, 8) }}>{subline}</div> : null}
      </div>

      {/* ⚠️ AN UNPLAYED COMPETITION STILL SHOWS NO NUMBER. computeCard seeds
          every unplayed comp from the same prior, so printing it would put one
          invented value in six places on the card named after the app's core
          metric. That bug has been fixed here once already.

          ⚠️ AND THE COMPETITION COLOUR IS NOT A PLACEHOLDER. An earlier pass
          tinted played rows with the tier accent and kept the competition
          colour only for empty ones, so the card LOST its colour as it filled
          in. Alex: "i see there are no colors to the 6 categories here". The
          colour says which competition this is; it belongs in both states.
          Played is signalled by the number being there, and the best of the six
          carrying the tier accent. */}
      <div style={{ position: "relative", marginTop: k(18, 16), display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: k("var(--bq-face-gap, 20px)", "var(--bq-gap, 24px)") }}>
        {card.ratings.map((r, i) => {
          const has = r.answered >= MIN_RATED_ANSWERS;
          // Provisional (3–9 answers): the number shows, muted, never accented —
          // it was a bar until 2026-09-09 and Alex read the bar as the rating
          // having "vanished". See PROVISIONAL_ANSWERS in ballIqCard.js.
          const soft = !has && !!r.provisional;
          // ⚠️ ROW 0 IS THE LEAGUE FACE AND IS THE ONLY CHANGEABLE ONE — it is
          // the player's own league (pickLeagueFace), the other five are fixed.
          const pickable = i === 0 && !!onPickLeague;
          // long names ("BUNDESLIGA") are set smaller rather than truncated
          // On the kit card every label is 11, the size of that screen's other
          // capitals; a long one ("BUNDESLIGA") is set closer and ends in an
          // ellipsis before it would shrink under 11.
          const long = (r.abbr || "").length >= 8;
          const lab = kit ? { size: 11, tracking: long ? "var(--bq-ls-long, 0.04em)" : "var(--bq-ls, 0.12em)" } : faceLabelType(r.abbr, 13);
          // ⚠️ THE AFFORDANCE LIVES INSIDE THE LABEL, NOT BESIDE THE NUMBER.
          // This card's geometry is mirrored pixel-for-pixel by the canvas
          // share render in App.jsx (generateShareCard, type "iq") — a saved
          // PNG cannot be React, so the two are hand-synced and the file header
          // says a geometry change here MUST be made there too. A chevron in
          // its own flex child would shift every rating on row 0 left and
          // silently desync the two. Inside the label span, which is already
          // `flex: 1` with ellipsis, it costs no layout at all.
          const Row = pickable ? "button" : "div";
          return (
            <Row key={r.abbr} type={pickable ? "button" : undefined} className={pickable ? "bq-pick" : undefined}
              onClick={pickable ? onPickLeague : undefined}
              aria-label={pickable ? t("cf.change", { c: compName(r) }) : undefined}
              style={{
              display: "flex", alignItems: "center", gap: k("var(--bq-face-rg, 9px)", long ? "var(--bq-rg-long, var(--bq-rg, 9px))" : "var(--bq-rg, 9px)"),
              /* Fixed height for the reason the old chips had one: nothing in
                 the row may decide its own line box. iOS gives some emoji
                 different metrics from others, which made two of six rows
                 shorter on device and identical in Chrome. */
              height: k(42, 36), boxSizing: "border-box", minWidth: 0,
              borderTop: `1px solid ${tint(pal.text, 0.10)}`,
              ...(pickable ? {
                /* a button re-introduces UA styling the div never had */
                background: "none", border: 0, borderTop: `1px solid ${tint(pal.text, 0.10)}`,
                padding: 0, margin: 0, font: "inherit", textAlign: "left",
                width: "100%", cursor: "pointer", WebkitTapHighlightColor: "transparent",
              } : null),
            }}>
              <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, background: lift(r.color) }} />
              <span style={{ flex: 1, minWidth: 0, fontSize: lab.size, fontWeight: k(800, 700), letterSpacing: lab.tracking, color: pal.text, opacity: k(0.72, 0.62), overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {r.abbr}{pickable ? <span aria-hidden="true" style={{ opacity: 0.55, marginLeft: k(5, "var(--bq-chev, 5px)"), fontWeight: 900 }}>›</span> : null}
              </span>
              {has ? (
                <span style={{ fontSize: k(21, 16), fontWeight: k(900, 800), color: r.rating === best ? pal.accent : pal.text, opacity: r.rating === best ? 1 : k(0.92, 1), fontVariantNumeric: "tabular-nums" }}>{r.rating}</span>
              ) : soft ? (
                <span aria-label={t("cf.prov", { c: compName(r), r: r.rating, n: r.answered, min: MIN_RATED_ANSWERS })}
                  style={{ fontSize: k(21, 16), fontWeight: k(900, 800), color: pal.text, opacity: 0.45, fontVariantNumeric: "tabular-nums" }}>{r.rating}</span>
              ) : (
                /* A short rule, not an em-dash: at this size a dash beside a
                   label reads as a hyphen. This reads as an empty slot. */
                <span role="img" aria-label={t("cf.unrated", { c: compName(r) })} style={{ width: 20, height: 3, borderRadius: 2, background: pal.text, opacity: 0.3, flexShrink: 0 }} />
              )}
            </Row>
          );
        })}
      </div>
      {footer ? <div style={{ position: "relative", marginTop: 16 }}>{footer}</div> : null}
    </div>
  );
}
