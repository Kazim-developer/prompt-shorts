
import cv2
import mediapipe as mp

from mediapipe.tasks import python
from mediapipe.tasks.python import vision

import json

MODEL_PATH = "vision/models/face_landmarker.task"
VIDEO_PATH = "test-assets/speech-video.mp4"

BaseOptions = python.BaseOptions
FaceLandmarker = vision.FaceLandmarker
FaceLandmarkerOptions = vision.FaceLandmarkerOptions
RunningMode = vision.RunningMode


options = FaceLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=MODEL_PATH),
    running_mode=RunningMode.VIDEO,
    num_faces=1,
    output_face_blendshapes=True,
)

cap = cv2.VideoCapture(VIDEO_PATH)

if not cap.isOpened():
    raise RuntimeError(f"Could not open video: {VIDEO_PATH}")

fps = cap.get(cv2.CAP_PROP_FPS)
frame_interval = 0.1
frame_index = 0
next_sample_time = 0.0

jaw_open_scores = []

MOUTH_THRESHOLD = 0.08

active_frames = 0
inactive_frames = 0

previous_jaw_open = None
jaw_changes = []

jaw_timeline = []

with FaceLandmarker.create_from_options(options) as landmarker:
    while True:
        success, frame = cap.read()

        if not success:
            break

        timestamp = frame_index / fps

        if timestamp + 1e-9 < next_sample_time:
            frame_index += 1
            continue

        next_sample_time += frame_interval

        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=rgb_frame,
        )

        result = landmarker.detect_for_video(
            mp_image,
            int(timestamp * 1000),
        )

        if result.face_blendshapes:
            blendshapes = result.face_blendshapes[0]

            jaw_open = next(
                (
                    category.score
                    for category in blendshapes
                    if category.category_name == "jawOpen"
                ),
                0.0,
            )

            jaw_timeline.append((timestamp, jaw_open))

            if previous_jaw_open is not None:
                change = abs(jaw_open - previous_jaw_open)
                jaw_changes.append(change)

            previous_jaw_open = jaw_open

            jaw_open_scores.append(jaw_open)

            if jaw_open >= MOUTH_THRESHOLD:
                active_frames += 1
            else:
                inactive_frames += 1

        else:
            print(f"Time: {timestamp:.2f}s | No face detected")

        frame_index += 1

if jaw_open_scores:
    print(f"Frames analyzed: {len(jaw_open_scores)}")
    print(f"Average jaw opening: {sum(jaw_open_scores) / len(jaw_open_scores):.3f}")
    print(f"Maximum jaw opening: {max(jaw_open_scores):.3f}")
    print(f"Minimum jaw opening: {min(jaw_open_scores):.3f}")

total_frames = active_frames + inactive_frames

print(f"Active mouth frames: {active_frames}")
print(f"Inactive mouth frames: {inactive_frames}")

if total_frames > 0:
    print(
        f"Active mouth percentage: "
        f"{active_frames / total_frames * 100:.2f}%"
    )
else:
    print("Active mouth percentage: N/A (no faces detected)")


if jaw_changes:
    print(f"Average jaw movement: {sum(jaw_changes) / len(jaw_changes):.4f}")
    print(f"Maximum jaw movement: {max(jaw_changes):.4f}")


raw_segments = []

for timestamp, score in jaw_timeline:
    if score >= MOUTH_THRESHOLD:
        raw_segments.append({
            "start": timestamp,
            "end": timestamp + frame_interval,
        })

# Merge nearby active samples.
merged_segments = []

for segment in raw_segments:
    if (
        merged_segments
        and segment["start"] - merged_segments[-1]["end"] <= 0.2
    ):
        merged_segments[-1]["end"] = segment["end"]
    else:
        merged_segments.append(segment.copy())

# Remove very short segments.
MIN_DURATION = 0.2

segments = [
    segment
    for segment in merged_segments
    if segment["end"] - segment["start"] >= MIN_DURATION
]

print("\nFiltered Mouth Activity Segments:")

for segment in segments:
    duration = segment["end"] - segment["start"]

    print(
        f'{segment["start"]:.2f}s - '
        f'{segment["end"]:.2f}s | '
        f'Duration: {duration:.2f}s'
    )

# Export mouth activity timeline.
output_data = {
    "video": VIDEO_PATH,
    "sampleInterval": frame_interval,
    "mouthThreshold": MOUTH_THRESHOLD,
    "timeline": [
        {
            "timestamp": timestamp,
            "jawOpen": score,
        }
        for timestamp, score in jaw_timeline
    ],
    "segments": segments,
}

with open("vision/output/mouth_timeline.json", "w") as file:
    json.dump(output_data, file, indent=2)

print("\nMouth activity timeline exported successfully.")

cap.release()
