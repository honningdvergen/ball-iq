import { describe, it, expect } from "vitest";
import { inkOn, over, contrast } from "../../src/lib/colourMath.js";
import { CARD_COMPS, LEAGUE_FACES, qTagStyle } from "../../src/lib/ballIqCard.js";

/**
 * Words in a rating area's colour sit on a pill or chip filled with a tint of
 * that colour, never on the bare card. inkOn() used to measure them against the
 * bare card (#13151C), so the Profile's "Needs work" Play pill read 3.8 to 4.0
 * to 1 for ten of the eleven areas (Records' teal #1f9089: 3.9, cloud review
 * 3 Dec 2026) and the question chip 4.1 to 4.4 for six. Both are measured on
 * their real fill now.
 */
const CARD = "#13151C";
const colours = [...new Set([...CARD_COMPS, ...LEAGUE_FACES].map((c) => c.color).filter(Boolean))];

describe("area colours read on their own tint", () => {
  it("covers every area colour", () => { expect(colours.length).toBeGreaterThanOrEqual(10); });

  it.each(colours)("%s: Needs work pill text reaches 4.5:1 on rgba(ink, 0.16)", (c) => {
    const ink = inkOn(c, CARD, 4.5, 0.16);
    expect(contrast(ink, over(ink, 0.16, CARD))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(colours)("%s: question chip text reaches 4.5:1 on rgba(colour, 0.10)", (c) => {
    const { color } = qTagStyle(LEAGUE_FACES.concat(CARD_COMPS).find((x) => x.color === c).cat) || { color: inkOn(c, over(c, 0.10)) };
    expect(contrast(color, over(c, 0.10, CARD))).toBeGreaterThanOrEqual(4.5);
  });
});
