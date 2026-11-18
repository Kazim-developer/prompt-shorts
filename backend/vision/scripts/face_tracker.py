
from dataclasses import dataclass


@dataclass
class FaceTrack:
    track_id: int
    bounding_box: tuple[int, int, int, int]
    missed_frames: int = 0


class FaceTracker:
    def __init__(self, iou_threshold: float = 0.3, max_missed_frames: int = 5,):
        self.iou_threshold = iou_threshold
        self.max_missed_frames = max_missed_frames
        self.tracks: list[FaceTrack] = []
        self.next_track_id = 1

    @staticmethod
    def calculate_iou(box_a, box_b) -> float:
        ax, ay, aw, ah = box_a
        bx, by, bw, bh = box_b

        x1 = max(ax, bx)
        y1 = max(ay, by)
        x2 = min(ax + aw, bx + bw)
        y2 = min(ay + ah, by + bh)

        intersection = max(0, x2 - x1) * max(0, y2 - y1)

        area_a = aw * ah
        area_b = bw * bh

        union = area_a + area_b - intersection

        if union <= 0:
            return 0.0

        return intersection / union

    def update(self, detections):
        updated_tracks = []
        unmatched_detections = list(detections)

        for track in self.tracks:
            best_detection = None
            best_iou = 0.0

            for detection in unmatched_detections:
                iou = self.calculate_iou(
                    track.bounding_box,
                    detection,
                )

                if iou > best_iou:
                    best_iou = iou
                    best_detection = detection

            if best_detection is not None and best_iou >= self.iou_threshold:
                updated_tracks.append(
                    FaceTrack(
                        track_id=track.track_id,
                        bounding_box=best_detection,
                        missed_frames=0,
                    )
                )
                unmatched_detections.remove(best_detection)

            else:
                track.missed_frames += 1

                if track.missed_frames <= self.max_missed_frames:
                    updated_tracks.append(track)

        for detection in unmatched_detections:
            updated_tracks.append(
                FaceTrack(
                    track_id=self.next_track_id,
                    bounding_box=detection,
                )
            )
            self.next_track_id += 1

        self.tracks = updated_tracks

        return self.tracks
