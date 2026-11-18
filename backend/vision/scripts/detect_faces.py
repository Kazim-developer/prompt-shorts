
import sys
from pathlib import Path

import cv2
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

from face_tracker import FaceTracker

MODEL_PATH = (
    Path(__file__).parent.parent
    / "models"
    / "blaze_face_short_range.tflite"
)

def detect_faces(video_path: str) -> None:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Face detection model not found: {MODEL_PATH}")

    video = cv2.VideoCapture(video_path)

    if not video.isOpened():
        raise RuntimeError(f"Could not open video: {video_path}")

    fps = video.get(cv2.CAP_PROP_FPS)
    total_frames = int(video.get(cv2.CAP_PROP_FRAME_COUNT))

    if fps <= 0:
        video.release()
        raise RuntimeError("Could not determine video frame rate.")

    duration = total_frames / fps

    print(f"Video duration: {duration:.2f} seconds")
    print(f"Frame rate: {fps:.2f} FPS")
    print(f"Total frames: {total_frames}")

    base_options = python.BaseOptions(
        model_asset_path=str(MODEL_PATH)
    )

    options = vision.FaceDetectorOptions(
        base_options=base_options,
        running_mode=vision.RunningMode.VIDEO,
        min_detection_confidence=0.5,
    )

    detector = vision.FaceDetector.create_from_options(options)

    tracker = FaceTracker(iou_threshold=0.3)

    try:
        sample_interval = 0.2
        sample_time = 0.0

        while sample_time < duration:
            frame_number = int(sample_time * fps)

            video.set(cv2.CAP_PROP_POS_FRAMES, frame_number)

            success, frame = video.read()

            if not success:
                break

            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

            mp_image = mp.Image(
                image_format=mp.ImageFormat.SRGB,
                data=rgb_frame,
            )

            timestamp_ms = int(sample_time * 1000)

            result = detector.detect_for_video(
                mp_image,
                timestamp_ms,
            )

            faces = result.detections or []

            detections = [
                (
                    face.bounding_box.origin_x,
                    face.bounding_box.origin_y,
                    face.bounding_box.width,
                    face.bounding_box.height,
                )
                for face in faces
            ]

            tracks = tracker.update(detections)

            print(f"\nTime: {sample_time:.2f}s")
            print(f"Faces detected: {len(faces)}")

            for index, face in enumerate(faces, start=1):
                bounding_box = face.bounding_box
                confidence = face.categories[0].score

                x = bounding_box.origin_x
                y = bounding_box.origin_y
                width = bounding_box.width
                height = bounding_box.height

                cv2.rectangle(
                    frame,
                    (x, y),
                    (x + width, y + height),
                    (0, 255, 0),
                    2,
                )

                output_dir = Path("vision/output")
                output_dir.mkdir(parents=True, exist_ok=True)

                cv2.imwrite(
                    str(output_dir / "face-detection.jpg"),
                    frame,
                )

                print(f"Face {index}:")
                print(
                    f"  Bounding box: "
                    f"x={bounding_box.origin_x}, "
                    f"y={bounding_box.origin_y}, "
                    f"width={bounding_box.width}, "
                    f"height={bounding_box.height}"
                )
                print(f"  Confidence: {confidence:.3f}")

                for track in tracks:
                    print(f"Track ID: {track.track_id}")
                    print(f"Bounding box: {track.bounding_box}")

            sample_time += sample_interval

    finally:
        detector.close()
        video.release()


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python vision/scripts/detect_faces.py <video_path>")
        sys.exit(1)

    detect_faces(sys.argv[1])
