
import json
import argparse

parser = argparse.ArgumentParser()

parser.add_argument("--input", required=True)
parser.add_argument("--output", required=True)

args = parser.parse_args()


INPUT_PATH = args.input
OUTPUT_PATH = args.output

MAX_HOLD_SECONDS = 1.0

# Higher values follow the face faster.
# Lower values produce smoother movement.
SMOOTHING_FACTOR = 0.25


last_detection_time = None

crop_timeline = []

with open(INPUT_PATH) as file:
    data = json.load(file)

VIDEO_WIDTH = data["videoWidth"]
VIDEO_HEIGHT = data["videoHeight"]

# Calculate a 9:16 crop using the full source height.
CROP_WIDTH = min(
    VIDEO_WIDTH,
    int(VIDEO_HEIGHT * 9 / 16),
)

# FFmpeg works best with even crop dimensions.
CROP_WIDTH -= CROP_WIDTH % 2

CROP_HEIGHT = VIDEO_HEIGHT

current_x = (VIDEO_WIDTH - CROP_WIDTH) / 2

for frame in data["timeline"]:

    timestamp = frame["timestamp"]
    faces = frame["faces"]

    if faces:
        # The camera usually shows one participant.
        # If multiple faces appear, use the largest detected face.
        face = max(
            faces,
            key=lambda item: item["bbox"][2] * item["bbox"][3],
        )

        x, y, width, height = face["bbox"]

        face_center_x = x + width / 2

        target_x = face_center_x - CROP_WIDTH / 2

        target_x = max(
            0,
            min(target_x, VIDEO_WIDTH - CROP_WIDTH),
        )

        # Detect likely camera cuts or abrupt framing changes.
        CUT_JUMP_THRESHOLD = VIDEO_WIDTH * 0.2

        if abs(target_x - current_x) > CUT_JUMP_THRESHOLD:
            # Immediately follow the new camera shot.
            current_x = target_x
        else:
            # Smooth normal movement within the same shot.
            current_x += (
                target_x - current_x
            ) * SMOOTHING_FACTOR

        last_detection_time = timestamp

    else:
        # Hold the previous crop position briefly.
        if (
            last_detection_time is not None
            and timestamp - last_detection_time > MAX_HOLD_SECONDS
        ):
            center_x = (VIDEO_WIDTH - CROP_WIDTH) / 2

            current_x += (
                center_x - current_x
            ) * SMOOTHING_FACTOR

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
