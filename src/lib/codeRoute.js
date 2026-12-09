// What a code typed in the Multiplayer tab's "Got a code?" box opens (9 Dec 2026, build 1.9.3).
//
// The box took room codes only. A fresh install cannot join a league from an
// invite link (the store drops the link on install), so it takes a league's
// code too, and the length alone says which:
//   a room's     6 characters, always (create_room in the SQL: 6 from its alphabet)
//   a league's   8 characters, always (create_league; lib/leagues.js LEAGUE_CODE_RE)
// Both alphabets are the same 31 symbols (no 0/O, 1/I/L), so a code's letters
// say nothing, and its length says everything: no room code is 8 long, no
// league code 6. Pure, and kept out of Home's eager graph (OnlineHubTab only).
//
//   'room'       6 or fewer characters: the room path, exactly as before
//   'league'     8 characters from the league alphabet: the league's join sheet
//   'notLeague'  8 characters, at least one outside the league alphabet
//   'length'     7 characters: neither kind
const LEAGUE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/;

/** The box's own clean-up: capitals, letters and digits, at most 8. */
export const cleanBoxCode = (raw) => String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

export function codeRoute(raw) {
  const c = cleanBoxCode(raw);
  if (c.length === 8) return LEAGUE_RE.test(c) ? 'league' : 'notLeague';
  if (c.length === 7) return 'length';
  return 'room';
}

/**
 * A pasted invite link gives its code (9 Dec 2026, bug hunt of 1.9.3). The box
 * holds 8 characters, so a pasted "https://balliq.app/l/K7QM2XPA.The-Lads.Alex"
 * was cut to "https://" before it was cleaned and "HTTPS" stood in the box:
 * a room that does not exist. That is the fresh install the box is for, with
 * the link still in their chat. A league link (/l/ and its 8 characters) or a
 * room link (/join/ and its 6); null for anything else, which is then pasted
 * as it always was.
 */
export function codeFromPaste(text) {
  const s = String(text || '');
  const m = /\/l\/([23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8})(?![A-Za-z0-9])/i.exec(s)
    || /\/join\/([A-Za-z0-9]{6})(?![A-Za-z0-9])/i.exec(s);
  return m ? m[1].toUpperCase() : null;
}
