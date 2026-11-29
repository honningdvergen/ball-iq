-- v3_9_ballpark_day_standing — Ballpark's whole day against everyone else's
-- (29 Nov 2026). WRITTEN, NOT APPLIED: the main session applies it, after
-- review, and then refreshes supabase/prod-snapshot/rpc-grants.json (the
-- rpc-grants test lists ballpark_day as pending until it does).
--
-- Alex, 29 Nov 2026: "one thing fermi gg does that we are not doing yet is
-- showing if you are above or below average in your guesses, that is the most
-- sharable thin gabout the mode". The reveal already says how one guess stands
-- (ballpark_guess, v3_5 and v3_6). This says how the DAY stands, for the end
-- card and the share text: "Closer than 71% of players today."
--
-- Read only: it stores nothing. The three guesses it compares are the ones
-- ballpark_guess already stored, one call each on the three reveals; the
-- client calls this after the third of those has gone.
--
--   ballpark_day(questions, guesses, answers, visitor)
--     -> { "n": others, "beat": how many of them were further out }, or null
--
-- Exactly three of each, or null. Every question, guess and answer passes the
-- same guards as ballpark_guess in v3_6 (a question id of the game's shape; a
-- number the game's own keypad can type, 0.001 to 1e12, which also turns NaN
-- away). The three questions must be three different ones.
--
-- A player's day distance is the SUM of the three distances, each measured as
-- v3_6 measures one: |ln(guess) - ln(answer)|, so double and half are the
-- same size of miss and nothing can overflow. "Others" are devices other than
-- p_visitor with a stored guess for ALL THREE questions, each stored within the
-- last 36 hours: "today" holds across time zones, and a day of the frozen
-- schedule that comes round again later is not compared with last month's
-- players. Someone with two of the three, or with any of the three older than
-- 36 hours, is not counted at all. "Further out" is by more than a hair
-- (1e-9) of tolerance: a tie is not a win.
--
-- What a caller could abuse (as in v3_6, to be closed before the game is
-- public, not by this file):
--   - Device ids are free. This function adds nothing, but ballpark_guess
--     lets a determined caller add made-up guesses under made-up ids up to its
--     caps, and those would count here as others.
--   - The answers come from the caller (they live in the client's data file,
--     data/ballparkQuestions.json, not in the database). A caller who lies
--     about an answer, or sends guesses other than their own, only changes the
--     standing THEY are shown. By calling many times with different guesses a
--     caller can learn the spread of the other players' day distances, never
--     whose they are: no id and no single guess comes back, only two counts.
--   - There is no rate limit here because nothing is stored. Each call is one
--     read through the (question, visitor_id) index for three questions.
--
-- Checked against the repo before writing (29 Nov 2026): no function named
-- ballpark_day in any migration or in supabase/prod-snapshot/rpc-grants.json.

create or replace function public.ballpark_day(
  p_questions text[],
  p_guesses   double precision[],
  p_answers   double precision[],
  p_visitor   uuid
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  my_dist  double precision := 0;
  n_others integer;
  n_beaten integer;
  i        integer;
begin
  if p_questions is null or p_guesses is null or p_answers is null or p_visitor is null then return null; end if;
  -- Exactly three of each, as plain one-dimensional lists numbered from 1.
  if array_ndims(p_questions) is distinct from 1 or array_ndims(p_guesses) is distinct from 1
     or array_ndims(p_answers) is distinct from 1 then return null; end if;
  if cardinality(p_questions) <> 3 or cardinality(p_guesses) <> 3 or cardinality(p_answers) <> 3 then return null; end if;
  if array_lower(p_questions, 1) <> 1 or array_lower(p_guesses, 1) <> 1 or array_lower(p_answers, 1) <> 1 then return null; end if;

  for i in 1..3 loop
    if p_questions[i] is null or p_questions[i] !~ '^[a-z0-9][a-z0-9-]{1,62}$' then return null; end if;
    -- NaN sorts above every number in Postgres, so "<= 1e12" turns it away too.
    if p_guesses[i] is null or not (p_guesses[i] >= 0.001 and p_guesses[i] <= 1e12) then return null; end if;
    if p_answers[i] is null or not (p_answers[i] >= 0.001 and p_answers[i] <= 1e12) then return null; end if;
    my_dist := my_dist + abs(ln(p_guesses[i]) - ln(p_answers[i]));
  end loop;
  if (select count(distinct q) from unnest(p_questions) as q) <> 3 then return null; end if;

  -- Each other device's distance on these three questions, counted only when
  -- it has all three, each stored within the last 36 hours. A stored guess is
  -- 0.001 to 1e12 (the table's CHECK since v3_6), so ln() is safe.
  with mine as (
    select m.question, m.answer
      from unnest(p_questions, p_answers) as m(question, answer)
  ), theirs as (
    select g.visitor_id,
           count(*) as k,
           sum(abs(ln(g.guess) - ln(mine.answer))) as dist
      from public.ballpark_guesses g
      join mine on mine.question = g.question
     where g.visitor_id <> p_visitor
       and g.created_at > now() - interval '36 hours'
     group by g.visitor_id
  )
  select count(*),
         count(*) filter (where dist > my_dist + 1e-9)
    into n_others, n_beaten
    from theirs
   where k = 3;

  return jsonb_build_object('n', n_others, 'beat', n_beaten);
end;
$function$;

-- Grants exactly as v3_5 and v3_6 give ballpark_guess, ending with the
-- explicit revoke from public (standing rule).
grant execute on function public.ballpark_day(text[], double precision[], double precision[], uuid) to anon, authenticated;
revoke all on function public.ballpark_day(text[], double precision[], double precision[], uuid) from public;
