-- v4_1: is this username taken? (8 Dec 2026)
--
-- The sign-up screen asked `profiles` directly before creating an account, so a
-- taken name could be named as taken instead of failing the signup trigger
-- (which gotrue turns into a 500 with an empty message). But anon holds no
-- grant on profiles, so for a signed-out visitor every lookup came back 401
-- (42501) and the check never worked: a taken name got "Couldn't create your
-- account" (Fable's bug hunt, Supabase logs 7 Dec). This answers that one
-- question and nothing else. Usernames are public already (leaderboards,
-- leagues), so a yes/no on one name gives away nothing new.
--
-- Exact match, the same rule as the unique index profiles_username_key.
create or replace function public.username_taken(p_username text)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select case
    when p_username is null or length(btrim(p_username)) = 0 or length(p_username) > 64 then false
    else exists (select 1 from public.profiles where username = btrim(p_username))
  end;
$function$;

grant execute on function public.username_taken(text) to anon, authenticated;
revoke execute on function public.username_taken(text) from public;
