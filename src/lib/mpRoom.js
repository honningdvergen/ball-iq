// Pure predicates about a multiplayer room's lifecycle.
//
// Lives here rather than inside OnlineMultiplayer.jsx so it can be tested
// without dragging App.jsx (and Supabase) into a unit test — the screen imports
// a large slice of the monolith at module load, and this logic depends on none
// of it.

/**
 * Did a match actually happen in this room?
 *
 * ⚠️ `state === 'ended'` DOES NOT MEAN A GAME WAS PLAYED. `leave_room` sets
 * state='ended' when the HOST leaves a lobby, and again when the last player
 * leaves — neither asks a single question. Treating 'ended' as "a match
 * finished" is what showed an invited stranger confetti, a gold trophy,
 * "You won!", "+50 XP earned" and a final score of 0 on the same screen, then
 * asked them to share it — while writing a phantom W into their head-to-head
 * record and a scores row for a game nobody played.
 *
 * `start_game` is the ONLY writer of started_at (see
 * supabase/prod-snapshot/functions.sql), so its absence is authoritative. The
 * remaining clauses are belt-and-braces for a realtime UPDATE payload that
 * arrives without every column: current_question is 0 at kick-off and only
 * start_next_round ever increments it, and nobody scores in a room that never
 * ran.
 *
 * Note it must stay true for a genuine 0-0 finish, which is why "did anyone
 * score?" cannot be the primary test.
 */
export function gameEverStarted(room, players) {
  if (!room) return false;
  if (room.started_at) return true;
  if ((room.current_question ?? 0) > 0) return true;
  return (players || []).some((p) => (p.score || 0) > 0);
}

/**
 * How a finished game came out for me: the ONE rule the XP award and the
 * results screen both read (round 8, 3 Dec 2026).
 *
 * ⚠️ THE SCREEN AND THE AWARD USED TO DISAGREE. The award (MultiplayerLobby's
 * ended effect) has always counted a win only when my metric is strictly above
 * every opponent's. The screen instead named the first row of its sorted list
 * the winner, and ties sort by who joined first. So a race that ended level
 * told the earlier joiner "You won!" with confetti and the winner's XP, while
 * the award paid them the non-winner's rate. Only the survival draw (everyone
 * out on the same question) was handled.
 *
 * The metric is the one the room ranks by: survival is how long you lasted
 * (still in beats any knock-out), race is points.
 *
 *   won    my metric is strictly above every opponent's (and there is one)
 *   level  two or more players share the top metric: nobody won
 *   alone  nobody else is left in the room (they left during the game)
 */
export function mpOutcome(players, myUserId, mode) {
  const metric = (p) => mode === 'survival'
    ? (p.eliminated_at_q == null ? Number.MAX_SAFE_INTEGER : p.eliminated_at_q)
    : (p.score || 0);
  const list = players || [];
  const mine = list.find((p) => p.user_id === myUserId) || null;
  const opps = list.filter((p) => p.user_id !== myUserId);
  const top = list.length ? Math.max(...list.map(metric)) : 0;
  const atTop = list.filter((p) => metric(p) === top).length;
  return {
    won: !!mine && opps.length > 0 && metric(mine) > Math.max(...opps.map(metric)),
    level: list.length > 1 && atTop >= 2,
    alone: !!mine && opps.length === 0,
    metric,
  };
}

/**
 * Which share sentence a player posts after a game: 'draw', 'won' or 'lost'
 * (the screen names the keys, so this file needs no English) (round 13 bug hunt, 4 Dec
 * 2026). `level` is a fact about the ROOM (two or more at the top), not about
 * me: in a room of three where two tie at the top, the third player lost. That
 * player used to share "Dead level against <the leader>", which was false.
 * The draw sentence is now only for a player who is one of the level leaders.
 *
 *   played    the game was played (the screen's gamePlayed)
 *   isWinner  the screen's own win flag (it already excludes a draw and alone)
 */
export function mpShareOutcome(players, myUserId, mode, { played = true, isWinner = false } = {}) {
  const o = mpOutcome(players, myUserId, mode);
  const list = players || [];
  const mine = list.find((p) => p.user_id === myUserId) || null;
  const top = list.length ? Math.max(...list.map(o.metric)) : 0;
  if (played && o.level && mine && o.metric(mine) === top) return 'draw';
  if (isWinner || o.alone) return 'won';
  return 'lost';
}
