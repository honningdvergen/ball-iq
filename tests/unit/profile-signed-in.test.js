// The Profile tab for a SIGNED-IN player on a phone (25 Nov 2026; screens/ProfileScreen.jsx).
// Alex, of the scouting report it replaced: "This has to have value for the players, do they care
// about their accuracy, daystreak and longest run? I do not really think so?"; of a mates table that
// has already started, his own row first: "this i really liked actually a lot"; of the eighth drawing:
// "Yes, build it" (ball-iq-audit/2026-11-24/finish/profile-signed-in-8.png).
// What this file holds: what that player sees and no longer sees, that the wide window and the
// not-signed-in Profile kept their own, that nothing the friends block did was dropped, and the kit's
// rules for this screen (four type sizes, no outlines, no emoji). The sums behind the rows are in
// profile-next.test.js.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (p) => readFileSync(fileURLToPath(new URL(`../../${p}`, import.meta.url)), 'utf8');
const PROFILE = read('src/screens/ProfileScreen.jsx');
const FACE = read('src/components/BallIqCardFace.jsx');
const CSS = read('src/screens/signedProfile.css');
const APPCSS = read('src/app.css');
const GOLDEN = JSON.parse(read('tests/unit/i18n-screens.golden.json'));
const { awardableBadges } = await import('../../src/lib/profileNext.js');
const EN = (await import('../../src/i18n/en.js')).default;
const ES = (await import('../../src/i18n/es.js')).default;

// The phone column of a render: what a phone shows. Since 3 Dec 2026 (round 8) a wide window draws
// the same column in two parts and keeps nothing of its own.
// It is that div whole; the sheets a tap opens over the page render after it.
const phoneOf = (g) => {
  const i = g.indexOf('<div class="profile-mobile-identity">');
  const tag = /<div[\s>]|<\/div>/g;
  tag.lastIndex = i;
  for (let d = 0, m; (m = tag.exec(g));) if (!(d += m[0] === '</div>' ? -1 : 1)) return g.slice(i, tag.lastIndex);
  return g.slice(i);
};
const text = (s) => s.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '|').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\|+/g, '|');
const rated = phoneOf(GOLDEN['profile: signed in, rated, friends and requests']);
const alone = phoneOf(GOLDEN['profile: signed in, no friends yet, badge locked open, no rating yet']);

describe('what a signed-in player sees on a phone', () => {
  it('the card: the name with one pencil, one line under it, Share inside it', () => {
    expect(text(rated)).toContain('|Alex|');
    expect((rated.match(/lucide-pencil/g) || []).length, 'one pencil').toBe(1);
    // Rank and kind of player on ONE line; the XP and "Top N%" are off the card.
    expect(text(rated)).toContain('|Continental · Premier League Specialist|');
    expect(text(rated)).not.toMatch(/1,?640 XP|Top \d+%/);
    const card = rated.slice(0, rated.indexOf('home-section-title'));
    expect(card).toContain('class="sp-share"');
    expect(text(card)).toContain('|Share my card|');
    expect(rated, 'the solid green Share bar under the card').not.toContain('card-action-primary');
  });
  // 25 Nov 2026, later. The built card had kept the old ground, with its bright sweep from the top
  // right to the bottom left behind the rating and the rows; the approved drawing has none: dark,
  // one soft light from the top left, a fine line inside the edge.
  it('the card\'s ground is the drawing\'s, in the tier\'s own colour: no sweep, no corner glow, no shadow under it', () => {
    const cardOf = (p) => p.slice(p.indexOf('<div class="sp">'), p.indexOf('home-section-title'));
    // Gold (the rated scenario): the drawing's three stops as the tier's colour over #08080E.
    expect(cardOf(rated)).toContain('background:radial-gradient(120% 80% at 28% 12%, rgba(255,193,7,0.284) 0%, rgba(255,193,7,0.144) 42%, rgba(255,193,7,0.053) 100%), #08080E;border:0;');
    expect(cardOf(rated)).toContain('box-shadow:inset 0 0 0 1.5px rgba(255,193,7,0.38)');
    // Not rated yet is the silver palette: the same light in its colour, nothing written as gold.
    expect(cardOf(alone)).toContain('background:radial-gradient(120% 80% at 28% 12%, rgba(214,228,245,0.284) 0%, rgba(214,228,245,0.144) 42%, rgba(214,228,245,0.053) 100%), #08080E;border:0;');
    expect(cardOf(alone)).toContain('box-shadow:inset 0 0 0 1.5px rgba(214,228,245,0.38)');
    for (const p of [rated, alone]) expect(cardOf(p)).not.toMatch(/linear-gradient\(118deg|radial-gradient\(circle, |0 10px 30px|linear-gradient\(160deg/); // (the letter face has a light of its own: "circle at")
    expect(FACE).toContain('const kitGround = `radial-gradient(120% 80% at 28% 12%, ${tint(pal.accent, 0.284)} 0%, ${tint(pal.accent, 0.144)} 42%, ${tint(pal.accent, 0.053)} 100%), #08080E`;');
    // For gold those are the drawing's own #4E3D10, #2C2209 and #15120B to within four steps of blue.
    const over = (a) => [255, 193, 7].map((c, i) => Math.round([8, 8, 14][i] + (c - [8, 8, 14][i]) * a));
    expect([over(0.284), over(0.144), over(0.053)]).toEqual([[78, 61, 12], [44, 35, 13], [21, 18, 14]]);
    // A friend's card keeps the old ground, sweep and all. A not-signed-in player's card is on the
    // kit since 3 Dec 2026 (round 8), so it wears this ground too.
    for (const k of ['friend: loaded']) {
      expect(GOLDEN[k], k).toContain('linear-gradient(118deg');
      expect(GOLDEN[k], k).toContain('box-shadow:0 10px 30px rgba(0,0,0,0.42)');
      expect(GOLDEN[k], k).not.toContain('120% 80% at 28% 12%');
    }
    expect(GOLDEN['profile: anonymous invite player, rated']).toContain('120% 80% at 28% 12%');
    expect(GOLDEN['profile: anonymous invite player, rated']).not.toContain('linear-gradient(118deg');
  });
  it('mates on rating, the player among them in their place, then the empty seat', () => {
    const mates = rated.slice(rated.indexOf('sp-mates'), rated.indexOf('>Next up<'));
    // Jo and Sam Lee carry no record in the scenario, so neither has a rating: a dash, after the
    // rated player, the higher total score first.
    expect(text(mates)).toMatch(/\|1\|Alex\|\d+\|2\|Jo\|–\|3\|Sam Lee\|–\|4\|Add a mate\|1 request waiting\|Invite\|/);
    expect((mates.match(/class="sp-mate is-me"/g) || []).length).toBe(1);
    // A mate's row is a button that opens their profile; the player's own row is not. Since
    // 4 Dec 2026 (round 11) it is named by what it prints, with no aria-label (WCAG 2.5.3).
    expect(mates).toContain('<button type="button" class="sp-mate">');
    expect(mates).not.toContain('class="sp-mate" aria-label=');
    // Alone and nothing loaded yet: the player's row with no place printed, and the seat.
    const solo = alone.slice(alone.indexOf('sp-mates'), alone.indexOf('>Next up<'));
    expect(text(solo)).toMatch(/^[^|]*\|Alex\|–\|Add a mate\|Invite\|/);
  });
  it('next up: the next rank and the weakest area with a Play, no badge; then one Badges row', () => {
    // 2 Dec 2026 (Alex, on "Survivor · Best 10 of 20": "why do we have the survivor stuff at all
    // there"): the nearest badge is no longer one of the next steps. The badges stay one tap away.
    const next = text(rated.slice(rated.indexOf('>Next up<')));
    expect(next).toMatch(/\|Cult Hero\|1,360 XP to go\|Needs work\|Legends · \d+\|Play\|Badges\|4 of 11\|/);
    for (const badge of ['Veteran', 'Obsessed', 'Faithful', ' of 3,000 XP']) expect(next.split('|Badges|')[0], badge).not.toContain(badge);
    // No rating yet: no weakest area is named, so Next up is the rank alone.
    const cold = text(alone.slice(alone.indexOf('>Next up<')));
    expect(cold).not.toContain('Needs work');
    expect(cold).toMatch(/\|Cult Hero\|1,360 XP to go\|Badges\|0 of 11\|/);
  });
  it('gone from that page: the scouting report, the ladder in full, the friends block, the badge grid', () => {
    for (const p of [rated, alone]) {
      for (const gone of ['scouting-report', 'Scouting Report', 'Accuracy', 'Day streak', 'Best run', 'journey-section', 'friends-section', 'badges-section', 'No stats yet', 'YOU ARE HERE']) expect(p, gone).not.toContain(gone);
    }
    expect(EN['pf.noStats']).toBeUndefined(); expect(ES['pf.noStats']).toBeUndefined();
    expect(EN['pf.noStatsSub']).toBeUndefined(); expect(ES['pf.noStatsSub']).toBeUndefined();
  });
  it('no system emoji anywhere on it, on any of its screens', () => {
    const emoji = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/u;
    for (const k of Object.keys(GOLDEN).filter((n) => n.startsWith('profile: ') && !/^profile: (guest|anonymous)/.test(n))) {
      // The sheets a tap opens over the page (the photo menu, the league picker) are not this screen.
      const p = phoneOf(GOLDEN[k]);
      expect(emoji.test(p), `${k}: ${(p.match(emoji) || [])[0]}`).toBe(false);
    }
  });
});

describe('the screens behind its rows', () => {
  const ladder = phoneOf(GOLDEN['profile: signed in, the ladder at the top rank']);
  const wall = phoneOf(GOLDEN['profile: signed in, the badge wall open on a badge']);
  const mates = phoneOf(GOLDEN['profile: signed in, the mates screen with requests and a search']);
  it('each replaces the page and starts with a back arrow', () => {
    for (const p of [ladder, wall, mates]) {
      expect(p).toContain('<div class="hdr hdr-guest sp-top"><button type="button" class="icon-btn hdr-ic" aria-label="Back">');
      expect(p, 'the page is not drawn under it').not.toContain('sp-mates');
      expect(p).not.toContain('sp-share');
    }
  });
  it('the ladder: the rank held, the XP, a bar, every rank; at the top rank it says so', () => {
    expect(text(ladder)).toMatch(/\|Your Journey\|Immortal\|21,500 XP\|Top rank reached\|The ladder\|Sunday League\|0 XP\|/);
    expect(ladder).toContain('style="width:100%"');
    expect((ladder.match(/class="sp-rung is-done"/g) || []).length).toBe(7);
    expect(text(ladder)).toMatch(/\|Immortal\|20,000 XP\|You are here\|/);
    expect(ladder).not.toContain('XP to go');
  });
  it('the badge wall: the eleven badges that can be won, held first, and the tapped one says what it takes', () => {
    expect((wall.match(/class="sp-badge[ "]/g) || []).length).toBe(11);
    expect(text(wall)).toMatch(/^[^|]*\|Badges\| · \|4 of 11\|First Whistle\|On a Roll\|Speed Demon\|Perfectionist\|Obsessed\|/);
    expect(text(wall)).toMatch(/\|Obsessed\|30-day streak\|Locked\|$/);
  });
  // 25 Nov 2026, the follow-up. Globetrotter ("100 International Qs") is on the wide window's grid but
  // computeBadges has no rule that awards it: on the phone "7 of 12" promised a twelfth nobody could
  // get, and with the other eleven held it stood as the nearest badge for ever.
  it('every badge the phone shows is one computeBadges can award', () => {
    const ids = [...PROFILE.slice(PROFILE.indexOf('export const BADGE_DEFS = ['), PROFILE.indexOf('// ── Profile picture')).matchAll(/^\s*\["(\w+)",\s+\w+,/gm)].map((m) => m[1]);
    expect(ids.length).toBe(12);
    const can = new Set(awardableBadges(ids));
    const idOf = Object.fromEntries(ids.map((id) => [EN[`bd.${id}`], id]));
    // The wall: one tile for each badge that can be won, and no other.
    const tiles = [...wall.matchAll(/class="sp-badge-name">([^<]+)</g)].map((m) => m[1]);
    expect(tiles.map((n) => idOf[n]).sort()).toEqual([...can].sort());
    for (const n of tiles) expect(can.has(idOf[n]), n).toBe(true);
    // The row under Next up names one of them too, in every signed-in render of the page.
    for (const k of Object.keys(GOLDEN).filter((n) => n.startsWith('profile: ') && !/^profile: (guest|anonymous)/.test(n))) {
      const p = phoneOf(GOLDEN[k]);
      expect(p, k).not.toContain('Globetrotter');
      expect(p, k).not.toMatch(/of 12</);
    }
    // The set is asked of computeBadges, and the phone's blocks read nothing else.
    expect(PROFILE).toContain('const PHONE_BADGES = (() => { const can = new Set(awardableBadges(BADGE_DEFS.map((b) => b[0]))); return BADGE_DEFS.filter((b) => can.has(b[0])); })();');
    const phoneSrc = PROFILE.slice(PROFILE.indexOf('// ── THE SIGNED-IN PHONE COLUMN'), PROFILE.indexOf('  return (\n    <div className="tab-content profile-screen"'));
    expect(phoneSrc).not.toContain('BADGE_DEFS');
    expect((phoneSrc.match(/PHONE_BADGE(S|_IDS)\b/g) || []).length).toBeGreaterThanOrEqual(5); // 6 until 2 Dec: Next up's badge row is gone
    // The wide window's own grid of all twelve is gone (3 Dec 2026, round 8): one badge list, the
    // phone's, at every width.
    for (const k of Object.keys(GOLDEN).filter((n) => n.startsWith('profile: ') && !/^profile: (guest|anonymous)/.test(n))) {
      expect(GOLDEN[k], k).not.toContain('class="badge-tile ');
      expect(GOLDEN[k], k).not.toContain('/12 earned');
    }
  });
  it('the mates screen does everything the friends block did', () => {
    const t = text(mates);
    // One word for the same people: the row that leads here says "Add a mate".
    expect(mates).toContain('placeholder="Find a mate by username…"');
    expect(mates).not.toMatch(/Find a friend|Your friends/);
    expect(t).toMatch(/\|Joan\|Score 1,234\|Add\|/);                       // a found player, and the ask
    expect(t).toMatch(/\|Incoming requests\|Kim\|Score 900\|Accept\|Pending\|/);          // Decline is the round cross beside it
    expect(mates).toContain('<button type="button" class="t7s-cta sp-quiet sp-no" aria-label="Decline">');
    expect(t).toMatch(/\|Pending\|Rob\|Pending…\|Cancel\|/);
    expect(t).toMatch(/\|Your mates · 2\|Jo\|Score 5,200\|Challenge\|Sam Lee\|Score 1,800\|Challenge\|/);
    expect(mates).toContain('<button type="button" class="mp-row-open" aria-label="View Jo&#x27;s profile">');
    // One source for both: the wide block and this screen draw what the same hook holds.
    expect(PROFILE).toContain('const fr = useFriends({ userId: (user && !isGuest) ? user.id : null, onToast });');
    expect((PROFILE.match(/useFriends\(\{/g) || []).length).toBe(2); // its definition and that one call
    for (const call of ['sendRequest(r)', 'setStatus(f.id, "accepted")', 'setStatus(f.id, "declined")', 'cancelRequest(f.id)', 'onOpenFriend && onOpenFriend(p)', 'onChallenge && onChallenge(p)', 'onClick={loadFriendships}', 'onClick={onShareProfile}']) {
      const manage = PROFILE.slice(PROFILE.indexOf('function MatesManage('), PROFILE.indexOf('// ─── PROFILE SCREEN ───'));
      expect(manage, call).toContain(call);
    }
  });
  it('back closes the open screen first: the hook every sheet uses, so App.jsx\'s back handler finds it', () => {
    // From 1024 up the screen opens in the right column beside the card, not over the page, so the
    // sheet hook steps aside there (3 Dec 2026, round 8): Escape and the back arrow close it, and
    // the focus goes to its heading and back to the row that opened it (the panel effect below).
    expect(PROFILE).toContain('useModalA11y({ isOpen: subOpen && !wide, onClose: closeSub, ref: subRef, focusContainer: true });');
    // 3 Dec 2026 (round 8): a not-signed-in player has the ladder and the badge wall behind their
    // own Next up and Badges rows; the mates screen stays an account's alone.
    expect(PROFILE).toContain('const subOpen = !!sub && (!guestView || sub !== "mates") && isActiveTab;');
    expect(PROFILE).toContain('useEffect(() => { if ((!isActiveTab || (guestView && sub === "mates")) && sub) setSub(null); }, [isActiveTab, guestView, sub]);');
    expect(read('src/App.jsx')).toMatch(/if \(closeTopModal\(\)\) return;/);
    // The strip over the tab steps aside only while one is open, and the class leaves with it.
    expect(PROFILE).toContain('root.classList.add("pf-sub");');
    expect(PROFILE).toContain('root.classList.remove("pf-sub");');
    expect(CSS).toContain('html.pf-sub .hdr:not(.sp-top){display:none !important;}');
  });
});

describe('the wide window is the phone\'s page, and the not-signed-in Profile kept its own', () => {
  it('a wide window draws nothing of its own (3 Dec 2026, round 8; Alex said yes to P7)', () => {
    // Gone: the rating card and league grid, the scouting report and Share, and the lower column
    // (the full journey, the friends block and its leaderboard by score, the second badge grid), for
    // every player: a not-signed-in player's went when P7 was put on R8-A's guest kit, and
    // FriendsSection, which only that column drew, with it.
    expect(PROFILE).not.toMatch(/className="pd-left"|className="profile-col-right"|pd-wide-only|profile-col-below|function FriendsSection\(/);
    expect(APPCSS).not.toMatch(/\.pd-left|\.profile-col-right|pd-wide-only|\.pd-rating|\.pd-scout|\.pd-share|profile-col-below|\.scouting-report/);
    for (const k of Object.keys(GOLDEN).filter((n) => n.startsWith('profile: '))) {
      expect(GOLDEN[k], k).not.toMatch(/class="pd-left"|class="profile-col-right"|pd-wide-only|friends-lb|profile-col-below/);
    }
    // A player's two columns are the phone's pieces (signedPhone and guestKit, `wide`): the card on
    // the left, MATES (or, not signed in, the account) on the right, NEXT UP and Badges where the
    // columns end most nearly level (kitPlan).
    expect(PROFILE).toContain('if (!wide) return <div className="sp">{cardEl}{recalEl}{matesEl}{nextEl}{badgesEl}</div>;');
    expect(PROFILE).toContain('<div className="sp sp-wide">');
    expect(PROFILE).toContain('<div className="sp sp-wide gp-kit">');
    expect(PROFILE).toContain('const kitPlan = (hLeft, hRight, hNext, hBadges) => {');
    expect((PROFILE.match(/kitPlan\(/g) || []).length).toBe(2); // the two columns that use it
    expect(CSS).toContain('.profile-screen .sp-wide{display:grid;grid-template-columns:1.15fr 0.85fr;');
    // An installed app keeps the phone's page at every width.
    expect(PROFILE).toContain('const WIDE_MQ = ["(min-width: 1024px)", "(display-mode: standalone)"];');
    expect(APPCSS).toContain('  .profile-screen { display: block !important; max-width: none !important; }');
  });
  it('the kit sizes on the card are asked for by this screen alone', () => {
    // 3 Dec 2026 (round 8): the Profile asks for them for every player, signed in or not (the
    // not-signed-in Profile moved onto the kit). A friend's card keeps 86 for the rating, as before.
    expect(PROFILE).toMatch(/\n\s*kit\n\s*footer=\{kitShare\}\n/);
    expect(PROFILE).not.toContain('kit={!guestView}');
    expect(FACE).toContain('kit = false, footer }');
    expect(GOLDEN['friend: loaded']).toContain('font-size:86px');
    expect(GOLDEN['friend: loaded']).not.toContain('font-size:92px');
    expect(GOLDEN['profile: anonymous invite player, rated']).toContain('font-size:92px');
  });
  it('the stylesheet starts every rule at the signed-in phone column', () => {
    const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '').replace(/\}\s*\}/g, '}');
    const selectors = [...body.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1].split(',')).map((s) => s.trim()).filter(Boolean);
    expect(selectors.length).toBeGreaterThan(60);
    for (const s of selectors) expect(/^\.profile-screen (\.sp$|\.sp[ .]|\.sp-|button\.sp-)|^html\.pf-sub \.hdr:not\(\.sp-top\)$/.test(s), s).toBe(true);
  });
});

describe('the kit\'s rules on this screen', () => {
  // 4 Dec 2026 (round 11, the design lead's ruling): 12 is the floor. The section titles and the
  // card's labels are 12 now; the badge wall's names and its EARNED/LOCKED tag are still 11, not yet
  // moved (round 11 did not measure the badge wall), so both sizes are here until they are.
  it('type at 12 (and 11 on the badge wall, not yet moved), 13.5, 16 and 24, and nothing between (the rating is the card\'s own 92)', () => {
    const sizes = new Set([...CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/font-size:([\d.]+)px/g)].map((m) => m[1]));
    expect([...sizes].sort((a, b) => a - b)).toEqual(['11', '12', '13.5', '16']); // 24 is the name's, from the kit's own .gp-name
    expect(read('src/screens/guestProfile.css')).toMatch(/\.profile-screen \.gp-name\{[^}]*font-size:24px;/);
    // On the page itself (rated, with mates): every size set inline is one of the card's.
    const inline = new Set([...rated.matchAll(/font-size:([\d.]+)px/g)].map((m) => m[1]));
    expect([...inline].sort((a, b) => a - b)).toEqual(['12', '16', '92']);
  });
  it('filled, not outlined; no glow', () => {
    const code = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toMatch(/border:1(\.5)?px solid var\(--border/);
    expect(code).toMatch(/\.profile-screen \.sp \.t7s-icon\{border:0;\}/);
    // The tapped badge is a lighter fill, not a line round its tile.
    expect(code).toContain('.profile-screen .sp-badge.is-open{background:var(--s3,#262A36);}');
    expect(code).not.toMatch(/\.sp-badge[^{]*\{[^}]*box-shadow/);
    // The only shadows are lines inside a fill and the ring round the rung the player stands on.
    for (const m of code.matchAll(/box-shadow:([^;}]+)/g)) expect(/^(none|inset 0 0 0 [\d.]+px |0 0 0 5px rgba\(255,193,7,0\.18\)$)/.test(m[1]), m[1]).toBe(true);
  });
  it('yellow is called yellow', () => {
    const fresh = PROFILE.slice(PROFILE.indexOf('// ─── THE SIGNED-IN PROFILE ON A PHONE: ITS ROWS'), PROFILE.indexOf('// ─── PROFILE SCREEN ───'))
      + PROFILE.slice(PROFILE.indexOf('// ── THE SIGNED-IN PHONE COLUMN'), PROFILE.indexOf('  return (\n    <div className="tab-content profile-screen"'));
    for (const src of [CSS, fresh, read('src/lib/profileNext.js')]) expect(/amber/i.test(src)).toBe(false);
  });
  it('the mates query brings what a rating is computed from, and no more', () => {
    expect(PROFILE).toContain('const who = "id,username,avatar:avatar_id,photo:avatar_url,total_score,correct_answers,stats";');
  });
});

describe('the words', () => {
  it('every new line, in both languages', () => {
    const want = {
      'sp.share': ['Share my card', 'Compartir mi carta'],
      'sp.mates': ['Mates', 'Colegas'],
      'sp.addMate': ['Add a mate', 'Añadir colega'],
      'sp.reqWaiting_one': ['{n} request waiting', '{n} solicitud'],
      'sp.reqWaiting_other': ['{n} requests waiting', '{n} solicitudes'],
      'sp.matesFail': ['Could not load', 'Sin cargar'],
      'sp.matesOffline': ['Back when you’re online', 'Vuelve cuando tengas conexión'],
      'sp.findMate': ['Find a mate by username…', 'Busca a un colega por su nombre…'],
      'sp.yourMates': ['Your mates', 'Tus colegas'],
      'sp.topRank': ['Top rank reached', 'Nivel máximo alcanzado'],
      'sp.badges': ['Badges', 'Insignias'],
      'sp.nOfM': ['{n} of {m}', '{n} de {m}'],
      'sp.earned': ['Earned', 'Conseguida'],
      'sp.ladder': ['The ladder', 'La escalera'],
      'sp.here': ['You are here', 'Estás aquí'],
      'sp.xpTo': ['{n} XP to {name}', 'Faltan {n} XP para {name}'],
    };
    for (const [k, [en, es]] of Object.entries(want)) { expect(EN[k], k).toBe(en); expect(ES[k], k).toBe(es); }
    expect(Object.keys(EN).filter((k) => k.startsWith('sp.')).sort()).toEqual(Object.keys(want).sort());
    // Every one of them is drawn: a key nothing reads is a key to remove.
    for (const k of Object.keys(want)) {
      const stem = k.replace(/_(one|other)$/, '');
      const used = PROFILE.includes(`"${stem}"`);
      expect(used, k).toBe(true);
    }
    // The Spanish is marked for a native read, the way the file marks it.
    const esSrc = read('src/i18n/es.js');
    expect(esSrc.slice(esSrc.indexOf("'sp.share'") - 200, esSrc.indexOf("'sp.share'"))).toContain('// Not yet read by a native reviewer.');
  });
});
