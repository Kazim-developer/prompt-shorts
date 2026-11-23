
import json
import argparse
from collections import deque

parser = argparse.ArgumentParser()
parser.add_argument("--input", required=True)
parser.add_argument("--output", required=True)

args = parser.parse_args()

INPUT_PATH = args.input
OUTPUT_PATH = args.output

MAX_HOLD_SECONDS = 3.0
SMOOTHING_FACTOR = 0.15

# Speaker selection settings.
SPEAKER_HISTORY_SIZE = 10
MOUTH_ACTIVITY_THRESHOLD = 0.04
SPEAKER_SWITCH_MARGIN = 0.025

crop_timeline = []

with open(INPUT_PATH) as file:
    data = json.load(file)

VIDEO_WIDTH = data["videoWidth"]
VIDEO_HEIGHT = data["videoHeight"]

CROP_WIDTH = min(
    VIDEO_WIDTH,
    int(VIDEO_HEIGHT * 9 / 16),
)

CROP_WIDTH -= CROP_WIDTH % 2
CROP_HEIGHT = VIDEO_HEIGHT

current_x = (VIDEO_WIDTH - CROP_WIDTH) / 2
last_detection_time = None

# Track face positions and their recent mouth activity.
face_histories = []
selected_face = None


def face_center(face):
    x, y, width, height = face["bbox"]
    return x + width / 2


def face_area(face):
    _, _, width, height = face["bbox"]
    return width * height


def find_matching_history(face):
    center = face_center(face)

    best_history = None
    best_distance = float("inf")

    for history in face_histories:
        distance = abs(center - history["last_center"])

        if distance < best_distance and distance < VIDEO_WIDTH * 0.15:
            best_distance = distance
            best_history = history

    return best_history


for frame in data["timeline"]:
    timestamp = frame["timestamp"]
    faces = frame["faces"]

    # Match detections to previously observed faces.
    matched_histories = []

    for face in faces:
        history = find_matching_history(face)

        if history is None:
            history = {
                "last_center": face_center(face),
                "mouth_activity": deque(
                    maxlen=SPEAKER_HISTORY_SIZE
                ),
                "last_seen": timestamp,
            }
            face_histories.append(history)

        history["last_center"] = face_center(face)
        history["last_seen"] = timestamp
        history["mouth_activity"].append(face["jawOpen"])

        matched_histories.append((face, history))

    # Remove histories for faces that disappeared.
    face_histories = [
        history
        for history in face_histories
        if timestamp - history["last_seen"] <= MAX_HOLD_SECONDS
    ]

    if selected_face not in face_histories:
        selected_face = None

    if faces:
        candidates = []

        for face, history in matched_histories:
            activity = sum(history["mouth_activity"]) / len(
                history["mouth_activity"]
            )

            candidates.append({
                "face": face,
                "history": history,
                "activity": activity,
            })

        most_active = max(
            candidates,
            key=lambda item: item["activity"],
        )

        current_candidate = next(
            (
                item for item in candidates
                if item["history"] is selected_face
            ),
            None,
        )

        chosen = None

        if selected_face is None:
            # Initial selection.
            if most_active["activity"] >= MOUTH_ACTIVITY_THRESHOLD:
                chosen = most_active
            else:
                chosen = max(
                    candidates,
                    key=lambda item: face_area(item["face"]),
                )

        elif current_candidate is not None:
            # Keep the currently selected speaker.
            chosen = current_candidate

        else:
            # Immediately select another detected face.
            if most_active["activity"] >= MOUTH_ACTIVITY_THRESHOLD:
                chosen = most_active
            else:
                chosen = max(
                    candidates,
                    key=lambda item: face_area(item["face"]),
                )

        # If the selected speaker is temporarily missing,
        # preserve the existing crop position and speaker identity.
        if chosen is not None:
            if chosen["history"] is not selected_face:
                selected_face = chosen["history"]

                x, y, width, height = chosen["face"]["bbox"]
                current_x = x + width / 2 - CROP_WIDTH / 2

                current_x = max(
                    0,
                    min(current_x, VIDEO_WIDTH - CROP_WIDTH),
                )

            last_detection_time = timestamp

    else:
        if (
            last_detection_time is not None
            and timestamp - last_detection_time > MAX_HOLD_SECONDS
        ):
            center_x = (VIDEO_WIDTH - CROP_WIDTH) / 2

            selected_face = None

    current_x = max(
        0,
        min(current_x, VIDEO_WIDTH - CROP_WIDTH),
    )

    crop_timeline.append({
        "timestamp": timestamp,
        "x": round(current_x, 2),
    })


output_data = {
    "videoWidth": VIDEO_WIDTH,
    "videoHeight": VIDEO_HEIGHT,
    "cropWidth": CROP_WIDTH,
    "cropHeight": CROP_HEIGHT,
    "sampleInterval": data["sampleInterval"],
    "smoothingFactor": SMOOTHING_FACTOR,
    "timeline": crop_timeline,
}

with open(OUTPUT_PATH, "w") as file:
    json.dump(output_data, file, indent=2)

print("Crop timeline generated successfully.")
print(f"Total positions: {len(crop_timeline)}")
print(f"Minimum crop X: {min(p['x'] for p in crop_timeline)}")
print(f"Maximum crop X: {max(p['x'] for p in crop_timeline)}")
print(f"Output: {OUTPUT_PATH}")
