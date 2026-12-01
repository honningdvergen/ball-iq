// Mystery Player photos, pass 3 (1 Dec 2026): someone else in a file's name or
// description, and how a long read of Wikimedia stops. Nothing is sent: the
// reader runs in a child process whose fetch is a stub.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { spawnSync } from 'child_process';
import { pathToFileURL } from 'url';
import { resolve } from 'path';
import {
  plain, peopleIndex, knownNames, nameSources, takeable, takeOut, otherInFileName, fileNameDoubt, otherInDescription,
} from '../../scripts/lib/mystery-photo-people.mjs';
import { photoPass } from '../../scripts/lib/mystery-photo-rules.mjs';
import { EXIT, retryAfterMs } from '../../scripts/lib/polite-net.mjs';
import { pauseReason, waitForMac } from '../../scripts/lib/mac-pause.mjs';
import { STADIUM_LEAGUES } from '../../src/data/stadiums.js';
import { CLUB_NICKNAMES } from '../../src/lib/clubSearch.js';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
// The game's real data, as the pass reads it.
const pool = read('src/data/mysteryPool.json'), squads = read('src/data/squads.json');
const people = peopleIndex(pool, squads);
const known = knownNames(nameSources({
  careers: read('src/data/mysteryCareers.json'), pool, squads, nations: read('src/data/mysteryNations.json'),
  leagueClubs: read('scripts/_league-clubs.json'), clubQids: read('scripts/_club-qids.json'), stadiumLeagues: STADIUM_LEAGUES, nicknames: CLUB_NICKNAMES,
}), people);
const { othersNamed: pass2Rule } = photoPass({ userAgent: 'a test, nothing is sent', S: { meta: {}, m: {} }, save() {}, work: '', portrait: '', pool, careers: { c: [], p: {} } });
const P = (name) => pool.find((p) => p.name === name);
const hakimi = P('Achraf Hakimi'), neymar = P('Neymar'), ribery = P('Franck Ribéry');
const inName = (f, p = hakimi) => fileNameDoubt(f, p, [plain(p.name)], people, known, pass2Rule);
const inText = (t, p = hakimi) => otherInDescription(t, p, people, known);

describe('Paris Saint-Germain is a club', () => {
  it('"Germain" in the club\'s name is nobody, however the club is written', () => {
    for (const f of ['Achraf Hakimi Paris Saint-Germain 2024.jpg', 'Achraf Hakimi Paris Saint Germain.jpg', 'Achraf_Hakimi_Paris_Saint-Germain_F.C..jpg',
      'Achraf Hakimi PARIS SAINT-GERMAIN FC 2.jpg', 'Achraf Hakimi PSG.jpg', 'Paris Saint-Germain - Achraf Hakimi (cropped).jpg']) expect(inName(f), f).toBe(null);
    for (const t of ['Achraf Hakimi of Paris Saint-Germain', 'Achraf Hakimi (Paris Saint-Germain F.C.)', 'Achraf Hakimi, Paris Saint Germain FC.', 'Achraf Hakimi with PSG']) expect(inText(t), t).toBe(null);
    // The rule it replaces did take them.
    expect(pass2Rule('Achraf Hakimi Paris Saint-Germain 2024.jpg', hakimi)).toBe(true);
  });
  it('a name nobody has put in our data cannot be told from a person, so it stays out', () => {
    expect(inName('Achraf Hakimi Saint-Germain-en-Laye.jpg')).toMatchObject({ word: 'germain' });
    expect(inName('Achraf Hakimi Germain.jpg')).toMatchObject({ word: 'germain' });
    expect(inText('Achraf Hakimi at Saint-Germain-en-Laye')).toMatchObject({ word: 'germain' });
  });
  it('a match\'s name says nothing of who is shown, so the file stays out', () => {
    // All 376 of Hakimi's files the old rule took for "Germain" are this one match.
    expect(otherInFileName('FC Salzburg gegen Paris Saint-Germain UEFA Champions League 58.jpg', hakimi, people, known)).toBe(null);
    expect(inName('FC Salzburg gegen Paris Saint-Germain UEFA Champions League 58.jpg')).toMatchObject({ how: 'its name is about a club or a place, not him' });
  });
});

describe('another person still keeps a file out', () => {
  it('beside Paris Saint-Germain, before it, after it, and by a whole name or a last name', () => {
    for (const f of ['Achraf Hakimi Paris Saint-Germain Dembélé.jpg', 'Dembele Achraf Hakimi Paris Saint-Germain.jpg', 'Achraf Hakimi Kylian Mbappé Paris Saint-Germain.jpg',
      'Valère Germain Paris Saint-Germain Achraf Hakimi.jpg', 'Achraf Hakimi Germain Paris Saint-Germain.jpg', 'Achraf Hakimi Paris Saint-Germain Marquinhos.jpg']) expect(inName(f), f).not.toBe(null);
    for (const t of ['Achraf Hakimi and Dembélé, Paris Saint-Germain', 'Dembélé celebrates with Achraf Hakimi', 'Achraf Hakimi, Paris Saint-Germain. Right: Marquinhos',
      'Valère Germain beside Achraf Hakimi (Paris Saint-Germain)']) expect(inText(t), t).not.toBe(null);
  });
  it('with a word or a comma between them', () => {
    for (const [f, p] of [['Hakimi and Dembélé.jpg', hakimi], ['Neymar with Mbappé.jpg', neymar], ['Ribéry, Robben.jpg', ribery], ['Neymar vs Mbappé.jpg', neymar], ['Neymar & Mbappé.jpg', neymar],
      ['Neymar Messi.jpg', neymar], ['Franck Ribéry y Arjen Robben.jpg', ribery], ['Ribery mit Robben.jpg', ribery], ['Ribery und Trainer.jpg', ribery], ['Neymar e amigo.jpg', neymar]]) expect(inName(f, p), f).not.toBe(null);
    for (const [t, p] of [['Hakimi and Dembélé', hakimi], ['Neymar with Mbappé', neymar], ['Ribéry, Robben', ribery], ['Neymar / Mbappé', neymar]]) expect(inText(t, p), t).not.toBe(null);
  });
  it('whoever is in the squads, even when not in the game', () => {
    const ids = new Set(pool.map((p) => p.id)), names = new Set(pool.map((p) => plain(p.name)));
    const only = Object.values(squads).flat().filter((x) => !ids.has(x.id) && !names.has(plain(x.name)) && plain(x.name).split(' ').length >= 2);
    expect(only.length).toBeGreaterThan(500);
    for (const x of only.slice(0, 50)) {
      expect(inName(`Achraf Hakimi ${x.name}.jpg`), x.name).not.toBe(null);
      expect(inText(`Achraf Hakimi challenged by ${x.name}`), x.name).not.toBe(null);
    }
  });
  it('accents and nicknames', () => {
    for (const f of ['Achraf Hakimi Mbappe.jpg', 'Achraf Hakimi MBAPPÉ.jpg', 'Achraf Hakimi Ousmane Dembele.jpg', 'Achraf Hakimi Vitinha.jpg', 'Achraf Hakimi Kyky Mbappé.jpg']) expect(inName(f), f).not.toBe(null);
    // His own name, with or without its accents, is not someone else.
    expect(inName('Franck Ribery 2013.jpg', ribery)).toBe(null);
    expect(inText('FRANCK RIBÉRY at FC Bayern Munich', ribery)).toBe(null);
  });
});

describe('a club or a place that is also a person', () => {
  it('one word, or one word and FC, is never taken out', () => {
    for (const n of ['santos', 'santos fc', 'valencia', 'valencia fc', 'jordan', 'germain', 'villa park']) {
      expect(takeable(n, people), n).toBe(false);
      expect(known.names.has(n), n).toBe(false);
    }
    expect(inName('Neymar Santos FC 2012.jpg', neymar)).toMatchObject({ word: 'santos' });
    expect(inText('Neymar for Santos', neymar)).toMatchObject({ word: 'santos' });
  });
  it('no name that is a player\'s whole name is ever taken out, so he is still found', () => {
    for (const n of known.names) if (people.whole.has(n)) throw new Error(n);
    // A club in the data named exactly like a player in the game.
    const two = [{ id: 'A', name: 'Carlos Renaux' }, { id: 'B', name: 'Achraf Hakimi' }];
    const ppl = peopleIndex(two, {}), kn = knownNames([['Carlos Renaux', 'Carlos Renaux F.C.', 'Clube Atlético Paranaense']], ppl);
    expect(kn.names.has('carlos renaux')).toBe(false);
    expect(otherInFileName('Achraf Hakimi Carlos Renaux.jpg', two[1], ppl, kn)).toMatchObject({ word: 'carlos renaux' });
    expect(otherInFileName('Achraf Hakimi Clube Atletico Paranaense.jpg', two[1], ppl, kn)).toBe(null);
  });
  it('the longest name goes first, whole words only, and its two sides never join up', () => {
    const ppl = peopleIndex([{ id: 'A', name: 'Luis Laguna' }, { id: 'B', name: 'Lucas Santos' }], {});
    const kn = knownNames([['Real Madrid', 'Real Madrid Castilla', 'Santos Torreón']], ppl);
    expect(takeOut('Hakimi Real Madrid Castilla 2', kn, ppl)).toEqual(['hakimi', '|', '2']);
    expect(takeOut('Hakimi Unreal Madrid', kn, ppl)).toEqual(['hakimi', 'unreal', 'madrid']);
    expect(takeOut('Luis Real Madrid Laguna', kn, ppl)).toEqual(['luis', '|', 'laguna']);
    // "Santos" straight after someone's name could be his, so it stays.
    expect(takeOut('Lucas Santos Torreon', kn, ppl)).toEqual(['lucas', 'santos', 'torreon']);
    expect(takeOut('with Santos Torreon', kn, ppl)).toEqual(['with', '|']);
  });
  it('"F.C." and "FC" are one, at the end or left out', () => {
    expect(plain('Paris Saint-Germain F.C.')).toBe('paris saint germain fc');
    for (const n of ['paris saint germain', 'paris saint germain fc', 'real madrid']) expect(known.names.has(n), n).toBe(true);
  });
});

// ── How a run stops ─────────────────────────────────────────────────────────
const lib = (f) => pathToFileURL(resolve('scripts/lib', f)).href;
/** The real reader in its own process: no network, no waiting, every try printed. */
function run(answers, { pass3 = true, calls = 1 } = {}) {
  const code = `
    const waits = []; let tries = 0;
    globalThis.setTimeout = (f, ms, ...x) => { waits.push(ms); return setImmediate(f, ...x); };
    const answers = ${JSON.stringify(answers)};
    globalThis.fetch = async (url, o) => {
      const a = answers[Math.min(tries++, answers.length - 1)];
      console.log('TRY ' + a.status + ' ' + o.headers['User-Agent']);
      if (!a.status) throw new Error('no network');
      return new Response(a.body ?? '{}', { status: a.status, headers: a.headers || {} });
    };
    const { photoPass } = await import(${JSON.stringify(lib('mystery-photo-rules.mjs'))});
    const { EXIT, politeHooks } = await import(${JSON.stringify(lib('polite-net.mjs'))});
    const stop = (code, why) => { console.log('STOP ' + why); process.exit(code); };
    const extra = ${pass3} ? { ...politeHooks({ line: (l) => console.log('LOG ' + l), stop }), exits: { blocked: EXIT.blocked, limited: EXIT.limited } } : {};
    process.on('exit', () => console.log('WAITS ' + waits.join(',')));
    const { get } = photoPass({ userAgent: 'player-photo-research/1.0', S: { meta: {}, m: {} }, save: () => console.log('SAVED'), work: '', portrait: '', pool: [], careers: { c: [], p: {} }, ...extra });
    for (let i = 0; i < ${calls}; i++) await get('https://example.invalid/' + i, 'request ' + i);
    console.log('WENT ON');`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', timeout: 20000 });
  return { code: r.status, out: r.stdout, tries: (r.stdout.match(/^TRY /gm) || []).length, waits: ((/WAITS (.*)/.exec(r.stdout) || [])[1] || '').split(',').filter(Boolean).map(Number) };
}

describe('every way a run stops', () => {
  it('a 403 stops at once, saved, with its own code', () => {
    const r = run([{ status: 403 }], { calls: 3 });
    expect([r.code, r.tries]).toEqual([EXIT.blocked, 1]);
    expect(r.out).toContain('SAVED');
    expect(r.out).not.toContain('WENT ON');
  });
  it('a 429 is waited out as long as asked, four tries, then it stops for good', () => {
    const r = run([{ status: 429, headers: { 'retry-after': '120' }, body: 'Too many requests' }], { calls: 3 });
    expect([r.code, r.tries]).toEqual([EXIT.limited, 4]);
    expect(r.waits).toEqual([120000, 120000, 120000]);
    expect(r.out).toContain('SAVED');
    expect(r.out).toMatch(/LOG \S+ 429 retry-after=120 request 0/);
    expect(r.out).not.toContain('WENT ON');
    // With no header, its own waits.
    expect(run([{ status: 429 }]).waits).toEqual([15000, 30000, 45000]);
  });
  it('a 429 that is over goes on', () => {
    const r = run([{ status: 429, headers: { 'retry-after': '1' } }, { status: 200 }]);
    expect([r.code, r.tries]).toEqual([0, 2]);
    expect(r.out).toMatch(/LOG \S+ 200 retry-after=- request 0/);
  });
  it('a 429 about the User-Agent stops at the first one; the User-Agent never changes', () => {
    const r = run([{ status: 429, body: '<p>Please set a <b>User-Agent</b> with contact details</p>' }], { calls: 3 });
    expect([r.code, r.tries]).toEqual([EXIT.userAgent, 1]);
    expect(new Set((run([{ status: 429 }]).out.match(/^TRY .*$/gm) || []))).toEqual(new Set(['TRY 429 player-photo-research/1.0']));
  });
  it('no answer, or a broken one: four tries each, and the third in a row ends the run', () => {
    for (const bad of [{ status: 0 }, { status: 500 }, { status: 200, body: 'cut off' }]) {
      const r = run([bad], { calls: 50 });
      expect([r.code, r.tries], JSON.stringify(bad)).toEqual([EXIT.noAnswer, 12]);
    }
    // One bad request among good ones does not.
    expect(run([{ status: 500 }, { status: 500 }, { status: 500 }, { status: 500 }, { status: 200 }], { calls: 5 }).code).toBe(0);
  });
  it('pass 2 keeps its own exit code and waits', () => {
    expect(run([{ status: 403 }], { pass3: false }).code).toBe(2);
    const r = run([{ status: 429, headers: { 'retry-after': '120' } }], { pass3: false });
    expect([r.code, r.tries, r.waits]).toEqual([2, 4, [15000, 30000, 45000]]);
  });
  it('every code is different, and Retry-After is read as seconds or a date', () => {
    expect(new Set(Object.values(EXIT)).size).toBe(Object.keys(EXIT).length);
    const now = Date.parse('2026-12-01T12:00:00Z');
    expect([retryAfterMs('30', now), retryAfterMs('Tue, 01 Dec 2026 12:02:00 GMT', now), retryAfterMs(null, now), retryAfterMs('soon', now)]).toEqual([30000, 120000, 0, 0]);
  });
});

describe('the Mac comes first', () => {
  const fine = { lock: false, freeGb: 12, swapGb: 3 };
  it('waits for the lock, the disk and the swap; a number it cannot read is a reason too', () => {
    expect(pauseReason(fine)).toBe(null);
    for (const bad of [{ lock: true }, { freeGb: 8.9 }, { swapGb: 7.1 }, { freeGb: NaN }, { swapGb: Infinity }]) expect(pauseReason({ ...fine, ...bad }), JSON.stringify(bad)).not.toBe(null);
  });
  it('looks at all three every single time', async () => {
    let looks = 0;
    for (let i = 0; i < 5; i++) await waitForMac({ log() {}, state: () => { looks++; return fine; } });
    expect(looks).toBe(5);
  });
});
