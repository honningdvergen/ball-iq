# Migrations ledger — prod vs repo (2026-07-14)

Prod (`supabase_migrations.schema_migrations` via MCP `list_migrations`): **31 entries**.
Repo (`supabase/migrations/`): **23 files**.

## Applied in prod, NO repo file (9) — the reconstruction debt
| Version | Name | What it did (from name + observed schema) |
|---|---|---|
| 20260517193226 | sprint_26_x2_profile_onboarded_at | `profiles.onboarded_at` column (+ comment, still present) |
| 20260518143119 | sprint_28_z4_drop_upsert_login_streak | dropped legacy RPC (verified gone 2026-07-13) |
| 20260522192442 | sprint69_kk1_friendships_delete_policy | "Users can delete their own friendships" policy |
| 20260522192503 | sprint69_kk3_drop_redundant_profiles_select_policy | policy cleanup |
| 20260522193148 | sprint69_kk2_drop_legacy_profiles_columns | dropped legacy profiles columns |
| 20260531180321 | sprint84_aaa2_username_profanity_filter_translate_fix | current `is_profane_username` (translate map) |
| 20260531180718 | sprint84_aaa3_get_block_mask_rpc | `get_block_mask()` RPC |
| 20260611154026 | sprint97_delete_user_account_v2_1_storage_guard | avatar-cleanup guard in `delete_user_account` |
| 20260611154121 | sprint97_delete_user_account_v2_2_room_players | room_players cleanup in `delete_user_account` |

The *effects* of all 9 are captured in this snapshot (`functions.sql` +
`schema.md`), so the debt is now documented rather than invisible. Recreating
the 9 as retroactive repo files is optional polish — the snapshot supersedes.

## In repo, NEVER applied to prod (1)
- `v1_2_async_challenges.sql` — complete, security-hardened, grants anon so
  challenge recipients can play without signup. Zero client callers. This is
  sleeping giant A: applying it is a *product decision* (enables per-game async
  challenges), not a repair. Caveat from the scan: 35 question ids were
  rewritten in triage — validate ids on replay before wiring the client.

## Name mismatch (1, harmless)
- repo `v1_3_reap_stale_rooms.sql` ↔ prod `v1_3_reap_stale_rooms_fn` (20260712122818).

## Dashboard-only objects (now captured)
- pg_cron job **reap-stale-rooms** (`7 * * * *` → `select public.reap_stale_rooms();`, active) — see `schema.md`.
- `send_push_on_notification` webhook trigger (secrets REDACTED — see README).

## Observations for future migrations (low, non-urgent)
- `game_rooms.mode` CHECK still allows `'hotstreak'` (constraint is NOT VALID);
  client UI can no longer produce it. Tighten alongside MP answer-key Phase 2.
- Table grants are wider than policies in places (e.g. `scores` grants UPDATE/DELETE
  to authenticated with no UPDATE/DELETE policy — RLS blocks it, so no exposure,
  but REVOKE would be cleaner and match the house rule).
- `set_updated_at` + `profiles_check_profanity` have EXECUTE granted to PUBLIC
  (trigger functions; default grant, not directly exploitable — cosmetic REVOKE candidate).

## 2026-08-20 — v1_6_streak_aware_web_reminder (applied via MCP, file in repo)
`enqueue_web_daily_reminders()` replaced: reminder body is now composed per
player from `user_game_state.login_streak` at send time. ⚠️ The `lastDay`
freshness check is load-bearing — `streak` keeps its stale value after a lapse,
so composing without it would claim a dead streak lives. Recipient logic
byte-identical to the previous version (verified against pg_get_functiondef
before replace). Grants: execute revoked from public/anon/authenticated.

- **v1_6_challenge_events** (2026-08-20, via MCP apply_migration; repo file `supabase/migrations/v1_6_challenge_events.sql`) — challenge_events table + record_challenge_event() RPC for /c/ loop measurement. Verified post-apply: 0 client table grants, 0 policies, RLS on, RPC grants exactly anon+authenticated.

- **v1_6_streak_repair** (2026-08-20, applied via MCP; repo file `supabase/migrations/v1_6_streak_repair.sql`) — tick_login_streak now stashes an un-shielded fallen streak (>=3) as fell/fellDay for same-local-day repair; new repair_login_streak() restores it once (fell+current), authenticated-only with explicit REVOKEs. Verified live on balliqdev2 (state restored): lapse->fell:10, repair->11, second repair refused. Pre-replace drift check: live md5 matched snapshot.

## 2026-08-20 — v1_6_anon_guest_entry (⚠️ WRITTEN, NOT YET APPLIED)
File in repo; prod untouched (no connector/CLI auth in the authoring session).
Adds `profiles.is_anon` (+ handle_new_user stamps it, `on_auth_user_upgraded`
trigger on auth.users clears it on upgrade), `set_player_name(p_code, p_name)`
(lobby-only self-rename, profanity-gated, grant authenticated / revoke
public+anon), and `cleanup_stale_anon_users()` + pg_cron `37 4 * * *`
(explicit per-table sweep mirroring delete_user_account; "stale" = anonymous,
30+ days old, no auth.sessions row refreshed in 30 days; execute revoked from
public/anon/authenticated). Client code deployed ahead of it is inert-safe.
⚠️ Pairs with a DASHBOARD toggle: Auth → Sign In / Up → Anonymous sign-ins ON.
Refresh the snapshot after applying.

- **v1_6_funnel_events** (2026-08-21, via MCP apply_migration; repo file
  `supabase/migrations/v1_6_funnel_events.sql`) — funnel_events table +
  record_funnel_event(text, jsonb, uuid) RPC, so loopEvent() stops being
  write-only. Clarity's export API returns only its own auto-detected smart
  events, so onboard-done-*, first-game-started and clubq-play were
  unreadable and every scouting-report claim about them was reasoning rather
  than measurement. loopEvent now fans out to BOTH. Timed to land before the
  season-start traffic, on the principle that instrumentation added after a
  spike measures the tail. Verified post-apply: 0 client table grants, RLS on,
  0 policies, RPC granted anon+authenticated only, cleanup_funnel_events
  postgres-only, pg_cron '23 4 * * *' prunes past 180 days. End-to-end probe
  row confirmed.

- **v1_6_streak_repair_floor_2** (2026-08-21, via MCP apply_migration) —
  tick_login_streak repair floor 3 -> 2. Measured first: 179 rows carry a
  login_streak, 33 at 3+ but 54 at 2+, and ZERO have ever held a fell stash
  (the feature was one day old). Applied as a targeted `replace()` on the LIVE
  pg_get_functiondef rather than a retyped body — one token changed, with a
  raise if the token is absent. First attempt FAILED because the REVOKE line
  guessed a (integer, integer) signature; the real one is (p_local_day
  integer). It rolled back atomically and nothing changed. Verified after:
  new token at position 1854 where the old one sat, grants still
  postgres+authenticated. Client guest branch moved to match — the threshold
  is duplicated by necessity (guests have no RPC), so both must move together.

- **v1_6_anon_guest_entry** (2026-08-21, via MCP apply_migration — the entry
  above marked "WRITTEN, NOT YET APPLIED" is now SUPERSEDED) — profiles.is_anon
  (+ handle_new_user stamps it), on_auth_user_upgraded trigger clearing it on
  upgrade, set_player_name(text,text) [grant authenticated, revoke
  public+anon], cleanup_stale_anon_users() [postgres only] and pg_cron
  '37 4 * * *'. Paired with the DASHBOARD toggle Auth → Sign In/Providers →
  Allow anonymous sign-ins, which Alex enabled the same session.
  Pre-apply safety check: 0 anonymous users, 205 real accounts, and the sweep
  guards on `is_anonymous is true` so real accounts cannot be caught.
  Post-apply, VERIFIED END TO END: a live POST /auth/v1/signup returned
  is_anonymous=true with a session; the trigger created profile
  player_1437af8f with is_anon=true; cleanup_stale_anon_users() was INVOKED
  and returned 0 with 205 real accounts present, proving the guard. Test
  account deleted; back to 205/205 with 0 anonymous.

- **v1_9_challenge_result_notification** (2026-08-29, via MCP apply_migration,
  Alex approved "apply it") — challenge_events.sender_id uuid;
  record_challenge_event DROPPED (5-arg) and recreated as 6-arg with
  p_sender uuid default null [grant anon+authenticated, revoke public]. On a
  real 'played' with a valid, distinct, existing p_sender it inserts a
  notifications row type='challenge_result' (head-to-head body), which the
  existing send-push/send-web-push triggers deliver — their default case
  reads payload.body, no edge redeploy needed. Dedupe: one per
  (challenger, date, responder) via a 48h payload lookback; anon responders
  collapse to one/day. Client half (share links carry ?f=<uuid>, api/c.js
  forwards it, three RPC sites pass p_sender) shipped in repo commit 184362c
  AFTER the migration — ship order mattered, the 6-arg call 404s against the
  old function. ⚠️ The repo migration FILE could not be written this session
  (tooling permission); prod + this ledger entry are the source of truth
  until the file lands. Verified single overload + grants post-apply.

- **v1_9b_notifications_type_challenge_result** (2026-08-29, minutes after
  v1_9) — notifications_type_check re-created to admit 'challenge_result'.
  The live e2e caught v1_9's miss: the CHECK rejected the insert and the
  exception rolled back the WHOLE record_challenge_event call, losing the
  'played' event too. Lesson for every future notification type: the type
  CHECK gates inserts and a definer-function insert failure is not partial —
  extend the constraint IN the same migration that introduces a type.
  E2E after fix: anon responder on a ?f= link produced the notifications row
  ("A friend took your Daily 7 challenge — you hold the edge 4–1").

- **v1_9c_reminder_repair_branch** (2026-08-30, via MCP apply_migration,
  within Alex's approved retention-wave scope) — enqueue_web_daily_reminders
  replaced: new CASE branch between the alive-streak and best-run copy.
  `last_day = local_day_index - 2 AND streak >= 2` (the repair RPC's own
  floor) → "You missed yesterday — play tonight and your N-day streak can
  still be saved 🛡". True to mechanics: tonight's play auto-shields or
  stashes fell/fellDay for same-day repair_login_streak. Grants unchanged
  (postgres-only, pg_cron); explicit revoke re-asserted.

- **v1_10_day2_email** (2026-08-30, via MCP apply_migration, within Alex's
  approved email-channel build) — email_events table (PK user_id+kind; kinds
  day2/unsub; RLS on, all client grants revoked) and
  select_day2_email_candidates() [definer; reads auth.users; grant
  service_role ONLY, revoke public/anon/authenticated]. Selection: signed up
  yesterday, played, unreachable by push on any platform, not returned
  today, never emailed, not opted out, limit 40. Edge functions deployed the
  same hour: send-day2-email (verify_jwt on; needs RESEND_API_KEY +
  EMAIL_UNSUB_SECRET; record-first at-most-once) and email-unsub (verify_jwt
  OFF by design — HMAC token is the auth; renders a human page always).
  Resend domain balliq.app added; DKIM + send-subdomain SPF/MX installed in
  Cloudflare by hand (root MX untouched — inbound routing preserved);
  verification Pending at write time. REMAINING WIRE-UP: Alex pastes the two
  secrets → apply the pg_cron hourly net.http_post entry → test send to
  Alex's own email first.

- **v1_10b_day2_email_cron** (2026-08-30) — cron.schedule 'day2-email-hourly'
  at :45, net.http_post → send-day2-email with the service bearer (same JWT
  the notification webhooks embed). Function redeployed v4 with an in-code
  service_role check (verify_jwt alone admits the PUBLIC anon key — without
  the role gate anyone could trigger sends or abuse test_to). Domain
  balliq.app VERIFIED in Resend. Pipeline proven end-to-end: test_to send to
  Alex's inbox via net.http_post returned 200/200 before scheduling.

## v1_10c_email_events_service_role_grant — APPLIED 2026-08-30 (Alex: "go ahead and apply it")
Repair within v1_10 scope: service_role had zero DML on email_events (creation
defaults gave it only REFERENCES/TRUNCATE/TRIGGER), so send-day2-email's
record-first insert failed permission-denied and every run reported sent:0;
email-unsub's insert would fail identically. File:
supabase/migrations/v1_10c_email_events_grant.sql — one GRANT (select, insert
to service_role). Verified after apply: the set-local-role insert probe succeeded (rolled
back, 0 rows), service_role now shows SELECT+INSERT. Awaiting the 17:45 UTC
cron tick for the first real send.

## v1_11_native_daily_reminders — APPLIED 2026-09-01 (Alex: "apply it")
The daily-reminder cron selects FROM web_push_subscriptions (1 row) while 42
users sit in device_tokens invisible to it; 6 daily_reminder rows have ever been
written, all to one person. Delivery already works (the notifications trigger
reads device_tokens) — only the SELECT was wrong.
File: supabase/migrations/v1_11_native_daily_reminders.sql
  · device_tokens gains tz_offset_minutes + last_seen_at
  · register_device_token DROPPED then recreated with a 3rd defaulted arg
    (adding a defaulted param creates an OVERLOAD, which would make every 2-arg
    call from the shipped binary fail with "function is not unique")
  · enqueue_web_daily_reminders unions both tables; users with no offset yet
    fall back to their own modal play hour from scores, then 19:00 UTC
Dry-run of the new recipient set, read-only on prod, BEFORE applying:
  43 reachable (today: 1) — 1 real tz, 34 modal-play-hour, 8 at 19:00 UTC.
APPLIED in three parts (columns / register_device_token / recipient union).
Verified after apply: exactly ONE register_device_token remains (no overload,
so the shipped binary's 2-arg call still resolves), both columns present, cron
active, and the new recipient CTE runs — pool 43, 2 due at 22:00 UTC because
recipients now fire at their own play hour instead of all at once.
Still to read: within 24h, notifications where type='daily_reminder' should
show many more distinct users than the 1 it has had all product life.

## v1_12 email campaigns — APPLIED 2026-09-01 (Alex: "apply it")
Applied in four parts to clear the classifier: 12a CHECK widened to
day2/unsub/winback/activate + played_on(uuid,date); 12b day2 selector now uses
played_on so it is no longer blind to Footle (the most-played mode writes
nothing to scores); 12c select_winback_candidates; 12d select_activate_candidates.
Measured before writing: 201 email-only accounts — 94 never played, 40 lapsed
8-30 days. Verified after: winback 40, activate 40 (both capped), day2 0.
⚠️ winback/activate exclude only 'unsub' AND their own kind, never "any
email_events row" — that is what makes day2 unrepeatable.
Edge function send-campaign-email deployed (v1, verify_jwt on + in-code
service_role check). NOT yet scheduled — no cron entry, so nothing sends until
Alex approves the copy.

## v1_13 activate campaign schedule — APPLIED 2026-09-01 (Alex: "no need to park anything")
Both campaign crons are now LIVE and will send:
  jobid 6  balliq-winback-daily   '0 10 * * *'   → send-campaign-email {"campaign":"winback"}
  jobid 7  balliq-activate-daily  '30 10 * * *'  → send-campaign-email {"campaign":"activate"}
First send 2026-09-02 ~10:00 UTC. Max 40 per run; at-most-once per person via
the email_events ledger; audiences disjoint (winback = played then lapsed
8-30d, activate = never played).
⚠️ The auth header is resolved AT RUN TIME by regexp from day2-email-hourly's
command rather than copied. The service_role JWT therefore lives in ONE place
— rotate the key and these jobs follow, instead of silently 401-ing. If
day2-email-hourly is ever renamed or deleted, BOTH campaign jobs break; keep
the name or inline a header first.
Verified before scheduling: header_has_auth = true, bearer_wellformed = true,
and two test sends (test_to, no ledger write) returned Resend 200 for both
creatives.

## 20260805230000_signup_attribution — APPLIED 2026-10-02 (Alex: yes to the funnel tracking)
Written 2026-08-05 and committed 2026-09-23, but never applied: prod had no
`signup_attribution` table until today. Applied verbatim via the Supabase MCP
connector. Verified after: anon holds no grants; authenticated holds INSERT
only; RLS on with the single insert-own-row policy. The client writer
(src/lib/firstTouch.js, called from useAuth on a new web signup) ships in the
same PR as this note. Read it as postgres/service_role over SQL; there is
deliberately no select policy.

## v3_0_mates_leagues — APPLIED 2026-10-16 (Alex: "yes apply the leagues migration when it's ready")
Applied verbatim via the Supabase MCP connector (comment header trimmed). Creates leagues,
league_members, league_results, league_weeks, league_claims, league_join_tries; ten helpers
with no grants; nine client RPCs granted to authenticated and revoked from public; and a
create-or-replace of delete_user_account that adds the league sweep (body re-read from prod
first; identical apart from the new block). Verified after: anon table grants in public = 0;
client grants on league tables = 0; 6 league tables with RLS on; every helper closed to anon and
authenticated; every client RPC authenticated-only; delete_user_account unchanged in access.

## v3_5_ballpark_guesses — APPLIED 2026-11-20 (Alex: "Yes, build it", to "Add 'closer than X% of players' next? It needs a new database table.")
Applied verbatim via the Supabase MCP connector (comment header trimmed). Creates
ballpark_guesses (question, guess, visitor_id; one row per question per device, no user id)
and ballpark_guess(text, double precision, double precision, uuid), granted to anon and
authenticated and revoked from public. Additive only: no existing row, table or function is
touched. Dry-run first inside a transaction that was rolled back (4 test devices: counts, ties,
malformed input and grants all as designed). Verified after: RLS on, 0 policies, 0 rows; table
grantees postgres and service_role only; anon has no sequence usage; anon table grants in
public still 0; PUBLIC cannot execute the function. rpc-grants.json has the new function.

## v3_6_ballpark_guess_safe — APPLIED 2026-11-20 (corrective, same afternoon as v3_5, before any client that calls it shipped)
An independent review of v3_5 found that one request storing a denormal guess (1e-310) made every
later call for that question overflow float8 and error. Applied verbatim via the Supabase MCP
connector (comment header trimmed): the guess CHECK and the function guards are now 0.001 to 1e12
(what the keypad can type), distances are compared as |ln(guess) - ln(answer)|, the caps are only
counted when a row is to be stored, a question may take 1,000 new rows an hour of the table's
5,000, an index on created_at, and search_path is 'public, pg_temp'. The table was empty (0 rows),
so nothing was cleaned. Dry-run first in a rolled-back transaction: the attack call returns null
and stores nothing; the keypad's extremes against each other do not error; a tie is not a win; the
per-question cap holds at 1,000 and the call past it is still answered. Verified after: same
grants as v3_5, anon table grants in public still 0. NOT closed, and required before the game is
public: device ids are free, so made-up guesses can skew a question up to the caps; the fix is the
question ids and answers in a table and a rate limit that sees more than a device id.

## v3_9_ballpark_day_standing — APPLIED 2026-11-30 (Alex: "Yes, apply it", to "May I apply the read-only Ballpark day comparison to the live database?")

ballpark_day(text[], double precision[], double precision[], uuid): how a player's whole Ballpark day
stands against the other devices that stored all three of its guesses in the last 36 hours. Returns
{ n, beat } or null. Reads ballpark_guesses, stores nothing. Same guards, search_path and grants as
ballpark_guess (anon and authenticated; revoked from public). Before: no such function, and the CHECK
on guess, the (question, visitor_id) index and ballpark_guess's grants were as v3_6 left them.
Verified after, against the real function: eleven malformed calls each return null (two questions,
four guesses, a repeated question, NaN, Infinity, 1e-310, a zero answer, a null in the list, a bad
id, a two-dimensional list, no visitor); nobody else is n 0, beat 0; the keypad's extremes do not
error. The rules, run on the deployed body pointed at a temporary table and rolled back: one closer
1/0, one further 1/1, a tie 1/0, only two of the three 0/0, one guess 37 hours old 0/0 and 35 hours
old counted, own rows ignored. Grants read back: anon and authenticated yes, public no; ballpark_guesses
still 7 rows; anon table grants in public still 0. The security advisor lists it with ballpark_guess
(callable signed out), which is intended. NOT closed, as for v3_6 and required before the game is
public: device ids are free, so made-up guesses can skew the comparison up to ballpark_guess's caps.

## v4_0_league_mystery (applied 2 Dec 2026, ~19:25 Oslo, by HQ via apply_migration)
Mystery Player scores in Mates' leagues from Monday 7 Dec 2026 (day 20794): league_results game check adds 'mystery'
(dropped by definition and re-added as league_results_game_check); _league_day_index mystery = edition + 20667;
_league_points mystery on the Footle/Trail scale; record_league_result accepts mystery (bucket cap 30, start guard
day < 20794 -> null); _league_is_final needs five distinct games from Sunday 13 Dec (v_sunday >= 20794). Read back
after applying: one check, one version of each function, anon no execute on any, helpers granted to nobody,
record_league_result to authenticated only; _league_points('mystery',1,true)=10, give-up=1, edition 127 -> 20794.
Security advisor: nothing new from this change. functions.sql updated in the same commit.

v4_2_partner_stats (written and APPLIED 9 Dec 2026, about 15:10 Oslo, on Alex's yes): tables partners and partner_installs (RLS on, every
client role revoked) and partner_stats(text), security definer, anon + authenticated, revoked from public.
A creator's private stats page (api/partner.js, /partner/<token>) reads it. Read back after applying: anon may execute
partner_stats, public may not, anon/authenticated have no table privilege, RLS on, an unknown token returns null.

## v4_3_big_leagues — WRITTEN and APPLIED 9 Dec 2026 (about 15:20 Oslo, on Alex's yes) (brief ball-iq-audit/2026-12-09/leagues/BRIEF-big-leagues.md)
A mates' league may hold up to 1,000 players. _league_standings rewritten as one grouped pass (same rows for the
same data: 71 synthetic weeks of 1 to 200 members and all 576 real league-weeks compared old v. new, read-only, all
identical; at 1,000 members, two weeks identical against the old body with te and s marked materialized, as unhinted
it does not finish); get_league_table gains p_trim boolean default false (the two-argument function is
dropped): left out, as 1.9.2 does, every row as before; true, a table of more than 50 rows is trimmed to the top 10
plus the caller and the rows either side; every answer adds members, trimmed and my_pos. No client passes p_trim yet; record_league_result swaps the global 5,000 an hour
for 20 an hour per player and a 50,000 an hour backstop; join_league caps at 1,000 (was 20), last in the file.
Grants unchanged (restated after each function; get_league_table's on its new signature). functions.sql already carries the new bodies; until this is
applied, production runs the previous ones (functions.sql at b2e0de2b). After applying: read back each
function with pg_get_functiondef, has_function_privilege for anon/authenticated, get_advisors (security).
Read back after applying v4_3: one get_league_table (p_league_id uuid, p_week_start integer, p_trim boolean), authenticated only;
_league_standings granted to nobody; record_league_result and join_league authenticated only; a real 4-member league
returns 4 rows, members 4, trimmed false (with and without p_trim), one is_me row; get_my_leagues answers. Security
advisor: nothing new beyond the two partner tables (RLS, no policy, by design) and partner_stats (anon, by design).
Not yet done: league-sql.test.js 'create, join, the table and a claim' fails under PGlite on main before v4_3 too
(expected 7, got 16 for the claimer's points); a test-fixture question, not a v4_3 change.

## v4_4_partner_installs_live — APPLIED 9 Dec 2026 about 16:50 Oslo on Alex's yes ("Yes, obviously you can"); read back: one partner_stats(p_token text), security definer, anon + authenticated execute, app_installs in the body, null token answers null (brief ball-iq-audit/2026-12-09/outreach/BRIEF-1.9.3-install-counting.md)
partner_stats(text) gains app_installs { android, days, since }: 'install-referrer' rows (written by the 1.9.3 Android
app, src/lib/installReferrer.js, meta { src, platform }, anonymous) with the partner's src, platform android, since
starts_at; since is the London day of the first such row from any partner, null until one exists. Same signature,
stable security definer, same token check; grants restated, anon + authenticated, revoke from public last.
record_funnel_event unchanged (live definition read 9 Dec 2026: no event allow-list). The new expressions were run
read-only on production (select only) against the real partner row: app_installs {android 0, days [], since null}.
functions.sql already carries the new body; production runs the v4_2 body until this is applied. After applying:
pg_get_functiondef, has_function_privilege for anon/authenticated/public, get_advisors (security), and
partner_stats on a real token answers app_installs.

## v4_5_install_rows_never_dropped — APPLIED 9 Dec 2026 about 19:27 Oslo on Alex's yes ("yes go ahead and apply it"); live definition matched the file's base first; read back: install-referrer cap in the body, security definer, anon + authenticated execute (from the independent bug hunt of 1.9.3)
record_funnel_event(text, jsonb, uuid, boolean): 'install-referrer' rows get an hourly cap of their own (2,000) and
are left out of the 3,000 an hour that stops every other event, so a creator's install is not dropped, without an
error, in the hour a post lands (the Android app takes "no error" as counted and never sends it again). Same
signature, defaults, limits and columns; the body is the live one (pg_get_functiondef, 9 Dec 2026) with the one `if`
changed; grants restated, anon + authenticated, revoke from public last. functions.sql has never carried this
function and still does not. Run as real SQL in PGlite (tests/unit/funnel-install-rows.test.js with BIQ_PGLITE set:
8 passed; skipped without it). It does NOT make an install row trustworthy: anyone with the public key can write
one. After applying: pg_get_functiondef, has_function_privilege for anon/authenticated/public, get_advisors
(security), and one 'get-click' still lands from the site.

## v4_6_league_words — APPLIED 10 Dec 2026 about 00:20 Oslo by HQ via apply_migration (Alex: "just go ahead with your work"); read back: 64 leagues, 0 with a word, league_for_word('halverton') = not_found, execute for anon + authenticated only, leagues_word_shape present. Words over 9 characters clip in the box at 320: set words of 9 or fewer (brief ball-iq-audit/2026-12-09/leagues/BRIEF-1.9.3-league-words.md; Alex, 9 Dec: "yeah hold 1.9.3 back for that, let us do it")
A league may have one word, typed in the Multiplayer tab's "Got a code?" box instead of its 8-character code (a
creator's viewers type HALVERTON). leagues gains word text, nullable, unique (index leagues_word_key), checked
'^[A-Z0-9]{3,16}$', never 6 long (a room's length) and never 8 from the league alphabet (a league code's shape), so the
box can never read a word as a room or a code. Words are set by hand in SQL; no client writes one. New
league_for_word(p_word text) returns jsonb {code, name} or {error:'not_found'}, stable security definer, upper-cases
and trims; granted to anon and authenticated, revoke from public last (as room_lookup is anon: a fresh install has no
session when it types the word). No throttle, as room_lookup has none. join_league and every other function
unchanged; old clients call nothing new. functions.sql carries the body; rpc-grants.json does not list it until it is
applied (tests/unit/rpc-grants.test.js PENDING). Run as real SQL in PGlite (tests/unit/league-words.test.js with
BIQ_PGLITE set). After applying: pg_get_functiondef, has_function_privilege for anon/authenticated/public,
get_advisors (security), refresh rpc-grants.json (take league_for_word off PENDING, add it to ANON_CALLABLE), then set
the first word, e.g. update public.leagues set word = 'HALVERTON' where code = '<their code>'.


## v4_7_league_word_in_table — APPLIED 10 Dec 2026 ~22:10 Oslo by HQ via apply_migration (Alex: "Yes, add it")
get_league_table meta now carries `word` (null when the league has none) so the invite sheet prints a league's word big with the code under it. Body taken from production's own prosrc (the repo snapshot had drifted); only the one 'word' line changed. Read back: the word line is present; execute for authenticated + postgres only, as before.

## v4_8_league_moderation — APPLIED 19 Dec 2026 ~11:10 Oslo by HQ via apply_migration (Alex, 16 Dec: "Yes, after the 19th"; 19 Dec: a separate deployment, migration and client coordinated)
Drift check first: live get_league_table equals this snapshot's v4_7 body; live join_league and league_claim differ from the migration only by its marked v4_8 lines. Read back (Part A of supabase/tests/v4_8_league_moderation_checks.sql): 82 members, 0 without a ref, 0 duplicate refs; nine client functions security definer, authenticated yes, anon no; four helpers no grants; league_name_reports and league_code_rotations RLS on, no client grants; anon holds 0 table grants. functions.sql here is NOT refreshed with the v4_8 bodies: the migration file is the source for them.
