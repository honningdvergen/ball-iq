#!/usr/bin/env python3
"""How fast does each screen change land and settle? Read from a flow's film.

    python3 -I tests/maestro/timing.py <flow.mp4> [<flow.mp4> ...]

The simulator's recording (run.sh films every iOS flow) only stores a frame
when something is drawn, so each frame carries its own exact time. Every frame
is compared with the one before. A "change" is a frame that differs a lot
(a reveal, a new question, a panel). For each change the report gives:

  at_ms         when it lands in the film
  quiet_ms      how long the screen had been still before it
  one_frame     True when the new screen arrives whole in a single frame
                (no half-drawn screen in between)
  settle_ms     how long anything keeps moving after it (animations, a button
                sliding in), until the screen is still again

What this does NOT measure: the gap between the finger touching the glass and
the change. The test robot's touch is not visible in the film and its own log
clock is only good to about half a second, so that number would be made up.
Measure it inside the app instead (WebView debug channel), not from here.
"""
import json, subprocess, sys
import numpy as np

W, H = 96, 208     # small grey frames: enough to see change, cheap to compare
BIG = 5.0          # mean absolute difference (0-255) that makes a "change"
MOVING = 0.3       # below this the screen counts as still
STILL_GAP = 0.12   # seconds without a frame also counts as still


def frame_times(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v",
                          "-show_entries", "frame=pts_time",
                          "-of", "csv=p=0", path], capture_output=True, text=True).stdout
    ts = [float(x.strip().strip(",")) for x in out.split() if x.strip().strip(",")]
    if any(b < a for a, b in zip(ts, ts[1:])):
        raise SystemExit(f"{path}: frame times run backwards; not usable for timing")
    return ts


def diffs(path):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-fps_mode", "passthrough",
                          "-vf", f"scale={W}:{H},format=gray", "-f", "rawvideo", "-"],
                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    prev = None
    while True:
        b = p.stdout.read(W * H)
        if len(b) < W * H:
            break
        f = np.frombuffer(b, np.uint8).astype(np.int16)
        yield 0.0 if prev is None else float(np.abs(f - prev).mean())
        prev = f


def report(path):
    ts = frame_times(path)
    ds = list(diffs(path))
    n = min(len(ts), len(ds))
    ts, ds = ts[:n], ds[:n]
    changes, last_move = [], 0.0
    i = 1
    while i < n:
        if ds[i] >= BIG:
            start = i
            j = i + 1   # follow the movement until the screen is still again
            while j < n and ds[j] >= MOVING and ts[j] - ts[j - 1] < STILL_GAP:
                j += 1
            end = j - 1
            changes.append({
                "at_ms": round(ts[start] * 1000),
                "quiet_ms": round((ts[start] - last_move) * 1000),
                "one_frame": not (start + 1 < n and ds[start + 1] >= BIG
                                  and ts[start + 1] - ts[start] < STILL_GAP),
                "settle_ms": round((ts[end] - ts[start]) * 1000),
                "size": round(ds[start], 1),
            })
            last_move = ts[end]
            i = j
        else:
            if ds[i] >= MOVING:
                last_move = ts[i]
            i += 1
    return {"video": path, "length_ms": round(ts[-1] * 1000) if ts else 0, "changes": changes}


for path in sys.argv[1:]:
    print(json.dumps(report(path)))
