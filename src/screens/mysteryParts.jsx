// The pieces of the Mystery Player play screen (screens/MysteryPlayer.jsx,
// 26 Nov 2026): the heat bar, a guess with its four tiles, the round face, the
// hint strip, the hint sheet, the photo credits sheet and the three starters. Drawn from
// ball-iq-audit/2026-11-24/finish/mystery-guesses-11.png and mystery-hint-7.png
// (measures in mq7.py to mq11.py there). Pure presentation: every fact on them
// comes from lib/mysteryRules.js, which says how each one was checked.
//
// ⚠️ NO IMPORT FROM App.jsx and nothing from app.css: the screen also mounts as
// an island on the static /mystery-player/ page. Its styles are mystery.css.
import React, { useEffect, useRef, useState } from 'react';
import { Lock, Lightbulb, Users, Shield, CalendarRange, Flag, Cake, ChevronRight, ArrowDown, ArrowUp, Shirt, ExternalLink } from 'lucide-react';
import { photoView } from '../lib/photoCrop.js';
import { heatPosition, heatColour } from '../lib/mysteryHeat.js';
import { useModalA11y } from '../useModalA11y.js';
import '../i18n/en.js'; // the full English table: not on Home's eager path

/**
 * The colour a rank and its band word are drawn in, on the daily's guess rows
 * and the race's. Boiling is one orange-red whatever the rank (30 Nov 2026;
 * ball-iq-audit 2026-11-30/boiling/boiling-1.png, the right phone): the green
 * is kept for the player. It is 6.84:1 on the page; tokens.css has none near it.
 */
export const BAND_COLOUR = { win: '#8AE042', hot: '#FF6A2B', warm: '#FFC107', cold: '#9BA0B8' };
/** Tile fill by verdict: green same, yellow close, dark different (and dark when unknown). */
const FILL = { same: 'm', close: 'c', different: 'n', unknown: 'n' };

/**
 * THE HEAT BAR (29 Nov 2026; the drawing mystery-heat-2, "Yes, build it"): the
 * closest guess as a row ("Closest so far", "rank 155") over one track from
 * cold to the player, with a marker on it (lib/mysteryHeat.js). It takes the
 * place of the yellow line "Closest so far · rank N".
 *   poolSize  0 while the pool loads (a game picked up again): the track holds
 *             its room and the marker waits, so it never starts in a wrong place
 *   tight     a short screen with the keyboard up: the row alone, as tall as
 *             the old line, so the search and its first name stay in view
 *   fade      the first guess was made on this visit: fade in
 * Spoken in order: "Closest so far", "rank 155", "Warm". The row carries the
 * words and the number, so the track's text is only what it adds, the band.
 */
export function HeatBar({ rank, band, poolSize, tight = false, fade = false, t, num, bandWord }) {
  const at = poolSize > 0 ? heatPosition(rank, poolSize) : null;
  const word = bandWord(band);
  return (
    <div className={`mq-heat${fade ? ' is-in' : ''}`}>
      <div className="mq-heat-r"><span>{t('mq.closestSoFar')}</span><b>{t('mq.rank', { r: num(rank) })}</b></div>
      {!tight && (
        <>
          <div className="mq-heat-t" role="img" aria-label={word.charAt(0).toUpperCase() + word.slice(1)}>
            {at != null && (
              <span className="mq-heat-p" style={{ width: `${(at * 100).toFixed(2)}%` }}>
                <i><b style={{ backgroundColor: heatColour(at) }} /></i>
              </span>
            )}
          </div>
          <div className="mq-heat-e" aria-hidden="true"><span>{t('mq.heatCold')}</span><b>{t('mq.heatPlayer')}</b></div>
        </>
      )}
    </div>
  );
}

/** A flag picture from public/flags (lib/mysteryRules.js flagOf), never an emoji. */
export function FlagImg({ src, className = 'mq-flag' }) {
  if (!src) return null;
  // A flag that does not load leaves no empty box behind: the name beside it says the nation.
  return <img className={className} src={`/${src}`} width="20" height="14" alt="" aria-hidden="true" decoding="async"
    onError={(e) => { e.currentTarget.style.display = 'none'; }} />;
}

/** How long to wait before fetching a photo that failed again: three tries, further and further apart. */
export const PHOTO_RETRY_MS = [1500, 6000, 20000];

/**
 * The round face: the reviewed photo cropped on the head (lib/photoCrop.js), or
 * the shirt in a ring from the guest Profile when there is none. Production has
 * none yet (R15: the reviewed list is empty until the owner approves photos).
 * `entry` is the lean photo file's record for this player, or undefined.
 */
export function Face({ entry, px, ring = false }) {
  const v = photoView(entry, px);
  const size = { width: px, height: px };
  // Where the picture can come from, in order: our own copy (public/mystery-
  // faces, inside the app too), then the Commons thumbnail (4 Dec 2026).
  const tries = v ? [v, v.fallback].filter(Boolean) : [];
  const srcs = tries.map((x) => x.src).join('\n');
  // `at` is the source on screen; past the last one, every source failed and
  // the shirt takes their place, as for a player with no photo (a photo that
  // does not arrive must not leave an empty dark circle). Keyed on the
  // sources, so a new player gets his own tries.
  const [state, setState] = useState({ key: null, at: 0 });
  const at = state.key === srcs ? state.at : 0;
  const failed = !!v && at >= tries.length;
  // ONE FAILED LOAD WAS FINAL (30 Nov 2026): Alex's phone showed the shirt for
  // Van Basten, whose photo is in the app. So when every source has failed,
  // they are fetched again a few times, in order, and whenever the phone is
  // back online. Off the page, so the shirt stays until a photo is here and
  // nothing flickers.
  useEffect(() => {
    if (!failed) return undefined;
    const list = srcs.split('\n');
    const waits = [...PHOTO_RETRY_MS];
    let timer = 0; let busy = false; let gone = false;
    const wait = () => { if (waits.length) timer = setTimeout(fetchAgain, waits.shift()); };
    function fetchAgain() {
      if (busy || gone) return;
      busy = true; clearTimeout(timer);
      const next = (i) => {
        if (gone) return;
        if (i >= list.length) { busy = false; wait(); return; }
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.onload = () => { if (!gone) setState({ key: srcs, at: i }); };
        img.onerror = () => next(i + 1);
        img.src = list[i];
      };
      next(0);
    }
    wait();
    window.addEventListener('online', fetchAgain);
    return () => { gone = true; clearTimeout(timer); window.removeEventListener('online', fetchAgain); };
  }, [srcs, failed]);
  if (!v || failed) {
    return (
      <span className={`mq-face is-none${ring ? ' is-ring' : ''}`} style={size} aria-hidden="true">
        <Shirt size={Math.round(px * 0.42)} strokeWidth={1.9} />
      </span>
    );
  }
  const shown = tries[at];
  return (
    <span className={`mq-face${ring ? ' is-ring' : ''}`} style={size} aria-hidden="true">
      <img key={shown.src} src={shown.src} alt="" decoding="async" referrerPolicy="no-referrer"
        style={{ width: shown.box.width, height: shown.box.height, left: shown.box.left, top: shown.box.top }}
        onError={() => setState({ key: srcs, at: at + 1 })} />
    </span>
  );
}

function Tile({ label, value, state, pre = null, post = null, sr = '', t }) {
  return (
    <div className={`mq-t is-${FILL[state] || 'n'}`}>
      <span className="mq-t-l">{label}</span>
      <span className="mq-t-v">{pre}<span className="mq-t-x">{value}</span>{post}</span>
      <span className="mq-sr">{`, ${t(`mq.st.${state}`)}${sr ? `, ${sr}` : ''}`}</span>
    </div>
  );
}

/**
 * One guess: the face, the name ("Latest guess" under the newest only), the
 * rank with its band word, then four tiles two by two. `v` is tileVerdicts()
 * for this guess, or null while the rules data loads (the tiles wait).
 * The Mystery Player race (screens/MysteryRace.jsx) passes `note`, the
 * guesser's disc and name, drawn where the daily shows "Latest guess", and
 * `className`/`vars` for its newest row's highlight. Unset, the row is the
 * daily's exactly.
 */
export function GuessRow({ g, v, photo, latest, t, num, bandWord, note = null, className = '', vars = null }) {
  return (
    <li className={className ? `mq-g ${className}` : 'mq-g'} style={{ '--c': BAND_COLOUR[g.band] || BAND_COLOUR.cold, ...vars }}>
      <div className="mq-gh">
        <Face entry={photo} px={52} />
        <div className="mq-gn">
          <b>{g.name}</b>
          {note || (latest && <em>{t('mq.latest')}</em>)}
        </div>
        <div className="mq-gr">
          <b>{num(g.rank)}</b>
          <i>{bandWord(g.band)}</i>
        </div>
      </div>
      {v && (
        <div className="mq-tiles">
          <Tile t={t} label={t('mq.t.club')} state={v.club.state}
            value={v.club.club || (v.club.state === 'different' ? t('mq.none') : '—')} />
          <Tile t={t} label={t('mq.t.pos')} state={v.position.state}
            value={v.position.slot ? t(`mq.slot.${v.position.slot}`) : '—'} />
          <Tile t={t} label={t('mq.t.nation')} state={v.nation.state}
            pre={<FlagImg src={v.nation.flag} />} value={v.nation.nation || '—'} />
          <Tile t={t} label={t('mq.t.born')} state={v.born.state} value={v.born.year || '—'}
            post={v.born.arrow === 'down' ? <ArrowDown size={13} strokeWidth={2.8} aria-hidden="true" />
              : v.born.arrow === 'up' ? <ArrowUp size={13} strokeWidth={2.8} aria-hidden="true" /> : null}
            sr={v.born.arrow === 'down' ? t('mq.bornEarlier') : v.born.arrow === 'up' ? t('mq.bornLater') : ''} />
        </div>
      )}
    </li>
  );
}

/** What a taken card says, as the strip's value. */
export function hintValue(card, t) {
  if (!card?.available) return '—';
  const v = card.value;
  switch (card.key) {
    case 'teammate': case 'teammateMain': return v.name;
    case 'club': return v.oneClub ? t('mq.oneClub') : v.club;
    case 'careerYears': return `${v.from}–${v.to ?? t('mq.now')}`;
    case 'nation': return <><FlagImg src={v.flag} />{v.nation}</>;
    case 'birthYear': return String(v.year);
    default: return '—';
  }
}

/**
 * The strip on the card (B2, R1, R4). Taken hints as rows (label, value); then
 * one more row: "Hint ready" with Choose while a round is open, the round's
 * state when it offers nothing, or the next round's fixed words while it waits
 * ("Hint · After 4 guesses", no countdown). `cards` is null until the rules
 * data has loaded; the Choose pill waits for it.
 */
export function HintStrip({ n, taken, cards, held, open, onChoose, t }) {
  const findCard = (h) => cards?.[h.round]?.find((c) => c.key === h.key);
  const rows = [...taken].sort((a, b) => a.round - b.round).map((h) => (
    <div key={`${h.round}-${h.key}`} className="mq-lk is-taken">
      <span className="mq-lk-l"><Lightbulb size={16} strokeWidth={2.2} aria-hidden="true" />{t(`mq.k.${h.key}`)}</span>
      <b className="mq-lk-v">{cards ? hintValue(findCard(h), t) : '…'}</b>
    </div>
  ));
  const round = open[0];
  if (round != null) {
    const list = cards?.[round] || null;
    const offered = list ? list.filter((c) => c.available) : null;
    if (offered && !offered.length) {
      rows.push(<div key="r" className="mq-lk"><span className="mq-lk-l"><Lock size={14} strokeWidth={2.2} aria-hidden="true" />{t('mq.noneRound')}</span></div>);
    } else if (offered && offered.every((c) => held[c.key])) {
      rows.push(<div key="r" className="mq-lk"><span className="mq-lk-l"><Lightbulb size={16} strokeWidth={2.2} aria-hidden="true" />{t('mq.heldRound')}</span></div>);
    } else {
      rows.push(
        /* The whole row is the button, not only the small pill (26 Nov 2026). */
        <button key="r" type="button" className="mq-lk is-ready" onClick={onChoose} disabled={!list} aria-haspopup="dialog">
          <span className="mq-lk-l"><Lightbulb size={16} strokeWidth={2.2} aria-hidden="true" />{t('mq.hintReady')}</span>
          <span className="mq-pill">{t('mq.choose')}</span>
        </button>,
      );
    }
  } else {
    const next = [{ round: 1, after: 4 }, { round: 2, after: 8 }].find((r) => !taken.some((h) => h.round === r.round) && n < r.after);
    if (next) {
      rows.push(
        <div key="r" className="mq-lk">
          <span className="mq-lk-l"><Lock size={14} strokeWidth={2.2} aria-hidden="true" />{t(taken.length ? 'mq.nextHint' : 'mq.hint')}</span>
          <i className="mq-lk-w">{t('mq.after', { n: next.after })}</i>
        </div>,
      );
    }
  }
  if (!rows.length) return null;
  return <div className="mq-strip">{rows}</div>;
}

const CARD_LOOK = {
  teammate: { cls: 'a', Icon: Users }, club: { cls: 'b', Icon: Shield }, careerYears: { cls: 'c', Icon: CalendarRange },
  teammateMain: { cls: 'a', Icon: Users }, nation: { cls: 'b', Icon: Flag }, birthYear: { cls: 'c', Icon: Cake },
};

/**
 * A bottom sheet: the dim behind it closes it; the app's modal hook gives it
 * focus on open, Escape, the Tab trap, focus back on close and the back gesture.
 */
function Sheet({ labelId, onClose, className = '', children }) {
  const ref = useRef(null);
  useModalA11y({ isOpen: true, onClose, ref });
  return (
    <div className="mq-sheet-wrap">
      <div className="mq-dim" onClick={onClose} aria-hidden="true" />
      <section ref={ref} className={`mq-sheet ${className}`} role="dialog" aria-modal="true" aria-labelledby={labelId}>
        <i className="mq-grab" aria-hidden="true" />
        {children}
      </section>
    </div>
  );
}

/**
 * "Choose a hint" (B2, R1, R4): the round's cards that can be offered, each a
 * gradient card; a card whose fact a green tile already gives is greyed with
 * "You already have this" and cannot be taken. Then "Keep guessing" and the
 * line about a clean solve.
 */
export function HintSheet({ round, cards, held, roundTwoOpen, onTake, onClose, t }) {
  const list = (cards?.[round] || []).filter((c) => c.available);
  const sub = round === 2 ? t('mq.sheetSub2') : roundTwoOpen ? t('mq.sheetSub1Now') : t('mq.sheetSub1');
  return (
    <Sheet labelId="mq-sheet-h" onClose={onClose} className="is-hints">
      <h2 id="mq-sheet-h">{t('mq.sheetH')}</h2>
      <p className="mq-sheet-sub">{sub}</p>
      {list.map((c) => {
        const look = CARD_LOOK[c.key] || CARD_LOOK.club;
        const isHeld = !!held[c.key];
        return (
          <button key={c.key} type="button" className={`mq-o is-${look.cls}${isHeld ? ' is-held' : ''}`}
            onClick={() => { if (!isHeld) onTake(c); }} disabled={isHeld} aria-disabled={isHeld || undefined}>
            <span className="mq-o-i" aria-hidden="true"><look.Icon size={20} strokeWidth={2.2} /></span>
            <span className="mq-o-t">
              <b>{t(`mq.c.${c.key}`)}</b>
              <i>{isHeld ? t('mq.held') : t(`mq.c.${c.key}Sub`)}</i>
            </span>
            {!isHeld && <ChevronRight size={20} strokeWidth={2.2} className="mq-o-c" aria-hidden="true" />}
          </button>
        );
      })}
      <button type="button" className="mq-keep" onClick={onClose}>{t('mq.keep')}</button>
      <p className="mq-sheet-foot">{t('mq.sheetFoot')}</p>
    </Sheet>
  );
}

/** Each shown photo's author and licence, with a link to its Commons page (CC BY-SA asks for it). */
export function CreditsSheet({ items, onClose, t }) {
  return (
    <Sheet labelId="mq-credits-h" onClose={onClose} className="is-credits">
      <h2 id="mq-credits-h">{t('mq.credits')}</h2>
      <p className="mq-sheet-sub">{t('mq.creditsSub')}</p>
      <ul className="mq-cr">
        {items.map((it) => (
          <li key={it.id}>
            <b>{it.name}</b>
            <span>{[it.a, it.l].filter(Boolean).join(' · ')}</span>
            {it.pg && (
              <a href={it.pg} target="_blank" rel="noopener noreferrer">
                {t('mq.commonsPage')}<ExternalLink size={13} strokeWidth={2.2} aria-hidden="true" />
              </a>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="mq-keep" onClick={onClose}>{t('mq.close')}</button>
    </Sheet>
  );
}
