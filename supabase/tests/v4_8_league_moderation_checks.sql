-- v4_8_league_moderation: sanity checks for HQ (16 Dec 2026).
--
-- PART A is read-only and safe on production AFTER the migration is applied:
-- it only reads the catalogue and counts rows.
--
-- PART B plays every function through every case. It WRITES (fixture users,
-- a league, reports) and so must run ONLY on a copy (a branch or a local
-- database with v3_0..v4_8 loaded), inside the transaction it opens, which
-- ends in ROLLBACK. Each line's expected answer is in the comment beside it.
-- It acts as a user by setting request.jwt.claims, which is what auth.uid()
-- reads on Supabase.
--
-- The same cases run on every build in PGlite: tests/unit/league-moderation-sql.test.js.

-- ── PART A: read-only ───────────────────────────────────────────────────────

-- Every member has a ref, unique per league. Expected: 0 and 0.
select count(*) filter (where ref is null) as no_ref,
       count(*) - count(distinct (league_id, ref)) as dup_refs
from public.league_members;

-- The six new client functions: security definer, authenticated yes, anon no.
-- Expected: six rows, each t / f / t.
select p.proname, p.prosecdef as definer,
       has_function_privilege('anon', p.oid, 'EXECUTE') as anon,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('get_league_members', 'remove_league_member', 'unblock_league_member',
                    'reset_league_member_name', 'report_league_name', 'rotate_league_code')
order by 1;

-- Helpers: nobody. Expected: four rows, f / f.
select p.proname,
       has_function_privilege('anon', p.oid, 'EXECUTE') as anon,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('_league_new_ref', '_league_is_owner', '_league_neutral_name', '_league_reset_name')
order by 1;

-- The two tables: RLS on, no client grants. Expected: two rows, t / f / f.
select c.relname, c.relrowsecurity as rls,
       has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE') as anon,
       has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE') as authenticated
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('league_name_reports', 'league_code_rotations');

-- anon still holds zero table grants anywhere. Expected: 0.
select count(*) from information_schema.role_table_grants
where grantee = 'anon' and table_schema = 'public';

-- What moderators have done so far (for HQ's own reading).
select l.name, count(*) filter (where lm.removed_at is not null) as blocked
from public.leagues l join public.league_members lm on lm.league_id = l.id
group by l.name having count(*) filter (where lm.removed_at is not null) > 0;
select r.league_id, r.reported_name, count(distinct r.reporter_id) as reporters, max(r.created_at) as last
from public.league_name_reports r group by 1, 2 order by last desc limit 50;

-- ── PART B: ON A COPY ONLY (writes, then rolls back) ────────────────────────

begin;

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-00000000c0a1', false),  -- owner
  ('00000000-0000-4000-8000-00000000c0a2', false),  -- ann
  ('00000000-0000-4000-8000-00000000c0a3', false),  -- bob
  ('00000000-0000-4000-8000-00000000c0a4', false),  -- cat
  ('00000000-0000-4000-8000-00000000c0a5', false),  -- outsider
  ('00000000-0000-4000-8000-00000000c0a6', true);   -- guest (anonymous)

create temp table t_ctx (k text primary key, v text) on commit drop;
grant all on t_ctx to authenticated;  -- the steps below read and write it while acting as a player

-- as owner
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}', true);
insert into t_ctx select 'league', (public.create_league('Checks FC', 'UTC', 'Owner', 'manual') ->> 'id');
reset role;
insert into t_ctx select 'code', code from public.leagues where id = (select v from t_ctx where k = 'league')::uuid;

-- ann, bob, cat and an anonymous guest join
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a2","role":"authenticated"}', true);
select public.join_league((select v from t_ctx where k = 'code'), 'Ann');            -- {id, code, name, seed}
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a3","role":"authenticated"}', true);
select public.join_league((select v from t_ctx where k = 'code'), 'Bob');            -- {id, code, name, seed}
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a4","role":"authenticated"}', true);
select public.join_league((select v from t_ctx where k = 'code'), 'Cat');            -- {id, code, name, seed}
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a6","role":"authenticated"}', true);
select public.join_league((select v from t_ctx where k = 'code'), 'Guesty');         -- {id, code, name, seed}
reset role;
insert into t_ctx select 'bob', ref from public.league_members where user_id = '00000000-0000-4000-8000-00000000c0a3';
insert into t_ctx select 'owner_ref', ref from public.league_members where user_id = '00000000-0000-4000-8000-00000000c0a1';

-- A member's table: rows have pos, no ref; meta.can_report true.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a2","role":"authenticated"}', true);
select (t -> 'meta' ->> 'can_report') as can_report,                                  -- true
       jsonb_path_exists(t, '$.rows[*].ref') as member_sees_refs,                     -- false
       jsonb_path_query_array(t, '$.rows[*].pos') as places                           -- [1, 2, 3, 4, 5]
from (select public.get_league_table((select v from t_ctx where k = 'league')::uuid, null, true) t) x;
select public.get_league_members((select v from t_ctx where k = 'league')::uuid);      -- {"error":"not_owner"}
select public.remove_league_member((select v from t_ctx where k = 'league')::uuid, (select v from t_ctx where k = 'bob'));  -- {"error":"not_owner"}
select public.rotate_league_code((select v from t_ctx where k = 'league')::uuid);      -- {"error":"not_owner"}

-- The owner's table: every row has a ref.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}', true);
select jsonb_path_query_array(public.get_league_table((select v from t_ctx where k = 'league')::uuid, null, true), '$.rows[*].ref');  -- five 12-character refs
select public.get_league_members((select v from t_ctx where k = 'league')::uuid);      -- members Ann, Bob, Cat, Guesty, Owner (reports 0); blocked []

-- Remove: never the owner; Bob off and blocked.
select public.remove_league_member((select v from t_ctx where k = 'league')::uuid, (select v from t_ctx where k = 'owner_ref'));  -- {"error":"owner"}
select public.remove_league_member((select v from t_ctx where k = 'league')::uuid, 'ZZZZZZZZZZZZ');                               -- {"error":"not_found"}
select public.remove_league_member((select v from t_ctx where k = 'league')::uuid, (select v from t_ctx where k = 'bob'));        -- {"ok":true}
select public.get_league_members((select v from t_ctx where k = 'league')::uuid) -> 'blocked';                                    -- [{ref: bob's, name: "Bob", removed_at}]

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a3","role":"authenticated"}', true);
select public.join_league((select v from t_ctx where k = 'code'), 'Bob');            -- {"error":"removed"}

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}', true);
select public.unblock_league_member((select v from t_ctx where k = 'league')::uuid, (select v from t_ctx where k = 'bob'));       -- {"ok":true}
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a3","role":"authenticated"}', true);
select public.join_league((select v from t_ctx where k = 'code'), 'Bob');            -- {id, code, name, seed}: back in

-- Reset name (owner).
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}', true);
select public.reset_league_member_name((select v from t_ctx where k = 'league')::uuid, (select v from t_ctx where k = 'bob'));    -- {"ok":true,"name":"Player XXXX"} (four of Bob's ref)

-- Round 2: a report from a member who joined today is kept but does not count.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a2","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Guesty');   -- {"ok":true}
reset role;
select counts from public.league_name_reports where reporter_id = '00000000-0000-4000-8000-00000000c0a2' and reported_id = '00000000-0000-4000-8000-00000000c0a6';  -- false (joined today)
-- From here on everyone has been in the league since before today.
update public.league_members set joined_day = joined_day - 2 where league_id = (select v from t_ctx where k = 'league')::uuid;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a6","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Cat');   -- {"ok":true} (a guest: kept, does not count)
reset role;
select counts from public.league_name_reports where reporter_id = '00000000-0000-4000-8000-00000000c0a6';  -- false (anonymous)
set local role authenticated;

-- Reports on Cat: self refused, three reporters who count reset the name.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a4","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Cat');   -- {"error":"not_found"} (the fallback never picks yourself)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a2","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Cat');   -- {"ok":true}
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Cat');   -- {"ok":true} (a repeat; still one report)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a3","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Cat');   -- {"ok":true}
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Cat');   -- {"ok":true}: the third reporter
reset role;
select display_name from public.league_members where user_id = '00000000-0000-4000-8000-00000000c0a4';  -- Player XXXX
select count(*) from public.league_name_reports where reported_id = '00000000-0000-4000-8000-00000000c0a4';  -- 0

-- Round 2: the owner's name is never reset by reports.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a2","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Owner'); -- {"ok":true}
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a3","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Owner'); -- {"ok":true}
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a4","role":"authenticated"}', true);
select public.report_league_name((select v from t_ctx where k = 'league')::uuid, 99, 'Owner'); -- {"ok":true}
reset role;
select display_name from public.league_members where user_id = '00000000-0000-4000-8000-00000000c0a1';  -- Owner (three that count, still not reset)

-- Rotate: a new code; the old one opens nothing.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a1","role":"authenticated"}', true);
select public.rotate_league_code((select v from t_ctx where k = 'league')::uuid);      -- {"code":"........"} (new)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000c0a5","role":"authenticated"}', true);
select public.join_league((select v from t_ctx where k = 'code'), 'Outsider');       -- {"error":"not_found"}
reset role;

rollback;
