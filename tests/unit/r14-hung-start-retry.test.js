import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * A quiz start whose file hangs (4 Dec 2026, round 14 bad-connection hunt).
 * - A club or league start showed nothing at all and never came back; a second
 *   tap joined the same hung load.
 * - Try again let go of a hung bank, but not of the club tables the bank waits
 *   for, nor of the Daily 7 draw file: those starts stayed on the overlay.
 * Measured after, WebKit: each of the bank, the club tables and the draw file
 * hung from boot, Daily 7 shows the overlay, Try again opens the round once the
 * network is back. A hung club start shows the overlay and Try again opens it.
 */
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const app = read('../../src/App.jsx');
const club = read('../../src/lib/clubData.js');
const loader = read('../../src/questions-loader.js');
const fnBody = (src, start, end) => src.slice(src.indexOf(start), src.indexOf(end, src.indexOf(start)));

describe('club and league starts use the start overlay', () => {
  for (const [name, next] of [['const launchClubQuiz = useCallback', 'launchClubRef.current = launchClubQuiz'], ['const launchLeagueQuiz = useCallback', 'launchLeagueRef.current = launchLeagueQuiz']]) {
    it(name.split(' ')[1], () => {
      const body = fnBody(app, name, next);
      expect(body).toContain('setStartingQuiz(true)');
      expect(body).toMatch(/const my = \+\+startTry\.current\.n/);
      expect(body).toMatch(/startTry\.current\.again = \(\) => launch(Club|League)Ref\.current\?\.\(/);
      expect(body).toMatch(/finally \{\s*if \(my === startTry\.current\.n\) setStartingQuiz\(false\);/);
    });
  }
});

describe('Try again lets go of every file a start waits on', () => {
  it('club tables: restartClubDataLoad abandons the hung import', () => {
    const body = fnBody(club, 'export function restartClubDataLoad', '\n}\n');
    expect(body).toMatch(/abandonImport\(loadPacks, import\.meta\.url\)/);
    expect(club).toMatch(/const loadPacks = \(\) => import\('\.\.\/data\/clubPacks\.js'\)/);
  });
  it('the bank restart also restarts the club tables', () => {
    expect(fnBody(loader, 'export function restartQuestionLoad', '\n}\n')).toContain('restartClubDataLoad();');
  });
  it('the Daily 7 draw file is loaded with retryImport and abandoned on Try again', () => {
    expect(app).toMatch(/retryImport\(\(\) => import\('\.\/lib\/dailyDraw\.js'\), import\.meta\.url\)/);
    expect(app).toMatch(/onRetry=\{\(\) => \{ const again = startTry\.current\.again; restartQuestionLoad\(\); restartDailyDrawLoad\(\); again\?\.\(\); \}\}/);
  });
});
