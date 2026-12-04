// ⚠️ THE SHELL AROUND A TRANSLATED PAGE WAS ENGLISH FOR ITS WHOLE LIFE.
//
// Until 2026-09-15 all 49 localised pages wrapped Spanish, Italian, Turkish …
// content in "Today / Football games / Clubs / Quizzes / Lists / Sign in" and a
// search box saying "Find your club or league". Every check read the CONTENT.
// This file checks the FURNITURE.
//
// It also gates a claim. Every localised FAQ and hub said the questions were
// "written by hand / by fans, never generated automatically". That is false —
// the packs are drafted by a research pipeline and then verified twice — and it
// reached 30+ places across 8 languages because the first Spanish page was the
// template every later locale was copied from. A fix without a gate would be
// re-copied onto the next locale.
import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { SHELL_STRINGS, SHELL_KEYS, shellStrings } from '../../scripts/seo/shell-i18n.mjs';
import { shellHeader, shellFooter } from '../../scripts/seo/shell.mjs';

const SITE = { base: 'https://balliq.app', appStore: 'https://apps.apple.com/x', playStore: 'https://play.google.com/x' };
const SEO = resolve(__dirname, '../../scripts/seo');

// Every language that actually has pages, read from the locale data files
// rather than listed here — a ninth locale must not be able to skip this test.
const PAGE_LANGS = readdirSync(SEO)
  .map((f) => f.match(/^clubs-([a-z]{2})\.mjs$/))
  .filter(Boolean)
  .map((m) => m[1])
  .sort();

describe('shell chrome is translated for every language that has pages', () => {
  it('found the locale files', () => {
    expect(PAGE_LANGS.length).toBeGreaterThanOrEqual(8);
  });

  for (const lang of PAGE_LANGS) {
    it(`${lang}: carries every key, non-empty`, () => {
      const t = SHELL_STRINGS[lang];
      expect(t, `no SHELL_STRINGS.${lang} — its pages would render an English shell`).toBeTruthy();
      const missing = SHELL_KEYS.filter((k) => typeof t[k] !== 'string' || !t[k].trim());
      expect(missing).toEqual([]);
      // shellStrings() falls back to English WHOLE when anything is missing, so
      // resolving to itself is what proves the page will not silently go English.
      expect(shellStrings(lang)).toBe(t);
    });

    it(`${lang}: header shows none of the English controls`, () => {
      const h = shellHeader(SITE, '', lang);
      expect(h).not.toContain('placeholder="Find your club or league"');
      expect(h).not.toMatch(/>Sign in</);
      expect(h).not.toMatch(/>Football games</);
    });

    // French and Italian apostrophes are exactly what breaks a single-quoted JS
    // string, and the finder's dropdown text is baked into one. The module being
    // valid says nothing about the script it emits.
    it(`${lang}: every emitted <script> still parses`, () => {
      const html = shellHeader(SITE, '', lang) + shellFooter(SITE, lang);
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
      expect(scripts.length).toBeGreaterThan(0);
      for (const src of scripts) expect(() => new vm.Script(src)).not.toThrow();
    });
  }

  it('an unknown language gets the English shell, not a broken one', () => {
    expect(shellStrings('xx')).toBe(SHELL_STRINGS.en);
  });
});

describe('no page claims the questions are hand-written or never automated', () => {
  // One pattern per language. Matched against string content only — code
  // comments are allowed to discuss the claim, published copy is not.
  const CLAIMS = [
    /\bwritten (?:and [a-z-]+ )?by (?:hand|fans|football fans)\b/i,
    /\b(?:checked|fact-checked) by hand\b/i,
    /\bhand-written question bank\b/i,
    /\bnever auto-?generated\b/i,
    /escrit[ao]s? y (?:verificad|contrastad)[ao]s? (?:a mano|por aficionados)|nunca generad[ao]s? automáticamente/i,
    /escrit[ao]s? e (?:verificad|conferid)[ao]s? (?:à mão|por torcedores)|nunca gerad[ao]s? automaticamente/i,
    /scritt[ae] e verificat[ae] (?:a mano|da tifosi)|mai generat[ae] automaticamente/i,
    /von Hand geschrieben|von Fans geschrieben|nie automatisch erzeugt/i,
    /écrites? et vérifiées? (?:à la main|par des passionnés)|jamais générées? automatiquement/i,
    /met de hand geschreven|door fans geschreven|nooit automatisch gegenereerd/i,
    /elle yazılıyor|futbolseverler tarafından yazılır|otomatik üretilm/i,
    /ditulis dan diperiksa (?:manual|oleh penggemar)|tidak pernah dibuat otomatis/i,
  ];
  const FILES = [
    ...readdirSync(SEO).filter((f) => f.endsWith('.mjs')).map((f) => resolve(SEO, f)),
    resolve(__dirname, '../../scripts/gen-seo-pages.mjs'),
  ];
  const stripComments = (src) => src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');

  for (const f of FILES) {
    it(f.split('/').slice(-2).join('/'), () => {
      const src = stripComments(readFileSync(f, 'utf8'));
      const hits = CLAIMS.flatMap((re) => (src.match(new RegExp(re.source, re.flags + 'g')) || []));
      expect(hits, 'publishes a claim about how questions are made that is not true — say "researched against sources and verified" instead').toEqual([]);
    });
  }
});

describe('the nav folds into the menu before any language can wrap it', () => {
  // Measured widths are in the comment above the rule in shell.mjs. The worst
  // language (Turkish) fits from 969px; the rule folds below 1020px.
  const FOLD = /@media ?\(min-width:721px\) and \(max-width:1020px\) ?\{\s*\.fd-nav\{display:none\}/;
  it('the shell folds every header at the measured breakpoint', async () => {
    const { SHELL_CSS } = await import('../../scripts/seo/shell.mjs');
    expect(SHELL_CSS).toMatch(FOLD);
  });
  it('the front door folds at the SAME breakpoint, so the static-to-React header swap never changes shape', () => {
    const front = readFileSync(resolve(__dirname, '../../src/design/front.css'), 'utf8');
    expect(front).toMatch(FOLD);
  });
  it('inside the open menu at those widths, Sign in is not repeated', async () => {
    const { SHELL_CSS } = await import('../../scripts/seo/shell.mjs');
    const front = readFileSync(resolve(__dirname, '../../src/design/front.css'), 'utf8');
    for (const css of [SHELL_CSS, front]) expect(css).toContain('.fd-nav.is-open .fd-nav-signin{display:none}');
  });
});

describe('the search prompt fits a phone header (24 Nov 2026)', () => {
  // A grade of the live pages found the prompt cut to "Find your club or" at
  // 393 wide: the box has 133px for text there and the sentence needs 183.
  it('the short prompt is the app\'s own wording, not new copy', async () => {
    const { FIND_SHORT } = await import('../../scripts/seo/shell.mjs');
    const enHome = (await import('../../src/i18n/en.home.js')).default;
    const es = (await import('../../src/i18n/es.js')).default;
    expect({ en: FIND_SHORT.en, es: FIND_SHORT.es }).toEqual({ en: enHome['home.finder.label'], es: es['home.finder.label'] });
    expect(FIND_SHORT.en).toBe('Find your club');
  });
  // INTENDED CHANGE (4 Dec 2026, round 14 website crawl): the seven languages
  // the app has no short prompt for were cut at 375 (fr, it, pt, nl, tr) or
  // within a few px of it (de, id). Their short prompt is their full prompt with
  // "or league" removed: every word of it appears in the full prompt, in order.
  it('every other language\'s short prompt is its own full prompt with words taken out, not new copy', async () => {
    const { FIND_SHORT } = await import('../../scripts/seo/shell.mjs');
    const inOrder = (short, full) => { let at = 0; for (const w of short.split(' ')) { const i = full.split(' ').indexOf(w, at); if (i < 0) return false; at = i + 1; } return true; };
    for (const lang of PAGE_LANGS.filter((l) => l !== 'en' && l !== 'es')) {
      expect(FIND_SHORT[lang], lang).toBeTruthy();
      expect(inOrder(FIND_SHORT[lang], SHELL_STRINGS[lang].findPlaceholder), lang).toBe(true);
      expect(FIND_SHORT[lang].length, lang).toBeLessThan(SHELL_STRINGS[lang].findPlaceholder.length);
    }
  });
  it('English and Spanish pages swap it in under 721px and keep the full sentence as the field\'s name', async () => {
    const { FIND_SHORT } = await import('../../scripts/seo/shell.mjs');
    for (const lang of ['en', 'es']) {
      const h = shellHeader(SITE, '', lang);
      const full = SHELL_STRINGS[lang].findPlaceholder;
      expect(h).toContain(`placeholder="${full}" aria-label="${full}"`);
      expect(h).toContain(`var pS='${FIND_SHORT[lang]}',pL=i.placeholder,pM=window.matchMedia?window.matchMedia('(max-width:720px)'):null;`);
      expect(h).toContain('function pF(){i.placeholder=pM.matches?pS:pL}');
    }
  });
  it('every page language swaps in its short prompt, and an unknown language gets the English pair', () => {
    for (const lang of PAGE_LANGS) expect(shellHeader(SITE, '', lang), lang).toContain('var pS=');
    expect(shellHeader(SITE, '', 'xx')).toContain("var pS='Find your club'");
  });
  it('the React header does the same at the same width', () => {
    const src = readFileSync(resolve(__dirname, '../../src/marketing/SiteHeader.jsx'), 'utf8');
    expect(src).toContain("const PHONE_HEADER = '(max-width:720px)';");
    expect(src).toContain("placeholder={t(phone ? 'home.finder.label' : 'site.find')}");
    expect(src).toContain("aria-label={t('site.find')}");
  });
  it('both stylesheets step the prompt down the same way, and never the typed text (iOS zooms a field under 16px)', async () => {
    const { SHELL_CSS } = await import('../../scripts/seo/shell.mjs');
    const front = readFileSync(resolve(__dirname, '../../src/design/front.css'), 'utf8');
    for (const css of [SHELL_CSS, front]) {
      expect(css).toMatch(/@media ?\(max-width:379px\)\{\.fd-find-in::placeholder\{font-size:13px\}\}/);
      expect(css).toMatch(/@media ?\(max-width:358px\)\{\.fd-find-ic\{display:none\}\.fd-find-in\{padding:0 8px\}\.fd-find-in::placeholder\{font-size:12px\}\}/);
      expect(css).not.toMatch(/\.fd-find-in\{[^}]*font-size:1[0-5]/);
    }
  });
  it('inside the app the header is not padded twice, so those steps hold there too (25 Nov 2026)', () => {
    // In a browser tab the app's screens wear the header inside main.app, which is already padded
    // 16px a side on a phone. With the frame's own 16px on top the field was 32px narrower than on
    // the front door and the prompt was cut again: "Find your clul" at 393 (108px of words in 101).
    const front = readFileSync(resolve(__dirname, '../../src/design/front.css'), 'utf8');
    const phone = front.slice(front.indexOf('@media (max-width:720px){'));
    const at = phone.indexOf('.app .fd-w{padding-left:0;padding-right:0}');
    expect(at).toBeGreaterThan(0);
    // phones only: it sits in the 720 block, after the frame's own padding and before the block ends
    expect(phone.indexOf('.fd-w{padding:0 16px}')).toBeLessThan(at);
    expect(at).toBeLessThan(phone.indexOf('.fd-hero{padding-top:18px}'));
    expect((front.match(/\.app \.fd-w\{/g) || []).length).toBe(1);
    // the header and the tab row are that frame, inside main.app, and the app's column is 16px a side there
    expect(readFileSync(resolve(__dirname, '../../src/marketing/SiteHeader.jsx'), 'utf8')).toContain('<div className="fd-w fd-head-in">');
    expect(readFileSync(resolve(__dirname, '../../src/components/AppBar.jsx'), 'utf8')).toContain('<div className="fd-w fd-appbar-in">');
    expect(readFileSync(resolve(__dirname, '../../src/app.css'), 'utf8')).toContain('body.biq-web .app { max-width: 1200px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 44px) 48px; }');
    // the static pages have no app column: their header keeps its frame
    expect(front).not.toMatch(/\.fd-head-in\{[^}]*padding:0[;}]/);
  });
});

describe('the Spanish layer says "en vivo", not "en directo"', () => {
  // ⚠️ IT WAS NEVER A DIALECT CHOICE — IT WAS A CONTRADICTION. Every /es/ page
  // said BOTH: "1v1 en vivo" in the club band (17 places in clubs-es.mjs) and
  // "1v1 en directo" in the finish-screen door and the hub band. "en vivo" is
  // standard across Latin America — where the measured traffic is, /es/ River
  // Plate pulling 134 impressions to the English page's 8 — and reads correctly
  // in Spain too, while "en directo" reads foreign to every Latin American
  // reader. Portuguese already says "ao vivo" everywhere and needs no such rule.
  const ES_FILES = ['scripts/seo/bq-i18n.mjs', 'scripts/seo/hubs-intl.mjs', 'scripts/seo/clubs-es.mjs'];
  for (const f of ES_FILES) {
    it(`${f.split('/').pop()} contains no "en directo"`, () => {
      const src = readFileSync(resolve(__dirname, '../../', f), 'utf8');
      // Other locales live in the same two shared files; only flag the Spanish phrase.
      expect(src.match(/en directo/g) || []).toEqual([]);
    });
  }
});

describe('the shared Portuguese strings are Brazilian', () => {
  // ⚠️ THE LAYER IS 4/7 BRAZILIAN (Flamengo, Corinthians, Palmeiras, Santos) and
  // the shared strings serve all seven pages, so they follow the majority — Alex's
  // call, 2026-09-16. The hub was already Brazilian; the finish-screen door added
  // on 09-11 was not ("O teu cartão", "Obter a app"), so every Brazilian page
  // carried a European door.
  //
  // ⚠️ THIS DOES NOT APPLY TO clubs-pt.mjs. Benfica, Porto and Sporting are
  // deliberately written in EUROPEAN Portuguese (guarda-redes, relvado, "A
  // aplicação"), matched to the readers those pages are for. Only the strings
  // shared across all seven are gated here.
  const ptBlock = (src, start, end) => src.slice(src.indexOf(start), src.indexOf(end, src.indexOf(start)));
  const EUROPEAN = [
    [/\b(teu|tua|teus|tuas)\b/i, 'teu/tua — Brazilian uses seu/sua'],
    [/\b(a|na) app\b/i, '"a app" — Brazilian says "o app"'],
    [/\baplicação\b/i, 'aplicação — Brazilian says aplicativo'],
    [/\bObter\b/, '"Obter" — Brazilian says "Baixar"'],
  ];
  const FILES = [
    ['scripts/seo/bq-i18n.mjs', '\n  pt: {', '\n  tr: {'],
    ['scripts/seo/hubs-intl.mjs', "lang: 'pt'", "lang: 'tr'"],
  ];
  for (const [f, start, end] of FILES) {
    it(`${f.split('/').pop()} pt block has no European-only forms`, () => {
      const block = ptBlock(readFileSync(resolve(__dirname, '../../', f), 'utf8'), start, end);
      expect(block.length).toBeGreaterThan(200);
      expect(EUROPEAN.filter(([re]) => re.test(block)).map(([, why]) => why)).toEqual([]);
    });
  }
});

describe('a club can override its layer\'s register for the door', () => {
  // ⚠️ THE MECHANISM EXISTS BECAUSE ONE LAYER HOLDS TWO REGISTERS. /pt/ shared
  // strings are Brazilian (4 of 7 clubs), while Benfica, Porto and Sporting are
  // written in European Portuguese. Without the override those three read
  // "Também no app" — the same mismatch the Brazilian pages had
  // before, pointed the other way.
  it('the three European pt clubs override, the four Brazilian ones do not', async () => {
    const { CLUBS_PT } = await import('../../scripts/seo/clubs-pt.mjs');
    const withOverride = CLUBS_PT.filter((c) => c.i18n).map((c) => c.slug).sort();
    expect(withOverride).toEqual(['benfica', 'porto', 'sporting-cp']);
    for (const c of CLUBS_PT.filter((x) => x.i18n)) {
      expect(c.i18n.appLine).toContain('na aplicação');
      expect(c.i18n.youPlayed).toBe('Jogaste');
    }
  });

  // ⚠️ AN OVERRIDE IS A STRING THE ENGINE STILL SUBSTITUTES INTO. A dropped
  // {name} ships a sentence with a hole in it, and ariaWrong and freshOrder are
  // concatenated with other text, so their edge spaces are part of the value.
  // Checked against the table each override replaces, key by key, for EVERY
  // locale that carries more than one register.
  it('every override keeps its placeholders, edge whitespace and shape', async () => {
    const { BQ_I18N } = await import('../../scripts/seo/bq-i18n.mjs');
    const { CLUBS_PT } = await import('../../scripts/seo/clubs-pt.mjs');
    const { CLUBS_ES } = await import('../../scripts/seo/clubs-es.mjs');
    const ph = (s) => (String(s).match(/\{[a-z]+\}/g) || []).sort();
    const problems = [];
    const sets = [...CLUBS_PT, ...CLUBS_ES].filter((c) => c.i18n);
    expect(sets.length).toBe(14); // 3 European pt + 5 Rioplatense + 6 Mexican
    for (const c of sets) {
      const br = BQ_I18N[c.lang];
      for (const [k, v] of Object.entries(c.i18n)) {
        const where = `${c.lang}/${c.slug}.${k}`;
        if (!(k in br)) { problems.push(`${where}: not a key in BQ_I18N.${c.lang}`); continue; }
        if (Array.isArray(br[k])) {
          if (!Array.isArray(v) || v.length !== 6) problems.push(`${where}: must be 6 tiers`);
          continue;
        }
        if (v === br[k]) problems.push(`${where}: identical to the shared value — drop it rather than restate it`);
        if (ph(v).join() !== ph(br[k]).join()) problems.push(`${where}: placeholders ${ph(br[k])} -> ${ph(v)}`);
        if (v.startsWith(' ') !== br[k].startsWith(' ') || v.endsWith(' ') !== br[k].endsWith(' ')) {
          problems.push(`${where}: edge whitespace changed`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  // ⚠️ THE /es/ LAYER HOLDS THREE REGISTERS AND THE SHARED TABLE IS PENINSULAR.
  // The eight Spanish clubs take it as-is; the five Argentine and six Mexican
  // ones override. A club landing in the wrong group reads as another country's
  // Spanish, which is the whole defect this guards.
  it('the es clubs carry the register their prose is written in', async () => {
    const { CLUBS_ES } = await import('../../scripts/seo/clubs-es.mjs');
    const group = (c) => (!c.i18n ? 'es-ES' : c.i18n.copyPrompt ? 'ar' : 'mx');
    const by = { 'es-ES': [], ar: [], mx: [] };
    for (const c of CLUBS_ES) by[group(c)].push(c.slug);
    expect(by.ar.sort()).toEqual(['boca-juniors', 'independiente', 'racing-club', 'river-plate', 'san-lorenzo']);
    expect(by.mx.sort()).toEqual(['chivas', 'club-america', 'cruz-azul', 'monterrey', 'pumas-unam', 'tigres-uanl']);
    expect(by['es-ES'].length).toBe(8);
    // the markers each register is actually judged on
    const ar = CLUBS_ES.find((c) => c.slug === 'racing-club').i18n;
    expect(ar.copyPrompt).toBe('Copiá tu puntaje');
    expect(ar.allDone).toContain('acá');
    expect(ar.tiers[1]).toBe('Hincha');
    const mx = CLUBS_ES.find((c) => c.slug === 'club-america').i18n;
    expect(mx.namePrompt).toContain('Agregar');
    expect(mx.tiers[3]).toBe('De local y de visita');
  });  it('renderQuizSet merges an override over the language table, key by key', async () => {
    const { renderQuizSet } = await import('../../scripts/seo/quiz-widget.mjs');
    const rows = [{ id: 'q_x', q: 'P?', o: ['a', 'b', 'c', 'd'], a: 0, hint: 'h' }];
    const base = renderQuizSet(rows, { name: 'X', lang: 'pt' });
    const over = renderQuizSet(rows, { name: 'X', lang: 'pt', i18n: { appLine: 'Também na aplicação — sequências, lembretes e 1v1 ao vivo →' } });
    expect(base).toContain('Também no app');
    expect(over).toContain('Também na aplicação');
    // untouched keys still come from the language table
    expect(over).toContain('ao vivo');
  });
});
