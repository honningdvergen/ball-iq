import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from "react";
const RECAL_KEY = "biq_card_recal_2026_09_10";
import { createPortal } from "react-dom";
import { useAuth } from "../useAuth.jsx";
import { supabase } from "../supabase.js";
import { useModalA11y } from "../useModalA11y.js";
import { APP_NAME, LEVELS, getLevelInfo, iqPercentile, computeBadges, MIN_RATED_ANSWERS } from '../lib/scoring.js';
import { isProfaneUsername } from "../lib/profanity.js";
import { listBlockMaskIds, blockUser, unblockUser, submitReport, REPORT_REASONS } from "../lib/userReports.js";
import { computeCard, CARD_TIERS, CARD_COMPS, tierPalette, LEAGUE_FACES, pickLeagueFace, rawAnswered } from "../lib/ballIqCard.js";
import { lift, tint, inkOn } from "../lib/colourMath.js";
import { MODE_ACCENT, MODE_RGB } from "../lib/accents.js";
import { rowLine } from "../lib/rowLine.jsx";
import "./guestProfile.css";
import "./signedProfile.css";
import { mateRating, rankMates, badgeCount, awardableBadges, nextRank, ladder, verdict, faceWord } from "../lib/profileNext.js";
import { CALIBRATION } from "../data/cardCalibration.js";
import { t as tl, useT, fmtLocale } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path
import { rich } from "../i18n/rich.jsx";
import { levelName, tierName, compName } from "../i18n/names.js";

// ⚠️ THE RECALIBRATION NOTE MUST DERIVE FROM THE CALIBRATION IT DESCRIBES.
// Both the date and the two percentages were hard-coded, in two places each,
// and the moment the premium moved to 1.25/1.50 the app was telling every
// player "medium questions now count 10% more, hard 20% more" — the wrong
// numbers, under the wrong date. It survived the whole recalibration because
// nothing can test a sentence against a constant it does not reference. This
// is the same lesson the card's own unit tests just learned: derive it, or it
// drifts silently the next time someone tunes the scale.
const RECAL_DATE_LABEL = new Date(CALIBRATION.measured + "T00:00:00Z")
  .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
// The same date in the player's language (English keeps the en-GB label above).
const recalDate = () => (fmtLocale() ? new Date(CALIBRATION.measured + "T00:00:00Z")
  .toLocaleDateString(fmtLocale(), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : RECAL_DATE_LABEL);
// The note explains a one-off change, so it has a shelf life. It was still on
// Alex's phone on 8 Oct, four weeks after the rescale, to someone who had seen
// it many times and never pressed the small cross. Three weeks, then it goes
// for everyone, dismissed or not.
const RECAL_NOTE_DAYS = 21;
const RECAL_NOTE_EXPIRED =
  Date.now() - new Date(CALIBRATION.measured + "T00:00:00Z").getTime() > RECAL_NOTE_DAYS * 86400000;
// ⚠️ THE NOTE NO LONGER QUOTES THE MULTIPLIERS, AND MUST NOT. It read "medium
// questions now count 25% more, hard 50% more" — true of the INPUT, and until
// 2026-09-11 also true of the printed number, because the rating was simply
// the difficulty-weighted mean x 100. The anchor curve broke that link: the
// premium still decides where you sit against everyone else, but a player can
// no longer reproduce their rating from those percentages, and a note inviting
// them to try would be inviting them to find us wrong.

/**
 * The "Accuracy" tile, from the ANSWERS rather than the lifetime counters.
 *
 * ⚠️ `stats.totalCorrect` IS HISTORICALLY INFLATED AND CANNOT BE TRUSTED.
 * saveStats added `newResult.score` to it for every mode, and in four of them
 * `score` is not a count of correct answers — measured across every row in
 * `scores`, score ÷ questions: mp:race 29,584%, mystery 2,606%, footle 358%,
 * trail 126%, against 52-68% for every real quiz mode. Those four contributed
 * 26,081 of the 32,769 "correct answers" the app has ever counted. The writer
 * is gated as of 2026-09-10, but EVERY EXISTING TOTAL IS STILL WRONG and no
 * migration can reconstruct them.
 *
 * A friend's tile read 67% off 209 Mystery POINTS and 142 Footle GUESSES while
 * his real accuracy was 50%, and his card — the honest number — was accused of
 * being broken for disagreeing with it. Alex: "if he has 67% accuracy then the
 * card does not make sense."
 *
 * card.rawAccuracy is right ÷ answered over the very records the rating is
 * built from, and catStats is quiz-only, so it is the app's one clean
 * accuracy. The lifetime counters remain only as a cold-start fallback, below
 * the rating gate, where there is nothing else — and the `c <= a` guard there
 * still catches the grossest pollution by printing an em-dash.
 */
function accuracyLabel(card, stats) {
  if (card && Number.isFinite(card.rawAccuracy) && card.rawAnswered >= MIN_RATED_ANSWERS) {
    return `${Math.round(100 * card.rawAccuracy)}%`;
  }
  const a = stats?.totalAnswered || 0, c = stats?.totalCorrect || 0;
  return (a > 0 && c <= a) ? `${Math.round(100 * c / a)}%` : "—";
}
import { Pencil, Share2, Milestone, Compass, Target, Medal, CircleCheck, Search, Flag, Flame, CalendarCheck, Zap, Brain, Star, Gem, Heart, GraduationCap, Repeat, Crown, Globe, Trophy, Shirt, Lock, Check, X, ClipboardList, Route, ListOrdered, UserRoundSearch, ChevronRight, ArrowLeft, Plus, Award, Shield, Share, BarChart3, ScrollText } from 'lucide-react';
import { avatarColour } from '../lib/avatarColour.js';
import { currentAvatarId } from '../lib/currentAvatar.js';
// lift() exists because a dark brand colour at low alpha on a dark card is
// invisible — written for Juventus black on the Trail ladder, and the Premier
// League's #3D195B and the Champions League's #123A8F have exactly that
// problem here. Same helper, same reason; no second copy.

// ⚠️ TWELVE OS EMOJI IN ONE VIEWPORT — the densest patch of borrowed art left
// in the product, and it sat on the screen a player opens to feel proud. Every
// other glyph in the chrome had already moved to lucide, so the badge grid read
// as the one place that got skipped. Second Reading called it the single largest
// remaining contributor to an "assembled" impression.
//
// Emoji also render differently on every OS, at a weight and colour nobody here
// chose, and 🔥 was doing double duty for BOTH streak badges — two rewards that
// looked identical in a grid whose whole job is to be scanned.
//
// Icons are components now, not strings. Each is distinct, and each was checked
// against lucide-react 0.383 rather than assumed to exist.
export const BADGE_DEFS = [
  ["first_blood", Flag,          "First Whistle", "Complete your first game"],
  ["roll5",       Flame,         "On a Roll",     "5-day streak"],
  ["roll30",      CalendarCheck, "Obsessed",      "30-day streak"],
  ["speed_demon", Zap,           "Speed Demon",   "12 in a Hot Streak"],
  ["big_brain",   Brain,         "Big Brain",     `${APP_NAME} 120+`],
  ["goat",        Star,          "The GOAT",      `${APP_NAME} 140+`],
  ["perfect",     Gem,           "Perfectionist", "Score 10/10"],
  ["survivor",    Heart,         "Survivor",      "20+ in Survival"],
  ["scholar",     GraduationCap, "Scholar",       "500 correct answers"],
  ["faithful",    Repeat,        "Faithful",      "Play 50 games"],
  // ⚠️ RENAMED, NOT RETIRED (2026-09-10). "Legend" restated the rank directly
  // above it — same word, same 3,000 XP — and "World Class" now sits beside a
  // WORLD face that means club football, which is a different thing entirely.
  // I wanted to retire the first outright; scoring.js sets the rule that
  // decides it: "Taking away a rank someone earned is a worse harm than a
  // short ladder." 19 players hold this badge. The criteria are UNCHANGED, so
  // nobody loses one — only the words that clashed.
  ["legend_xp",   Crown,         "Veteran",       "Reach 3000 XP"],
  ["world_class", Globe,         "Globetrotter",  "100 International Qs"]
];

// ── Profile picture ─────────────────────────────────────────────────────────
//
// One concept, one name. The app used to have TWO: an "avatar" (one of 32
// emoji) and a "profile picture" (an uploaded photo), for a single circle —
// which is confusing to explain and was confusing on screen.
//
// The emoji set is gone. Measured in prod 2026-07-29 before removing it:
// of 108 profiles, 102 were still on the untouched "ball" default and only SIX
// people had ever picked an emoji — while TEN had found the photo upload. A
// full-screen grid of 32 options earning 6 users is not carrying its weight,
// and it was the source of the naming muddle.
//
// So: upload a photo, or you get the Ball IQ ball. The "?" on the mark reads as
// unset, which is exactly what a default is. Identity comes from the username.
//
// Fills its container. Every avatar slot has explicit dimensions (.profile-avatar
// 72px, .friends-avatar 32px, .pd-avatar 80px) AND a font-size left over from the
// emoji days — sizing in `em` looked reasonable and put a 32px ball inside a 72px
// ring. Measured in the simulator, not assumed.
const BALL_SRC = "/marketing/ball.png";

// ProfilePic moved to ../components/ProfilePic.jsx so App.jsx can render an
// avatar WITHOUT pulling this 72 kB lazy module into the main bundle.
// Re-exported here because other modules already import it from this file.
// ⚠️ IMPORT, then re-export. A bare `export { X } from '…'` does NOT bring the
// name into local scope, so this file's own eight <ProfilePic /> usages broke
// the moment the component moved out — invisible to no-undef, and caught only
// by react/jsx-no-undef, which was enabled minutes earlier for exactly this.
import { ProfilePic } from '../components/ProfilePic.jsx';
import { canRateInStore, openStoreRating, ratingStore } from '../lib/review.js';
import { peekGuestDisplayName, setGuestDisplayName } from '../App.jsx';
import { loopEvent } from '../lib/funnel.js';
// THE FACE ON THE CARD IS FRAMED, NOT OUTLINED (11 Nov 2026). A 2.5px line
// drawn straight on the picture read as a default avatar dropped on a card.
// A dark gap, then a fine ring in the tier's colour with a little of its
// light under it, is how a badge is set into a surface.
const avatarFrame = (accent) => ({ border: "3px solid rgba(6,8,14,0.78)", boxShadow: `0 0 0 1.5px ${accent}, 0 12px 26px -12px ${accent}` });
import BallIqCardFace from '../components/BallIqCardFace.jsx';
import BackArrow from "../components/BackArrow.jsx";
// NAMES SHOWN WHOLE (round 7, 3 Dec 2026). A mate's name ended in "…": "Jonas Bakke" in an
// incoming request at 320 (97 in 83) and a long name at the top of a mate's page at both widths.
// Where the name does not fit on one line at its full size it takes one step down: a row's name
// is 13.5 where it was 16, in a title line of the same height, so the row keeps its height; the
// page's name is 24 where it was 30 and may take a second line (it is a heading, not a row).
// The test: drawn at the full size on one line, is the text wider than its box? It is asked
// before the first paint, and again (from the full size) when the font is in or the window
// changes. No window (a test's render) means the full size, so the markup is as it was.
const useBeforePaintHere = typeof window === "undefined" ? useEffect : useLayoutEffect;
function useOneLineFits(key) {
  const el = useRef(null);
  const [state, setState] = useState({ fits: true, pass: 0 });
  useBeforePaintHere(() => {
    if (state.fits && el.current && el.current.scrollWidth > el.current.clientWidth) setState((s) => ({ ...s, fits: false }));
  }, [key, state.pass, state.fits]);
  useEffect(() => {
    let live = true;
    const again = () => { if (live) setState((s) => ({ fits: true, pass: s.pass + 1 })); };
    if (!state.fits) again();
    document.fonts?.ready?.then(again);
    window.addEventListener("resize", again);
    return () => { live = false; window.removeEventListener("resize", again); };
  }, [key]);
  return [el, state.fits];
}
function MateRowName({ name }) {
  const [el, fits] = useOneLineFits(name);
  return (
    <span className="t7s-title"><span className="t7s-name" ref={el} style={fits ? undefined : { fontSize: 13.5 }}>{name}</span></span>
  );
}
function MatePageName({ name, color }) {
  const [el, fits] = useOneLineFits(name);
  return (
    <div ref={el} style={fits
      ? { fontSize: 30, fontWeight: 900, color, letterSpacing: "-0.02em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
      : { fontSize: 24, fontWeight: 900, color, letterSpacing: "-0.02em", lineHeight: 1.15, textWrap: "balance", overflowWrap: "anywhere" }}>
      {name}
    </div>
  );
}

// The faces (Records, Legends, Clubs, UCL, International) draw a line icon on this
// screen, not their emoji; the league flags stay (2 Dec 2026). ballIqCard.js keeps
// the emoji for the share card.
const FACE_ICONS = { RECORDS: BarChart3, LEGENDS: ScrollText, CLUBS: Shield, UCL: Trophy, NATIONS: Globe };
export { ProfilePic };

// The one row a player who is not signed in gets under their card: today's
// next open daily (guestProfile.css; the block in ProfileScreenImpl says why).
// Each daily's own colour, icon and grey line, as on Home's rows.
const GUEST_DAILY = {
  daily7: { game: "Daily 7", sub: "home.daily7.sub", Icon: ClipboardList },
  footle: { game: "Footle", sub: "mode.footle.short" },
  trail: { game: "Transfer Trail", sub: "home.trail.sub", Icon: Route },
  top10: { game: "Top 10", sub: "home.top10.sub", Icon: ListOrdered },
  mystery: { game: "Mystery Player", sub: "home.mystery.sub", Icon: UserRoundSearch },
};


// ─── IMAGE CROPPER (cropperjs from CDN) ──────────────────────────────────────
let _cropperPromise = null;
function ensureCropperLoaded() {
  if (_cropperPromise) return _cropperPromise;
  const loader = new Promise((resolve, reject) => {
    try {
      if (typeof window !== "undefined" && window.Cropper) {
        resolve(window.Cropper);
        return;
      }
      if (typeof document === "undefined") {
        reject(new Error("No document"));
        return;
      }
      // Inject CSS once. Sprint #73 OO6: SRI hashes harden against
      // CDN compromise — if cdnjs is hijacked, the browser refuses to
      // execute mismatched content. Computed from the actual 1.6.2
      // payload at cdnjs (sha384, base64). When bumping cropper.js
      // versions, recompute both hashes — they're build-pinned to the
      // version above.
      if (!document.querySelector('link[data-cropperjs]')) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.css";
        link.integrity = "sha384-6LFfkTKLRlzFtgx8xsWyBdKGpcMMQTkv+dB7rAbugeJAu1Ym2q1Aji1cjHBG12Xh";
        link.crossOrigin = "anonymous";
        link.referrerPolicy = "no-referrer";
        link.setAttribute("data-cropperjs", "1");
        document.head.appendChild(link);
      }
      // Reuse an existing script tag if present
      let script = document.querySelector('script[data-cropperjs]');
      if (!script) {
        script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.js";
        script.integrity = "sha384-jrOgQzBlDeUNdmQn3rUt/PZD+pdcRBdWd/HWRqRo+n2OR2QtGyjSaJC0GiCeH+ir";
        script.crossOrigin = "anonymous";
        script.referrerPolicy = "no-referrer";
        script.async = true;
        script.setAttribute("data-cropperjs", "1");
        document.head.appendChild(script);
      }
      script.addEventListener("load", () => {
        if (window.Cropper) resolve(window.Cropper);
        else reject(new Error("Cropper global missing after load"));
      }, { once: true });
      script.addEventListener("error", () => reject(new Error("cropper.js failed to load")), { once: true });
      // Already loaded edge case
      if (window.Cropper) resolve(window.Cropper);
    } catch (e) {
      reject(e);
    }
  });
  // 10s ceiling on the CDN fetch — if cdnjs is slow or unreachable the user
  // gets a toast and the modal closes instead of an indefinite spinner.
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("cropper.js load timed out")), 10000)
  );
  _cropperPromise = Promise.race([loader, timeout]).catch((err) => {
    // Allow a retry on the next attempt — leaving the rejected promise cached
    // would mean the crop modal stays broken until a full reload.
    _cropperPromise = null;
    throw err;
  });
  return _cropperPromise;
}

function CropModal({ file, onCancel, onConfirm, onLoadError }) {
  const t = useT();
  const imgRef = useRef(null);
  const cropperRef = useRef(null);
  const modalRef = useRef(null);
  const [imgUrl, setImgUrl] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useModalA11y({ isOpen: true, onClose: onCancel, ref: modalRef });
  // Audit Phase 5 (F2): handleUse catch could fire setError/setBusy on the
  // unmounted component if onConfirm closes the modal then throws.
  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);

  // Build an object URL for the selected file
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Audit Phase 5 (F1): ref-stabilize onLoadError so the cropper-load
  // effect doesn't re-fire on every parent render. Caller passes an
  // inline arrow at the CropModal site, so the prop identity changes
  // every parent re-render. The effect is a one-shot CDN load — its
  // re-fire was wasteful (ensureCropperLoaded is module-cached so no
  // observable network re-load, but the chained promise + cancelled
  // dance still ran on each render). The ref pattern means the effect
  // runs once per mount; onLoadErrorRef.current always returns the
  // freshest callback at fire time.
  const onLoadErrorRef = useRef(onLoadError);
  useEffect(() => { onLoadErrorRef.current = onLoadError; });

  // Load cropperjs from CDN (cached after first call)
  useEffect(() => {
    let cancelled = false;
    ensureCropperLoaded()
      .then(() => { if (!cancelled) setReady(true); })
      .catch((e) => {
        if (cancelled) return;
        const isTimeout = /timed out/i.test(e?.message || "");
        setError(tl(isTimeout ? "pf.cropLoad" : "pf.cropErr"));
        onLoadErrorRef.current?.();
      });
    return () => { cancelled = true; };
  }, []);

  // Initialize Cropper once the library is loaded AND the image element is in the DOM
  useEffect(() => {
    if (!ready || !imgUrl || !imgRef.current) return;
    const Cropper = window.Cropper;
    if (!Cropper) return;
    const node = imgRef.current;
    const init = () => {
      try {
        cropperRef.current = new Cropper(node, {
          aspectRatio: 1,
          viewMode: 1,
          dragMode: "move",
          autoCropArea: 1,
          background: false,
          responsive: true,
          restore: false,
          zoomable: true,
          scalable: false,
          cropBoxMovable: false,
          cropBoxResizable: false,
          toggleDragModeOnDblclick: false,
          guides: false,
          center: true,
          movable: true,
        });
      } catch (e) {
        setError(tl("pf.cropErr"));
      }
    };
    if (node.complete && node.naturalWidth > 0) init();
    else {
      const onLoad = () => init();
      node.addEventListener("load", onLoad, { once: true });
      node.addEventListener("error", () => setError(tl("pf.imgFail")), { once: true });
      // Cleanup listener if the effect tears down before load
      return () => {
        node.removeEventListener("load", onLoad);
        if (cropperRef.current) { try { cropperRef.current.destroy(); } catch {} cropperRef.current = null; }
      };
    }
    return () => {
      if (cropperRef.current) { try { cropperRef.current.destroy(); } catch {} cropperRef.current = null; }
    };
  }, [ready, imgUrl]);

  const handleUse = async () => {
    if (!cropperRef.current || busy) return;
    setBusy(true);
    try {
      const canvas = cropperRef.current.getCroppedCanvas({
        width: 400,
        height: 400,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: "high",
      });
      if (!canvas) throw new Error("Could not get cropped canvas");
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob returned null"))),
          "image/jpeg",
          0.9
        );
      });
      await onConfirm?.(blob);
    } catch (e) {
      if (mountedRef.current) {
        setError(tl("pf.cropErr"));
        setBusy(false);
      }
    }
  };

  return (
    <div ref={modalRef} tabIndex={-1} className="crop-overlay" role="dialog" aria-modal="true" aria-label={t("pf.crop")}>
      <div className="crop-header">{t("pf.crop")}</div>
      <div className="crop-stage crop-circle-mask">
        {imgUrl && (
          <img
            ref={imgRef}
            src={imgUrl}
            alt=""
            style={{ maxWidth: "100%", maxHeight: "100%", display: "block" }}
          />
        )}
        {!ready && !error && (
          <div className="crop-status">{t("pf.cropLoading")}</div>
        )}
        {error && <div className="crop-status crop-status-err">{error}</div>}
      </div>
      <div className="crop-actions">
        <button
          className="crop-btn secondary"
          onClick={onCancel}
          disabled={busy}
        >
          {t("st.cancel")}
        </button>
        <button
          className="crop-btn primary"
          onClick={handleUse}
          disabled={!ready || busy || !!error}
        >
          {t(busy ? "pf.uploading" : "pf.usePhoto")}
        </button>
      </div>
    </div>
  );
}

// ─── FRIENDS: THE DATA ────────────────────────────────────────────────────────
// Requires an authenticated user (userId); with none it holds empty lists and
// asks the server nothing. It loads friendships on mount and after any action
// so counts + lists stay fresh when the user returns to the Profile tab.
//
// 25 Nov 2026: this was the top half of FriendsSection. It is a hook now
// because two things on the page read it: the wide window's friends section
// (below, unchanged) and the phone's Mates card with the screen behind its
// "Add a mate" row. One load, one realtime channel, whichever is on screen.
function useFriends({ userId, onToast }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [friendships, setFriendships] = useState([]);
  const [loading, setLoading] = useState(false);
  // Sprint #62 fix 2: track load error separately. Previously a network
  // failure during loadFriendships() was logged but not surfaced — the UI
  // fell through to the empty-state "No friends yet" copy, telling users
  // with real friends that they had none. Now we render an error message
  // with a retry instead.
  const [loadError, setLoadError] = useState(false);
  // Sprint #84 AAA3: symmetric block mask — user_ids that should be hidden
  // from search + friend list because either side blocked. Pulled via
  // SECURITY DEFINER RPC (get_block_mask) since the table's SELECT RLS
  // only exposes outgoing blocks.
  const [blockMask, setBlockMask] = useState(() => new Set());
  // Has one load come back whole? Until it has, the Mates card prints no
  // place: "1" beside a player whose mates have not arrived yet would be a
  // figure the data does not support (25 Nov 2026).
  const [loaded, setLoaded] = useState(false);
  const toast = onToast || (() => {});
  // Sprint #70 LL1: per-key in-flight guard on friend actions. Without it,
  // a double-tap on Add fires two INSERTs; the second hits the unique
  // constraint and surfaces a misleading "Couldn't send request" toast
  // immediately after a successful send. Same race surface on Cancel/
  // Accept/Decline. Key shape: `${verb}:${id}`.
  const inFlightRef = useRef(new Set());

  const loadFriendships = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setLoadError(false);
    // Sprint #61 DD1: paginate. PostgREST caps single-request rows at 1000.
    // Same class of silent-truncation bug fixed in ReviewScreen (Sprint #37):
    // popular users could exceed 1000 friendship rows (accepted + pending +
    // declined combined), and the unpaged SELECT would drop the overflow.
    try {
      const PAGE = 1000;
      const rows = [];
      // `correct_answers` and `stats` joined on 25 Nov 2026: the Mates card
      // ranks on each mate's RATING, which is computed from them the way their
      // own profile screen does it (lib/profileNext.js, mateRating). Measured
      // on the live table that day before adding them: the blob averages 347
      // bytes as JSON (764 among players who have a mate), the largest is
      // 2,102, and nobody has more than two mates, so a load grows by a few
      // kilobytes at most.
      const who = "id,username,avatar:avatar_id,photo:avatar_url,total_score,correct_answers,stats";
      const cols = `*,requester:profiles!requester_id(${who}),addressee:profiles!addressee_id(${who})`;
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from("friendships")
          .select(cols)
          .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
          .range(from, from + PAGE - 1);
        if (error) throw error;
        if (!data || data.length === 0) break;
        rows.push(...data);
        if (data.length < PAGE) break;
      }
      setFriendships(rows);
      setLoaded(true);
    } catch (e) {
      console.error("[friends] load", e?.message || "Unknown error");
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) loadFriendships();
  }, [userId, loadFriendships]);

  // Sprint #84 AAA3: refresh block mask whenever the user changes or the
  // friend section mounts. Refreshed again from FriendProfileScreen via
  // window event after a block/unblock so the list updates without a
  // full reload.
  const refreshBlockMask = useCallback(async () => {
    if (!userId) { setBlockMask(new Set()); return; }
    const mask = await listBlockMaskIds();
    setBlockMask(mask);
  }, [userId]);
  useEffect(() => { refreshBlockMask(); }, [refreshBlockMask]);
  useEffect(() => {
    const onChange = () => refreshBlockMask();
    window.addEventListener('biq:blocks-changed', onChange);
    return () => window.removeEventListener('biq:blocks-changed', onChange);
  }, [refreshBlockMask]);

  // Realtime: surface incoming friend requests as soon as they're inserted on
  // Supabase, so the user doesn't have to leave and re-enter Friends to see
  // them. Subscribed only while the section is mounted.
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`friendships:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "friendships", filter: `addressee_id=eq.${userId}` },
        async (payload) => {
          const requesterId = payload?.new?.requester_id;
          let name = tl("pf.someone");
          if (requesterId) {
            try {
              const { data } = await supabase.from("profiles").select("username").eq("id", requesterId).maybeSingle();
              if (data?.username) name = data.username;
            } catch {}
          }
          toast(tl("pf.newReq", { name }));
          loadFriendships();
        }
      )
      .subscribe();
    return () => { try { supabase.removeChannel(channel); } catch {} };
  }, [userId, loadFriendships, toast]);

  // Derived lists — Sprint #84 AAA3: filter by symmetric block mask so
  // blocked users disappear from incoming requests, outgoing requests,
  // and accepted-friends list. Block ≠ unfriend at the data layer; the
  // friendship row stays so unblock restores the relationship.
  const blockedOther = (f) => blockMask.has(f.requester_id) || blockMask.has(f.addressee_id);
  const incoming = friendships.filter(f => f.status === "pending" && f.addressee_id === userId && !blockedOther(f));
  const outgoing = friendships.filter(f => f.status === "pending" && f.requester_id === userId && !blockedOther(f));
  const accepted = friendships.filter(f => f.status === "accepted" && !blockedOther(f));

  // Set of user ids we shouldn't show in search (already friended or pending,
  // OR symmetrically blocked).
  const excludedIds = useMemo(() => {
    const s = new Set([userId]);
    blockMask.forEach(id => s.add(id));
    friendships.forEach(f => {
      if (f.status === "declined") return;
      s.add(f.requester_id); s.add(f.addressee_id);
    });
    return s;
  }, [friendships, userId, blockMask]);

  // Debounced search
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) { setResults([]); setSearching(false); return; }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          // v1.6 guest entry: select("*") instead of a column list — naming
          // is_anon explicitly would 400 the whole query until the migration
          // adds the column, and this code deploys (auto, on push) before the
          // migration is applied. With *, is_anon is simply absent pre-
          // migration and present after. Aliases the old list provided are
          // re-mapped below.
          .select("*")
          .ilike("username", `%${q}%`)
          .limit(10);
        if (cancelled) return;
        if (error) throw error;
        // Filter out self + already-friended/pending users so search
        // surfaces only addable players. v1.6 guest entry: also hide
        // anonymous (invite-link guest) accounts — throwaway identities
        // that can't meaningfully accept a friendship. undefined passes the
        // check pre-migration, when no anon accounts can exist anyway.
        setResults((data || [])
          .filter(p => !excludedIds.has(p.id) && !p.is_anon)
          .map(p => ({ id: p.id, username: p.username, avatar: p.avatar_id, photo: p.avatar_url, total_score: p.total_score })));
      } catch (e) {
        console.error("[friends] search", e?.message || "Unknown error", e);
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search, excludedIds]);

  const sendRequest = async (target) => {
    if (!userId) return;
    const key = `send:${target.id}`;
    if (inFlightRef.current.has(key)) return;
    inFlightRef.current.add(key);
    try {
      const { error } = await supabase
        .from("friendships")
        .insert({ requester_id: userId, addressee_id: target.id });
      if (error) throw error;
      toast(tl("pf.reqSent", { name: target.username }));
      setResults(prev => prev.filter(p => p.id !== target.id));
      loadFriendships();
    } catch (e) {
      console.error("[friends] sendRequest", e?.message || "Unknown error");
      toast(tl("pf.reqFail"));
    } finally {
      inFlightRef.current.delete(key);
    }
  };

  const setStatus = async (friendshipId, status) => {
    const key = `status:${friendshipId}`;
    if (inFlightRef.current.has(key)) return;
    inFlightRef.current.add(key);
    try {
      const { error } = await supabase
        .from("friendships")
        .update({ status })
        .eq("id", friendshipId);
      if (error) throw error;
      loadFriendships();
    } catch (e) {
      console.error("[friends] setStatus", e?.message || "Unknown error");
      toast(tl("pf.updFail"));
    } finally {
      inFlightRef.current.delete(key);
    }
  };

  const cancelRequest = async (friendshipId) => {
    const key = `cancel:${friendshipId}`;
    if (inFlightRef.current.has(key)) return;
    inFlightRef.current.add(key);
    try {
      const { error } = await supabase
        .from("friendships")
        .delete()
        .eq("id", friendshipId);
      if (error) throw error;
      loadFriendships();
    } catch (e) {
      console.error("[friends] cancel", e?.message || "Unknown error");
      toast(tl("pf.cancelFail"));
    } finally {
      inFlightRef.current.delete(key);
    }
  };

  return { search, setSearch, results, searching, friendships, loading, loadError, loaded, blockMask, incoming, outgoing, accepted, loadFriendships, sendRequest, setStatus, cancelRequest };
}

// ─── FRIENDS SECTION ──────────────────────────────────────────────────────────
// The wide window's friends block (search, requests, the list, the table on
// total score). It lives inside ProfileScreen and draws what useFriends holds;
// on a phone a signed-in player gets the Mates card instead.
function FriendsSection({ fr, userId, currentUserScore, currentUserName, currentUserAvatar, currentUserPhoto, onChallenge, onOpenFriend, onShareProfile }) {
  const t = useT();
  const { search, setSearch, results, searching, friendships, loading, loadError, blockMask, incoming, outgoing, accepted, loadFriendships, sendRequest, setStatus, cancelRequest } = fr;

  // Mini-leaderboard: accepted friends + me, sorted by total_score desc.
  // Depend on `friendships` (stable state ref) not on derived `accepted` which
  // is a fresh array every render — otherwise the memo never actually hits.
  const leaderboard = useMemo(() => {
    const rows = friendships
      .filter(f => f.status === "accepted")
      .map(f => {
        const other = f.requester_id === userId ? f.addressee : f.requester;
        return other ? { id: other.id, username: other.username, avatar: other.avatar, photo: other.photo, score: other.total_score || 0, isMe: false } : null;
      })
      .filter(Boolean)
      // Sprint #84 AAA3: blocked users disappear from the leaderboard too.
      .filter(r => !blockMask.has(r.id));
    rows.push({ id: userId, username: currentUserName || tl("pf.you"), avatar: currentUserAvatar, photo: currentUserPhoto, score: currentUserScore || 0, isMe: true });
    rows.sort((a, b) => b.score - a.score);
    return rows;
  }, [friendships, userId, currentUserScore, currentUserName, currentUserAvatar, currentUserPhoto, blockMask]);

  const otherOf = (f) => f.requester_id === userId ? f.addressee : f.requester;

  return (
    <div className="friends-section">
      {/* Search */}
      <div className="friends-search-wrap">
        <input
          className="friends-search-inp"
          type="search"
          inputMode="search"
          autoCorrect="off"
          autoCapitalize="none"
          placeholder={t("pf.find")}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>
      {search.trim().length >= 2 && (
        <div className="friends-results">
          {searching && <div className="friends-muted">{t("pf.searching")}</div>}
          {/* ⚠️ THE "usernames don't contain spaces" TIP WAS A LIE, and it was
              the five-star sign-up blocker wearing a different hat.
              UsernameSetupModal used to reject its own pre-filled suggestion
              for containing a space; that was fixed. This half was not.

              Measured in prod 2026-08-24: profiles has NO check constraint on
              username, and 27 of 218 named accounts (12.4%) carry something
              the tip called impossible — 17 with a space, 10 with a special
              character. deriveUsernameFromIdentity writes them deliberately
              (`fullName.trim().replace(/\s+/g, " ")`, collision suffix
              `${cleaned} ${n}` — another space).

              Search itself is fine: `.ilike("username", "%q%")` matches a
              spaced name correctly. The tip only ever appeared on ZERO
              results, i.e. exactly when someone was already failing to find a
              friend — and it sent them off to retype the name WITHOUT the
              space, which is the one spelling guaranteed not to match. On the
              loop whose k-factor is already 0.23. */}
          {!searching && results.length === 0 && (
            <div className="friends-muted" style={{display:"flex",flexDirection:"column",gap:4}}>
              <div>{t("pf.none")}</div>
              <div style={{fontSize:12,color:"var(--t3)"}}>{t("pf.noneTip")}</div>
            </div>
          )}
          {results.map(r => (
            <div key={r.id} className="friends-row">
              <div className="friends-avatar"><ProfilePic value={r.avatar} url={r.photo} name={r.username} /></div>
              <div className="friends-meta">
                <div className="friends-name">{r.username}</div>
                <div className="friends-sub numeric-mono">{rich(t("pf.score"), { n: (r.total_score || 0).toLocaleString(fmtLocale()) })}</div>
              </div>
              <button className="friends-action" onClick={() => sendRequest(r)}>{t("pf.add")}</button>
            </div>
          ))}
        </div>
      )}

      {/* Incoming pending */}
      {incoming.length > 0 && (
        <div className="friends-block">
          <div className="friends-block-title">{t("pf.incoming")}</div>
          {incoming.map(f => {
            const p = otherOf(f);
            if (!p) return null;
            return (
              <div key={f.id} className="friends-row">
                <div className="friends-avatar"><ProfilePic value={p.avatar} url={p.photo} name={p.username} /></div>
                <div className="friends-meta">
                  <div className="friends-name">{p.username}</div>
                  <div className="friends-sub numeric-mono">{rich(t("pf.score"), { n: (p.total_score || 0).toLocaleString(fmtLocale()) })}</div>
                </div>
                <div style={{display:"flex", gap:6}}>
                  <button className="friends-action accept" onClick={() => setStatus(f.id, "accepted")}>{t("pf.accept")}</button>
                  <button className="friends-action decline" onClick={() => setStatus(f.id, "declined")}>{t("pf.decline")}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Outgoing pending */}
      {outgoing.length > 0 && (
        <div className="friends-block">
          <div className="friends-block-title">{t("pf.pending")}</div>
          {outgoing.map(f => {
            const p = otherOf(f);
            if (!p) return null;
            return (
              <div key={f.id} className="friends-row">
                <div className="friends-avatar"><ProfilePic value={p.avatar} url={p.photo} name={p.username} /></div>
                <div className="friends-meta">
                  <div className="friends-name">{p.username}</div>
                  <div className="friends-sub">{t("pf.pendingDots")}</div>
                </div>
                <button className="friends-action decline" onClick={() => cancelRequest(f.id)} aria-label={t("pf.cancelReq")}>{t("st.cancel")}</button>
              </div>
            );
          })}
        </div>
      )}

      {/* Friends list */}
      <div className="friends-block">
        <div className="friends-block-title">{t("pf.friends")}{accepted.length > 0 ? ` · ${accepted.length}` : ""}</div>
        {loading && accepted.length === 0 && (
          <div style={{display:"flex",flexDirection:"column",gap:8}} aria-busy="true" aria-label={t("pf.loadingFriends")}>
            {[0,1,2].map(i => (
              <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 12px"}}>
                <div className="skeleton" style={{width:38,height:38,borderRadius:"50%",flexShrink:0}} />
                <div style={{flex:1,display:"flex",flexDirection:"column",gap:6}}>
                  <div className="skeleton" style={{height:12,width:`${55-i*10}%`,borderRadius:6}} />
                  <div className="skeleton" style={{height:9,width:`${35-i*5}%`,borderRadius:6}} />
                </div>
              </div>
            ))}
          </div>
        )}
        {/* Sprint #62 fix 2: error state takes precedence over the empty
            state. A failed network load is otherwise indistinguishable
            from "no friends" — users with real friends were being told
            they had none on a flaky connection. */}
        {!loading && loadError && (
          <div className="friends-muted" style={{display:"flex",flexDirection:"column",gap:6}}>
            <div>{t("pf.loadFail")}</div>
            <button
              onClick={loadFriendships}
              style={{background:"transparent",border:"1px solid var(--accent)",color:"var(--accent)",borderRadius:8,padding:"6px 12px",fontSize:12,fontWeight:700,cursor:"pointer",alignSelf:"flex-start",fontFamily:"inherit"}}
            >
              {t("pf.retry")}
            </button>
          </div>
        )}
        {!loading && !loadError && accepted.length === 0 && (
          <div style={{
            background:"var(--s1)",
            border:"1px solid var(--border)",
            borderRadius:14,
            padding:"22px 16px",
            textAlign:"center",
          }}>
            <div style={{fontSize:32, marginBottom:8}}>👥</div>
            <div style={{fontSize:14, fontWeight:700, color:"var(--text)", marginBottom:4}}>{t("pf.noFriends")}</div>
            <div style={{fontSize:12, color:"var(--t2)", lineHeight:1.5, marginBottom:14}}>{t("pf.noFriendsSub")}</div>
            <button className="share-profile-btn" style={{marginBottom:0}} onClick={onShareProfile}>{t("pf.invite")}</button>
          </div>
        )}
        {accepted.map(f => {
          const p = otherOf(f);
          if (!p) return null;
          return (
            <div key={f.id} className="friends-row">
              <button className="friends-row-tap" onClick={() => onOpenFriend && onOpenFriend(p)} aria-label={t("pf.view", { name: p.username })}>
                <div className="friends-avatar"><ProfilePic value={p.avatar} url={p.photo} name={p.username} /></div>
                <div className="friends-meta">
                  <div className="friends-name">{p.username}</div>
                  <div className="friends-sub numeric-mono">{rich(t("pf.score"), { n: (p.total_score || 0).toLocaleString(fmtLocale()) })}</div>
                </div>
              </button>
              <button className="friends-action challenge" onClick={() => onChallenge && onChallenge(p)}>{t("pf.challenge")}</button>
            </div>
          );
        })}
      </div>

      {/* Leaderboard */}
      {leaderboard.length > 1 && (
        <div className="friends-block">
          <div className="friends-block-title">{t("pf.lb")}</div>
          <div className="friends-lb">
            {leaderboard.map((row, i) => {
              const inner = (
                <>
                  <div className="friends-lb-rank numeric-mono">#{i + 1}</div>
                  <div className="friends-avatar"><ProfilePic value={row.avatar} url={row.photo} name={row.username} /></div>
                  <div className="friends-name" style={{flex:1}}>{row.username}{row.isMe && <span className="friends-you-pill" aria-label={t("pf.you")}>{t("pf.YOU")}</span>}</div>
                  <div className="friends-lb-score numeric-mono">{row.score.toLocaleString(fmtLocale())}</div>
                </>
              );
              if (row.isMe) {
                return <div key={row.id} className="friends-lb-row you">{inner}</div>;
              }
              return (
                <button key={row.id} className="friends-lb-row" onClick={() => onOpenFriend && onOpenFriend(row)}>
                  {inner}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── FRIEND PROFILE SCREEN ────────────────────────────────────────────────────
// Read-only profile screen for viewing another user. Mirrors the user's own
// Profile layout but: no avatar/name edit affordances, no friends list, no
// badges grid (those are personal). Day Streak tile is intentionally omitted
// because login streak is local-only and never persisted to Supabase.
function FriendProfileScreenImpl({ friendId, onBack, onChallenge, onToast }) {
  const t = useT();
  const [data, setData] = useState(null); // null = loading, false = error, object = loaded
  // Sprint #84 AAA3: 3-dot menu + Report + Block surfaces.
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0].value);
  const [reportMessage, setReportMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const toast = onToast || (() => {});
  // Focus-trap + ESC-close + focus-restore for the 3-dot / Report / Block
  // dialogs (medical accessibility: they declared role=dialog without the
  // trap, so keyboard users could Tab out of these safety flows and ESC did
  // nothing). Same one-line pattern as the crop modal in this file.
  const menuRef = useRef(null);
  const reportRef = useRef(null);
  const blockRef = useRef(null);
  useModalA11y({ isOpen: menuOpen, onClose: () => setMenuOpen(false), ref: menuRef });
  useModalA11y({ isOpen: reportOpen, onClose: () => !submitting && setReportOpen(false), ref: reportRef });
  useModalA11y({ isOpen: blockConfirmOpen, onClose: () => !submitting && setBlockConfirmOpen(false), ref: blockRef });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: row, error } = await supabase
          .from('profiles')
          .select('id, username, avatar_id, avatar_url, total_score, games_played, correct_answers, xp, stats')
          .eq('id', friendId)
          .maybeSingle();
        if (cancelled) return;
        if (error || !row) { setData(false); return; }
        setData(row);
      } catch {
        if (!cancelled) setData(false);
      }
    })();
    return () => { cancelled = true; };
  }, [friendId]);

  const handleReportSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    const { error } = await submitReport({ reportedId: friendId, reason: reportReason, message: reportMessage });
    setSubmitting(false);
    if (error) {
      // Postgres/RLS text is console-only — a reporter gets copy, not a SQLSTATE.
      console.warn('[handleReportSubmit]', error.code || '', error.message);
      toast(t("pf.reportFail"));
      return;
    }
    setReportOpen(false);
    setReportMessage("");
    toast(t("pf.reportOk"));
  };
  const handleBlock = async () => {
    if (submitting) return;
    setSubmitting(true);
    const { error } = await blockUser(friendId);
    setSubmitting(false);
    if (error) {
      console.warn('[handleBlock]', error.code || '', error.message);
      toast(t("pf.blockFail"));
      return;
    }
    setBlockConfirmOpen(false);
    window.dispatchEvent(new Event('biq:blocks-changed'));
    toast(t("pf.blockedOk"));
    // Bounce out of this profile — viewer no longer has reason to be here.
    if (typeof onBack === 'function') onBack();
  };

  if (data === null) {
    return (
      <div className="screen">
        <div className="page-hdr">
          <button className="back-btn" onClick={onBack} aria-label={t("game.back")}><BackArrow /></button>
          <div className="page-title">{t("pf.loading")}</div>
        </div>
        <div style={{padding:"40px 20px",color:"var(--t3)",textAlign:"center"}}>{t("pf.loadingProfile")}</div>
      </div>
    );
  }
  if (data === false) {
    return (
      <div className="screen">
        <div className="page-hdr">
          <button className="back-btn" onClick={onBack} aria-label={t("game.back")}><BackArrow /></button>
          <div className="page-title">{t("tab.profile")}</div>
        </div>
        <div style={{padding:"40px 20px",color:"var(--t3)",textAlign:"center"}}>{t("pf.loadProfileFail")}</div>
      </div>
    );
  }

  const friendXp = data.xp || 0;
  const { level } = getLevelInfo(friendXp);
  const friendStats = (data.stats && typeof data.stats === 'object') ? data.stats : {};
  const totalCorrect = data.correct_answers || 0;
  // ⚠️ THE LIFETIME THE CARD NEEDS IS `totalCorrect` ABOVE — the column —
  // NEVER the same-named field inside the stats blob. Measured 2026-09-11: ALL 152 accounts
  // carrying catStats have a NULL `totalCorrect` inside the stats blob — the
  // sync writes it to the `correct_answers` COLUMN and never into the jsonb.
  // So reading it off the blob handed computeCard "1028 answered, 0
  // correct", and because the legacy top-up only applies to records with no
  // `d` buckets, that lie drove the whole card for the 33 accounts still on
  // legacy data. Johannes read 69 to his friends and 74 to himself — every
  // face lower, verified against his real row. The two names differ by one
  // qualifier and the wrong one was in scope, which is the whole bug.
  // ⚠️ AND THE PIN TRAVELS WITH IT. A friend card computed without
  // stats.cardLeague shows the viewer's idea of the player's league, not the
  // player's own choice — the league picker shipped 2026-09-10 was invisible
  // to everyone but its owner.
  const friendLifetime = { c: totalCorrect, a: friendStats.totalAnswered || 0 };
  const friendPin = friendStats.cardLeague;
  const totalAnswered = friendStats.totalAnswered || 0;
  const gamesPlayed = data.games_played || 0;
  const avatar = <ProfilePic value={data.avatar_id} url={data.avatar_url} name={data.username} />;
  const username = data.username || t("pf.player");
  const hasAnyStats = gamesPlayed > 0 || totalCorrect > 0 || (friendStats.bestScore || 0) > 0;

  return (
    <div className="screen">
      <div className="page-hdr" style={{position:"relative"}}>
        <button className="back-btn" onClick={onBack} aria-label={t("game.back")}><BackArrow /></button>
        {/* The name lives on the card, at 20px, right under the rating. Repeating
            it in the header put it on screen twice within 200px — Alex: "it is
            enough to have the username on the card and not above the card".
            Kept as an accessible heading so the screen is still announced and
            still has a landmark; only the visual duplicate goes. */}
        <div className="page-title sr-only">{username}</div>
        {/* Sprint #84 AAA3: 3-dot menu opens an action sheet with
            Report + Block. Absolute-positioned to the header's right
            edge so it doesn't disturb the centered title layout. */}
        <button
          type="button"
          className="hit44"
          onClick={() => setMenuOpen(true)}
          aria-label={t("pf.more", { name: username })}
          style={{
            position:"absolute", right:12, top:"50%", transform:"translateY(-50%)",
            width:36, height:36, borderRadius:10,
            background:"transparent", border:"1px solid var(--border)",
            color:"var(--t1)", fontSize:20, fontFamily:"inherit", lineHeight:1, cursor:"pointer",
            display:"flex", alignItems:"center", justifyContent:"center",
            WebkitTapHighlightColor:"transparent",
          }}
        >⋮</button>
      </div>
      {/* ⚠️ ONE CARD, AND THE SAME ONE. Alex: "why does the card look like
          this with 2 sections? and not like on my profile? just use the same
          card design". Two mistakes, both mine: I built a bespoke card instead
          of reusing the owner's, and I hardcoded gold when the owner's is
          themed by CARD_TIERS[tier] — which is why his read green and this read
          gold for the same PRO tier. Identity is folded in, so the friend
          profile shows ONE object like yours does, not an identity card with a
          rating card bolted under it. */}
      {(() => {
        const fCat = friendStats.catStats || {};
        const acc = (totalAnswered > 0 && totalCorrect <= totalAnswered) ? totalCorrect / totalAnswered : 0.4;
        const card = computeCard(fCat, acc, friendLifetime, friendPin);
        // card.rated is the SAME test the owner's card uses. This asked
        // `some(c => c.a > 0)` until 2026-09-07, so a friend who had answered a
        // single question was shown to you as "85 · GOLD" at 86px with five of
        // the six league ratings pure prior.
        const played = card.rated;
        const pal = tierPalette(card.tier);
        return (
          // ⚠️ THE OWNER'S CARD, NOT A COPY OF IT. Alex, twice: "why does the
          // card look like this with 2 sections? and not like on my profile?
          // just use the same card design", then "you see how my friends card
          // still is not exactly like the one on my profile?" Both times I
          // fixed it by pasting the markup across, and both times the next
          // restyle forked it again. It is now literally the same component —
          // the only difference a friend's card carries is that the name and
          // the face are not editable here.
          <BallIqCardFace
            card={card}
            played={played}
            style={{ marginBottom: 16 }}
            avatar={
              <div style={{ width: 96, height: 96, flexShrink: 0, borderRadius: "50%", ...avatarFrame(pal.accent), overflow: "hidden" }}>{avatar}</div>
            }
            name={
              <MatePageName name={username} color={pal.text} />
            }
            subline={
              <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: 0.2, color: pal.text, opacity: 0.55, display: "flex", alignItems: "center", gap: 6 }}>
                <level.Icon size={13} strokeWidth={2.3} aria-hidden="true" /> {levelName(level.name)} · {friendXp.toLocaleString(fmtLocale())} XP
              </div>
            }
          />
        );
      })()}
      {hasAnyStats && (() => {
      // ⚠️ ONE CARD, ONE SOURCE FOR BOTH HALVES OF THE RATIO. "680 CORRECT"
      // sat beside "48% ACCURACY" on a real friend card — 680 at 48% implies
      // 1,417 answered, while the card counts 648 of 937. My own regression:
      // Accuracy moved onto real answers and Correct was left on the inflated
      // lifetime counter (which still carries Mystery points and Footle
      // guesses). Computed once here so the two tiles cannot drift again.
      const fCard = computeCard(friendStats.catStats || {}, undefined, friendLifetime, friendPin);
      const fCorrect = (Number.isFinite(fCard.rawCorrect) && fCard.rawAnswered >= MIN_RATED_ANSWERS)
        ? Math.round(fCard.rawCorrect) : totalCorrect;
      return (
        <div className="stat-grid" style={{marginBottom:16}}>
          <div className="stat-tile"><div className="st-val">{gamesPlayed}</div><div className="ds-eyebrow st-key">{t("pf.games")}</div></div>
          <div className="stat-tile"><div className="st-val" style={{color:"var(--accent)"}}>{fCorrect}</div><div className="ds-eyebrow st-key">{t("rs.correct")}</div></div>
          <div className="stat-tile"><div className="st-val" style={{color:"var(--t1)"}}>{Math.min(10, friendStats.bestScore||0)}<span style={{fontSize:12,color:"var(--t3)"}}>/10</span></div><div className="ds-eyebrow st-key">{t("pf.bestScore")}</div></div>
          <div className="stat-tile"><div className="st-val" style={{color:"var(--t1)"}}>{friendStats.bestStreak||0}</div><div className="ds-eyebrow st-key">{t("pf.bestStreak")}</div></div>
          <div className="stat-tile"><div className="st-val" style={{color:"var(--accent)"}}>{
            accuracyLabel(fCard, { totalCorrect, totalAnswered })
          }</div><div className="ds-eyebrow st-key">{t("home.rail.accuracy")}</div></div>
          {friendStats.bestIQ > 0 && <div className="stat-tile"><div className="st-val" style={{color:"var(--accent)"}}>{friendStats.bestIQ}</div><div className="ds-eyebrow st-key">{t("pf.bestIq")}</div></div>}
          {friendStats.bestHotStreak > 0 && <div className="stat-tile"><div className="st-val" style={{color:"var(--gold)"}}>{friendStats.bestHotStreak}</div><div className="ds-eyebrow st-key">{t("home.mode.hotstreak")}</div></div>}
          {friendStats.bestTrueFalse > 0 && <div className="stat-tile"><div className="st-val" style={{color:"var(--t1)"}}>{friendStats.bestTrueFalse}<span style={{fontSize:12,color:"var(--t3)"}}>/20</span></div><div className="ds-eyebrow st-key">{t("pf.tfBest")}</div></div>}
        </div>
      );
      })()}
      {(() => {
        const currentIdx = LEVELS.indexOf(level);
        const topIdx = LEVELS.length - 1;
        const ordered = LEVELS.map((l, i) => ({ ...l, idx: i }));
        return (
          <div className="journey-section">
            <div className="journey-title"><Milestone size={17} strokeWidth={2.2} /> {rich(t("pf.theirJourney"), { name: username })}</div>
            <div className="journey-list">
              <div className="journey-line" />
              {ordered.map(tier => {
                const isCurrent = tier.idx === currentIdx;
                const isDone = tier.idx < currentIdx;
                const isNext = tier.idx === currentIdx + 1;
                const isTop = tier.idx === topIdx;
                const state = isCurrent ? "current" : isDone ? "done" : "";
                const xpToGo = Math.max(0, tier.xpNeeded - friendXp);
                return (
                  <div key={tier.name} className={`journey-row ${state}`}>
                    <div className="journey-dot">{isDone ? "✓" : <tier.Icon size={17} strokeWidth={2.1} />}</div>
                    <div className="journey-body">
                      <div className="journey-name">{levelName(tier.name)}</div>
                      <div className="journey-sub">{tier.xpNeeded.toLocaleString(fmtLocale())} XP</div>
                    </div>
                    {isCurrent && <div className="journey-badge current" aria-label={t("pf.currentAria")}>{t("pf.CURRENT")}</div>}
                    {isNext && <div className="journey-badge next">{rich(t("pf.toGo"), { n: xpToGo.toLocaleString(fmtLocale()) })}</div>}
                    {!isCurrent && !isNext && !isDone && isTop && (
                      <div className="journey-badge goal">{t("pf.goal")}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
      <button
        className="btn-3d"
        // Bottom clearance: 8px put the button nearly flush with the screen
        // edge on devices with a home indicator (Alex, from a live screenshot,
        // 2026-09-01: "slightly too low... could be a bit further up"). 16px
        // plus the safe-area inset keeps it clear of the indicator on notched
        // phones and still only nudges it ~20px on older ones.
        style={{marginTop:16,marginBottom:"calc(16px + env(safe-area-inset-bottom, 12px))"}}
        onClick={() => onChallenge && onChallenge({ id: data.id, username, avatar: data.avatar_id })}
      >
        {rich(t("pf.challengeU"), { name: username })}
      </button>

      {/* Sprint #84 AAA3 — 3-dot action sheet */}
      {menuOpen && (
        <div
          style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:1000,display:"flex",alignItems:"flex-end"}}
          onClick={() => setMenuOpen(false)}
        >
          <div
            ref={menuRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t("pf.actions", { name: username })}
            style={{width:"100%",background:"var(--bg)",borderRadius:"16px 16px 0 0",padding:"12px 12px calc(20px + env(safe-area-inset-bottom, 20px))"}}
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => { setMenuOpen(false); setReportOpen(true); }}
              style={{display:"block",width:"100%",padding:"16px",background:"transparent",border:"none",color:"var(--t1)",fontSize:16,fontWeight:600,textAlign:"left",cursor:"pointer",borderRadius:10}}
            >{t("pf.report")}</button>
            <button
              type="button"
              onClick={() => { setMenuOpen(false); setBlockConfirmOpen(true); }}
              style={{display:"block",width:"100%",padding:"16px",background:"transparent",border:"none",color:"#ff6b6b",fontSize:16,fontWeight:600,textAlign:"left",cursor:"pointer",borderRadius:10}}
            >{t("pf.block")}</button>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              style={{display:"block",width:"100%",padding:"14px",marginTop:6,background:"var(--s2)",border:"1px solid var(--border)",color:"var(--t2)",fontSize:15,fontWeight:600,cursor:"pointer",borderRadius:12}}
            >{t("st.cancel")}</button>
          </div>
        </div>
      )}

      {/* Sprint #84 AAA3 — Report modal */}
      {reportOpen && (
        <div
          style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:1000,display:"flex",alignItems:"flex-end"}}
          onClick={() => !submitting && setReportOpen(false)}
        >
          <div
            ref={reportRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t("pf.reportU", { name: username })}
            style={{width:"100%",background:"var(--bg)",borderRadius:"16px 16px 0 0",padding:"20px 20px calc(28px + env(safe-area-inset-bottom, 20px))"}}
            onClick={e => e.stopPropagation()}
          >
            <div style={{fontSize:18,fontWeight:800,marginBottom:6,color:"var(--t1)"}}>{rich(t("pf.reportU"), { name: username })}</div>
            <div style={{fontSize:13,color:"var(--t3)",marginBottom:16}}>{t("pf.reportSub")}</div>
            <label style={{fontSize:12,fontWeight:700,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.06em",display:"block",marginBottom:6}}>{t("pf.reason")}</label>
            <select
              value={reportReason}
              onChange={e => setReportReason(e.target.value)}
              style={{width:"100%",padding:"12px 14px",fontSize:15,borderRadius:10,border:"1px solid var(--border)",background:"var(--s2)",color:"var(--t1)",marginBottom:14,WebkitAppearance:"none"}}
            >
              {REPORT_REASONS.map(r => (
                <option key={r.value} value={r.value}>{t(`pf.rr.${r.value}`)}</option>
              ))}
            </select>
            <label style={{fontSize:12,fontWeight:700,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.06em",display:"block",marginBottom:6}}>{t("pf.details")}<span style={{fontWeight:400,textTransform:"none",color:"var(--t3)"}}>{t("pf.detailsOpt")}</span></label>
            <textarea
              value={reportMessage}
              onChange={e => setReportMessage(e.target.value.slice(0, 500))}
              rows={3}
              // fontSize 16, not 14 — iOS auto-zooms on focus below 16 and never
              // restores the scale on blur. Same floor as .typed-inp / .player-inp.
              style={{width:"100%",padding:"12px 14px",fontSize:16,borderRadius:10,border:"1px solid var(--border)",background:"var(--s2)",color:"var(--t1)",resize:"vertical",fontFamily:"inherit",marginBottom:16}}
            />
            <div style={{display:"flex",gap:8}}>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                disabled={submitting}
                style={{flex:1,padding:"14px",background:"var(--s2)",border:"1px solid var(--border)",color:"var(--t2)",fontSize:15,fontWeight:600,cursor:submitting?"not-allowed":"pointer",borderRadius:999,boxShadow:"0 8px 22px -8px rgba(88,204,2,0.55)",opacity:submitting?0.5:1}}
              >{t("st.cancel")}</button>
              <button
                type="button"
                onClick={handleReportSubmit}
                disabled={submitting}
                style={{flex:1,padding:"14px",background:"var(--accent)",border:"none",color:"#000",fontSize:15,fontWeight:700,cursor:submitting?"not-allowed":"pointer",borderRadius:999,boxShadow:"0 8px 22px -8px rgba(88,204,2,0.55)",opacity:submitting?0.6:1}}
              >{t(submitting ? "pf.submitting" : "pf.submit")}</button>
            </div>
          </div>
        </div>
      )}

      {/* Sprint #84 AAA3 — Block confirm modal */}
      {blockConfirmOpen && (
        <div
          style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:1000,display:"flex",alignItems:"flex-end"}}
          onClick={() => !submitting && setBlockConfirmOpen(false)}
        >
          <div
            ref={blockRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t("pf.blockAria", { name: username })}
            style={{width:"100%",background:"var(--bg)",borderRadius:"16px 16px 0 0",padding:"24px 20px calc(28px + env(safe-area-inset-bottom, 20px))"}}
            onClick={e => e.stopPropagation()}
          >
            <div style={{fontSize:18,fontWeight:800,marginBottom:8,color:"var(--t1)"}}>{rich(t("pf.blockQ"), { name: username })}</div>
            <div style={{fontSize:14,color:"var(--t3)",marginBottom:20,lineHeight:1.5}}>{t("pf.blockBody")}</div>
            <div style={{display:"flex",gap:8}}>
              <button
                type="button"
                onClick={() => setBlockConfirmOpen(false)}
                disabled={submitting}
                style={{flex:1,padding:"14px",background:"var(--s2)",border:"1px solid var(--border)",color:"var(--t2)",fontSize:15,fontWeight:600,cursor:submitting?"not-allowed":"pointer",borderRadius:12,opacity:submitting?0.5:1}}
              >{t("st.cancel")}</button>
              <button
                type="button"
                onClick={handleBlock}
                disabled={submitting}
                style={{flex:1,padding:"14px",background:"#d32f2f",border:"none",color:"#fff",fontSize:15,fontWeight:700,cursor:submitting?"not-allowed":"pointer",borderRadius:12,opacity:submitting?0.6:1}}
              >{t(submitting ? "pf.blocking" : "pf.blockBtn")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export const FriendProfileScreen = React.memo(FriendProfileScreenImpl);

// ─── BLOCKED USERS SCREEN ─────────────────────────────────────────────────────
// Sprint #84 AAA3. Settings → Account → Blocked users. Lists everyone the
// current user has blocked, with an Unblock button per row. Empty state
// shows "No blocked users." The RLS on user_blocks already restricts the
// SELECT to blocker_id = auth.uid(), so the raw query is safe.
function BlockedUsersScreenImpl({ onBack, onToast }) {
  const t = useT();
  const [rows, setRows] = useState(null); // null = loading, [] = empty, [...] = list
  const toast = onToast || (() => {});
  const load = useCallback(async () => {
    setRows(null);
    const { data: blocks, error: bErr } = await supabase
      .from('user_blocks')
      .select('blocked_id, created_at')
      .order('created_at', { ascending: false });
    if (bErr || !Array.isArray(blocks) || blocks.length === 0) {
      setRows([]);
      return;
    }
    const ids = blocks.map(b => b.blocked_id);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, avatar_id')
      .in('id', ids);
    const map = new Map((profiles || []).map(p => [p.id, p]));
    setRows(blocks.map(b => ({
      id: b.blocked_id,
      username: map.get(b.blocked_id)?.username || tl("pf.unknown"),
      avatar: map.get(b.blocked_id)?.avatar_id,
    })));
  }, []);
  useEffect(() => { load(); }, [load]);

  const handleUnblock = async (id) => {
    const { error } = await unblockUser(id);
    if (error) { toast(t("pf.unblockFail")); return; }
    window.dispatchEvent(new Event('biq:blocks-changed'));
    toast(t("pf.unblocked"));
    load();
  };

  return (
    <div className="screen">
      <div className="page-hdr">
        <button className="back-btn" onClick={onBack} aria-label={t("game.back")}><BackArrow /></button>
        <div className="page-title">{t("st.blocked")}</div>
      </div>
      {rows === null ? (
        // Same skeleton pattern as the friends list above — this screen is one
        // tap away from it on the same journey, so the loading states match.
        <div style={{padding:"4px 16px 24px"}} aria-busy="true" aria-label={t("pf.loadingBlocked")}>
          {[0,1,2].map(i => (
            <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"14px 0"}}>
              <div className="skeleton" style={{width:28,height:28,borderRadius:"50%",flexShrink:0}} />
              <div className="skeleton" style={{height:12,width:`${55-i*10}%`,borderRadius:6}} />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div style={{padding:"40px 20px",color:"var(--t3)",textAlign:"center"}}>{t("pf.noBlocked")}</div>
      ) : (
        <div style={{padding:"4px 16px 24px"}}>
          {rows.map(row => (
            <div
              key={row.id}
              style={{display:"flex",alignItems:"center",gap:12,padding:"14px 0",borderBottom:"1px solid var(--border)"}}
            >
              <div style={{width:28,height:28,flexShrink:0}}><ProfilePic value={row.avatar} url={row.photo} name={row.username} /></div>
              <div style={{flex:1,fontSize:15,fontWeight:600,color:"var(--t1)"}}>{row.username}</div>
              <button
                type="button"
                onClick={() => handleUnblock(row.id)}
                style={{padding:"8px 14px",fontSize:13,fontWeight:600,borderRadius:8,border:"1px solid var(--border)",background:"var(--s2)",color:"var(--t1)",cursor:"pointer"}}
              >{t("pf.unblock")}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export const BlockedUsersScreen = React.memo(BlockedUsersScreenImpl);

// ─── THE SIGNED-IN PROFILE ON A PHONE: ITS ROWS (25 Nov 2026) ────────────────
// The badges the phone counts, offers and draws: the ones a player can win,
// in the wall's own order. Globetrotter is drawn on the wide window's grid but
// computeBadges has no rule that awards it, so "7 of 12" promised a twelfth
// nobody could get, and with the other eleven held it stood as the nearest
// badge for ever. The set is asked of computeBadges (lib/profileNext.js,
// awardableBadges), so a badge that gets a rule later appears here by itself.
// The wide window's grid and a not-signed-in player's keep all of BADGE_DEFS.
const PHONE_BADGES = (() => { const can = new Set(awardableBadges(BADGE_DEFS.map((b) => b[0]))); return BADGE_DEFS.filter((b) => can.has(b[0])); })();
const PHONE_BADGE_IDS = PHONE_BADGES.map((b) => b[0]);
// "r,g,b" of a hex, for a wash.
const rgbOf = (hex) => { const n = parseInt(String(hex).slice(1), 16); return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`; };

// One row of Home's kit, as the not-signed-in Profile already draws its one
// row (guestProfile.css): a 46px well in the row's own colour, one line of
// title, one grey line, and at the end either a soft pill ("play this now") or
// a grey arrow ("this takes you somewhere"). The whole row is the tap.
// `words`: the grey line is a sentence ("5-day streak"), not a figure, so it is
// not set in tabular figures (Inter's tabular hyphen opens a gap in a word).
// `sub` as a string is cut at " · " (lib/rowLine.jsx: on a narrow phone the
// second piece gives way); pass an element to keep a line whole.
function KitRow({ Icon, ink, rgb, title, sub, words, onTap, pill, ariaLabel }) {
  const style = { "--mode": ink, "--mode-rgb": rgb };
  const body = (
    <>
      <span className="t7s-icon" aria-hidden="true"><Icon size={22} strokeWidth={2} /></span>
      <span className="t7s-body">
        <span className="t7s-title"><span className="t7s-name">{title}</span></span>
        {sub ? <span className={words ? "t7s-sub is-words" : "t7s-sub"}>{typeof sub === "string" ? rowLine(sub) : sub}</span> : null}
      </span>
      {pill ? <span className="t7s-cta">{pill}</span> : onTap ? <span className="mp-row-chev" aria-hidden="true"><ChevronRight size={18} strokeWidth={2.4} /></span> : null}
    </>
  );
  return onTap
    ? <button type="button" className="todays-seven-secondary" style={style} onClick={onTap} aria-label={ariaLabel}>{body}</button>
    : <div className="todays-seven-secondary is-still" style={style}>{body}</div>;
}

// The screen behind the Mates card's "Add a mate" row: everything the friends
// block does on a wide window, in the kit. Find a player by username and ask
// them; answer a request (Accept, Decline); take back one of your own
// (Cancel); and your mates, each opening their profile (where Report and
// Block live, as before) with Challenge beside them. Nothing was dropped on
// the way here; the table itself is the Mates card on the page before.
// The row that leads here says "Add a mate" under MATES, so the field and the
// list's heading say mates too (sp.findMate, sp.yourMates); the wide window's
// block keeps its own words.
// It draws what useFriends holds, so the wide window's block and this one
// can never disagree.
function MatesManage({ fr, userId, onChallenge, onOpenFriend, onShareProfile }) {
  const t = useT();
  const { search, setSearch, results, searching, loading, loadError, incoming, outgoing, accepted, loadFriendships, sendRequest, setStatus, cancelRequest } = fr;
  const otherOf = (f) => (f.requester_id === userId ? f.addressee : f.requester);
  const score = (p) => t("pf.score", { n: (p.total_score || 0).toLocaleString(fmtLocale()) });
  const person = (p, sub) => (
    <>
      <span className="sp-who" aria-hidden="true"><ProfilePic value={p.avatar} url={p.photo} name={p.username} /></span>
      <span className="t7s-body">
        <MateRowName name={p.username} />
        {sub ? <span className="t7s-sub">{rowLine(sub)}</span> : null}
      </span>
    </>
  );
  return (
    <>
      {/* 16px in the field: iOS zooms the page under it. */}
      <label className="sp-field">
        <Search size={18} strokeWidth={2.2} aria-hidden="true" />
        <input type="search" inputMode="search" autoCorrect="off" autoCapitalize="none" placeholder={t("sp.findMate")} aria-label={t("sp.findMate")} value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      {search.trim().length >= 2 && (
        searching ? <p className="sp-note">{t("pf.searching")}</p>
        : results.length === 0 ? <p className="sp-note">{t("pf.none")}<span>{t("pf.noneTip")}</span></p>
        : (
          <section className="gp-list sp-gap">
            {results.map((r) => (
              <div key={r.id} className="todays-seven-secondary mp-row">
                {person(r, score(r))}
                <button type="button" className="t7s-cta" onClick={() => sendRequest(r)}>{t("pf.add")}</button>
              </div>
            ))}
          </section>
        )
      )}

      {incoming.length > 0 && (
        <>
          <div className="home-section-title">{t("pf.incoming")}</div>
          <section className="gp-list">
            {incoming.map((f) => {
              const p = otherOf(f);
              if (!p) return null;
              return (
                <div key={f.id} className="todays-seven-secondary mp-row">
                  {person(p, score(p))}
                  <button type="button" className="t7s-cta" onClick={() => setStatus(f.id, "accepted")}>{t("pf.accept")}</button>
                  {/* A round cross, not a second worded pill: "Aceptar" and "Rechazar"
                      side by side left a 320px phone room for one letter of the name. */}
                  <button type="button" className="t7s-cta sp-quiet sp-no" onClick={() => setStatus(f.id, "declined")} aria-label={t("pf.decline")}><X size={17} strokeWidth={2.6} aria-hidden="true" /></button>
                </div>
              );
            })}
          </section>
        </>
      )}

      {outgoing.length > 0 && (
        <>
          <div className="home-section-title">{t("pf.pending")}</div>
          <section className="gp-list">
            {outgoing.map((f) => {
              const p = otherOf(f);
              if (!p) return null;
              return (
                <div key={f.id} className="todays-seven-secondary mp-row">
                  {person(p, t("pf.pendingDots"))}
                  <button type="button" className="t7s-cta sp-quiet" onClick={() => cancelRequest(f.id)} aria-label={t("pf.cancelReq")}>{t("st.cancel")}</button>
                </div>
              );
            })}
          </section>
        </>
      )}

      <div className="home-section-title">{t("sp.yourMates")}{accepted.length > 0 ? ` · ${accepted.length}` : ""}</div>
      {loading && accepted.length === 0 ? (
        <section className="gp-list" aria-busy="true" aria-label={t("pf.loadingFriends")}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="todays-seven-secondary is-still">
              <span className="sp-who skeleton" />
              <span className="t7s-body"><span className="skeleton" style={{ height: 12, width: `${55 - i * 10}%`, borderRadius: 6 }} /><span className="skeleton" style={{ height: 9, width: `${35 - i * 5}%`, borderRadius: 6 }} /></span>
            </div>
          ))}
        </section>
      ) : (
        <>
          {/* A failed load is not "no mates": say so, and offer the load again.
              Mates from an earlier load stay listed under it, as they did. */}
          {loadError && (
            <section className="gp-list">
              <div className="todays-seven-secondary mp-row">
                <span className="t7s-body"><span className="sp-fail">{t("pf.loadFail")}</span></span>
                <button type="button" className="t7s-cta sp-quiet" onClick={loadFriendships}>{t("pf.retry")}</button>
              </div>
            </section>
          )}
          {!loadError && accepted.length === 0 && (
            <section className="gp-list">
              <div className="todays-seven-secondary mp-row">
                <span className="sp-who sp-plus" aria-hidden="true"><Plus size={18} strokeWidth={2.1} /></span>
                <span className="t7s-body"><span className="t7s-title"><span className="t7s-name">{t("pf.noFriends")}</span></span></span>
                <button type="button" className="t7s-cta" onClick={onShareProfile}>{t("home.mp.invite")}</button>
              </div>
            </section>
          )}
          {accepted.length > 0 && (
            <section className={loadError ? "gp-list sp-gap" : "gp-list"}>
              {accepted.map((f) => {
                const p = otherOf(f);
                if (!p) return null;
                return (
                  <div key={f.id} className="todays-seven-secondary mp-row">
                    <button type="button" className="mp-row-open" onClick={() => onOpenFriend && onOpenFriend(p)} aria-label={t("pf.view", { name: p.username })}>
                      {person(p, score(p))}
                    </button>
                    <button type="button" className="t7s-cta sp-quiet" onClick={() => onChallenge && onChallenge(p)}>{t("pf.challenge")}</button>
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}
    </>
  );
}

// ─── PROFILE SCREEN ───────────────────────────────────────────────────────────
function ProfileScreenImpl({ profile, setProfile, stats, xp, loginStreak, bestLoginStreak, level: levelProp, earnedBadges, onShareProfile, onSaveCard, onShowWeekly, onToast, onChallenge, onOpenFriend, onPlayDaily, onPlayLeague, onSetCardLeague, nameEditNonce, isActiveTab = true, openDailies }) {
  // Declared first: saveName (well above where this used to sit) calls it.
  // Sprint #71 MM1: fall back to the app-wide toast bus instead of the
  // native window.alert dialog if no onToast prop was provided. In
  // practice every caller passes onToast — this is defensive.
  const toast = onToast || ((m) => { try { window.dispatchEvent(new CustomEvent('biq:show-toast', { detail: String(m) })); } catch {} });
  const t = useT();
  const { user, profile: authProfile, isGuest, isAnonUser, uploadAvatar, exitGuestMode, openAuthPrompt } = useAuth();
  // The mates seat reads navigator.onLine as it draws, and going offline or
  // back online draws nothing by itself: a load that failed online kept "Could
  // not load" on a flight (found 2 Dec 2026). Draw again when either happens.
  // A reducer, not useState: the golden test addresses this component's
  // useState calls by their order (i18n-screens.scenarios.js).
  const [, redraw] = React.useReducer((n) => n + 1, 0);
  useEffect(() => {
    window.addEventListener("online", redraw);
    window.addEventListener("offline", redraw);
    return () => { window.removeEventListener("online", redraw); window.removeEventListener("offline", redraw); };
  }, []);
  // ── A PLAYER WHO IS NOT SIGNED IN (25 Nov 2026) ────────────────────────────
  // Alex, in the simulator as a guest: "the sign in or profile tab has to make
  // a btter impression for first timers by the way, the green profile default
  // avatar in there too looks bad. the hectice sign in pill tab looks bad, we
  // got to make some improvements here to get more signed in users"; "a better
  // more organized and orderly, minimalist but intriguing tab"; "i want them
  // to know they will get that fifa card style thing that we have"; of a
  // version with a big gold "Locked": "locked is WAY too big here, writing and
  // lock"; of the last drawing: "good, build when ready please"
  // (ball-iq-audit/2026-11-24/finish/guest-profile-6.png).
  //
  // So this screen is four things for them, top to bottom: the gear; their
  // card in the gold card's own style, not yet unlocked, counting down the ten
  // answers that unlock it; one row for today's next open daily; and the
  // account: one solid green button and one line with "Sign in" in it.
  // Gone for them: the "?" over "ANSWER 10 TO GET RATED" and the dashes, the
  // green default face in its white ring, the framed "Saved on this phone
  // only" row with its small grey pill, the "No stats yet" box, the one-time
  // EXAMPLE pop-up, and the journey ladder and badges until there is something
  // in them. Once the ten answers are in, the card is the real one in its own
  // tier's colours; what they have earned (the share button, the scouting
  // report, the journey, badges) follows the account button as it did.
  //
  // ⚠️ ONLY THIS STATE. That morning the signed-in Profile was not approved
  // (Alex: "signed in profile I am not sure yet, needs more work I think"),
  // so every change for this state is behind `guestView`. Later the same day
  // he approved a drawing of the signed-in one ("Yes, build it") and it was
  // built beside this, on the same kit: the note at `sub` below has it. The
  // two share a card component and a stylesheet's classes, never a branch.
  // A wide screen (the >=1024 layout) hides this column and keeps its own
  // cards, as before. Sign-in is the same call the old row made.
  const guestView = !user || isGuest || isAnonUser;
  const openAccount = () => { try { openAuthPrompt?.(isAnonUser ? 'upgrade' : 'save'); } catch {} };
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const [uploading, setUploading] = useState(false);
  // Recalibration note — shown once per device after the 2026-09-09 scale change.
  const [recalSeen, setRecalSeen] = useState(() => { if (RECAL_NOTE_EXPIRED) return true; try { return localStorage.getItem(RECAL_KEY) === "1"; } catch { return true; } });
  // THE LEAGUE SLOT IS THE ONLY CHANGEABLE FACE — see pickLeagueFace. Auto by
  // default (it already serves 27% of players a non-EPL league); this is for
  // the ones it cannot reach, above all the 7% who have answered no league
  // question at all and get the Premier League by pure fallback.
  const [leaguePickerOpen, setLeaguePickerOpen] = useState(false);
  const leaguePickerRef = useRef(null);
  useModalA11y({ isOpen: leaguePickerOpen, onClose: () => setLeaguePickerOpen(false), ref: leaguePickerRef });
  const pinnedLeague = stats?.cardLeague;
  const chooseLeague = useCallback((cat) => {
    setLeaguePickerOpen(false);
    if (onSetCardLeague) onSetCardLeague(cat);
  }, [onSetCardLeague]);
  const dismissRecal = useCallback(() => { setRecalSeen(true); try { localStorage.setItem(RECAL_KEY, "1"); } catch { /* storage unavailable: shows again, harmless */ } }, []);
  const [pendingCrop, setPendingCrop] = useState(null); // File awaiting crop
  // 1.0.2: when a user picks an emoji avatar while a previously-uploaded photo
  // (avatar_url) still exists on authProfile, the photo would keep winning the
  // display and the emoji "wouldn't change". This flag flips the card to show
  // the freshly-picked emoji immediately; we also clear avatar_url server-side
  // so it stays consistent after the next authProfile refetch. Reset to false
  // when a new photo upload succeeds.
  // ── "HERE IS WHAT YOU ARE PLAYING FOR" ─────────────────────────────────────
  // Alex's idea, and a better answer to the empty profile than anything I
  // proposed: a first-timer sees an EXAMPLE elite card before they see their own
  // blank one, and can X it away.
  //
  // ⚠️ The one rule this must not break. The bug fixed earlier today was a
  // fabricated 64 presented as the visitor's OWN rating. A sample card that looks
  // like a real card recreates that in a worse form, so this one is unmistakably
  // an example: it carries an EXAMPLE ribbon, a name that is obviously not yours,
  // and a line saying whose it is. Aspiration, never a claim about you.
  //
  // The dismiss flag is a UX flag, not user data, so per
  // feedback_phase_b_clear_list_principle it stays OUT of
  // USER_SCOPED_STATIC_KEYS — same treatment as biq_modes_seen and
  // biq_install_dismissed. Signing out should not re-pitch it on your own phone.
  const SAMPLE_KEY = 'biq_sample_card_dismissed';
  const [sampleDismissed, setSampleDismissed] = useState(() => {
    try { return localStorage.getItem(SAMPLE_KEY) === '1'; } catch { return true; }
  });
  const dismissSample = useCallback(() => {
    setSampleDismissed(true);
    try { localStorage.setItem(SAMPLE_KEY, '1'); } catch { /* Safari private mode */ }
  }, []);
  // "Start building mine" used to be wired to dismissSample — byte-identical to
  // the X button beside it. A first-timer pressed a button promising to start
  // something and got a closed dialog and a blank card. Same defect as the
  // onboarding "Let's play", found the same day on the simulator.
  //
  // It launches DAILY 7, not Footle, because of what the modal just promised:
  // "every answer you get right moves a rating". The six ratings are fed by
  // catStats, which only MCQ answers write — Footle writes wordle_state and
  // would move nothing. Routing the retention engine here would be the better
  // growth bet and the worse honesty bet; the copy decides it.
  //
  // 2026-10-05: the label now SAYS that. "Start building mine" read as "close
  // this and show me my card", and a first-time visitor who pressed it was
  // dropped into a seven-question round with no warning (product walkthrough,
  // shots j6-04, j6-05). The behaviour above stays; the button names it. The
  // close target also grew from 32 to 44px, the size every other close has.
  const startBuildingCard = useCallback(() => {
    dismissSample();
    onPlayDaily?.();
  }, [dismissSample, onPlayDaily]);
  // ⚠️ This dialog was the odd one out: 19 of the app's 20 role="dialog" nodes
  // already run useModalA11y, and this one declared aria-modal="true" without
  // it — which is the worst of both worlds. aria-modal tells assistive tech to
  // hide everything else on the page, so a screen-reader user was left inside
  // a dialog that never received focus, with no Escape and no Tab trap: the
  // rest of the document hidden and nothing reachable.
  const sampleRef = useRef(null);

  useModalA11y({ isOpen: !sampleDismissed, onClose: dismissSample, ref: sampleRef });

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  // Optimistic name override — the card normally shows the SERVER username
  // (authProfile), which lags a save by a Supabase round-trip + auth refresh;
  // this makes the new name appear instantly on save.
  const [pendingName, setPendingName] = useState(null);
  const fileInputRef = useRef(null);
  // Self-review (K2): handleCropConfirm could fire setUploading on the
  // unmounted component if upload completes after the user navigates
  // away from the Profile tab. Same pattern as CropModal F2.
  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);
  // Auth profile is fetched async after `user` resolves — show a skeleton in
  // that gap so a returning user doesn't briefly see "Player".
  const authLoading = !!user && !authProfile;
  const localName = (profile?.name || "").trim();
  // Sprint #100 follow-up (1.0.2): mirror HomeScreen's isDefaultName so the two
  // screens agree on what counts as a "real" name. The server's default
  // usernames (Player, player_xxxxx from Apple Hide-My-Email / missing-name
  // sign-ups) are NOT real names — they must still trigger the set-your-name
  // CTA and open the editor pre-filled blank. Before this, ProfileScreen
  // treated player_xxxxx as a valid username, so the home "Tap to set your
  // name" CTA navigated here but the editor never opened (the nonce effect's
  // showNameCTA gate saw hasUsername=true and bailed).
  const isDefaultName = (n) => { const t = (n || "").trim(); return !t || t === "Player" || /^player_/i.test(t); };
  const realUsername = !isDefaultName(authProfile?.username) ? authProfile.username : null;
  const realLocalName = !isDefaultName(localName) ? localName : null;
  // What we show on the card + pre-fill into the editor. Server name wins over
  // a local one; both fall back to "" so a default-named user edits from blank.
  // ONE NAME FOR A GUEST (11 Nov 2026). A guest in a league or an online room
  // already plays under a name the app made for them ("Wonder Keeper 25");
  // this card said "Set your name" beside it, as if they had none. The card
  // now shows that same name, and a rename here is carried to the league.
  const guestName = (isGuest || isAnonUser) ? peekGuestDisplayName() : "";
  const currentName = pendingName || realUsername || realLocalName || guestName || "";
  const hasUsername = !!realUsername || !!pendingName;
  // Drop the optimistic override once the server echoes the new name back (or
  // keep it if offline — local-first, the name still shows).
  useEffect(() => {
    if (pendingName != null && authProfile?.username === pendingName) setPendingName(null);
  }, [authProfile?.username, pendingName]);
  const showNameCTA = !authLoading && !hasUsername && !realLocalName && !guestName;
  const startNameEdit = () => {
    // Pre-fill with the current real name so a signed-in user *edits* their
    // username instead of retyping from scratch; default names start blank.
    setNameDraft(currentName);
    setEditingName(true);
  };
  /**
   * @param {boolean} fromBlur  true when the user tapped away rather than
   *   confirming. A rejected value must never be able to trap them in the
   *   editor — see the note below.
   *
   * ⚠️ TWO BUGS HERE, both found by scouting report #4 and both live.
   *
   * 1. THIS EDITOR AND THE SIGNUP MODAL DISAGREED ABOUT SPACES.
   *    UsernameSetupModal accepts them and collapses internal runs
   *    (`draft.trim().replace(/\s+/g, " ")`), deliberately, so the stored value
   *    matches what the silent auto-derive would have written. This screen
   *    rejected them outright. So the modal would hand someone "Alex Brynolsen"
   *    and their own profile would then refuse it — while the modal's body copy
   *    promises "You can change it later in your profile." Now normalised the
   *    same way, in one place, so the two cannot drift again.
   *
   * 2. EVERY REJECTION PATH TRAPPED THE USER. The whitespace and profanity
   *    branches returned WITHOUT `setEditingName(false)`, and both inputs wire
   *    `onBlur={() => saveName(true)}` — so tapping away re-ran the validation, re-toasted,
   *    and put focus straight back. Escape is wired, but a phone has no Escape
   *    key: on mobile this was inescapable short of leaving the screen. A
   *    rejection now still CLOSES on blur (reverting the draft), and only holds
   *    the editor open when the user actively pressed Enter and can see why.
   */
  const saveName = (fromBlur = false) => {
    // Collapse internal runs to match UsernameSetupModal exactly.
    const v = nameDraft.trim().replace(/\s+/g, " ");
    // Empty draft = cancel, never blank-save the name. Protects against a
    // stray tap-away/blur (onBlur fires saveName) wiping an existing username.
    if (!v) { setEditingName(false); return; }
    // A rejected value must not hold the editor hostage on tap-away.
    const reject = (msg) => {
      toast(msg);
      if (fromBlur) { setNameDraft(currentName); setEditingName(false); }
    };
    // Sprint #84 AAA2: username profanity gate. SQL trigger
    // profiles_profanity_check is the bypass-proof backstop; the client
    // check just gives a fast inline error without a Supabase round-trip
    // (the local profile name update is skipped too so the bad value
    // doesn't appear in the UI for a frame before the toast fires).
    if (v && isProfaneUsername(v)) {
      reject(t("pf.badName"));
      return;
    }
    setPendingName(v);
    setProfile(p => ({ ...p, name: v }));
    setEditingName(false);
    // The same name in the next room, and in the league tables they are in
    // (a quiet call: no league, no session or no network changes nothing).
    if (isGuest || isAnonUser) setGuestDisplayName(v);
    let inLeague = false; try { inLeague = localStorage.getItem('biq_league_member') === '1'; } catch { /* private mode */ }
    if (user && inLeague) import('../lib/leagues.js').then((m) => m.renameInMyLeagues(v)).catch(() => {});
    // Mirror the change up to Supabase so leaderboards and other devices
    // see the new username. Guests stay local-only.
    if (v && user && !isGuest) {
      supabase.from('profiles').update({ username: v }).eq('id', user.id).then(({ error }) => {
        if (error) toast(tl("pf.syncFail"));
      }).catch(() => {
        toast(tl("pf.syncFail"));
      });
    }
  };
  // Open the inline editor when the home greeting tells us to.
  useEffect(() => {
    if (nameEditNonce && (showNameCTA || (guestName && !realLocalName && !hasUsername))) startNameEdit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nameEditNonce]);
  // Phase 6a Item 4: tap a badge to expand its detail card below the
  // grid. Tap the same badge again to close. State is local to this
  // screen — no persistence across navigations.
  const [selectedBadgeId, setSelectedBadgeId] = useState(null);
  // ── A SIGNED-IN PLAYER ON A PHONE (25 Nov 2026) ───────────────────────────
  // Alex, of the signed-in Profile after the guest one was built: "signed in
  // profile I am not sure yet, needs more work I think"; of the scouting
  // report: "This has to have value for the players, do they care about their
  // accuracy, daystreak and longest run? I do not really think so? What do
  // players want here?"; of the started mates table: "this i really liked
  // actually a lot. perhaps that should be at the top, right under the card
  // for people who do not have any mates yet?"; of the eighth drawing: "Yes,
  // build it" (ball-iq-audit/2026-11-24/finish/profile-signed-in-8.png; the
  // ladder is the right phone of profile-signed-in-4.png).
  //
  // So under 1024 wide a signed-in player gets, top to bottom: the card with
  // "Share my card" inside it; MATES, where they stand among their friends on
  // rating (alone: their own row and one empty seat); NEXT UP, three rows
  // (the next rank, the nearest badge, the weakest area with a Play); one
  // Badges row; and the store link as a grey line of text. Gone from that
  // page: the scouting report (accuracy, day streak, best run), the ladder
  // drawn in full, "Top N%", the friends block and the badge grid. The ladder,
  // the badge wall and everything the friends block did are one tap away,
  // each as a screen of its own in this tab with a back arrow: `sub` names
  // the one that is open.
  //
  // ⚠️ ONLY THAT STATE. A player who is not signed in keeps the screen built
  // for them (guestView, above), and a wide window keeps its two columns: the
  // phone column (.profile-mobile-identity) is hidden there, and the column
  // under it carries .pd-wide-only for a signed-in player, which app.css shows
  // exactly where it shows .pd-left. Declared last among this screen's
  // useState calls, so the golden render's positions (0 to 9) have not moved.
  const [sub, setSub] = useState(null); // null | "ladder" | "badges" | "mates"
  const fr = useFriends({ userId: (user && !isGuest) ? user.id : null, onToast });
  // A mate's rating is a sum over their whole record: worked out when the
  // list changes, not on every render of this screen.
  const mateRows = useMemo(() => fr.accepted
    .map((f) => (f.requester_id === user?.id ? f.addressee : f.requester))
    .filter(Boolean)
    .map((p) => ({ id: p.id, username: p.username, avatar: p.avatar, photo: p.photo, rating: mateRating(p), score: p.total_score || 0 })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fr.friendships, fr.blockMask, user?.id]);
  const subRef = useRef(null);
  const wallDetailRef = useRef(null);
  const subScroll = useRef(0);
  const activeTabRef = useRef(isActiveTab);
  activeTabRef.current = isActiveTab;
  const openSub = useCallback((name) => { try { subScroll.current = window.scrollY || 0; } catch { /* no window */ } setSub(name); }, []);
  const closeSub = useCallback(() => setSub(null), []);
  const subOpen = !!sub && !guestView && isActiveTab;
  // Android's back button, the iOS edge swipe and Escape close the open
  // screen before anything else happens: the same hook every sheet uses, so
  // App.jsx's back handler (closeTopModal) finds it with no code of its own.
  // The focus goes to the screen itself, not to its first control.
  useModalA11y({ isOpen: subOpen, onClose: closeSub, ref: subRef, focusContainer: true });
  // Another tab is tapped while one is open (or the player signs out): the
  // Profile is its first page again on return.
  useEffect(() => { if ((!isActiveTab || guestView) && sub) setSub(null); }, [isActiveTab, guestView, sub]);
  // While one is open the strip over the tab (App.jsx's bell and gear) steps
  // aside for its back arrow (signedProfile.css, html.pf-sub), the page starts
  // at its top, and closing it puts the Profile back where the player left it.
  // This screen is mounted only while the tabs are on show, so the class can
  // never outlive it.
  useEffect(() => {
    if (!subOpen) return undefined;
    const root = document.documentElement;
    root.classList.add("pf-sub");
    try { window.scrollTo(0, 0); } catch { /* no window */ }
    return () => {
      root.classList.remove("pf-sub");
      if (!mountedRef.current || !activeTabRef.current) return;
      const y = subScroll.current;
      try { window.requestAnimationFrame(() => { if (mountedRef.current && activeTabRef.current) window.scrollTo(0, y); }); } catch { /* no window */ }
    };
  }, [subOpen]);
  // ⚠️ REVEAL IT. The detail card renders BELOW a 12-tile grid at the very
  // bottom of the longest screen in the app, so tapping a badge painted its
  // explanation off-screen behind the tab bar — the tap looked inert and only
  // the selection ring told you anything had happened. Same class as the Trail
  // keyboard reveal. `nearest` leaves an already-visible card alone; the
  // clearance for the nav bar is scroll-margin-bottom on .badge-detail-card.
  const badgeDetailRef = useRef(null);
  useEffect(() => {
    if (!selectedBadgeId) return;
    // Two places can show a badge's detail (the wide window's grid, the phone's
    // badge wall); only one of them is on screen.
    const el = [wallDetailRef.current, badgeDetailRef.current].find((n) => n && n.offsetParent !== null) || badgeDetailRef.current;
    if (!el || typeof el.scrollIntoView !== "function") return;
    let reduced = false;
    try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* no matchMedia */ }
    el.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [selectedBadgeId, sub]);
  // Prefer memoized values from the parent; fall back for any legacy caller.
  const level = levelProp || getLevelInfo(xp).level;
  // Same best-streak rule as AppInner's earnedBadges memo — streak badges never un-earn.
  const earned = earnedBadges || computeBadges(stats, xp, Math.max(bestLoginStreak || 0, loginStreak || 0));
  const iq = stats.bestIQ || null;
  const pctile = iq ? iqPercentile(iq) : null;
  const avatarUrl = authProfile?.avatar_url || null;
  // Show the uploaded photo only when it hasn't been overridden by a fresh
  // emoji pick this session. Emoji itself is local-first (the just-picked value
  // ⚠️ SERVER FIRST — this card used to read the local copy first and disagreed
  // with the Online tab (see lib/currentAvatar.js).
  // Was `!!avatarUrl && !emojiOverridesPhoto` — the override existed so a
  // chosen emoji could beat an uploaded photo. With the emoji set gone there
  // is nothing left to beat it.
  const showPhoto = !!avatarUrl;
  const displayEmoji = <ProfilePic value={currentAvatarId(authProfile, profile)} url={authProfile?.avatar_url || profile?.photo} name={profile?.name || authProfile?.username} />;

  const openAvatarPicker = () => {
    if (uploading || authLoading) return;
    if (user && !isGuest) { setShowAvatarMenu(true); return; }
    // Guests have nowhere to upload TO — the photo is stored against a user id.
    // But a control that does NOTHING when tapped is just a broken control, and
    // this one is tapped by someone actively trying to personalise their
    // profile. That is the best possible moment to ask them to sign up, so it
    // opens the auth prompt instead of silently swallowing the tap.
    try { openAuthPrompt?.('save'); } catch { /* auth UI is optional here */ }
  };

  const pickFromLibrary = () => {
    setShowAvatarMenu(false);
    fileInputRef.current?.click();
  };

  const handleFileChosen = (e) => {
    const file = e.target.files && e.target.files[0];
    // Reset the input so selecting the same file again still triggers onChange
    if (e.target) e.target.value = "";
    if (!file) return;
    if (!uploadAvatar) { toast(t("pf.noUpload")); return; }
    // Primary gate against tab-crashes on low-RAM devices: reject large
    // files before CropModal opens, since URL.createObjectURL + <img>
    // decode + cropperjs canvas operate at full source resolution and
    // can OOM on a 30-50MB iPhone "Original" photo. uploadAvatar has a
    // matching defensive check for any caller that bypasses cropping.
    if (file.size > 10 * 1024 * 1024) {
      toast(t("pf.tooBig"));
      return;
    }
    // Defer upload — route through the crop modal first
    setPendingCrop(file);
  };

  const handleCropCancel = () => {
    setPendingCrop(null);
  };

  // The face on a not-signed-in player's card: a ring in the card's own gold
  // (or its tier's colour once unlocked) round a shirt in outline, no fill. It
  // was the green default disc in a white ring (Alex: "the green profile
  // default avatar in there too looks bad"). A tap does what a tap on the old
  // face did; an invite-link player's uploaded photo still shows.
  const guestFace = (size, accent) => (
    <button type="button" className="gp-face" onClick={openAvatarPicker} aria-label={t("pf.editPhoto")} style={{ width: size, height: size, "--gp-ring": tint(accent, 0.5), "--gp-ink": accent, ...(authLoading ? { opacity: 0.4 } : null) }}>
      {uploading ? (
        <span className="avatar-spinner" aria-label={t("pf.uploading")} />
      ) : showPhoto ? (
        <img crossOrigin="anonymous" src={avatarUrl} alt={currentName ? t("pf.avatarOf", { name: currentName }) : t("pf.avatar")} onError={(e) => { e.currentTarget.style.display = "none"; }} />
      ) : (
        <Shirt size={Math.round(size * 0.47)} strokeWidth={1.9} aria-hidden="true" />
      )}
    </button>
  );

  const handleCropConfirm = async (blob) => {
    setPendingCrop(null);
    if (!blob) return;
    setUploading(true);
    try {
      const result = await uploadAvatar(blob);
      if (result?.error) {
        toast(tl("pf.upFail"));
      } else {
        toast(tl("pf.upOk"));
      }
    } catch {
      toast(tl("pf.upFail"));
    } finally {
      // K2: guard setUploading against post-unmount fires.
      if (mountedRef.current) setUploading(false);
    }
  };

  // ── THE SIGNED-IN PHONE COLUMN (25 Nov 2026; the note at `sub` says why) ──
  const num = (n) => Number(n).toLocaleString(fmtLocale());
  // The back arrow of a screen behind a row: a tile where the bell and the
  // gear stand on the page before, in a strip with the shared strip's own
  // measures (it carries its classes), so nothing jumps on the way in or out.
  const backRow = (
    <div className="hdr hdr-guest sp-top">
      <button type="button" className="icon-btn hdr-ic" onClick={closeSub} aria-label={t("game.back")}><ArrowLeft size={22} strokeWidth={2.2} aria-hidden="true" /></button>
    </div>
  );

  // The ladder (drawing 4): the rank held, the XP and a bar to the next rank
  // on a card in the gold card's style, then every rank from LEVELS. The page
  // before shows only what is left to the next one.
  const ladderScreen = () => {
    const l = ladder(xp);
    return (
      <div className="sp sp-sub" ref={subRef} tabIndex={-1} role="region" aria-label={t("pf.journey")}>
        {backRow}
        <section className="gp-card sp-jy">
          <div className="gp-eye">{t("pf.journey")}</div>
          <div className="gp-name">{levelName(l.level.name)}</div>
          <div className="gp-sub">{num(xp)} XP</div>
          <div className="sp-bar" aria-hidden="true"><i style={{ width: `${l.pct}%` }} /></div>
          <div className="sp-bar-note">{l.nextLevel ? t("sp.xpTo", { n: num(l.toGo), name: levelName(l.nextLevel.name) }) : t("sp.topRank")}</div>
        </section>
        <div className="home-section-title">{t("sp.ladder")}</div>
        <section className="gp-list sp-ladder">
          {l.rows.map((r) => (
            <div key={r.name} className={`sp-rung is-${r.state}`}>
              <span className="sp-dot" aria-hidden="true">{r.state === "done" ? <Check size={14} strokeWidth={3} /> : null}</span>
              <span className="sp-rung-body"><b>{levelName(r.name)}</b><i>{num(r.xpNeeded)} XP</i></span>
              {r.state === "cur" ? <em className="is-here">{t("sp.here")}</em> : r.state === "next" ? <em>{t("pf.toGo", { n: num(l.toGo) })}</em> : null}
            </div>
          ))}
        </section>
      </div>
    );
  };

  // The badge wall: the grid the page carried in full, held first, a tap on
  // one for what it takes. Three across, so a name is whole at 11 (a long one
  // takes a second line). Only the badges that can be won (PHONE_BADGES).
  const badgeScreen = () => {
    const held = badgeCount(earned, PHONE_BADGE_IDS);
    const sel = selectedBadgeId ? PHONE_BADGES.find((b) => b[0] === selectedBadgeId) : null;
    const SelIcon = sel ? sel[1] : null;
    return (
      <div className="sp sp-sub" ref={subRef} tabIndex={-1} role="region" aria-label={t("sp.badges")}>
        {backRow}
        <div className="home-section-title">{t("sp.badges")}<span aria-hidden="true"> · </span>{t("sp.nOfM", { n: held.n, m: held.m })}</div>
        <div className="sp-wall">
          {[...PHONE_BADGES].sort((a, b) => (earned.has(a[0]) === earned.has(b[0]) ? 0 : earned.has(a[0]) ? -1 : 1)).map(([id, Icon]) => {
            const name = t(`bd.${id}`);
            const on = earned.has(id);
            const open = selectedBadgeId === id;
            return (
              <button key={id} type="button" className={`sp-badge${on ? " is-earned" : ""}${open ? " is-open" : ""}`}
                onClick={() => setSelectedBadgeId((prev) => (prev === id ? null : id))}
                aria-label={t("pf.badgeAria", { name, s: t(on ? "pf.earned" : "pf.locked") })} aria-expanded={open}>
                <span className="sp-badge-ic" aria-hidden="true"><Icon size={22} strokeWidth={2.1} /></span>
                <span className="sp-badge-name">{name}</span>
              </button>
            );
          })}
        </div>
        {sel && (
          <section className="gp-list sp-gap sp-badge-detail" ref={wallDetailRef}>
            <div className={`todays-seven-secondary is-still${earned.has(sel[0]) ? " is-earned" : ""}`}>
              <span className="t7s-icon" aria-hidden="true"><SelIcon size={22} strokeWidth={2} /></span>
              <span className="t7s-body">
                <span className="t7s-title"><span className="t7s-name">{t(`bd.${sel[0]}`)}</span></span>
                <span className="t7s-sub is-words">{rowLine(t(`bd.${sel[0]}.d`))}</span>
              </span>
              <span className="sp-tag">{earned.has(sel[0]) ? <><Check size={14} strokeWidth={3} aria-hidden="true" />{t("sp.earned")}</> : t("pf.lockedTag")}</span>
            </div>
          </section>
        )}
      </div>
    );
  };

  const matesScreen = () => (
    <div className="sp sp-sub" ref={subRef} tabIndex={-1} role="region" aria-label={t("sp.addMate")}>
      {backRow}
      <MatesManage fr={fr} userId={user?.id} onChallenge={onChallenge} onOpenFriend={onOpenFriend} onShareProfile={onShareProfile} />
    </div>
  );

  const signedPhone = (cardEl, card, rated, v) => {
    if (sub === "ladder") return ladderScreen();
    if (sub === "badges") return badgeScreen();
    if (sub === "mates") return matesScreen();
    // MATES. The player's own row among their mates, best rating first
    // (lib/profileNext.js has the order and why it is the rating). No place is
    // printed until the list has loaded once. The last row is always the
    // empty seat: the row opens the screen that finds and answers people, its
    // pill sends the player's own link straight to the share sheet.
    const me = { id: user?.id, username: currentName || t("pf.you"), avatar: currentAvatarId(authProfile, profile), photo: authProfile?.avatar_url || profile?.photo, rating: rated ? card.overall : null, score: authProfile?.total_score || 0 };
    const table = fr.loaded ? rankMates(me, mateRows) : [{ ...me, isMe: true, place: null }];
    const waiting = fr.incoming.length;
    // A load that failed is not "no mates": the seat says so in grey, and the
    // screen behind it has the whole sentence and a way to try again.
    const loadFailed = !fr.loaded && fr.loadError;
    // Offline it is not a failure (28 Nov 2026): "Could not load" under "Add
    // a mate" read as something broken, on a flight. The seat says when it
    // will be back instead.
    const offlineNow = typeof navigator !== "undefined" && navigator.onLine === false;
    const seatNote = loadFailed ? t(offlineNow ? "sp.matesOffline" : "sp.matesFail") : waiting > 0 ? t("sp.reqWaiting", { count: waiting, n: waiting }) : null;
    // NEXT UP. Things worth a tap, each from the player's own numbers: the
    // next rank and what is left to it, and the weakest rated area with a quiz
    // in it (left out before two areas are rated). The nearest badge used to
    // sit here too; Alex, 2 Dec 2026, on "Survivor · Best 10 of 20": "why do we
    // have the survivor stuff at all there". A collectible read as one of the
    // player's next steps, so it went; the badges stay one tap away below.
    const nr = nextRank(xp);
    const held = badgeCount(earned, PHONE_BADGE_IDS);
    const weak = v.weakest;
    // The area's own colour, lifted until it reads on the card: the Premier
    // League's purple and the Champions League's blue are too dark as they are.
    const weakInk = weak ? inkOn(weak.color) : null;
    return (
      <div className="sp">
        {cardEl}
        {(stats?.totalAnswered || 0) >= MIN_RATED_ANSWERS && !recalSeen && (
          <div className="pd-recal" role="status">
            <span>{rich(t("pf.recal"), { d: recalDate() })}</span>
            <button type="button" className="pd-recal-x" aria-label={t("pf.dismiss")} onClick={dismissRecal}><X size={14} strokeWidth={2.6} aria-hidden="true" /></button>
          </div>
        )}

        <div className="home-section-title">{t("sp.mates")}</div>
        <section className="gp-list sp-mates">
          {table.map((r) => {
            const inner = (
              <>
                <span className="sp-pos">{r.place ?? ""}</span>
                <span className="sp-av" aria-hidden="true"><ProfilePic value={r.avatar} url={r.photo} name={r.username} /></span>
                <span className="sp-mate-name">{r.username}</span>
                {r.rating == null ? <span className="sp-val is-none" aria-label={t("cf.noRating")}>–</span> : <span className="sp-val">{r.rating}</span>}
              </>
            );
            return r.isMe
              ? <div key="me" className="sp-mate is-me">{inner}</div>
              : <button key={r.id} type="button" className="sp-mate" onClick={() => onOpenFriend && onOpenFriend(r)} aria-label={t("pf.view", { name: r.username })}>{inner}</button>;
          })}
          <div className="sp-mate sp-seat">
            <button type="button" className="sp-seat-open" onClick={() => openSub("mates")}>
              <span className="sp-pos">{fr.loaded ? table.length + 1 : ""}</span>
              <span className="sp-av sp-plus" aria-hidden="true"><Plus size={16} strokeWidth={2.1} /></span>
              <span className="sp-seat-body"><b>{t("sp.addMate")}</b>{seatNote ? <i className={loadFailed ? "is-fail" : undefined}>{seatNote}</i> : null}</span>
            </button>
            <button type="button" className="t7s-cta sp-invite" onClick={onShareProfile}>{t("home.mp.invite")}</button>
          </div>
        </section>

        <div className="home-section-title">{t("dd.nextUp")}</div>
        <section className="gp-list">
          <KitRow Icon={Award} ink="#FFC107" rgb="255,193,7" title={levelName(nr.name)}
            sub={nr.top ? t("sp.topRank") : t("pf.toGo", { n: num(nr.toGo) })} onTap={() => openSub("ladder")} />
          {weak && (
            // The area as the card six rows up names it ("CLUBS" there, "Clubs"
            // here), in every language, so the two can be matched by eye; and
            // one piece, so the rating can never be the part that gives way.
            <KitRow Icon={Shield} ink={weakInk} rgb={rgbOf(weakInk)} title={t("pf.needsWork")} sub={<span className="t7s-p">{`${faceWord(weak.abbr)} · ${weak.rating}`}</span>}
              onTap={onPlayLeague ? () => onPlayLeague(weak.cat) : undefined} pill={onPlayLeague ? t("common.play") : undefined}
              ariaLabel={onPlayLeague ? t("pf.playQuiz", { c: compName(weak) }) : undefined} />
          )}
        </section>
        <section className="gp-list sp-gap">
          <KitRow Icon={Medal} ink="var(--t2)" rgb="155,160,184" title={t("sp.badges")} sub={t("sp.nOfM", { n: held.n, m: held.m })}
            onTap={() => { setSelectedBadgeId(null); openSub("badges"); }} />
        </section>

        {/* The store link is one grey line of text (it was a green outlined
            button under Share). The same rule decides it: the app only, since
            a web player has nothing installed to rate, and after five games. */}
        {canRateInStore() && (stats.gamesPlayed || 0) >= 5 && (
          <button type="button" className="sp-rate" onClick={() => { const store = openStoreRating(); loopEvent("rate-link-tap", { surface: "profile", store }); }}>
            {t(ratingStore() === "play" ? "st.rateGp" : "st.rateAs")}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="tab-content profile-screen" style={{background:"var(--bg)"}}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChosen}
        style={{display:"none"}}
      />
      {/* desktop-web-refresh (mock #04): the whole Profile reflows into a
          1.15fr/0.85fr grid at >=1024. Mobile stays byte-identical — the column
          wrappers are display:contents below 1024 (no box), the desktop-only
          cards (.pd-hdr/.pd-left/.profile-col-right) are display:none until the
          reveal, and the mobile identity block hides only at desktop. The
          PWA-standalone killswitch resets all of it. */}
      {/* Desktop (>=1024) page header — hidden on mobile via the .pd-hdr base rule. */}
      <div className="pd-hdr">{t("tab.profile")}</div>
      {/* MAIN column — display:contents on mobile (children flow exactly as
          before), grid-area "main" (left) at desktop. */}
      <div className="profile-col-main">
      {/* ── DESKTOP (>=1024) LEFT column — mock #04. Rating card + League
          ratings grid. Hidden on mobile via the .pd-left base display:none;
          the mobile merged card below carries these on phones instead. Every
          value is wired to the SAME computeCard(stats.catStats, acc) model the
          mobile card + Home rail use — nothing hardcoded. ── */}
      <div className="pd-left">
        {(() => {
          const acc = (stats?.totalAnswered > 0 && (stats.totalCorrect || 0) <= stats.totalAnswered) ? (stats.totalCorrect || 0) / stats.totalAnswered : 0.4;
          const card = computeCard(stats?.catStats || {}, acc, { c: stats?.totalCorrect || 0, a: stats?.totalAnswered || 0 }, pinnedLeague);
          const tierLabel = tierName(card.tier);
          const hasPlayed = (stats?.totalAnswered || 0) >= MIN_RATED_ANSWERS; // a rating needs DATA: ten answered questions (2026-09-06)
          return (
            <div className="pd-rating">
              <div className="pd-rating-eyebrow">{t("pf.rating")}</div>
              <div className="pd-rating-row">
                <button type="button" className="pd-avatar" onClick={openAvatarPicker} aria-label={t("pf.editPhoto")}>
                  {uploading ? (
                    <span className="avatar-spinner" aria-label={t("pf.uploading")} />
                  ) : showPhoto ? (
                    <img crossOrigin="anonymous" src={avatarUrl} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  ) : (
                    displayEmoji
                  )}
                </button>
                <div className="pd-idcol">
                  <div className="pd-nrow">
                    {(authLoading && !currentName) ? (
                      <span className="pd-name" style={{opacity:0.4, animation:"profileSkeletonPulse 1.4s ease-in-out infinite"}}>{t("pf.loading")}</span>
                    ) : editingName ? (
                      <span style={{display:"inline-flex", alignItems:"center", gap:6, maxWidth:"100%"}}>
                        <input className="profile-name-input" style={{textAlign:"left", flex:1, minWidth:0, color:"#fff"}} value={nameDraft} onChange={e => setNameDraft(e.target.value.slice(0, 24))} onKeyDown={e => { if (e.key === "Enter") saveName(); else if (e.key === "Escape") setEditingName(false); }} onBlur={() => saveName(true)} placeholder={t("pf.yourName")} autoFocus aria-label={t("pf.displayName")} />
                        <button type="button" onMouseDown={e => e.preventDefault()} onClick={saveName} aria-label={t("pf.saveName")} style={{flexShrink:0, width:32, height:32, borderRadius:999,boxShadow:"0 8px 22px -8px rgba(88,204,2,0.55)", border:"none", background:"var(--accent)", color:"var(--grn-ink)", fontSize:15, fontWeight:900, cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center", lineHeight:1}}>✓</button>
                        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => setEditingName(false)} aria-label={t("pf.cancelName")} style={{flexShrink:0, width:32, height:32, borderRadius:9, border:"1px solid var(--border)", background:"var(--s2)", color:"var(--t2)", fontSize:14, fontWeight:800, cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center", lineHeight:1}}>✕</button>
                      </span>
                    ) : (
                      <button type="button" onClick={startNameEdit} aria-label={t(showNameCTA ? "pf.setName" : "pf.editName")} style={{display:"inline-flex", alignItems:"center", background:"none", border:"none", padding:0, fontFamily:"inherit", cursor:"pointer", maxWidth:"100%"}}>
                        <span className="pd-name">{showNameCTA ? t("pf.setName") : (currentName || authProfile?.username || profile?.name || t("pf.player"))}</span>
                        <svg className="pd-name-pencil" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"></path></svg>
                      </button>
                    )}
                  </div>
                  <div className="pd-levelpill"><level.Icon size={13} strokeWidth={2.3} /> {levelName(level.name)} · {xp.toLocaleString(fmtLocale())} XP</div>
                </div>
                <div className="pd-score">
                  {hasPlayed ? (
                    <>
                      <div className="pd-overall-num">{card.overall}</div>
                      <div className="pd-overall-cap">{t("home.rail.overall")}</div>
                      <div className="pd-tier">{tierLabel}</div>
                    </>
                  ) : (
                    <div className="pd-coldstart">{t("pf.cold")}</div>
                  )}
                </div>
              </div>
              {/* ONE-TIME NOTE (2026-09-09). The scale was recalibrated to the
                  measured population (see ballIqCard.js) and most existing
                  numbers moved — the median player from 74 to 65. A number that
                  drops with no word is exactly the annoyance the rebuild exists
                  to end, so the first sight of the new card says why, once. */}
              {hasPlayed && !recalSeen && (
                <div className="pd-recal" role="status">
                  <span>{rich(t("pf.recal"), { d: recalDate() })}</span>
                  <button type="button" className="pd-recal-x" aria-label={t("pf.dismiss")} onClick={dismissRecal}>✕</button>
                </div>
              )}
            </div>
          );
        })()}
        {(() => {
          const acc = (stats?.totalAnswered > 0 && (stats.totalCorrect || 0) <= stats.totalAnswered) ? (stats.totalCorrect || 0) / stats.totalAnswered : 0.4;
          const card = computeCard(stats?.catStats || {}, acc, { c: stats?.totalCorrect || 0, a: stats?.totalAnswered || 0 }, pinnedLeague);
          const hasPlayed = (stats?.totalAnswered || 0) >= MIN_RATED_ANSWERS; // a rating needs DATA: ten answered questions (2026-09-06)
          // Green-highlight the single strongest PLAYED league (same "strongest"
          // the scouting report names); everything else reads white. Cold-start
          // (nothing played) → em-dashes, no highlight.
          const strongestAbbr = [...card.ratings].filter(r => r.answered >= MIN_RATED_ANSWERS).sort((a, b) => b.rating - a.rating)[0]?.abbr || null;
          return (
            <div className="pd-leagues">
              <div className="pd-leagues-title">{t("pf.leagues")}</div>
              <div className="pd-leagues-grid">
                {card.ratings.map(r => (
                  <div key={r.abbr} className="pd-league">
                    <span className="pd-league-flag" aria-hidden="true">{FACE_ICONS[r.abbr] ? (() => { const I = FACE_ICONS[r.abbr]; return <I size={20} strokeWidth={2} />; })() : r.icon}</span>
                    <span className="pd-league-name">{r.abbr === "UCL" ? t("pf.ucl") : compName(r)}</span>
                    <span className={`pd-league-rating${r.abbr === strongestAbbr ? " is-top" : ""}`}>{hasPlayed ? r.rating : "—"}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
      {/* MOBILE identity blocks (merged card + secondary actions + scouting).
          display:contents on mobile, display:none at desktop. */}
      <div className="profile-mobile-identity">
      {/* Merged Ball IQ card — the player-rating card IS the profile header:
          editable avatar (tap → change photo) + editable name (tap → rename) +
          level, fused with the overall, tier and six competition ratings. */}
      {/* ── THE EXAMPLE CARD, AS A POPUP ────────────────────────────────────────
          Alex: "maybe guests or first timers should see what a 85 rated card
          looks like the first time they enter the profile tab, and then they can
          x it out" — then, on seeing it inline: "I was thinking more like a popup
          graphic that they x out."

          A modal is the better call, and not only because he asked for it. The
          bug fixed earlier today was a fabricated 64 presented as the visitor's
          OWN rating; an inline example card sits in the same slot the real one
          does, so it inherits that ambiguity no matter how it is labelled. An
          overlay cannot be mistaken for your profile — it is obviously a thing
          shown TO you. It also gets a real moment instead of competing with the
          card underneath it.

          Uses the app's own .modal-overlay so it dims, animates and respects the
          safe area exactly like every other sheet. */}
      {/* isActiveTab (2026-09-03): the popup is portalled to document.body, so
          it used to appear over HOME on a first visit — stacked with the
          first-session tip and the consent bar, three overlays at once (seen
          in the critique's play-through). It is the Profile tab's "here is
          what you are playing for"; it waits for the Profile tab. */}
      {isActiveTab && !guestView && (stats?.gamesPlayed || 0) === 0 && !sampleDismissed && (() => {
        // tierPalette, not a raw key: the bronze/silver/gold rename left
        // CARD_TIERS.elite undefined, and pal.bg then crashed the WHOLE Profile
        // tab — but only for gamesPlayed === 0, i.e. precisely the guests and
        // first-timers this popup exists for, which is why no signed-in
        // account could ever see it. Found live by a guest session 2026-08-28.
        const pal = tierPalette("gold");
        // ⚠️ DERIVED FROM CARD_COMPS, NOT RETYPED. This teaser hardcoded
        // EPL/UCL/INT/LAL/BUN/SEA and would have gone on advertising three
        // faces the card no longer has after the 2026-09-10 re-cut — to
        // guests and first-timers, who are exactly the people deciding
        // whether the card is worth having. The sample numbers stay fixed;
        // only the faces follow the model.
        const SAMPLE = [88, 91, 84, 83, 80, 84];
        const rows = CARD_COMPS.map((c, i) => ({ color: c.color, abbr: c.abbr, v: SAMPLE[i] }));
        // ⚠️ PORTALLED TO document.body, and it must stay that way.
        // `.tab-pane { contain: content }` (app.css) is a real perf win — it
        // stopped a tab tap relaying out 406 of 454 nodes — but containment
        // makes the pane a containing block for FIXED descendants. Rendered in
        // place, this overlay's `position:fixed; inset:0` resolved against the
        // Profile pane, not the viewport: measured 1579px tall starting 60px
        // down, so the card landed below the fold with the tab bar over it.
        // There is no containment value that keeps the win and fixes this —
        // BOTH layout and paint containment establish the fixed containing
        // block — so the modal moves out of the pane instead.
        return createPortal(
          <div ref={sampleRef} tabIndex={-1} className="modal-overlay" role="dialog" aria-modal="true" aria-label={t("pf.sampleAria")}
               onClick={dismissSample}>
            <div onClick={(e) => e.stopPropagation()}
                 style={{ position: "relative", background: pal.bg, border: `1.5px solid ${pal.accent}66`, borderRadius: 22, padding: "20px 22px 18px", width: "100%", maxWidth: 340, boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: 2, color: pal.accent, border: `1px solid ${pal.accent}66`, borderRadius: 999, padding: "3px 9px" }}>{t("pf.EXAMPLE")}</span>
                <button type="button" onClick={dismissSample} aria-label={t("pf.close")}
                        style={{ width: 44, height: 44, margin: "-6px -8px -6px 0", borderRadius: 999, border: "none", background: "rgba(255,255,255,0.10)", color: pal.text, fontSize: 16, fontWeight: 800, fontFamily: "inherit", cursor: "pointer", lineHeight: 1, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>&#10005;</button>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* The same top as the real card since 11 Nov 2026: the label
                      line carries the tier and nothing sits under the number.
                      The example kept "OVERALL" and "GOLD" below it for a day
                      after the card itself lost them. */}
                  <div style={{ fontSize: 10, fontWeight: 900, letterSpacing: 2.6, color: pal.text }}>
                    <span style={{ opacity: 0.5 }}>BALL IQ</span><span aria-hidden="true" style={{ opacity: 0.35 }}> · </span><span style={{ color: pal.accent }}>{tierName("gold")}</span>
                  </div>
                  <div style={{ fontSize: 64, fontWeight: 900, color: pal.accent, lineHeight: 1.02, letterSpacing: -3, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>85</div>
                </div>
                {/* A line icon in the tier's colour, like every other icon on
                    this screen. It was the trophy emoji, drawn by the phone's
                    own emoji font in its own colours. */}
                <Trophy size={52} strokeWidth={1.6} color={pal.accent} aria-hidden="true" style={{ opacity: 0.9, flexShrink: 0 }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "7px 16px", marginTop: 16, paddingTop: 13, borderTop: `1px solid ${pal.accent}22` }}>
                {rows.map((r) => (
                  <div key={r.abbr} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {/* A dot in the competition's colour, as on the real card under
                        this sheet. It was an emoji per row (a flag, a star, a globe),
                        the only emoji icons on a screen drawn in line icons. */}
                    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: lift(r.color), flexShrink: 0 }} />
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: pal.accent, fontVariantNumeric: "tabular-nums" }}>{r.v}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: pal.text, opacity: 0.6 }}>{r.abbr}</span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 13, color: pal.text, opacity: 0.8, marginTop: 16, lineHeight: 1.45 }}>
                {t("pf.sampleBody")}
              </div>
              <button type="button" onClick={startBuildingCard}
                      style={{ width: "100%", marginTop: 16, padding: 13, borderRadius: 13, border: "none", background: pal.accent, color: "#241B00", fontSize: 15, fontWeight: 800, fontFamily: "inherit", cursor: "pointer" }}>
                {t("pf.sampleCta")}
              </button>
            </div>
          </div>,
          document.body,
        );
      })()}
      {(() => {
        const _acc = (stats?.totalAnswered > 0 && (stats.totalCorrect || 0) <= stats.totalAnswered) ? (stats.totalCorrect || 0) / stats.totalAnswered : 0.4;
        const _card = computeCard(stats?.catStats || {}, _acc, { c: stats?.totalCorrect || 0, a: stats?.totalAnswered || 0 }, pinnedLeague);
        // The single source of truth for "is there anything real to show here".
        // Same expression the empty state and the share/weekly buttons use, so the
        // whole screen agrees with itself — see the rating block below.
        // ⚠️ ANSWERED questions, not games. gamesPlayed counted a Footle solve, so
        // the card printed "64 · Silver" from the 0.4 default accuracy after one
        // puzzle and zero questions — the fabricated-rating bug the desktop rail
        // fixed on 2026-08-28, still live here until 2026-09-06.
        const hasPlayed = (stats?.totalAnswered || 0) >= MIN_RATED_ANSWERS;
        const pal = tierPalette(_card.tier);
        // NOT SIGNED IN AND NOT YET RATED: the card in the gold card's style, not
        // yet unlocked. Gold because it is the card they are promised (the tiers
        // start lower; the real card under it takes its own tier's colours the
        // moment it unlocks). The six areas end in two small dots where the
        // numbers will be; ONE small padlock and one line count the answers
        // down, with ten segments that fill as they come in. No "?", no
        // "Locked" headline, no tinted block on the card.
        if (guestView && !hasPlayed) {
          const answered = Math.min(MIN_RATED_ANSWERS, Math.max(0, stats?.totalAnswered || 0));
          const left = MIN_RATED_ANSWERS - answered;
          return (
            <section className="gp-card">
              <div className="gp-eye"><span>BALL IQ</span><span aria-hidden="true"> · </span>{t("gp.yourCard")}</div>
              <div className="gp-hero">
                <div className="gp-id">
                  {(authLoading && !currentName) ? (
                    <span className="gp-name" style={{opacity:0.4, animation:"profileSkeletonPulse 1.4s ease-in-out infinite"}}>{t("pf.loading")}</span>
                  ) : editingName ? (
                    <span className="gp-name-edit">
                      <input className="profile-name-input" value={nameDraft} onChange={e => setNameDraft(e.target.value.slice(0, 24))} onKeyDown={e => { if (e.key === "Enter") saveName(); else if (e.key === "Escape") setEditingName(false); }} onBlur={() => saveName(true)} placeholder={t("pf.yourName")} autoFocus aria-label={t("pf.displayName")} />
                      <button type="button" className="gp-name-ok hit44" onMouseDown={e => e.preventDefault()} onClick={() => saveName()} aria-label={t("pf.saveName")}><Check size={18} strokeWidth={3} aria-hidden="true" /></button>
                      <button type="button" className="gp-name-no hit44" onMouseDown={e => e.preventDefault()} onClick={() => setEditingName(false)} aria-label={t("pf.cancelName")}><X size={17} strokeWidth={2.6} aria-hidden="true" /></button>
                    </span>
                  ) : (
                    <button type="button" className="gp-name" onClick={startNameEdit} aria-label={t(showNameCTA ? "pf.setName" : "pf.editName")}>
                      <span>{showNameCTA ? t("pf.setName") : (currentName || t("pf.player"))}</span>
                      <Pencil size={15} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  )}
                  <div className="gp-sub">{levelName(level.name)} · {xp.toLocaleString(fmtLocale())} XP</div>
                </div>
                {guestFace(64, "#FFC107")}
              </div>
              <div className="gp-areas">
                {_card.ratings.map((r) => (
                  <div key={r.abbr} className="gp-area">
                    <u aria-hidden="true" style={{ background: lift(r.color) }} />
                    <b>{r.abbr}</b>
                    <i aria-label={t("cf.unrated", { c: compName(r) })} />
                  </div>
                ))}
              </div>
              <div className="gp-unlock"><Lock size={18} strokeWidth={2.3} aria-hidden="true" /><b>{t("gp.unlock", { count: left, n: left })}</b></div>
              <div className="gp-seg" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${MIN_RATED_ANSWERS}, 1fr)` }}>
                {Array.from({ length: MIN_RATED_ANSWERS }, (_, i) => <i key={i} className={i < answered ? "is-on" : undefined} />)}
              </div>
            </section>
          );
        }
        // A signed-in player's card on a phone (25 Nov 2026), as drawn: the
        // face 84 across in its tier's frame, a tap on it still the way to a
        // new photo (the small pencil on it is gone: the name keeps the one
        // pencil); the name at 24; then ONE line, the rank and what kind of
        // player this is ("Cult Hero · Records Specialist"). Alex, of name
        // over rank over identity: "reads as hectic to me". The XP left the
        // card for the ladder, and "Top N%" left the screen: that figure came
        // from a fixed table (iqPercentile), not from other players.
        const v = verdict(_card);
        const kitFace = (
          <button type="button" className="sp-face" onClick={openAvatarPicker} aria-label={t("pf.editPhoto")} style={{ ...avatarFrame(pal.accent), ...(authLoading ? { opacity: 0.4, animation: "profileSkeletonPulse 1.4s ease-in-out infinite" } : null) }}>
            {uploading ? (
              <span className="avatar-spinner" aria-label={t("pf.uploading")} />
            ) : showPhoto ? (
              <img crossOrigin="anonymous" src={avatarUrl} alt={currentName ? t("pf.avatarOf", { name: currentName }) : t("pf.avatar")} onError={(e) => { e.currentTarget.style.display = "none"; }} />
            ) : (
              displayEmoji
            )}
          </button>
        );
        const kitName = (authLoading && !currentName) ? (
          <span className="gp-name" style={{ opacity: 0.4, animation: "profileSkeletonPulse 1.4s ease-in-out infinite" }}>{t("pf.loading")}</span>
        ) : editingName ? (
          <span className="gp-name-edit">
            <input className="profile-name-input" value={nameDraft} onChange={e => setNameDraft(e.target.value.slice(0, 24))} onKeyDown={e => { if (e.key === "Enter") saveName(); else if (e.key === "Escape") setEditingName(false); }} onBlur={() => saveName(true)} placeholder={t("pf.yourName")} autoFocus aria-label={t("pf.displayName")} />
            <button type="button" className="gp-name-ok hit44" onMouseDown={e => e.preventDefault()} onClick={() => saveName()} aria-label={t("pf.saveName")}><Check size={18} strokeWidth={3} aria-hidden="true" /></button>
            <button type="button" className="gp-name-no hit44" onMouseDown={e => e.preventDefault()} onClick={() => setEditingName(false)} aria-label={t("pf.cancelName")}><X size={17} strokeWidth={2.6} aria-hidden="true" /></button>
          </span>
        ) : (
          <button type="button" className="gp-name" onClick={startNameEdit} aria-label={t(showNameCTA ? "pf.setName" : "pf.editName")}>
            <span>{showNameCTA ? t("pf.setName") : (currentName || authProfile?.username || profile?.name || t("pf.player"))}</span>
            <Pencil size={15} strokeWidth={2.2} aria-hidden="true" />
          </button>
        );
        const kitSub = (
          <div className="gp-sub">{levelName(level.name)} · {v.identity === "specialist" ? t("pf.specialist", { c: compName(v.strongest, true) }) : t(v.identity === "allRounder" ? "pf.allRounder" : "pf.rising")}</div>
        );
        // Share is the quiet button INSIDE the card (it was a solid green bar
        // under it): the picture it sends is this card. Not before a first
        // game, as before: there is nothing on the card to send.
        const kitShare = (stats.gamesPlayed || 0) > 0 ? (
          <button type="button" className="sp-share" onClick={onSaveCard || onShareProfile}><Share size={18} strokeWidth={2.4} aria-hidden="true" />{t("sp.share")}</button>
        ) : undefined;
        const cardEl = (
          // ⚠️ ONE CARD, THREE SURFACES. The layout lives in
          // components/BallIqCardFace.jsx — read the header there before
          // touching anything visual. This card forked twice (friend profile,
          // then the share PNG) and Alex caught both, so there is exactly one
          // copy of it now and the screens pass in only what genuinely differs:
          // here the name and the face are editable controls.
          <BallIqCardFace
            card={_card}
            played={hasPlayed}
            answered={stats?.totalAnswered || 0}
            onPickLeague={onSetCardLeague ? () => setLeaguePickerOpen(true) : undefined}
            kit={!guestView}
            footer={guestView ? undefined : kitShare}
            style={guestView ? { marginBottom: 14 } : undefined}
            avatar={guestView ? guestFace(96, pal.accent) :
                kitFace
            }
            name={!guestView ? kitName :
                    (authLoading && !currentName) ? (
                      <span className="profile-name" style={{opacity:0.4, animation:"profileSkeletonPulse 1.4s ease-in-out infinite", color:pal.text}}>{t("pf.loading")}</span>
                    ) : editingName ? (
                      <span style={{display:"inline-flex", alignItems:"center", gap:6, maxWidth:"100%"}}>
                        <input className="profile-name-input" style={{textAlign:"left", flex:1, minWidth:0, color:pal.text}} value={nameDraft} onChange={e => setNameDraft(e.target.value.slice(0, 24))} onKeyDown={e => { if (e.key === "Enter") saveName(); else if (e.key === "Escape") setEditingName(false); }} onBlur={() => saveName(true)} placeholder={t("pf.yourName")} autoFocus aria-label={t("pf.displayName")} />
                        <button type="button" onMouseDown={e => e.preventDefault()} onClick={saveName} aria-label={t("pf.saveName")}
                          style={{flexShrink:0, width:34, height:34, borderRadius:999,boxShadow:"0 8px 22px -8px rgba(88,204,2,0.55)", border:"none", background:"var(--accent)", color:"var(--bg)", fontSize:16, fontWeight:900, cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center", lineHeight:1}}>✓</button>
                        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => setEditingName(false)} aria-label={t("pf.cancelName")}
                          style={{flexShrink:0, width:34, height:34, borderRadius:999,boxShadow:"0 8px 22px -8px rgba(88,204,2,0.55)", border:"1px solid var(--border)", background:"var(--s2)", color:"var(--t2)", fontSize:15, fontWeight:800, cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center", lineHeight:1}}>✕</button>
                      </span>
                    ) : showNameCTA ? (
                      <button className="profile-name" onClick={startNameEdit} style={{background:"none",border:"none",padding:0,fontFamily:"inherit",color:pal.text,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:6}} aria-label={t("pf.setName")}>
                        {t("pf.setName") + " "}<Pencil size={13} strokeWidth={2.5} aria-hidden="true" style={{display:"inline",verticalAlign:"-2px",marginLeft:3,opacity:0.7}} />
                      </button>
                    ) : (
                      <button className="profile-name" onClick={startNameEdit} style={{background:"none",border:"none",padding:0,fontFamily:"inherit",color:pal.text,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:6}} aria-label={t("pf.editName")}>
                        {currentName || authProfile?.username || profile?.name || t("pf.player")}
                        <Pencil size={13} strokeWidth={2.5} aria-hidden="true" style={{display:"inline",verticalAlign:"-2px",marginLeft:3,opacity:0.65}} />
                      </button>
                    )
            }
            /* ⚠️ NOT `.profile-level-badge` HERE. That class is a GREEN pill,
               and a green pill on a gold card puts the app's "correct / go"
               colour in direct competition with the tier it is supposed to sit
               quietly beneath — the same reason the tiers stopped being green
               at all. The class is untouched and still used by the desktop
               pane and the journey list; this card just does not wear it. */
            subline={!guestView ? kitSub : <>
              <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: 0.2, color: pal.text, opacity: 0.55, display: "flex", alignItems: "center", gap: 6 }}>
                <level.Icon size={13} strokeWidth={2.3} aria-hidden="true" /> {levelName(level.name)} · {xp.toLocaleString(fmtLocale())} XP
              </div>
              {iq ? <div style={{ marginTop: 3, fontSize: 12.5, fontWeight: 700, color: pal.text, opacity: 0.42 }}>{rich(t("pf.iqLine"), { app: APP_NAME, iq, p: 100 - pctile })}</div> : null}
            </>}
          />
        );
        // Not signed in and rated: the card, and what follows it below as it did.
        if (guestView) return cardEl;
        return signedPhone(cardEl, _card, hasPlayed, v);
      })()}
      {/* ONE-TIME NOTE (2026-09-09): the scale was recalibrated to the measured
          population (ballIqCard.js) and most numbers moved — the median player
          from 74 to 65. A number that drops with no word is the annoyance the
          rebuild exists to end, so the first sight of the new card says why. */}
      {/* From here to the end of the phone column is a not-signed-in player's
          alone since 25 Nov 2026: a signed-in player's column is signedPhone,
          which carries this note itself. */}
      {guestView && (stats?.totalAnswered || 0) >= MIN_RATED_ANSWERS && !recalSeen && (
        <div className="pd-recal" role="status" style={{ marginTop: 0, marginBottom: 14 }}>
          <span>{rich(t("pf.recal"), { d: recalDate() })}</span>
          <button type="button" className="pd-recal-x" aria-label={t("pf.dismiss")} onClick={dismissRecal}>✕</button>
        </div>
      )}
      {/* GUEST-FIRST (2026-09-06): the account ask comes AFTER the player's own
          card, not above it, and names what it does — the tab used to open on a
          glowing "Save your progress" slab over a rating card of dashes. Same
          row anatomy as the Today rows; a quiet pill. Anonymous (invite-link)
          players already HAVE a server account — for them it is "attach an
          email so it can't be lost". */}
      {/* 25 Nov 2026: that row is two things now, and only these two. One row
          for today's next open daily, the kit's row (well, title, one grey
          line, a soft Play in the game's own colour): the Daily 7 while it is
          open, since its seven answers are what fill the card; then whichever
          daily is next. And the account: ONE solid green button, the one loud
          thing on the screen, with a line under it that holds "Sign in". Both
          open the sheet the old row and its pill opened (openAccount). An
          invite-link player already has an account on the server, so their
          button says "Save my account". */}
      {guestView && (() => {
        const next = (openDailies || []).find((d) => d && d.key === "daily7") || (openDailies || []).find((d) => d && GUEST_DAILY[d.key]) || null;
        const g = next ? GUEST_DAILY[next.key] : null;
        return (
          <>
            {g && (
              <div className="gp-list">
                <button type="button" className={`todays-seven-secondary ${next.key}-row`} style={{ "--mode": MODE_ACCENT[next.key], "--mode-rgb": MODE_RGB[next.key] }} onClick={next.onTap} aria-label={t("home.row.ariaPlay", { mode: g.game })}>
                  <span className="t7s-icon" aria-hidden="true">{g.Icon ? <g.Icon size={22} strokeWidth={2} /> : <span className="fh-tile fh-tile-green t7s-f">F</span>}</span>
                  <span className="t7s-body">
                    <span className="t7s-title"><span className="t7s-name">{t("dd.today", { g: g.game })}</span></span>
                    <span className="t7s-sub">{rowLine(t(g.sub))}</span>
                  </span>
                  <span className="t7s-cta">{t(next.open ? "home.row.continue" : "common.play")}</span>
                </button>
              </div>
            )}
            <button type="button" className="gp-cta" onClick={openAccount}>{t(isAnonUser ? "pf.saveAcct" : "gp.create")}</button>
            <div className="gp-alt">{t("gp.keeps")}<span aria-hidden="true"> · </span><button type="button" onClick={openAccount}>{t("site.signIn")}</button></div>
          </>
        );
      })()}
      {/* Two peer secondary actions. Both are ghost buttons; the gap-based
          flex container replaces the previous marginTop:-4 hack that was
          overlapping the .share-profile-btn bottom margins. Sprint #34
          BB1 F-P4: `.profile-secondary-actions` class lets desktop CSS
          flip to side-by-side and cap each button to 280px so the pair
          reads as secondary, not as two competing primary actions. */}
      {/* ⚠️ BOTH OF THESE ARE MEANINGLESS BEFORE THE FIRST GAME, and they were
          rendering directly above the "No stats yet — play your first game"
          card. So the most prominent thing on a brand-new profile was an
          invitation to share an empty scorecard, and a weekly summary of a
          week with nothing in it. Gated on the SAME condition the empty state
          uses, so the two can never disagree. */}
      {guestView && (stats.gamesPlayed || 0) > 0 && (
        <div className="profile-secondary-actions gp-quiet" style={{display:"flex", flexDirection:"column", gap:8, marginBottom:12}}>
          {/* The card goes as a PICTURE (onSaveCard: the 1080x1440 card, with
              the link as a separate text item the native sheet keeps away from
              Snapchat). The /p?... link it used to send showed as a thumbnail
              the size of a stamp in Snapchat and a small preview in Messages
              (Alex, 23 Oct). The share sheet has Save Image in it, so one
              button does both jobs; the link is the fallback where there is no
              picture share. */}
          <div className="card-actions">
            <button className="card-action-primary" onClick={onSaveCard || onShareProfile}>
              <Share2 size={16} strokeWidth={2.6} aria-hidden="true" />{" " + t("pf.shareCard")}
            </button>
          </div>
          {onShowWeekly && (
            <button className="share-profile-btn" style={{marginBottom:0}} onClick={onShowWeekly}>{t("pf.weekly")}</button>
          )}
          {/* ⭐ Rate link (ASO deep-dive, 2026-10-04). The native sheet is
              Apple's ~3-a-year lottery; a link the player taps is outside that
              budget and allowed by both stores. App only (a web player has
              nothing installed to rate), and only after five games, so the
              ask has a basis — same idea as the Footle prior-solve gate. */}
          {canRateInStore() && (stats.gamesPlayed || 0) >= 5 && (
            <button
              className="share-profile-btn"
              style={{marginBottom:0, display:"inline-flex", alignItems:"center", justifyContent:"center", gap:6}}
              onClick={() => { const store = openStoreRating(); loopEvent("rate-link-tap", { surface: "profile", store }); }}
            >
              <Star size={15} strokeWidth={2.4} aria-hidden="true" />
              {t(ratingStore() === "play" ? "st.rateGp" : "st.rateAs")}
            </button>
          )}
        </div>
      )}
      {/* The "No stats yet" box that stood here for a signed-in player before a
          first game went with the scouting report it was the empty state of
          (25 Nov 2026): their Next up rows say what to do instead. */}
      {guestView && (stats.gamesPlayed || 0) > 0 && (
        (() => {
          // Scouting Report — turns the old stat dashboard into a verdict on the
          // player: strongest + weakest competition (from the card data), a
          // skill comparison (percentile), records, and a specialist title.
          const acc = (stats?.totalAnswered > 0 && (stats.totalCorrect || 0) <= stats.totalAnswered) ? (stats.totalCorrect || 0) / stats.totalAnswered : 0.4;
          const card = computeCard(stats?.catStats || {}, acc, { c: stats?.totalCorrect || 0, a: stats?.totalAnswered || 0 }, pinnedLeague);
          // Base the verdict only on competitions the player has actually
          // answered — computeCard prior-seeds unplayed comps from overall
          // accuracy, so ranking the raw six would name "Strongest"/"Needs work"
          // for leagues with zero data.
          const played = [...card.ratings].filter(r => r.answered >= MIN_RATED_ANSWERS).sort((a, b) => b.rating - a.rating);
          const strongest = played[0] || null;
          const weakest = played.length >= 2 ? played[played.length - 1] : null;
          const spread = strongest && weakest ? strongest.rating - weakest.rating : 0;
          // `short`, not `name` — see CARD_COMPS. "Legends & History Specialist"
          // and "Clubs worldwide Specialist" are what `name` produces here.
          const title = strongest && spread >= 5 ? t("pf.specialist", { c: compName(strongest, true) })
            : t(played.length >= 3 ? "pf.allRounder" : "pf.rising");
          const accPct = accuracyLabel(card, stats);
          // THE REPORT HANDS YOU A QUIZ (2026-09-09). "Strongest" repeated what the
          // card's accented face already says, and "Best score 10/10" repeated
          // "Best run 10 in a row". What the card cannot do is act: the weakest
          // rated league now carries a Play pill that opens that league's quiz —
          // the report describes you less and moves you more.
          const rows = [];
          // DRAWN, NOT EMOJI (2 Dec 2026). The faces' own emoji (📊 Records, 📜
          // Legends, 🛡️ Clubs, ⭐ UCL, 🌍 International) stood in a column of
          // line icons. The screen draws a line icon for those; the league
          // flags stay. ballIqCard.js keeps its emoji: the share card uses them.
          const faceMark = (f) => (FACE_ICONS[f.abbr] ? { Icon: FACE_ICONS[f.abbr] } : { icon: f.icon });
          // The code, not the name: "Premier League · 63" plus a label plus a
          // pill wraps twice at 375. The card above spells the codes out.
          if (weakest) rows.push({ ...faceMark(weakest), label: t("pf.needsWork"), value: `${weakest.abbr} · ${weakest.rating}`, color: "var(--t1)",
            action: onPlayLeague ? { label: t("common.play"), color: weakest.color, name: compName(weakest), onTap: () => onPlayLeague(weakest.cat) } : null });
          else if (strongest) rows.push({ ...faceMark(strongest), label: t("home.rail.strongest"), value: `${compName(strongest)} · ${strongest.rating}`, color: "var(--accent)" });
          else rows.push({ Icon: Compass, label: t("dd.nextUp"), value: t("pf.playMore"), color: "var(--t2)" });
          // Only show "Top X%" when it's actually a flex — iqPercentile floors
          // at 15, so a weak player would otherwise read "Top 85%" (sounds great,
          // means bottom-ish). Show it only for genuine top-half players.
          rows.push({ Icon: Target, label: t("home.rail.accuracy"), value: accPct, sub: (pctile && pctile >= 50) ? t("dd.cmp.top", { p: 100 - pctile }) : null, color: "var(--accent)" });
          // Suppress a 0 day-streak (gold flame next to 0 reads as broken, and
          // the rest of the app hides a zero streak).
          if (loginStreak >= 1) rows.push({ Icon: Flame, label: t("home.rail.dayStreak"), value: String(loginStreak), color: "var(--gold)" });
          rows.push({ Icon: Medal, label: t("pf.bestRun"), value: t("quiz.inARow", { n: stats.bestStreak || 0 }), color: "var(--text)" });
          if (stats.bestHotStreak > 0) rows.push({ Icon: Zap, label: t("home.mode.hotstreak"), value: String(stats.bestHotStreak), color: "var(--gold)" });
          if (stats.bestTrueFalse > 0) rows.push({ Icon: CircleCheck, label: t("pf.tf"), value: `${stats.bestTrueFalse}/20`, color: "var(--t1)" });
          return (
            <div className="scouting-report" style={{ marginBottom: 16 }}>
              <div className="ds-eyebrow" style={{ marginBottom: 8, display: "inline-flex", alignItems: "center", gap: 6 }}><Search size={13} strokeWidth={2.4} />{" " + t("pf.scout")}</div>
              <div style={{ background: "var(--s1)", border: "1px solid var(--border)", borderRadius: 14, padding: "2px 16px" }}>
                {rows.map((r, i) => (
                  <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 0", borderTop: i === 0 ? "none" : "1px solid var(--border)" }}>
                    <div style={{ width: 22, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
                      {r.Icon ? <r.Icon size={17} strokeWidth={2.2} color={r.color} /> : r.icon}
                    </div>
                    <div style={{ fontSize: 13, color: "var(--t2)", fontWeight: 600, whiteSpace: "nowrap" }}>{r.label}</div>
                    <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 9 }}>
                      {r.sub ? <span style={{ fontSize: 11.5, color: "var(--t3)", fontWeight: 700 }}>{r.sub}</span> : null}
                      <span style={{ fontSize: 15, fontWeight: 800, color: r.color }}>{r.value}</span>
                      {r.action && (
                        <button type="button" className="hit44" onClick={r.action.onTap} aria-label={t("pf.playQuiz", { c: r.action.name })}
                          // 51 by 29 to the eye, 44 tall to the thumb (.hit44; round 7, 3 Dec 2026).
                          // Lifted toward white: the PL's #3D195B is invisible on --s1 as-is.
                          // 15px clear of the value (9 + 6): Alex, 11 Nov 2026, "CLUBS · 70 sits a bit too close to Play".
                          style={{ marginLeft: 6, padding: "6px 12px", borderRadius: 999, fontSize: 12, fontWeight: 800, fontFamily: "inherit", cursor: "pointer", flexShrink: 0,
                                   background: `color-mix(in srgb, ${r.action.color} 22%, transparent)`, color: `color-mix(in srgb, ${r.action.color} 40%, #F0F1F5)`, border: `1px solid color-mix(in srgb, ${r.action.color} 55%, transparent)` }}>
                          {r.action.label}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ textAlign: "center", marginTop: 10, fontSize: 14, fontWeight: 800, color: "var(--accent)", fontStyle: "italic" }}>
                "{title}"
              </div>
            </div>
          );
        })()
      )}
      </div>
      </div>
      {/* ── DESKTOP (>=1024) RIGHT column — mock #04. Scouting report + a
          green-outline Share button. Hidden on mobile via the .profile-col-right
          base display:none (the mobile scouting card above covers phones). All
          rows use real stats fields; cold-start shows em-dashes. ── */}
      <div className="profile-col-right">
        {(() => {
          const acc = (stats?.totalAnswered > 0 && (stats.totalCorrect || 0) <= stats.totalAnswered) ? (stats.totalCorrect || 0) / stats.totalAnswered : 0.4;
          const card = computeCard(stats?.catStats || {}, acc, { c: stats?.totalCorrect || 0, a: stats?.totalAnswered || 0 }, pinnedLeague);
          const strongest = [...card.ratings].filter(r => r.answered >= MIN_RATED_ANSWERS).sort((a, b) => b.rating - a.rating)[0] || null;
          const accPct = accuracyLabel(card, stats);
          const DASH = "—";
          const rows = [
            { label: t("home.rail.accuracy"), value: accPct, cls: "is-mono" },
            { label: t("home.rail.dayStreak"), value: (loginStreak || 0) >= 1 ? `🔥 ${loginStreak}` : DASH, cls: "is-amber" },
            { label: t("pf.bestRun"), value: (stats?.bestStreak || 0) > 0 ? t("quiz.inARow", { n: stats.bestStreak }) : DASH, cls: "is-mono" },
          ];
          return (
            <div className="pd-scout">
              <div className="pd-scout-head">
                <span className="pd-scout-ico" aria-hidden="true">🔍</span>
                <span className="pd-scout-title">{t("pf.scoutD")}</span>
              </div>
              <div className="pd-scout-rows">
                {rows.map((r, i) => (
                  <div key={r.label} className={`pd-scout-row${i === rows.length - 1 ? " is-last" : ""}`}>
                    <span className="pd-scout-k">{r.label}</span>
                    <span className={`pd-scout-v ${r.value === DASH ? "is-dash" : r.cls}`}>{r.value}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
        <button type="button" className="pd-share" onClick={onSaveCard || onShareProfile} aria-label={t("pf.shareProfile")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"></path><path d="M12 15V4M8 8l4-4 4 4"></path></svg>
          {t("pf.shareProfile")}
        </button>
      </div>
      {/* BELOW column — Journey + Friends + Badges. display:contents on mobile,
          full-width grid-area "below" at desktop (kept reachable per handoff). */}
      <div className={guestView ? "profile-col-below" : "profile-col-below pd-wide-only"}>
      {/* Not signed in: the ladder and the badges wait until there is something in them. */}
      {(!guestView || xp > 0) && (() => {
        const currentIdx = LEVELS.indexOf(level);
        const topIdx = LEVELS.length - 1;
        // Ascending order: current level lands at the top so the user
        // immediately sees "you are here" without scrolling, with progression
        // reading top→bottom toward the ultimate-goal tier.
        const ordered = LEVELS.map((l, i) => ({ ...l, idx: i }));
        return (
          <div className="journey-section">
            <div className="journey-title"><Milestone size={17} strokeWidth={2.2} />{" " + t("pf.journey")}</div>
            <div className="journey-list">
              <div className="journey-line" />
              {ordered.map(tier => {
                const isCurrent = tier.idx === currentIdx;
                const isDone = tier.idx < currentIdx;
                const isNext = tier.idx === currentIdx + 1;
                const isTop = tier.idx === topIdx;
                const state = isCurrent ? "current" : isDone ? "done" : "";
                const xpToGo = Math.max(0, tier.xpNeeded - xp);
                return (
                  <div key={tier.name} className={`journey-row ${state}`}>
                    <div className="journey-dot">{isDone ? "✓" : <tier.Icon size={17} strokeWidth={2.1} />}</div>
                    <div className="journey-body">
                      <div className="journey-name">{levelName(tier.name)}</div>
                      <div className="journey-sub">{tier.xpNeeded.toLocaleString(fmtLocale())} XP</div>
                    </div>
                    {isCurrent && <div className="journey-badge current">{t("pf.HERE")}</div>}
                    {isNext && <div className="journey-badge next">{rich(t("pf.toGo"), { n: xpToGo.toLocaleString(fmtLocale()) })}</div>}
                    {!isCurrent && !isNext && !isDone && isTop && (
                      <div className="journey-badge goal">{t("pf.goal")}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
      {user && !isGuest && (
        <FriendsSection
          fr={fr}
          userId={user.id}
          currentUserScore={authProfile?.total_score || 0}
          currentUserName={authProfile?.username || profile?.name || t("pf.you")}
          currentUserAvatar={currentAvatarId(authProfile, profile)}
          currentUserPhoto={authProfile?.avatar_url || profile?.photo}
          onChallenge={onChallenge}
          onOpenFriend={onOpenFriend}
          onShareProfile={onShareProfile}
        />
      )}
      {(!guestView || earned.size > 0) && (
      <div className="badges-section">
        <div className="badges-title">{rich(t("pf.badges"), { n: earned.size, total: BADGE_DEFS.length })}</div>
        {earned.size === 0 && (
          <div style={{textAlign:"center",padding:"12px 0",color:"var(--t3)",fontSize:13,marginBottom:8}}>
            {t("pf.badgesEmpty")}
          </div>
        )}
        <div className="badges-grid">
          {/* Earned badges sort to the front so the user's accomplishments
              read first. Locked tiles still show, just demoted. Within each
              group the original BADGE_DEFS order is preserved. */}
          {[...BADGE_DEFS].sort((a, b) => {
            const aE = earned.has(a[0]);
            const bE = earned.has(b[0]);
            if (aE === bE) return 0;
            return aE ? -1 : 1;
          }).map(([id, Icon]) => {
            const name = t(`bd.${id}`);
            const isEarned = earned.has(id);
            const isSelected = selectedBadgeId === id;
            const baseStyle = isEarned ? {background:"rgba(88,204,2,0.1)",borderColor:"rgba(88,204,2,0.25)"} : {};
            const selectedStyle = isSelected ? {boxShadow:"0 0 0 2px var(--accent)", transform:"scale(0.97)"} : {};
            return (
              <button
                key={id}
                type="button"
                className={`badge-tile ${isEarned?"earned":"locked"}`}
                style={{...baseStyle, ...selectedStyle, cursor:"pointer", fontFamily:"inherit"}}
                onClick={() => setSelectedBadgeId(prev => prev === id ? null : id)}
                aria-label={t("pf.badgeAria", { name, s: t(isEarned ? "pf.earned" : "pf.locked") })}
                aria-expanded={isSelected}
              >
                {/* grayscale() did the dimming when this was emoji; an SVG has
                    no colour to remove, so the locked state now uses the muted
                    token directly. The tile itself is no longer dimmed — that
                    was the 1.71:1 label bug. */}
                <span className="badge-icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={2.1} color={isEarned ? "var(--accent)" : "var(--t3)"} />
                </span>
                <span className="badge-name" style={{color:isEarned?"var(--t1)":"var(--t3)"}}>{name}</span>
              </button>
            );
          })}
        </div>
        {selectedBadgeId && (() => {
          const def = BADGE_DEFS.find(b => b[0] === selectedBadgeId);
          if (!def) return null;
          const [id, Icon] = def;
          const name = t(`bd.${id}`), desc = t(`bd.${id}.d`);
          const isEarned = earned.has(id);
          return (
            <div className="badge-detail-card" ref={badgeDetailRef}>
              <div className="bd-icon" aria-hidden="true">
                <Icon size={26} strokeWidth={2.1} color={isEarned ? "var(--accent)" : "var(--t3)"} />
              </div>
              <div className="bd-body">
                <div className="bd-name">{name}</div>
                <div className="bd-desc">{desc}</div>
                <div className={`bd-status ${isEarned?"bd-status-earned":"bd-status-locked"}`}>
                  {t(isEarned ? "pf.earnedTag" : "pf.lockedTag")}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
      )}
      </div>
      {/* BELOW column ends. */}
      {showAvatarMenu && (
        <div className="emoji-picker-overlay" onClick={() => setShowAvatarMenu(false)}>
          <div className="emoji-picker-sheet" onClick={e => e.stopPropagation()}>
            <div className="emoji-picker-title">{t("pf.photo")}</div>
            <div className="avatar-menu">
              <button className="avatar-menu-row" onClick={pickFromLibrary}>
                <span style={{fontSize:22}}>🖼️</span>
                <div style={{flex:1, minWidth:0}}>
                  <div style={{fontSize:14, fontWeight:700, color:"var(--t1)"}}>{t("pf.library")}</div>
                  <div style={{fontSize:12, color:"var(--t3)"}}>{t("pf.librarySub")}</div>
                </div>
              </button>
              {/* The "Choose emoji avatar" row lived here. Removed 2026-07-29:
                  6 of 108 profiles had ever used it, and having both an "avatar"
                  and a "profile picture" for one circle was the confusing part.
                  Upload a photo, or keep the ball. */}
            </div>
          </div>
        </div>
      )}
      {pendingCrop && (
        <CropModal
          file={pendingCrop}
          onCancel={handleCropCancel}
          onConfirm={handleCropConfirm}
          onLoadError={() => {
            onToast?.(t("pf.editorFail"));
            handleCropCancel();
          }}
        />
      )}

      {/* ── YOUR LEAGUE ──────────────────────────────────────────────────────
          The first row of the card is the only face a player can change: the
          other five are fixed competitions, that one is THEIR league.

          Auto-pick already serves most people — 27% of live cards show a
          non-EPL league — so this is deliberately not a setup step and not a
          Settings row nobody would find. It is the row itself, where the
          confusion actually happens. Alex chose that over a preference screen.

          "Automatic" stays first and stays the default, and it names the
          league it would choose, so choosing it is not a leap of faith. */}
      {/* ⚠️ PORTALLED, LIKE THE SAMPLE-CARD MODAL ABOVE AND FOR THE SAME REASON.
          The Profile pane carries containment, which makes it the containing
          block for FIXED descendants — so `position:fixed; inset:0` resolves
          against the PANE, not the viewport, and a bottom sheet lands under the
          tab bar. The dimmed backdrop still paints, which is what makes it look
          like the sheet simply failed to open. Caught on the simulator; the
          note explaining it was already three lines up in this file. */}
      {leaguePickerOpen && createPortal((
        <div
          style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:2000,display:"flex",alignItems:"flex-end"}}
          onClick={() => setLeaguePickerOpen(false)}
        >
          <div
            ref={leaguePickerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t("pf.chooseLeague")}
            style={{width:"100%",maxHeight:"80vh",overflowY:"auto",background:"var(--bg)",borderRadius:"16px 16px 0 0",padding:"14px 12px calc(20px + env(safe-area-inset-bottom, 20px))"}}
            onClick={e => e.stopPropagation()}
          >
            <div className="ds-eyebrow" style={{padding:"2px 6px 10px",color:"var(--t3)"}}>{t("pf.LEAGUE")}</div>
            {(() => {
              const auto = pickLeagueFace(stats?.catStats || {});
              const rows = [{ cat: null, name: t("pf.auto"), icon: "✨", sub: t("pf.autoSub", { c: auto.abbr }) },
                ...LEAGUE_FACES.map(l => ({ cat: l.cat, name: l.name, icon: l.icon,
                  sub: rawAnswered((stats?.catStats || {})[l.cat]) >= 1
                    ? t("pf.answered", { count: Math.round(rawAnswered((stats?.catStats || {})[l.cat])), n: Math.round(rawAnswered((stats?.catStats || {})[l.cat])) }) : t("pf.notPlayed") }))];
              return rows.map(row => {
                const on = (row.cat || null) === (pinnedLeague || null);
                return (
                  <button key={row.cat || "auto"} type="button" onClick={() => chooseLeague(row.cat)}
                    style={{display:"flex",alignItems:"center",gap:12,width:"100%",padding:"13px 12px",marginBottom:4,
                      background: on ? "var(--s2)" : "transparent", border: on ? "1px solid var(--border)" : "1px solid transparent",
                      borderRadius:12, color:"var(--t1)", font:"inherit", textAlign:"left", cursor:"pointer"}}>
                    <span aria-hidden="true" style={{fontSize:20,flexShrink:0}}>{row.icon}</span>
                    <span style={{flex:1,minWidth:0}}>
                      <span style={{display:"block",fontSize:15,fontWeight:700}}>{row.name}</span>
                      <span style={{display:"block",fontSize:12,color:"var(--t3)",marginTop:1}}>{row.sub}</span>
                    </span>
                    {on ? <CircleCheck size={19} strokeWidth={2.5} aria-label={t("pf.selected")} style={{color:"var(--accent)",flexShrink:0}} /> : null}
                  </button>
                );
              });
            })()}
          </div>
        </div>
      ), document.body)}
    </div>
  );
}
export const ProfileScreen = React.memo(ProfileScreenImpl);
