
import json
import matplotlib.pyplot as plt

INPUT_PATH = "vision/output/crop_timeline.json"
OUTPUT_PATH = "vision/output/crop_timeline.png"

with open(INPUT_PATH) as file:
    data = json.load(file)

timeline = data["timeline"]

timestamps = [item["timestamp"] for item in timeline]
positions = [item["x"] for item in timeline]

plt.figure(figsize=(16, 5))

plt.plot(timestamps, positions, linewidth=0.8)

plt.xlabel("Video Time (seconds)")
plt.ylabel("Crop X Position (pixels)")
plt.title("Dynamic Crop Position Throughout Podcast")

plt.ylim(0, data["videoWidth"] - data["cropWidth"])
plt.grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig(OUTPUT_PATH, dpi=150)

print(f"Visualization saved: {OUTPUT_PATH}")
