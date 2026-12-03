#!/usr/bin/env python3
"""face_embed.py — a description of every face in each picture, for the face
pilot (3 Dec 2026): is the face in a photo filed under a player the same face
as in his photos that are his by name?

OpenCV's YuNet (finds faces) and SFace (describes them), both Apache 2.0, from
huggingface.co/opencv. Their files sit in FACE_MODELS (a folder outside git):
face_detection_yunet_2023mar.onnx and face_recognition_sface_2021dec.onnx.
The descriptions are compared by cosine similarity (higher is likelier the same
person; OpenCV's own bar for "same" is 0.363, and the pilot asks for more).
Pictures are read from disk only; nothing is fetched.

    FACE_MODELS=<folder> python face_embed.py <image> [<image> …]
prints one JSON line per image: {"file", "w", "h", "faces": [{"box": [x, y, w, h], "score", "d": [128 numbers]}]}
"""
import json
import os
import sys

import cv2
import numpy as np

MODELS = os.environ.get('FACE_MODELS', '/tmp/claude-0/models')
recognise = cv2.FaceRecognizerSF.create(os.path.join(MODELS, 'face_recognition_sface_2021dec.onnx'), '')
detector = cv2.FaceDetectorYN.create(os.path.join(MODELS, 'face_detection_yunet_2023mar.onnx'), '', (320, 320), 0.8, 0.3, 50)

for path in sys.argv[1:]:
    out = {'file': path, 'faces': []}
    try:
        img = cv2.imread(path)
        h, w = img.shape[:2]
        out['w'], out['h'] = w, h
        detector.setInputSize((w, h))
        _, found = detector.detect(img)
        for f in (found if found is not None else []):
            d = recognise.feature(recognise.alignCrop(img, f)).flatten()
            d = d / (np.linalg.norm(d) or 1)
            out['faces'].append({'box': [round(float(x)) for x in f[:4]], 'score': round(float(f[14]), 3), 'd': [round(float(x), 5) for x in d]})
    except Exception as e:  # an unreadable picture is reported, not fatal
        out['error'] = str(e)
    print(json.dumps(out), flush=True)
