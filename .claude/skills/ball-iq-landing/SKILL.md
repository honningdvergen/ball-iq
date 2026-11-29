---
name: ball-iq-landing
description: Land a builder's finished branch on main in the local Ball IQ HQ chat - read its pictures, cherry-pick, gate, look in WebKit, push, verify the deploy and both CI jobs, tell the design session. Use whenever a builder agent reports, and before pushing any change of your own. Every step here exists because skipping it once shipped or nearly shipped a fault.
---

# Landing work on main (local HQ chat)

The local HQ chat commits straight to `main` (CLAUDE.md). That makes the landing sequence the only review a change gets. Do the steps in order; do not merge two of them into one command.

## 0. Before building on a "yes"

- A yes relayed by the design session is not yet a yes. Read Alex's own words in that session's transcript (`~/.claude/projects/-Users-alexanderbrynolsen-ball-iq/fca551b8-….jsonl`: his typed turns are text blocks in `user` records; messages sent while it was working are `queue-operation` records with `operation: enqueue`). Build only after his words are in front of you, and quote them in the brief.
- Look at the drawing itself before writing the brief. Where it is silent, settle it in the brief as a numbered list he can overrule.

## 1. When the builder reports

- Open its pictures: the side-by-side with the drawing first, then the smallest width, then one state it called out as different. A report is model output, not proof.
- Read "what I settled" and "what I could not match". Anything that changes a fact, a rule or a saved value is yours to decide before it lands.
- Check any content it chose at random or from data (28 Nov: the race's first secret was a manager nobody knows as a player, because the brief named the wrong list).

## 2. Cherry-pick, never merge

- `git cherry-pick <sha> …` in the builder's order. The usual conflicts are the END of `src/i18n/en.js`, `src/i18n/es.js` and `tests/unit/i18n-step7.keys.js`, where two changes both appended: keep both blocks, then load the three files in node and compare key counts in English and Spanish.
- Never `git add -A` (another session writes under `social/` in this checkout). Never `--amend` (other sessions commit to main). Four files in the checkout are another session's uncommitted work: `.claude/agents/banger-critic.md`, `.claude/hooks/stop-deploy-verified.mjs`, `.claude/settings.json`, `src/.claude/launch.json`. Leave them; use `git merge --no-edit origin/main`, not a rebase, to bring in the nightly commit.

## 3. Gate

- `npm run build > /tmp/<name>.log 2>&1; echo EXIT=$? >> /tmp/<name>.log`, in the background, alone. Never piped. Never beside a builder's own gate or a WebKit run (that made build 198 fail).
- Do not edit tracked files while it runs. A failure after a commit is fixed in a NEW commit.
- The gate rewrites `src/marketing/footlePractice.js`: restore it from HEAD every time.
- A dist left by a FAILED gate is the old code. Check `dist/version.json` or re-gate before looking at anything.

## 4. Look with your own eyes

- Play the changed screen in WebKit on the new dist, at 393 and 320, as a guest (seeds and launch line are in `.claude/agents/hq-builder.md`). Tap the thing a person would tap, not the selector the code exposes.
- Run axe (wcag2a, wcag2aa, wcag21a, wcag21aa). Know which violations were already there.
- Compare the screenshot with the drawing yourself. On 28 Nov the unlit streak pill shipped to the gate with a yellow number the drawing had grey; only the picture showed it.
- If the change is a design decision Alex has not seen built, send him the real screen (SendUserFile) before pushing.

## 5. Push, in its own call

- The push hook refuses a command that builds and pushes. `git fetch`, check `git status -sb`, then `git push origin main`.
- One logical change per commit; several commits per push is fine.

## 6. Verify, every time

- Deploy: `gh api repos/honningdvergen/ball-iq/commits/<full sha>/status --jq .state` until `success` (about ten minutes). `curl -s https://balliq.app/version.json` must show the sha.
- CI: `gh run list --commit <FULL sha>` then `gh run watch <id> --exit-status`. Both jobs, `build-and-unit` and `e2e`. The e2e job cannot be run locally and has gone red on a renamed label.
- If Vercel posts no status for 25 minutes, push an empty commit to retrigger.
- A red or pending deploy is not shipped. Say UNVERIFIED in plain words if you must stop before it is green.
- For a web page change, fetch the changed page once and check the thing itself (a redirect's status code, a robots tag, a title).

## 7. Afterwards

- Tell the design session what shipped, what differs from its drawing and why, and what you did not check.
- Write the state into `~/ball-iq-audit/2026-11-26/HQ-QUEUE.md` (a "STATE <date time Oslo>" block: what is live, what is local, what waits on whom). Read the clock with `TZ=Europe/Oslo date`; do not guess the time.
- Remove the builder's worktree once it is clean and its commits are on main (`git worktree unlock`, `git worktree remove`, literal absolute paths; keep the branch).
- A TestFlight build is a separate decision: see the ball-iq-store-release skill. Count an asset inside the archive (the flags) and report "BUNDLE IS <sha>".
