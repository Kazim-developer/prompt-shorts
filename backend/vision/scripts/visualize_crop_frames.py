
import cv2
import json
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

VIDEO_PATH = "test-assets/podcast.mp4"
TIMELINE_PATH = "vision/output/crop_timeline.json"
OUTPUT_PATH = "vision/output/crop_frames.png"

with open(TIMELINE_PATH) as file:
    data = json.load(file)

timeline = data["timeline"]

# Representative timestamps across the video.
timestamps = [
    10, 30, 60, 110,
    160, 220, 280, 350,
    410, 470, 530, 620,
    680, 720,
]

cap = cv2.VideoCapture(VIDEO_PATH)

fig, axes = plt.subplots(4, 4, figsize=(16, 12))
axes = axes.flatten()

for index, timestamp in enumerate(timestamps):

    frame_index = min(
        range(len(timeline)),
        key=lambda i: abs(timeline[i]["timestamp"] - timestamp),
    )

    position = timeline[frame_index]
    actual_time = position["timestamp"]
    crop_x = position["x"]

    cap.set(cv2.CAP_PROP_POS_MSEC, actual_time * 1000)

    success, frame = cap.read()

    if not success:
        continue

    frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

    ax = axes[index]
    ax.imshow(frame)

    crop = Rectangle(
        (crop_x, 0),
        data["cropWidth"],
        data["cropHeight"],
        linewidth=2,
        edgecolor="red",
        facecolor="none",
    )

    ax.add_patch(crop)

    ax.set_title(
        f"{actual_time:.1f}s | Crop X: {crop_x:.1f}"
    )

    ax.axis("off")

for ax in axes[len(timestamps):]:
    ax.axis("off")

plt.tight_layout()
plt.savefig(OUTPUT_PATH, dpi=150)

cap.release()

print(f"Diagnostic saved: {OUTPUT_PATH}")
