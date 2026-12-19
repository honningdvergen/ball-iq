# Simulator audit on the new Mac: how to run it without touching production numbers

For ChatGPT/Codex and HQ. Written 19 Dec 2026. There is no staging project:
every build talks to the PRODUCTION Supabase, so a walkthrough that is not
marked writes into the numbers the product is steered by (21 Aug 2026: 767
fake rows against 13-17 real players a day).

## The safeguard: a QA build

Build the web bundle with `VITE_QA_BUILD=1`. Such a build:
- counts as a test device from its first launch (src/lib/testDevice.js), so
  funnel events, Daily results, challenge replies and Ballpark crowd guesses
  are not sent, and Sentry tags every report `environment: test-device`;
- shows "test device · QA build" under the version in Settings: check it
  there before starting;
- carries the marker `BIQ_QA_BUILD_NEVER_SUBMIT`, and the store script
  (~/ball-iq-release/store/asc-store.mjs submit) refuses any archive that has
  it. A QA build is never uploaded to TestFlight either.

A normal build can be marked by hand instead: open `app.balliq://test-device`
right after a fresh install (the Maestro suite does this). The QA build exists
so nobody has to remember.

Web walkthroughs on localhost are already excluded (robots-don't-vote checks).

## Rules
- Play as a guest. Never sign in with Alex's account or any real player's.
  If an account is needed, name it `qa-…` and tell HQ, so it is excluded.
- Do not allow notifications in a QA run (push registration writes a token).
- One simulator at a time across all sessions. Use a runtime that matches the
  installed iOS SDK (an older runtime once passed a build that crashed on every
  iOS 27 phone).
- Simulator builds must be signed (an unsigned build shows a fake black
  launch). ~/ball-iq-release/sim-build.sh is the template.
- Never read or print `.env.local`, keys or tokens. Alex copies `.env.local`.
- Findings come back with screenshots; fixes as draft PRs, never to main.

## Suggested scope
Every screen at 320, 393 and Pro Max widths, light and dark; Dynamic Type at
the largest size; VoiceOver through the five dailies; offline and slow
network; a guest's first launch to the day-two return. Never show or name a
daily answer for today or a future day in a report Alex will read.
