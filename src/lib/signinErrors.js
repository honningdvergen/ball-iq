// The email sign-in's errors as keys, and which field each one is about
// (design batch 4, approved by Alex 3 Dec 2026: "Yes, build sign-in").
//
// An error that is about a field prints directly under that field, which gets
// a red edge. An error about no one field (too many tries, no connection, our
// end) stays above the button. Login.jsx keeps the key, not the words, so the
// place follows from the key and the words follow the language.

// The keys below are English words off Home's eager path: the full table
// comes with them (Login.jsx, the only importer, loads it too).
import '../i18n/en.js';

// key -> the field it is about. Anything not listed has no field.
export const ERROR_FIELD = Object.freeze({
  'au.userShort': 'username',
  'au.userBad': 'username',
  'au.userTaken': 'username',
  'au.pwShort': 'password',
  'au.err.weakPw': 'password',
  'au.err.creds': 'password',
  'au.ageReq': 'age',
  'au.emailFirst': 'email',
  'au.err.email': 'email',
});

export function errorField(key) {
  return (key && Object.prototype.hasOwnProperty.call(ERROR_FIELD, key)) ? ERROR_FIELD[key] : null;
}

// gotrue always supplies a `message`, so any `|| 'fallback'` after
// error.message is dead: the raw string ("Invalid login credentials", "Email
// not confirmed") is what users actually saw. Map the known codes to a key
// whose words name the cause and the next tap. Matches on both `code` (newer
// gotrue) and `message` (older). null: no known cause, the caller's fallback.
export function authErrorKey(error) {
  const code = error?.code || '';
  const raw = error?.message || '';
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(raw)) return 'au.err.creds';
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(raw)) return 'au.err.confirm';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || /rate limit/i.test(raw)) return 'au.err.rate';
  if (code === 'user_not_found' || /user not found/i.test(raw)) return 'au.err.noUser';
  // A password on the leaked-password list (8 Dec 2026). gotrue answers 422
  // weak_password; this had no case, so the player read "Couldn't create your
  // account. Check your details", changed their username three times and left
  // (Supabase logs, 7 Dec). Fable's bug hunt found it.
  if (code === 'weak_password' || /password is known to be weak|weak password/i.test(raw)) return 'au.err.weakPw';
  if (code === 'email_address_invalid' || /unable to validate email|email address .*is invalid/i.test(raw)) return 'au.err.email';
  return null;
}
