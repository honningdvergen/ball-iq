# Ball IQ on real builds: the Maestro suite

> Status 4 Dec 2026: first draft, written from the source. Not yet run on a
> device; selectors get fixed on the first simulator run.

Every store build runs this on the iOS simulator and the Android emulator before
it is submitted. Its one job: no crash and no dead end, from Home to every
mode's finish screen, as a brand-new guest.

## Run it

```bash
tests/maestro/run.sh ios ~/ball-iq-release/sim-apps/App-<sha>.app
```

```bash
tests/maestro/run.sh android ~/ball-iq-release/BallIQ-<ver>-<code>.apk
```

One flow: add its path after the app, e.g. `tests/maestro/flows/daily7.yaml`.
Results land in `tests/maestro/out/<platform>-<time>/SUMMARY.txt`, with Maestro's
own log and screenshots per flow.

On this Mac: one simulator or one emulator at a time, never beside a build or
a builder agent, and ask HQ for the window first.

## What counts as a pass

Maestro going green is not enough. After every flow `run.sh` also checks that
the app's process is still alive and that the OS logged no crash for it
(Android's crash buffer, iOS `.ips` reports). Until 1.9.0 a native crash never
reached Sentry, so these are the only witnesses.

On Android the runner then repeats the one path that has crashed in the stores
(the November Firebase crash): notifications allowed, `PushNotifications.register()`
called over the WebView debug channel, a token must arrive, and the app must
survive a second cold start.

## It never counts as a player

Every flow starts with `subflows/fresh-guest.yaml`: it clears the app's data
and cold-starts it with `app.balliq://test-device`. That link marks the device
(`src/lib/testDevice.js`), so no Daily result, crowd guess or funnel event from
a run reaches the production numbers, and Sentry files its reports under the
environment `test-device`. Settings shows "test device" next to the version;
`flows/settings.yaml` checks it. Build older than this mark? Then a run DOES
write to production: do not run it per build on such a binary.

## How the flows reach a finish

Dailies are once a day, so every flow starts from cleared data. They reach the
finish by the losing path, which needs no answer: six wrong Footle guesses,
three Top 10 lives, Trail skips, Mystery's give-up. Won finishes are not
covered here.

## Not covered

- iOS offline: Maestro cannot cut the simulator's network, and the Mac's network
  is shared with other sessions. Offline runs on Android only.
- Signed-in paths (accounts, leagues, push for a signed-in player).
