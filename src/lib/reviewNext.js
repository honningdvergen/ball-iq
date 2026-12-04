// THE SCORE-ONLY REVIEW'S NEXT STEP (round 11, 4 Dec 2026; Alex said yes).
// A Daily 7 review with no stored answers says "Full review wasn't recorded
// for this day" and used to offer only Back to Home. Now its green pill is the
// next of today's dailies not yet finished ("Play today's Footle"), and when
// every one is done, the week (History).
//
// `nextUp` is the list App.jsx already builds for the finish panel
// (dailyDoneServices.nextUp: today's unfinished dailies in Home's order, each
// with its own onTap). `todayKeys` is today's games (lib/todayGames.js,
// dailyDoneServices.day.keys): anything else in the list, such as Ballpark in a
// preview build, is not one of today's dailies and is never offered here.
export function reviewNextStep(nextUp, todayKeys) {
  const keys = Array.isArray(todayKeys) ? todayKeys : [];
  const list = Array.isArray(nextUp) ? nextUp : [];
  const next = list.find((x) => x && keys.includes(x.key) && typeof x.onTap === 'function');
  if (!next) return { kind: 'week' };
  return { kind: 'play', key: next.key, game: next.short || next.key, open: !!next.open, onTap: next.onTap };
}
