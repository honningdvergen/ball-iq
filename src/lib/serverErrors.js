// ONE MAPPER FOR A SERVER'S ERROR, IN BOTH LANGUAGES (round 11, 4 Dec 2026;
// Alex said yes to the round 10 page, item 8).
//
// Before this, three places printed the server's own English to an English
// player ("permission denied for function join_room") and gave a Spanish one a
// single catch-all, so a dropped connection could read as "room not found".
// Now a place asks for a key: a known code gets its own line, a network
// failure gets the connection line, and anything else gets a plain line for
// the place with a next step. The raw text goes to the console only
// (logServerError), never on screen.
//
// Places: 'join' (the Multiplayer code field), 'lobby' (a room that would not
// load), 'password' (the reset-password overlay), 'signin' (the sign-in
// browser would not open), 'callback' (the sign-in came back without a
// session), 'photo' (a profile photo that could not be resized).
//
// CAREFUL: App.jsx and useAuth.jsx import this, so it is on Home's eager
// path. Keep it a few plain functions with no imports. Every key it returns is
// in en.home.js as well as en.js.

const FALLBACK = {
  join: 'se.join',
  lobby: 'se.lobby',
  password: 'se.password',
  signin: 'se.signin',
  callback: 'se.callback',
  photo: 'se.photo',
};

// What a fetch that never reached the server says: WebKit "Load failed",
// Chrome "Failed to fetch", Firefox "NetworkError…", React Native and older
// stacks "Network request failed", iOS "The Internet connection appears to be
// offline", and a request that timed out or was cut off.
const NETWORK = /load failed|failed to fetch|networkerror|network request failed|network error|internet connection|offline|timed? ?out|timeout|aborted|err_internet_disconnected/i;

const rawOf = (err) => (typeof err === 'string' ? err : String(err?.message ?? err?.error_description ?? ''));
const codeOf = (err) => (err && typeof err === 'object' ? String(err.code ?? '') : '');

/** Did this error come from the network rather than from the server? */
export function isNetworkError(err) {
  if (err && typeof err === 'object' && err.status === 0) return true;
  // A code (a SQLSTATE, a gotrue code) means the server answered: its
  // "statement timeout" is the server's, not the connection's.
  if (codeOf(err)) return false;
  return NETWORK.test(rawOf(err));
}

/**
 * The key for an error at a place. `err` is what the call gave back: a
 * PostgREST or gotrue error ({ message, code }), an Error, a string, or the
 * { error, code } shape mpJoinRoom returns.
 */
export function serverErrorKey(place, err) {
  const code = codeOf(err);
  const raw = rawOf(err);
  if (place === 'join') {
    // SQLSTATEs raised on purpose by join_room (multiplayerRpc.js).
    if (code === '53300') return 'mp.full';
    if (code === 'P0002') return 'mp.noRoom';
    if (code === '42P01') return 'mp.notAccepting';
  }
  if (place === 'password') {
    // gotrue: the new password is the one already set.
    if (code === 'same_password' || /should be different from the old/i.test(raw)) return 'se.samePw';
    // On the leaked-password list: "try again in a moment" could never work.
    if (code === 'weak_password' || /password is known to be weak|weak password/i.test(raw)) return 'au.err.weakPw';
  }
  if (isNetworkError(err)) return 'se.offline';
  return FALLBACK[place] || 'se.join';
}

/** The raw error, for the console only. */
export function logServerError(place, err) {
  try { console.warn(`[server error: ${place}]`, codeOf(err), rawOf(err)); } catch { /* no console */ }
}
