import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import EN from '../../src/i18n/en.js';

/**
 * DailyDone — ONE return-loop panel under every decided daily (2026-09-06).
 *
 * Before it, each game had its own finish: four share buttons in four styles,
 * a countdown on two, the streak on one, the reminder ask as a bottom sheet 7s
 * after Daily 7 only (0 of its first 10 shows converted), and no "how everyone
 * did" since the fake percentile was removed. These pin the shape.
 */
const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const APP = read('../../src/App.jsx');
// The share-card canvas moved to lib/shareCardRender.js on 2026-10-04 (weight).
const SHARE_RENDER = read('../../src/lib/shareCardRender.js');
// The Daily 7 host is the Results screen, extracted from App.jsx on 2026-09-06 (E16).
const RESULTS = read('../../src/screens/ResultsScreen.jsx');
const HUB = read('../../src/screens/OnlineHubTab.jsx'); // the Online tab, extracted the same day
const NOTIF_HOOK = read('../../src/hooks/useLocalNotifications.js'); // the ask gate + reminder scheduling, extracted 2026-09-06 (E16 hook 6)
const DD = read('../../src/components/DailyDone.jsx');
const CSS = read('../../src/components/dailyDone.css');
const LIB = read('../../src/lib/dailyResults.js');
const NOTIF = read('../../src/lib/notifications.js');
const MIG = read('../../supabase/migrations/v1_9_daily_results.sql');
const HOSTS = {
  footle: read('../../src/games/FootballWordle.jsx'),
  trail: read('../../src/screens/TransferTrail.jsx'),
  mystery: read('../../src/screens/MysteryPlayer.jsx'),
  top10: read('../../src/screens/Top10.jsx'),
};

describe('DailyDone — one panel, four surfaces', () => {
  it('every daily host renders the shared panel with its game key', () => {
    expect(HOSTS.footle).toMatch(/<DailyDone[\s\S]*?game="footle"/);
    expect(HOSTS.trail).toMatch(/<DailyDone[\s\S]*?game="trail"/);
    expect(HOSTS.top10).toMatch(/<DailyDone[\s\S]*?game="top10"/);
    // One since 26 Nov 2026 (the Mystery finish of mystery-finish-7): won or given up, the same card.
    expect(HOSTS.mystery.match(/<DailyDone[\s\S]*?game="mystery"/g) || []).toHaveLength(1);
    expect(RESULTS.match(/<DailyDone game="daily7"/g) || []).toHaveLength(2);             // mobile + desktop card
  });

  it('the old per-game finish pieces are gone', () => {
    expect(APP, 'TomorrowTeaser retired').not.toMatch(/function TomorrowTeaser|<TomorrowTeaser/);
    expect(APP, 'the 7-second sheet never opens').not.toMatch(/setNotifPromptOpen\(true\)/);
    expect(APP, 'no deferred save prompt').not.toMatch(/saveNudgePendingRef/);
    expect(HOSTS.footle, 'Footle share button lives in the panel').not.toMatch(/className="wd-share" onClick=\{onShare\}/);
    expect(HOSTS.footle, 'countdown footer lives in the panel').not.toMatch(/wd-result-foot/);
    expect(HOSTS.mystery, 'Mystery countdown lives in the panel').not.toMatch(/nextIn/);
    expect(HOSTS.trail, 'the Mystery chain is a still-open row now').not.toMatch(/onPlayMystery/);
  });

  it('the bails stay measured even though nothing opens', () => {
    // daily-play-counts pins the three notif-prompt-skipped bails; keep them.
    expect((NOTIF_HOOK.match(/notif-prompt-skipped/g) || []).length).toBe(3);
  });

  it('is honest: the distribution only appears at n >= 20, never fabricated', () => {
    expect(LIB).toMatch(/export const MIN_N = 20;/);
    expect(LIB).toMatch(/if \(!dist \|\| dist\.n < MIN_N\) return null;/);
    expect(DD).toMatch(/summariseDistribution\(/);
    expect(DD).not.toMatch(/Math\.random|seed/i);
  });

  it('the panel is drawn, not decorated: Lucide icons, no emoji, no eyebrow', () => {
    // eslint-disable-next-line no-misleading-character-class
    expect(DD).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    expect(DD).toMatch(/from "lucide-react"/);
    expect(CSS).not.toMatch(/text-transform:\s*uppercase/);
    expect(CSS).not.toMatch(/border-left:\s*[2-9]px/);
  });

  it('one green primary (share); every other pill is quiet', () => {
    const share = CSS.match(/\n\.dd-share\{[^}]*\}/)?.[0] || '';
    expect(share).toContain('background:var(--accent)');
    expect(share).toContain('border-radius:999px');
    const pill = CSS.match(/\n\.dd-pill\{[^}]*\}/)?.[0] || '';
    expect(pill).toContain('background:var(--s2)');
  });

  it('reminds at the player\'s own hour, not a constant', () => {
    expect(NOTIF).toMatch(/getReminderHour\(\)/);
    expect(NOTIF).not.toMatch(/REMINDER_HOUR = 19/);
    // The hour note moved into the lib on 2026-09-06, under the same one-shot
    // claim as the row write — two panels mount per result and both fired it.
    expect(LIB).toMatch(/noteCompletionHour\(\)/);
  });

  it('a live streak gets ONE evening streak-at-risk nudge, today only, named', () => {
    expect(NOTIF).toMatch(/STREAK_RISK_ID = ID_BASE \+ 40/);
    expect(NOTIF).toMatch(/streak >= 2 && getReminderHour\(\) < STREAK_RISK_HOUR/);
    // The words are a key since i18n step 7 (rem.streak), named with the count.
    expect(NOTIF).toMatch(/t\('rem\.streak', \{ n: streak \}\)/);
    expect(EN['rem.streak']).toMatch(/\{n\}-day daily streak ends at midnight/);
    expect(NOTIF, 'cancelled with tonight when the player plays').toMatch(/\{ id: ID_BASE \}, \{ id: STREAK_RISK_ID \}/);
    expect((NOTIF_HOOK.match(/scheduleReminderWindow\(\{ skipToday: [^}]*streak: loginStreak \}\)/g) || []).length).toBe(3);
  });

  it('guest-first Online + Profile: what a guest can do comes first; the account ask is a quiet, named row', () => {
    // Online: no empty "You vs ?" scoreboard for a guest; Create Room only for
    // accounts.
    // INTENDED CHANGE, 25 Nov 2026 (the Multiplayer tab rebuilt on Home's kit; Alex: "Yes, build
    // it"). The guest's block and the account's are now the two arms of one pitch card, so the
    // old shape (`{!needsAccount && (` over an inline-styled box) is gone; the pitch reads "Who
    // knows more, you or your mates?" without the dash, and the code field's question is its
    // heading ("Got a code?" over "Type it here"). What this test is for has not changed.
    expect(HUB).toMatch(/\{needsAccount \? \(\n/);
    expect(HUB.indexOf('t("oh.pitch")'), 'the guest arm holds the pitch, the account arm the record and Create room').toBeLessThan(HUB.indexOf('t("oh.noMatches")'));
    expect(HUB.indexOf('t("oh.challenge")')).toBeLessThan(HUB.indexOf('t("oh.create")'));
    expect(HUB, 'the green slab no longer flips to a sign-up label').not.toMatch(/needsAccount \? "Sign up to play online"/);
    // The guest's first block is the PITCH (what a room is + the one green
    // button = sign-up), above local play and join-by-code.
    // The words are keys since i18n step 7 (oh.pitch, oh.codePh, oh.challenge).
    expect(EN['oh.pitch']).toBe('Who knows more, you or your mates?');
    expect([EN['oh.codeHead'], EN['oh.codePh']]).toEqual(['Got a code?', 'Type it here']);
    expect(EN['oh.challenge']).toBe('Challenge your mates'); // "mates" everywhere since round 7 (3 Dec 2026)
    expect(HUB).toContain('t("oh.pitch")');
    expect(HUB.indexOf('t("oh.challenge")')).toBeLessThan(HUB.indexOf('{needsAccount && joinBlock}'));
    expect(HUB.indexOf('t("oh.local")')).toBeLessThan(HUB.indexOf('{needsAccount && joinBlock}'));
    expect(HUB).toContain('t("oh.challenge")');
    // Profile: the ask comes AFTER the player's own card.
    // INTENDED CHANGE, 25 Nov 2026 (the Profile of a player who is not signed in, rebuilt; Alex:
    // "good, build when ready please"). The quiet named row ("Saved on this phone only" with a small
    // grey "Sign in" pill, which he called hectic) is one solid "Create free account" with a line
    // under it. It still comes after the card, and it still opens the sheet the row opened.
    const PROFILE = read('../../src/screens/ProfileScreen.jsx');
    expect(PROFILE).not.toMatch(/>Save your progress</);
    // 3 Dec 2026 (round 8): the account block is a function now (guestAccount), written above the
    // card it follows, so the order is read from the render: the button comes after the card.
    const GOLDEN = JSON.parse(read('./i18n-screens.golden.json'));
    for (const [k, card] of [['profile: guest, 4 answered, example dismissed', 'class="gp-card"'], ['profile: anonymous invite player, rated', 'class="bq-pick"']]) {
      const g = GOLDEN[k];
      expect(g.indexOf(card), k).toBeGreaterThan(0);
      expect(g.indexOf('class="gp-cta"'), k).toBeGreaterThan(g.indexOf(card));
    }
    expect(PROFILE).toContain("const openAccount = () => { try { openAuthPrompt?.(isAnonUser ? 'upgrade' : 'save'); } catch {} };");
    expect(PROFILE).toContain('<button type="button" className="gp-cta" onClick={openAccount}>{t(isAnonUser ? "pf.saveAcct" : "gp.create")}</button>');
    expect([EN['gp.create'], EN['gp.keeps']]).toEqual(['Create free account', 'Keeps your card on any phone']);
  });

  it('a rating needs answered questions, not just a game (no 64 · Silver after one Footle)', () => {
    const PROFILE = read('../../src/screens/ProfileScreen.jsx');
    // The INVARIANT, not a copy-count: every played flag must derive from the
    // rating threshold. `toBe(3)` pinned three verbatim duplicates as the
    // requirement, so collapsing them would have read as a regression.
    const offenders = PROFILE.match(/const (hasPlayed|played) = (?!.*(MIN_RATED_ANSWERS|hasRatedData|card\.rated)).*/g);
    expect(offenders, 'a played flag that does not use the rating threshold').toBeNull();
    expect(PROFILE).toMatch(/const hasPlayed = \(stats\?\.totalAnswered \|\| 0\) >= MIN_RATED_ANSWERS;/);
    expect(read('../../src/lib/scoring.js')).toMatch(/export const MIN_RATED_ANSWERS = 10;/);
    expect(read('../../src/components/BallIqCardFace.jsx')).not.toMatch(/answered > 0/);
    expect(PROFILE).not.toMatch(/const hasPlayed = \(stats\?\.gamesPlayed \|\| 0\) > 0/);
  });

  it('NO surface prints a rating before there is data — not just the owner\'s card', () => {
    // The owner's card was gated on 2026-09-06; three other surfaces were not,
    // and two of them are PUBLIC. computeCard now carries `rated` so all four
    // inherit one answer instead of asking the question four ways.
    const CARD = read('../../src/lib/ballIqCard.js');
    // ⚠️ MATCH THE CLAIM, NOT THE SPELLING. This pinned the literal
    // `rated: answeredTotal >= MIN_RATED_ANSWERS` and broke on 2026-09-11 when
    // that expression was hoisted to a named const so the TIER could be gated
    // on it too — a refactor that strengthened the very property being tested.
    // A source guard that pins one phrasing fails on edits it does not care
    // about; pin the threshold and the field instead.
    expect(CARD, 'the card computes whether it has enough data')
      .toMatch(/answeredTotal >= MIN_RATED_ANSWERS/);
    expect(CARD, 'and publishes it on the card as `rated`')
      .toMatch(/\brated: isRated\b|\brated: answeredTotal >= MIN_RATED_ANSWERS\b/);

    const PROFILE = read('../../src/screens/ProfileScreen.jsx');
    expect(PROFILE, 'the friend card uses the same test as the owner card')
      .toMatch(/const played = card\.rated;/);
    expect(PROFILE, 'one answered question must not count as played')
      .not.toMatch(/const played = Object\.values\(fCat\)\.some/);

    // The shared PNG — the most public surface the rating has.
    expect(SHARE_RENDER).toMatch(/const _rated = card\?\.rated !== false;/);
    expect(SHARE_RENDER, 'the PNG prints a dash, not a number, when unrated')
      .toMatch(/_trackedText\(ctx, _rated \? String\(card\?\.overall \?\? "—"\) : "—"/);

    // The OG unfurl — api/og.js publishes ov at 48px to anyone who sees it.
    const SHARE = read('../../src/hooks/useShare.js');
    expect(SHARE, 'rating params are omitted until rated').toMatch(/\.\.\.\(card\.rated \? \{/);
    // The ov/ti/r lines still EXIST -- they just live inside the conditional
    // now, so a "not.toMatch" on them is a false positive. What matters is
    // that they sit after the gate, never before it.
    expect(SHARE.indexOf('ov: String(card.overall)'),
      'the rating params must be inside the card.rated spread')
      .toBeGreaterThan(SHARE.indexOf('...(card.rated ? {'));
  });

  it('the panel reports that it was SEEN, once, so the ask has a denominator', () => {
    // Every other event in DailyDone is a tap. Without a shown event, push
    // reach cannot be read: "Remind me" taps have no denominator, so nobody can
    // tell an unseen ask from a refused one.
    expect(DD).toMatch(/track\("dd-shown"/);
    expect(DD, 'it carries the state of the ask, not just that the panel rendered')
      .toMatch(/remind: remind\?\.state \|\| "none"/);

    // TWO panels mount per result (mobile + desktop card) -- asserted in the
    // first test in this file. The result write next door needed a synchronous
    // claim for exactly that reason, and a mount event without one would double
    // every denominator it produces. Pin the claim, not just the event.
    expect(DD, 'a module-level claim set').toMatch(/const shownClaims = new Set\(\);/);
    expect(DD, 'claimed before the event fires, synchronously')
      .toMatch(/if \(shownClaims\.has\(key\)\) return;\s*\n\s*shownClaims\.add\(key\);\s*\n\s*track\("dd-shown"/);
    expect(DD, 'keyed per game and edition').toMatch(/const key = `\$\{game\}:\$\{edition \?\? "\?"\}`;/);
  });

  it('the migration follows the house rules', () => {
    expect(MIG).toMatch(/enable row level security/);
    expect(MIG).toMatch(/revoke all on table public\.daily_results from anon, authenticated, public/);
    expect((MIG.match(/revoke all on function/g) || []).length).toBe(2);
    expect(MIG).toMatch(/security definer/i);
  });

  it('the History tab (ex-Daily) lists NO puzzle rows — those live on Home only', () => {
    // Alex, 2026-09-06: Home and the Daily tab listed the same four puzzles.
    // The tab keeps the countdown, streak strip, recent days and archive.
    // 26 Nov 2026: on a phone he approved a Today row in the list of days, four play buttons
    // (tests/unit/history-tab.test.js). Home's ROWS, a title, a line and a pill for each game, are
    // still Home's alone: the row class is on this screen only as the kit's still row (the streak
    // card and the day-complete, repair and shields cards), never as a game's row.
    const DAILY = read('../../src/screens/DailyScreen.jsx');
    expect((DAILY.match(/todays-seven-secondary/g) || []).length).toBe((DAILY.match(/className="todays-seven-secondary is-still"/g) || []).length);
    expect(DAILY).not.toMatch(/is-mode|t7s-name|m\.sub\b|subLong\}/);
    expect(DAILY).not.toMatch(/background: m\.theme\.card|m\.theme\.btnBg/);
    // i18n step 4: the tab's own title is the same "tab.daily" key as the tab bar.
    expect(DAILY).toMatch(/>\{t\("tab\.daily"\)\}<\/div>/);
    // i18n step 1: the label is the "tab.daily" key, English "History" in src/i18n/en.js.
    expect(APP).toMatch(/id:"daily",\s*Icon: CalendarDays, label:t\("tab\.daily"\), badge: false/);
    expect(EN['tab.daily']).toBe('History');
    expect(DAILY, 'result strings carry no glyphs').not.toMatch(/`[✓✗] /);
  });

  it('App passes the live services to all four game screens and the results screen', () => {
    expect(APP).toMatch(/services=\{footleServices\}/);
    // Transfer Trail, Mystery Player and Top 10, and the Draft (not a daily
    // yet, but it takes the same haptics, sounds and confetti), and Stitch-up
    // (the Trail's board as a one-off; it never announces a daily), and since
    // 29 Nov 2026 Ballpark (a daily in a preview build, BALLPARK_LIVE).
    expect((APP.match(/services=\{dailyScreenServices\}/g) || []).length).toBe(6);
    expect(APP).toMatch(/dailyDone=\{dailyDoneServices\}/);
    // The TDZ rule: the memo must not reference a const declared below it.
    expect(APP.indexOf('const dailyDoneServices')).toBeGreaterThan(APP.indexOf('const startMode'));
    expect(APP.slice(APP.indexOf('const dailyDoneServices'), APP.indexOf('const footleServices'))).not.toMatch(/\bplayDaily\b/);
  });
});

describe('Next up says Continue for a daily already started (10 Nov 2026)', () => {
  it('the card reads the item\'s open flag', () => {
    expect(DD).toContain('t(first.open ? "home.row.continue" : "common.play")');
    expect(EN['home.row.continue']).toBe('Continue');
  });
  it('the app marks Footle, Daily 7 and Top 10 as open when they are in progress', () => {
    expect(APP).toMatch(/name: tl\("dd\.contToday", \{ g: "Footle" \}\), short: "Footle", open: true/);
    expect(APP).toMatch(/d7Open = dailyRunAnswered\(dateToYMD\(new Date\(\)\)\) > 0/);
    expect(APP).toMatch(/today\("daily7", "Daily 7"\), open: d7Open/);
    expect(APP).toMatch(/today\("top10", "Top 10"\), open: \(t10\?\.picks\?\.length \|\| 0\) > 0/);
  });
});
