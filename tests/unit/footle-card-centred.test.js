// 4 Dec 2026, Alex on the finished Footle card: too much room above the grid,
// and the score in the top left "not really sitting right". The score is
// centred over the centred grid and the grid comes closer. Footle only.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../../src/games/footle.css', import.meta.url), 'utf8');
const shared = readFileSync(new URL('../../src/components/resultCard.css', import.meta.url), 'utf8');

describe("Footle's result card", () => {
  it('centres the score and verdict over the grid, standing on the number', () => {
    expect(css).toContain('.rc.is-footle .rc-hero:not(.is-name){justify-content:center;align-items:flex-end;min-height:0;}');
  });
  it('brings the grid 4px closer than the shared 18', () => {
    expect(css).toContain('.rc.is-footle .rc-pic{margin-top:14px;}');
  });
  it('leaves a lost game (the name as headline) and every other game alone', () => {
    expect(css).not.toMatch(/\.rc\.is-footle \.rc-hero\{/);
    expect(shared).toContain('.rc-hero{display:flex;align-items:center;gap:16px;margin-top:20px;min-height:72px;}');
    expect(shared).toContain('.rc-pic{margin-top:18px;}');
  });
  it('only Footle hands its card the footle kind', () => {
    const fw = readFileSync(new URL('../../src/games/FootballWordle.jsx', import.meta.url), 'utf8');
    const rc = readFileSync(new URL('../../src/components/ResultCard.jsx', import.meta.url), 'utf8');
    const dd = readFileSync(new URL('../../src/components/DailyDone.jsx', import.meta.url), 'utf8');
    expect(fw).toContain('kind: "footle",');
    expect(rc).toContain('${kind ? ` is-${kind}` : ""}');
    expect(dd).toContain('kind={card.kind}');
  });
});
