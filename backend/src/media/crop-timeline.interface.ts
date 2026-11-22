export interface CropPosition {
  timestamp: number;
  x: number;
}

export interface CropTimeline {
  videoWidth: number;
  videoHeight: number;
  cropWidth: number;
  cropHeight: number;
  timeline: CropPosition[];
}
