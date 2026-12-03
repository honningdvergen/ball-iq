// Batch 8: the Profile tab on a wide window (1024 and up). Never reviewed
// before. At >=1024 (app.css:3260-3326) the screen becomes a two-column grid:
// a "Profile" heading, a left column with the rating card (.pd-rating) and the
// league grid (.pd-leagues, ProfileScreen.jsx:2169-2256), a right column with
// the scouting report and a "Share profile card" button (.pd-scout, .pd-share,
// ProfileScreen.jsx:2701-2734), and a full-width column under both with the
// ladder, the friends block and the badge grid (ProfileScreen.jsx:2737 on).
// The phone column (.profile-mobile-identity) is hidden there.
//
// Sizes: 1024x768 and 1280x800, WebKit without its phone mode, no touch.
// The same made-up session and test data as the phone states (profile.mjs);
// nothing reaches a real server. No daily puzzle is opened; the clock is
// moved back 5 days as everywhere in this groundwork.
//
// See batch-8-profile-wide.md for what each state is and why.

import { SKIP } from '../harness.mjs';
import {
  MATES, LONG_MATE, NEW_MATE, REQUESTER, NEW_STATS, PARTWAY_STATS,
  friendship, signedData, signIn, stats, SIGNED, RATED_SEEDS, openProfile,
} from './profile.mjs';

const D = 5;
const WIDE = [1024, 1280];

const SEL = {
  heading: '.pd-hdr',
  rating: '.pd-rating',
  ratingEyebrow: '.pd-rating-eyebrow',
  avatar: '.pd-avatar',
  name: '.pd-name',
  overall: '.pd-overall-num',
  cold: '.pd-coldstart',
  leagues: '.pd-leagues',
  league: '.pd-league',
  leagueIcon: '.pd-league-flag',
  scout: '.pd-scout',
  scoutRows: '.pd-scout-row',
  share: '.pd-share',
  journey: '.journey-section',
  friends: '.friends-section',
  badges: '.badges-section',
  appbar: '.fd-appbar, .fd-head',
};

async function openWide(page, origin) {
  await openProfile(page, origin);
  await page.locator('.pd-left').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(700);
}
async function openWideSigned(page, origin, opts = {}) {
  await signIn(page, opts);
  await openWide(page, origin);
  // The friends block draws once the mates load has settled.
  await page.locator('.friends-section').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(600);
}
async function scrollTo(page, sel, off = 90) {
  const el = page.locator(sel).first();
  await el.waitFor({ state: 'attached', timeout: 8000 });
  await el.evaluate((n, o) => window.scrollTo(0, Math.max(0, n.getBoundingClientRect().top + window.scrollY - o)), off);
  await page.waitForTimeout(400);
}
const toEnd = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

const base = { screen: 'profile-wide', widths: WIDE, daysBack: D, settle: 700, selectors: SEL };
const signedBase = (opts, seeds = RATED_SEEDS) => ({ ...base, seeds: { ...SIGNED, ...seeds }, supabase: signedData(opts) });
const WITH_REQ = { friendships: [...MATES.map((m) => friendship(m)), friendship(REQUESTER, 'pending', true)] };

export const states = [
  // ── Not signed in ────────────────────────────────────────────────────────
  // The guest's gold card is the phone column, which this width hides; the
  // wide window draws its own rating card for a guest too.
  { ...base, state: 'guest-new', seeds: stats(NEW_STATS), run: (p, c) => openWide(p, c.origin) },
  { ...base, state: 'guest-partway', seeds: stats(PARTWAY_STATS), run: (p, c) => openWide(p, c.origin) },
  { ...base, state: 'guest-rated', seeds: RATED_SEEDS, run: (p, c) => openWide(p, c.origin) },
  { ...base, state: 'guest-rated-below', seeds: RATED_SEEDS, run: async (p, c) => { await openWide(p, c.origin); await toEnd(p); } },

  // ── Signed in ────────────────────────────────────────────────────────────
  { ...signedBase(WITH_REQ), state: 'signed-rated', run: (p, c) => openWideSigned(p, c.origin) },
  { ...signedBase(WITH_REQ), state: 'signed-rated-ladder', run: async (p, c) => { await openWideSigned(p, c.origin); await scrollTo(p, '.journey-section'); } },
  { ...signedBase(WITH_REQ), state: 'signed-rated-friends', run: async (p, c) => { await openWideSigned(p, c.origin); await scrollTo(p, '.friends-section'); } },
  { ...signedBase(WITH_REQ), state: 'signed-rated-badges', run: async (p, c) => { await openWideSigned(p, c.origin); await toEnd(p); } },
  { ...signedBase({ stats: NEW_STATS, xp: 0, friendships: [] }, { ...stats(NEW_STATS) }), state: 'signed-new',
    run: (p, c) => openWideSigned(p, c.origin) },
  { ...signedBase({ username: 'Kristoffer Haugland-Joh', friendships: [friendship(LONG_MATE), friendship(NEW_MATE), ...MATES.map((m) => friendship(m))] }), state: 'signed-long-names',
    run: (p, c) => openWideSigned(p, c.origin) },
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'signed-name-edit',
    run: async (p, c) => { await openWideSigned(p, c.origin); await p.locator('.pd-nrow button').first().click(); await p.waitForTimeout(400); } },
  { ...signedBase({ friendships: 'fail' }), state: 'signed-mates-failed',
    run: async (p, c) => { await openWideSigned(p, c.origin, { friendships: 'fail' }); await scrollTo(p, '.friends-section'); } },
  // The one-time recalibration note (ProfileScreen.jsx:2224-2229). It shows
  // only to a rated player who has not dismissed it, and only before
  // RECAL_NOTE_EXPIRED; when the date has passed the state is skipped.
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }, { ...RATED_SEEDS, biq_card_recal_2026_09_10: null }), state: 'signed-recal-note',
    run: async (p, c) => {
      await openWideSigned(p, c.origin);
      if (!(await p.locator('.pd-left .pd-recal').count())) SKIP('no recalibration note: RECAL_NOTE_EXPIRED has passed for this clock');
    } },
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'signed-rated-es', lang: 'es', run: (p, c) => openWideSigned(p, c.origin) },
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'signed-rated-large-text', textScale: 1.3, run: (p, c) => openWideSigned(p, c.origin) },

  // ── A mate's page on a wide window (it reuses the league grid) ───────────
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)), people: MATES }), state: 'friend-profile',
    run: async (p, c) => {
      await openWideSigned(p, c.origin);
      await p.locator('.friends-section .friends-row-tap').first().click();
      await p.waitForTimeout(1500);
    } },
  { ...signedBase({ friendships: [friendship(LONG_MATE)], people: [LONG_MATE] }), state: 'friend-profile-long-name',
    run: async (p, c) => {
      await openWideSigned(p, c.origin);
      await p.locator('.friends-section .friends-row-tap').first().click();
      await p.waitForTimeout(1500);
    } },
];
