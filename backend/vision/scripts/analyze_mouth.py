
import cv2
import mediapipe as mp
import json

from mediapipe.tasks import python
from mediapipe.tasks.python import vision

import argparse

parser = argparse.ArgumentParser()

parser.add_argument("--input", required=True)
parser.add_argument("--output", required=True)

args = parser.parse_args()

MODEL_PATH = "vision/models/face_landmarker.task"
VIDEO_PATH = args.input
OUTPUT_PATH = args.output

FRAME_INTERVAL = 0.1
MAX_FACES = 10

options = vision.FaceLandmarkerOptions(
    base_options=python.BaseOptions(
        model_asset_path=MODEL_PATH
    ),
    running_mode=vision.RunningMode.VIDEO,
    num_faces=MAX_FACES,
    output_face_blendshapes=True,
)

cap = cv2.VideoCapture(VIDEO_PATH)

if not cap.isOpened():
    raise RuntimeError(f"Could not open video: {VIDEO_PATH}")

fps = cap.get(cv2.CAP_PROP_FPS)

if fps <= 0:
    raise RuntimeError("Invalid video FPS")

timeline = []
frame_index = 0
next_sample_time = 0.0

video_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
video_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

with vision.FaceLandmarker.create_from_options(options) as landmarker:

    while True:
        success, frame = cap.read()

        if not success:
            break

        timestamp = frame_index / fps
        frame_index += 1

        if timestamp + 1e-9 < next_sample_time:
            continue

        next_sample_time += FRAME_INTERVAL

        height, width = frame.shape[:2]

        rgb_frame = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2RGB,
        )

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=rgb_frame,
        )

        result = landmarker.detect_for_video(
            mp_image,
            int(timestamp * 1000),
        )

        faces = []

        if result.face_landmarks:

            for index, landmarks in enumerate(result.face_landmarks):

                x_values = [point.x for point in landmarks]
                y_values = [point.y for point in landmarks]

                x1 = max(0, int(min(x_values) * width))
                y1 = max(0, int(min(y_values) * height))
                x2 = min(width, int(max(x_values) * width))
                y2 = min(height, int(max(y_values) * height))

                blendshapes = result.face_blendshapes[index]

                jaw_open = next(
                    (
                        category.score
                        for category in blendshapes
                        if category.category_name == "jawOpen"
                    ),
                    0.0,
                )

                faces.append({
                    "bbox": [x1, y1, x2 - x1, y2 - y1],
                    "jawOpen": round(jaw_open, 4),
                })

        timeline.append({
            "timestamp": round(timestamp, 3),
            "faces": faces,
        })

        if faces:
            print(
                f"{timestamp:.2f}s | "
                f"{len(faces)} face(s) detected"
            )

cap.release()

output_data = {
    "video": VIDEO_PATH,
    "videoWidth": video_width,
    "videoHeight": video_height,
    "sampleInterval": FRAME_INTERVAL,
    "timeline": timeline,
}

with open(OUTPUT_PATH, "w") as file:
    json.dump(output_data, file, indent=2)

total_observations = sum(
    len(frame["faces"])
    for frame in timeline
)

print("\nFace analysis completed.")
print(f"Frames sampled: {len(timeline)}")
print(f"Face observations: {total_observations}")
print(f"Output: {OUTPUT_PATH}")
