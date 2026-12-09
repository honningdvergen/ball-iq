-- v4_6_league_words — a league may have one word, typed in "Got a code?" (9 Dec 2026).
--
-- WRITTEN, NOT YET APPLIED. HQ applies it after review (brief:
-- ball-iq-audit/2026-12-09/leagues/BRIEF-1.9.3-league-words.md; Alex, 9 Dec:
-- "yeah hold 1.9.3 back for that, let us do it").
--
-- A creator's viewers join their mates' league by typing a short word, such as
-- HALVERTON, instead of its 8-character code. What it adds, and nothing else:
--   1. leagues.word: nullable, unique, capitals and digits, 3 to 16 long. Never
--      6 long (six characters always mean a room) and never 8 from the league
--      alphabet (that is always a league's code), so the box can never read a
--      word as either. Words are set by hand, in SQL, for now: no client writes
--      one (no picker, so no squatting and no profanity screen to build).
--      Every existing row keeps word null, which the check and the unique
--      index both allow.
--   2. league_for_word(p_word): the league's code and name for a word, or
--      {error:'not_found'}. Upper-cased and trimmed here, so " halverton "
--      finds HALVERTON. Callable signed-out (anon), as room_lookup is: a fresh
--      install types the word before it has any session. It gives away only
--      what the word's owner posts in public (the word leads to the code, and
--      the code is on every invite link). room_lookup has no throttle, so this
--      has none either.
--
-- Inert for old clients: nothing they call changes. join_league is untouched.

alter table public.leagues add column if not exists word text;

alter table public.leagues drop constraint if exists leagues_word_shape;
alter table public.leagues add constraint leagues_word_shape check (
  word ~ '^[A-Z0-9]{3,16}$'
  and length(word) <> 6
  and not (word ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$')
);

create unique index if not exists leagues_word_key on public.leagues (word);

create or replace function public.league_for_word(p_word text)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce(
    (select jsonb_build_object('code', l.code, 'name', l.name)
       from public.leagues l
      where p_word is not null
        and length(p_word) <= 64
        and l.word = upper(btrim(p_word))
      limit 1),
    jsonb_build_object('error', 'not_found'));
$function$;

grant execute on function public.league_for_word(text) to anon, authenticated;
revoke all on function public.league_for_word(text) from public;
