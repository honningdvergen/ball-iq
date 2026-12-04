#!/bin/bash
# Run the Maestro suite against one installed build and check for crashes the
# way the stores would see them, not only the way Maestro does.
#
#   tests/maestro/run.sh ios     <path/to/App.app>  [flow.yaml ...]
#   tests/maestro/run.sh android <path/to/app.apk> [flow.yaml ...]
#
# With no flows named, every file in tests/maestro/flows runs, one at a time.
# A green Maestro step is NOT the pass: after every flow this checks that the
# app's process is still alive and that the OS logged no crash for it
# (Android: the crash log buffer; iOS: a new .ips report on this Mac). Native
# crashes never reach Sentry before 1.9.0, so these are the only witnesses.
#
# Android also runs the one path that has crashed in the stores (the Firebase
# crash, Nov 2026): notifications allowed, PushNotifications.register() called
# over the WebView debug channel, a token must arrive, then a second cold start.
#
# One simulator OR one emulator at a time on this Mac, never beside a build.
# Results: tests/maestro/out/<platform>-<time>/ (not committed).
# Every iOS flow is also filmed (<flow>.mp4, the simulator's own recording) and
# its takeScreenshot moments land in shots/. timing.py reads each film frame by
# frame and writes timing.jsonl: how long the screen moves after each tap, to
# the frame (about 17 ms), which a screenshot cannot show.
# TOP10_ANSWER=<one of the day's ten> makes the Top 10 flow play one right answer first.
set -u
PLATFORM=${1:?ios or android}; TARGET=${2:?path to the .app or .apk}; shift 2
HERE=$(cd "$(dirname "$0")" && pwd)
OUT="$HERE/out/$PLATFORM-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$OUT"
MAESTRO=${MAESTRO:-$HOME/.maestro/bin/maestro}
# The iOS driver needs longer than its default on a loaded Mac: on 4 Dec 2026
# the first flow of two runs died in driver start-up before the app opened.
export MAESTRO_DRIVER_STARTUP_TIMEOUT=${MAESTRO_DRIVER_STARTUP_TIMEOUT:-180000}
ADB=${ADB:-$HOME/Library/Android/sdk/platform-tools/adb}
APP_ID=app.balliq
FLOWS=("$@"); [ ${#FLOWS[@]} -eq 0 ] && FLOWS=("$HERE"/flows/*.yaml)
FAILS=0; SUMMARY="$OUT/SUMMARY.txt"; mkdir -p "$OUT/shots"
say() { echo "$*" | tee -a "$SUMMARY"; }

if [ "$PLATFORM" = ios ]; then
  D=${SIM_DEVICE:-$(xcrun simctl list devices booted | grep -oE '[0-9A-F-]{36}' | head -1)}
  [ -n "$D" ] || { echo "no booted simulator"; exit 2; }
  xcrun simctl install "$D" "$TARGET" || { echo "install failed"; exit 2; }
  DEV=(--device "$D")
  alive() { xcrun simctl spawn "$D" launchctl list 2>/dev/null | grep -q "UIKitApplication:$APP_ID"; }
  crashes_since() { find "$HOME/Library/Logs/DiagnosticReports" -name '*.ips' -newer "$1" 2>/dev/null | xargs grep -l "\"$APP_ID\"\|\"bundleID\":\"$APP_ID\"" 2>/dev/null; }
elif [ "$PLATFORM" = android ]; then
  "$ADB" get-state >/dev/null 2>&1 || { echo "no emulator or device"; exit 2; }
  "$ADB" install -r "$TARGET" >/dev/null || { echo "install failed"; exit 2; }
  DEV=()
  # No "isn't responding" boxes on the emulator: on 4 Dec 2026 the emulator's
  # own launcher stalled and its box covered Skip on every flow, 16 false
  # FAILs. Hiding them hides our app's ANR box too, so an ANR of ours is
  # read from the system log below instead and counts as a crash.
  "$ADB" shell settings put global hide_error_dialogs 1 >/dev/null 2>&1
  alive() { [ -n "$("$ADB" shell pidof $APP_ID 2>/dev/null | tr -d '\r')" ]; }
  crashes_since() {
    "$ADB" logcat -d -b crash 2>/dev/null | grep -A20 "FATAL EXCEPTION" | grep -B2 -A20 "Process: $APP_ID"
    "$ADB" logcat -d -b system 2>/dev/null | grep -A6 "ANR in $APP_ID"
  }
else
  echo "ios or android"; exit 2
fi

say "Ball IQ Maestro run, $PLATFORM, $(TZ=Europe/Oslo date '+%Y-%m-%d %H:%M Oslo'), target $(basename "$TARGET")"
for f in "${FLOWS[@]}"; do
  name=$(basename "$f" .yaml); mark="$OUT/.mark-$name"; touch "$mark"
  if [ "$PLATFORM" = ios ] && grep -q "android-only" "$f"; then say "  $name: skipped (Android only)"; continue; fi
  if [ "${PREVIEW:-0}" != 1 ] && grep -q "preview-build-only" "$f"; then say "  $name: skipped (preview builds only; PREVIEW=1 to run)"; continue; fi
  [ "$PLATFORM" = android ] && "$ADB" logcat -b crash -b system -c 2>/dev/null
  abs="$(cd "$(dirname "$f")" && pwd)/$(basename "$f")"
  rec=""
  if [ "$PLATFORM" = ios ] && [ "${FILM:-1}" = 1 ]; then
    xcrun simctl io "$D" recordVideo --codec=h264 --force "$OUT/$name.mp4" > "$OUT/$name.rec.log" 2>&1 & rec=$!
    sleep 2
  fi
  # takeScreenshot lands under the debug output; it is copied to shots/ below.
  (cd "$OUT/shots" && "$MAESTRO" ${DEV[@]+"${DEV[@]}"} test -e ANSWER="${TOP10_ANSWER:-}" "$abs" --format junit --output "$OUT/$name.xml" --debug-output "$OUT/$name") > "$OUT/$name.log" 2>&1
  code=$?
  [ -n "$rec" ] && { kill -INT "$rec" 2>/dev/null; wait "$rec" 2>/dev/null; }
  find "$OUT/$name" -path "*takeScreenshot/*.png" -exec cp {} "$OUT/shots/" \; 2>/dev/null
  sleep 2
  crash=$(crashes_since "$mark")
  state="PASS"
  [ $code -ne 0 ] && state="FAIL (maestro exit $code)"
  [ -n "$crash" ] && { state="CRASH"; echo "$crash" > "$OUT/$name.crash.txt"; }
  # Flows that end by leaving the app are named *-leaves-*; every other flow must end with the app alive.
  case "$name" in *-leaves-*) ;; *) alive || state="$state, APP NOT RUNNING";; esac
  [ "$state" = PASS ] || FAILS=$((FAILS + 1))
  say "  $name: $state"
done

if [ "$PLATFORM" = android ]; then
  # The store crash path: allowed notifications, register(), a token, a cold restart.
  say "  push-register: running"
  "$ADB" logcat -b crash -b system -c 2>/dev/null
  "$ADB" shell pm clear $APP_ID >/dev/null
  "$ADB" shell pm grant $APP_ID android.permission.POST_NOTIFICATIONS 2>/dev/null
  "$ADB" shell am start -a android.intent.action.VIEW -d "app.balliq://test-device" $APP_ID >/dev/null
  sleep 12
  CDP=${CDP:-$HOME/ball-iq-release/wv-cdp.mjs}
  tok=$(node "$CDP" eval "new Promise((ok) => { const P = Capacitor.Plugins.PushNotifications; let done = false; P.addListener('registration', (t) => { done = true; ok('TOKEN ' + String(t.value || '').length); }); P.addListener('registrationError', (e) => { done = true; ok('ERROR ' + JSON.stringify(e)); }); P.register().catch((e) => ok('THREW ' + e)); setTimeout(() => { if (!done) ok('NO ANSWER'); }, 20000); })" 2>&1 | tail -1)
  sleep 3
  crash=$(crashes_since /dev/null)
  st="$tok"; alive || st="$st, APP NOT RUNNING"; [ -n "$crash" ] && { st="$st, CRASH"; echo "$crash" > "$OUT/push-register.crash.txt"; }
  "$ADB" shell am force-stop $APP_ID; "$ADB" shell am start -n $APP_ID/.MainActivity >/dev/null; sleep 10
  alive || st="$st, SECOND COLD START DIED"
  case "$st" in *TOKEN*) case "$st" in *NOT\ RUNNING*|*CRASH*|*DIED*) FAILS=$((FAILS + 1));; esac;; *) FAILS=$((FAILS + 1));; esac
  say "  push-register: $st"
fi

if ls "$OUT"/*.mp4 >/dev/null 2>&1; then
  python3 -I "$HERE/timing.py" "$OUT"/*.mp4 > "$OUT/timing.jsonl" 2>/dev/null && say "  timing: $OUT/timing.jsonl"
fi
say "Done: $FAILS problem(s). Results in $OUT"
[ $FAILS -eq 0 ]
