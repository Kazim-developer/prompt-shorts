import { getData } from "@/lib/api/getData";
import { postData } from "@/lib/api/postData";

export type CheckAllowanceRequest = {
  durationSeconds: number;
  fileSizeBytes: number;
};

export type CheckAllowanceResponse = {
  allowed: boolean;
  requestedSeconds: number;
  remainingSeconds: number;
  fileSizeBytes: number;
  maxUploadBytes: number;
  plan: "FREE" | "STARTER" | "PRO";
  checks: {
    durationAllowed: boolean;
    fileSizeAllowed: boolean;
  };
  message: string;
};

export type CreateUploadUrlRequest = {
  fileName: string;
  contentType: string;
  durationSeconds: number;
  fileSizeBytes: number;
};

export type CreateUploadUrlResponse = {
  uploadUrl: string;
  key: string;
  expiresIn: number;
};

export type CreateVideoJobRequest = {
  sourceKey: string;
  originalFileName: string;
  prompt: string;
  durationSeconds: number;
};

export type CreateVideoJobResponse = {
  message: string;
  videoId: string;
  status: string;
  jobId: string;
};

export type VideoStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export type VideoClip = {
  id: string;
  clipIndex: number;
  title: string;
  reason: string;
  startTime: number;
  endTime: number;
  duration: number;
  status: "UPLOADING" | "READY";
  url: string | null;
  previewUrl: string | null;
};

export type VideoProcessingResult = {
  id: string;
  status: VideoStatus;
  clips: VideoClip[];
  processingStartedAt: string | null;
  processingEndedAt: string | null;
  processing: {
    queueState: string;
    attemptsMade: number;
    maxAttempts: number;
  } | null;
  sourceKey: string;
  originalFileName: string | null;
  sourceVideoUrl: string;
  prompt: string;
  durationSeconds: number | null;
};

export const checkVideoAllowance = (data: CheckAllowanceRequest) =>
  postData<CheckAllowanceRequest, CheckAllowanceResponse>(
    "video-processing/check-allowance",
    data,
  );

export const createVideoUploadUrl = (data: CreateUploadUrlRequest) =>
  postData<CreateUploadUrlRequest, CreateUploadUrlResponse>(
    "video-processing/upload-url",
    data,
  );

export const createVideoJob = (data: CreateVideoJobRequest) =>
  postData<CreateVideoJobRequest, CreateVideoJobResponse>(
    "video-processing",
    data,
  );

export const getVideoById = (videoId: string) =>
  getData<VideoProcessingResult>(`video-processing/${videoId}`);

export const getCurrentVideo = () =>
  getData<VideoProcessingResult | null>("video-processing/current");
