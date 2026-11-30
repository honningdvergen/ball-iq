// Mystery Player's heat bar (29 Nov 2026): where the closest guess sits on the
// cold-to-the-player track, and the track's colour there. The bar is a picture
// of the rank, never a rule: the bands stay bandFor() in lib/mysteryPlayer.js.
//
// ⚠️ ITS OWN FILE, NOT lib/mysteryPlayer.js: Home reads that one for its switch
// and its day number, so it builds into Home's eager JavaScript, and everything
// added to it would go along. Only the game's own chunk imports this.

/** The track's gradient, left to right. mystery.css (.mq-heat-t) draws the same three; a test holds them together. */
export const HEAT_STOPS = [
  [0, [86, 156, 232]],
  [0.5, [255, 193, 7]], // --gold
  [1, [255, 61, 46]],
];

/**
 * How far along the track a rank sits: 0 is the cold end (the pool's last
 * rank), 1 is the player. By the logarithm, so the last hundred ranks get half
 * the track. `poolSize` is the number bandLimits() gets. A rank outside the
 * pool sits at the nearer end. The pixels that keep the whole marker on the
 * track are mystery.css's (.mq-heat-p): only it knows the track's width.
 */
export function heatPosition(rank, poolSize) {
  if (!(rank > 1)) return 1;
  if (!(poolSize > rank)) return 0;
  return 1 - Math.log(rank) / Math.log(poolSize);
}

/** The track's own colour at a point from 0 to 1, as "rgb(r, g, b)". */
export function heatColour(at) {
  const x = Math.max(0, Math.min(1, at));
  const i = x <= HEAT_STOPS[1][0] ? 0 : 1;
  const [a, from] = HEAT_STOPS[i];
  const [b, to] = HEAT_STOPS[i + 1];
  const k = (x - a) / (b - a);
  return `rgb(${from.map((v, c) => Math.round(v + (to[c] - v) * k)).join(', ')})`;
}
