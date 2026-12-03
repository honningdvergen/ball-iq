#!/usr/bin/env python3
"""portrait_mp.py: a cloud stand-in for scripts/facebox/portrait.swift (2 Dec 2026).

    <python with mediapipe 0.10.21> scripts/facebox/portrait_mp.py img1.jpg img2.jpg ...

The Mac's tool uses Apple's Vision, which only runs on macOS. This prints the
SAME NDJSON rows from Google's MediaPipe (its bundled face models, nothing
downloaded), so pass 3's own measuring and judging code (lib/mystery-photo-rules.mjs:
noseOffset, sharpness, brightness, judge(), headCrop) runs unchanged on them:

  file, ok, faces, x, y, w, h (largest face, top-left origin, fractions),
  conf, roll, yaw, pitch (degrees; pitch positive DOWN, as pass 3 reads it),
  quality (None: Vision's capture quality has no MediaPipe equivalent),
  leftEye, rightEye, nose (centres, fractions of the picture),
  headTop (the top of the head, hair included, as a fraction of the picture's
  height, from the person mask; None when the mask does not reach the face), err

The numbers are not Vision's. They are used in the cloud only to put the
likely-good frames first and to mark clear failures; the Mac measures again
with Vision and the owner reviews every picture. Nothing here says who
anyone is: it measures a pose and a picture.
"""
import json
import math
import sys

import cv2
import mediapipe as mp
import numpy as np

det = mp.solutions.face_detection.FaceDetection(model_selection=1, min_detection_confidence=0.5)
mesh = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, max_num_faces=1, refine_landmarks=False, min_detection_confidence=0.3)
seg = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0)

# Eye contours and the nose (bridge, tip, wings) of the 468-point mesh; their
# means stand in for Vision's eye and nose regions.
EYE_A = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
EYE_B = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
NOSE = [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 98, 327, 64, 294]


def row(path, **k):
    base = dict(file=path, ok=False, faces=0, x=None, y=None, w=None, h=None, conf=None, roll=None, yaw=None, pitch=None,
                quality=None, leftEye=None, rightEye=None, nose=None, headTop=None, err=None)
    base.update(k)
    print(json.dumps(base), flush=True)


def pose(lm, cw, ch):
    """Yaw, pitch (positive DOWN) and roll in degrees from the mesh's own 3D points.

    The mesh gives each point a depth z (smaller is nearer, on the x scale):
    the eyes' outer corners give the turn and the roll, forehead to chin the tilt.
    """
    P = lambda i: np.array([lm[i].x * cw, lm[i].y * ch, lm[i].z * cw])
    a, b = P(33), P(263)        # outer eye corners
    top, chin = P(10), P(152)   # forehead, chin
    e = b - a
    yaw = math.degrees(math.atan2(e[2], e[0]))
    roll = math.degrees(math.atan2(e[1], e[0]))
    v = chin - top
    # Looking down tips the forehead nearer and the chin away: z grows from forehead to chin.
    pitch = math.degrees(math.atan2(v[2], v[1]))
    return yaw, pitch - PITCH_LEVEL, roll


def head_top(rgb, bx, by, bw, bh):
    """The top of the head over the face box, hair included (as headspan.swift
    and portrait.swift read Vision's mask): over the middle 40% of the face's
    width, walk up from the box's top while at least half the row is person;
    three rows short of that end the head. A fraction of the picture's height."""
    H, W = rgb.shape[:2]
    m = seg.process(rgb).segmentation_mask >= 0.5
    c0, c1 = int((bx + bw * 0.3) * W), max(int((bx + bw * 0.3) * W) + 1, int((bx + bw * 0.7) * W))
    row = int(by * H)
    if row >= H or m[row, c0:c1].mean() < 0.5:
        return None
    top, miss = row, 0
    while row > 0 and miss < 3:
        row -= 1
        if m[row, c0:c1].mean() >= 0.5:
            top, miss = row, 0
        else:
            miss += 1
    return top / H


# The mesh's forehead-to-chin line leans back a little on a level face; this
# brings a level face to about 0 (set on twelve thumbnails, 2 Dec 2026).
PITCH_LEVEL = 0.0


for path in sys.argv[1:]:
    bgr = cv2.imread(path)
    if bgr is None:
        row(path, err='unreadable')
        continue
    H, W = bgr.shape[:2]
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    found = det.process(rgb).detections or []
    if not found:
        row(path, err='no face')
        continue
    best = max(found, key=lambda d: d.location_data.relative_bounding_box.width * d.location_data.relative_bounding_box.height)
    b = best.location_data.relative_bounding_box
    bx, by, bw, bh = max(0.0, b.xmin), max(0.0, b.ymin), min(b.width, 1 - max(0.0, b.xmin)), min(b.height, 1 - max(0.0, b.ymin))
    # The mesh on the largest face only: a square twice its size, at 384 px.
    cx, cy, side = (bx + bw / 2) * W, (by + bh / 2) * H, 2.2 * max(bw * W, bh * H)
    x0, y0 = int(max(0, cx - side / 2)), int(max(0, cy - side / 2))
    x1, y1 = int(min(W, cx + side / 2)), int(min(H, cy + side / 2))
    crop = rgb[y0:y1, x0:x1]
    k = 384 / max(1, max(crop.shape[:2]))
    res = mesh.process(cv2.resize(crop, (max(1, int(crop.shape[1] * k)), max(1, int(crop.shape[0] * k)))))
    common = dict(ok=True, faces=len(found), x=bx, y=by, w=bw, h=bh, conf=float(best.score[0]), headTop=head_top(rgb, bx, by, bw, bh))
    if not res.multi_face_landmarks:
        # A face box but no landmarks: no eyes, so pass 3 calls it not frontal.
        row(path, **common)
        continue
    lm = res.multi_face_landmarks[0].landmark
    pts = [((p.x * crop.shape[1]) + x0, (p.y * crop.shape[0]) + y0) for p in lm]
    centre = lambda idx: {'x': float(np.mean([pts[i][0] for i in idx]) / W), 'y': float(np.mean([pts[i][1] for i in idx]) / H)}
    yaw, pitch, roll = pose(lm, crop.shape[1], crop.shape[0])
    a, c = centre(EYE_A), centre(EYE_B)
    # Vision's leftEye is the one on the picture's right; only their midpoint and distance matter downstream.
    left, right = (a, c) if a['x'] > c['x'] else (c, a)
    row(path, **common, yaw=yaw, pitch=pitch, roll=roll, leftEye=left, rightEye=right, nose=centre(NOSE))
