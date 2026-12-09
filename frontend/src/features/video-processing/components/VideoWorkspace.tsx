"use client";

import { startTransition, useRef, useState, useEffect } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Download,
  FileVideo,
  Film,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Upload,
  X,
  Play,
  Pause,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

import {
  checkVideoAllowance,
  createVideoJob,
  createVideoUploadUrl,
  getCurrentVideo,
  getVideoById,
  type VideoClip,
  type VideoProcessingResult,
} from "@/features/video-processing/api/video-processing.api";

type PromptFormValues = {
  prompt: string;
};

type UploadVariables = {
  file: File;
  durationSeconds: number;
};

const MIME_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mkv: "video/x-matroska",
  m4v: "video/x-m4v",
  avi: "video/x-msvideo",
};

const SUPPORTED_EXTENSIONS = Object.keys(MIME_TYPES);

function getContentType(file: File): string {
  if (file.type.startsWith("video/")) {
    return file.type;
  }

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return MIME_TYPES[extension] ?? "";
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(seconds: number): string {
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
  }

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object" && error !== null && "message" in error) {
    const message = error.message;

    if (typeof message === "string") {
      return message;
    }

    if (Array.isArray(message)) {
      return message.join(", ");
    }
  }

  return "Something went wrong. Please try again.";
}

function isRetryPending(video: VideoProcessingResult | undefined): boolean {
  if (video?.status !== "FAILED") {
    return false;
  }

  const queueState = video.processing?.queueState;

  return (
    queueState !== undefined &&
    [
      "waiting",
      "delayed",
      "active",
      "waiting-children",
      "paused",
      "prioritized",
    ].includes(queueState)
  );
}

function downloadClip(clip: VideoClip) {
  if (!clip.url || clip.status !== "READY") {
    return;
  }

  const anchor = document.createElement("a");
  anchor.href = clip.url;
  anchor.download = `clip-${String(clip.clipIndex).padStart(3, "0")}.mp4`;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function downloadAllClips(clips: VideoClip[]) {
  clips
    .filter((clip) => clip.status === "READY" && clip.url)
    .forEach(downloadClip);
}

export default function VideoWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const metadataRequestRef = useRef(0);
  const metadataUrlRef = useRef<string | null>(null);

  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);

  const handleClipPlay = async (clipId: string, video: HTMLVideoElement) => {
    videoRefs.current.forEach((otherVideo, otherClipId) => {
      if (otherClipId !== clipId) {
        otherVideo.pause();
      }
    });

    setPlayingClipId(clipId);

    try {
      await video.play();
    } catch {
      setPlayingClipId(null);
    }
  };

  const [file, setFile] = useState<File | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [sourceKey, setSourceKey] = useState<string | null>(null);

  const [originalFileName, setOriginalFileName] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<PromptFormValues>({
    defaultValues: {
      prompt: "",
    },
  });

  const prompt =
    useWatch({
      control,
      name: "prompt",
    }) ?? "";

  const uploadMutation = useMutation({
    mutationFn: async ({ file, durationSeconds }: UploadVariables) => {
      const contentType = getContentType(file);

      if (!contentType) {
        throw new Error("Please select a supported video format.");
      }

      const allowance = await checkVideoAllowance({
        durationSeconds,
        fileSizeBytes: file.size,
      });

      if (!allowance.allowed) {
        throw new Error(allowance.message);
      }

      const upload = await createVideoUploadUrl({
        fileName: file.name,
        contentType,
        durationSeconds,
        fileSizeBytes: file.size,
      });

      const uploadResponse = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
        },
        body: file,
      });

      if (!uploadResponse.ok) {
        throw new Error("Your video could not be uploaded. Please try again.");
      }

      return upload.key;
    },
    onSuccess: (key) => {
      setSourceKey(key);
      toast.success("Video uploaded successfully.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const extractionMutation = useMutation({
    mutationFn: ({
      sourceKey,
      originalFileName,
      prompt,
    }: {
      sourceKey: string;
      originalFileName: string;
      prompt: string;
    }) => createVideoJob({ sourceKey, originalFileName, prompt }),
    onSuccess: (result) => {
      setActiveVideoId(result.videoId);
      toast.success("Clip extraction has started.");
      queryClient.invalidateQueries({
        queryKey: ["video-processing"],
      });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const videoQuery = useQuery({
    queryKey: ["video-processing", activeVideoId],
    queryFn: () => getVideoById(activeVideoId!),
    enabled: Boolean(activeVideoId),
    refetchInterval: (query) => {
      const video = query.state.data;

      if (!video) {
        return 3000;
      }

      if (video.status === "PENDING" || video.status === "PROCESSING") {
        return 3000;
      }

      if (isRetryPending(video)) {
        return 3000;
      }

      return false;
    },
  });

  const video = videoQuery.data;
  const clips = video?.clips ?? [];

  const readyClips = clips.filter(
    (clip) =>
      clip.status === "READY" && Boolean(clip.url) && Boolean(clip.previewUrl),
  );

  const uploadingClips = clips.filter((clip) => clip.status === "UPLOADING");

  const retryPending = isRetryPending(video);

  const isExtracting =
    video?.status === "PENDING" ||
    video?.status === "PROCESSING" ||
    retryPending;

  const isCompleted = video?.status === "COMPLETED";
  const isFailed = video?.status === "FAILED" && !retryPending;

  const isBusy =
    uploadMutation.isPending || extractionMutation.isPending || isExtracting;

  const handleFileChange = (selectedFile?: File) => {
    if (!selectedFile) {
      return;
    }

    const extension = selectedFile.name.split(".").pop()?.toLowerCase() ?? "";

    if (!SUPPORTED_EXTENSIONS.includes(extension)) {
      setFileError(
        "Unsupported format. Please select MP4, MOV, WebM, MKV, M4V or AVI.",
      );
      return;
    }

    const contentType = getContentType(selectedFile);

    if (!contentType) {
      setFileError("This video format is not supported.");
      return;
    }

    metadataRequestRef.current += 1;
    const requestId = metadataRequestRef.current;

    if (metadataUrlRef.current) {
      URL.revokeObjectURL(metadataUrlRef.current);
      metadataUrlRef.current = null;
    }

    setFile(selectedFile);
    setDurationSeconds(null);
    setFileError(null);

    setSourceKey(null);
    setActiveVideoId(null);

    const videoElement = document.createElement("video");
    const objectUrl = URL.createObjectURL(selectedFile);

    metadataUrlRef.current = objectUrl;
    videoElement.preload = "metadata";

    videoElement.onloadedmetadata = () => {
      if (requestId === metadataRequestRef.current) {
        if (
          Number.isFinite(videoElement.duration) &&
          videoElement.duration > 0
        ) {
          setDurationSeconds(videoElement.duration);

          uploadMutation.mutate({
            file: selectedFile,
            durationSeconds: videoElement.duration,
          });
        } else {
          setFileError("Unable to determine this video's duration.");
        }
      }

      URL.revokeObjectURL(objectUrl);

      if (metadataUrlRef.current === objectUrl) {
        metadataUrlRef.current = null;
      }
    };

    videoElement.onerror = () => {
      if (requestId === metadataRequestRef.current) {
        setFileError("Unable to read this video. Please select another file.");
      }

      URL.revokeObjectURL(objectUrl);

      if (metadataUrlRef.current === objectUrl) {
        metadataUrlRef.current = null;
      }
    };

    videoElement.src = objectUrl;
  };

  const removeFile = () => {
    metadataRequestRef.current += 1;

    if (metadataUrlRef.current) {
      URL.revokeObjectURL(metadataUrlRef.current);
      metadataUrlRef.current = null;
    }

    setFile(null);
    setDurationSeconds(null);
    setFileError(null);

    setSourceKey(null);
    setActiveVideoId(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onSubmit = handleSubmit(({ prompt }) => {
    if (!sourceKey) {
      toast.error("Please wait until your video has finished uploading.");
      return;
    }

    extractionMutation.mutate({
      sourceKey,
      originalFileName:
        file?.name ?? originalFileName ?? "Previously uploaded recording",
      prompt: prompt.trim(),
    });
  });

  const currentVideoQuery = useQuery({
    queryKey: ["video-processing", "current"],
    queryFn: getCurrentVideo,
  });

  useEffect(() => {
    const currentVideo = currentVideoQuery.data;

    if (!currentVideo) {
      return;
    }

    startTransition(() => {
      setActiveVideoId(currentVideo.id);
      setSourceKey(currentVideo.sourceKey);
      setOriginalFileName(currentVideo.originalFileName);
      setValue("prompt", currentVideo.prompt);
    });
  }, [currentVideoQuery.data, setValue]);

  return (
    <main className="app-background min-h-full px-4 py-10 sm:px-6 lg:py-14">
      <div className="center-section">
        {/* Page heading */}
        <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#6a4dff]/15 bg-[#6a4dff]/5 px-3 py-1.5 text-xs font-semibold text-[#6a4dff]">
              <Sparkles size={14} />
              AI-powered podcast clipping
            </div>

            <h1 className="text-3xl font-semibold tracking-tight heading-color sm:text-4xl">
              Create your clips
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 secondary-text-color sm:text-base">
              Turn long conversations into engaging short-form content. Upload
              your recording and let AI find the moments worth sharing.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm secondary-text-color">
            <span className="flex size-8 items-center justify-center rounded-full bg-[#6a4dff]/10 text-[#6a4dff]">
              <Film size={16} />
            </span>
            <span>One recording. Multiple clips.</span>
          </div>
        </div>

        <form onSubmit={onSubmit}>
          {/* Upload and prompt panels */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Video upload */}
            <section className="rounded-2xl border border-color surface-background p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff]">
                      <FileVideo size={18} />
                    </span>
                    <h2 className="text-lg font-semibold heading-color">
                      Your recording
                    </h2>
                  </div>

                  <p className="mt-2 text-sm secondary-text-color">
                    Upload the podcast or conversation you want to clip.
                  </p>
                </div>

                <span className="rounded-full bg-[#6a4dff]/10 px-2.5 py-1 text-xs font-semibold text-[#6a4dff]">
                  Step 1
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".mp4,.mov,.webm,.mkv,.m4v,.avi,video/mp4,video/quicktime,video/webm,video/x-matroska,video/x-m4v,video/x-msvideo"
                className="hidden"
                onChange={(event) => handleFileChange(event.target.files?.[0])}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`group flex min-h-56 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-8 text-center transition ${
                  file || sourceKey
                    ? "border-[#6a4dff]/40 bg-[#6a4dff]/[0.04]"
                    : "border-color hover:border-[#6a4dff]/60 hover:bg-[#6a4dff]/[0.025]"
                }`}
              >
                <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#6a4dff]/10 text-[#6a4dff] transition group-hover:scale-105">
                  {file || sourceKey ? (
                    <FileVideo size={26} />
                  ) : (
                    <Upload size={26} />
                  )}
                </span>

                {file || sourceKey ? (
                  <>
                    <span className="max-w-full truncate text-sm font-semibold heading-color">
                      {file?.name ??
                        originalFileName ??
                        "Previously uploaded recording"}
                    </span>

                    <span className="mt-2 text-xs secondary-text-color">
                      {file
                        ? `${formatFileSize(file.size)}${durationSeconds !== null ? ` · ${formatDuration(durationSeconds)}` : ""}`
                        : "Stored recording · available until expiry"}
                    </span>

                    <span className="mt-4 text-xs font-semibold text-[#6a4dff]">
                      Click to replace video
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-sm font-semibold heading-color">
                      Choose a video to upload
                    </span>

                    <span className="mt-2 text-xs secondary-text-color">
                      or click here to browse your device
                    </span>

                    <span className="mt-5 rounded-lg bg-[#6a4dff] px-4 py-2 text-xs font-semibold text-white transition group-hover:bg-[#5638e8]">
                      Browse videos
                    </span>
                  </>
                )}
              </button>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs secondary-text-color">
                <span>MP4, MOV, WebM, MKV, M4V, AVI</span>
                {file && (
                  <button
                    type="button"
                    onClick={removeFile}
                    className="inline-flex items-center gap-1 font-medium text-red-500 hover:text-red-600"
                  >
                    <X size={13} />
                    Remove video
                  </button>
                )}
              </div>

              {fileError && (
                <p className="mt-3 flex items-center gap-2 text-xs text-red-500">
                  <AlertCircle size={14} />
                  {fileError}
                </p>
              )}

              {file && durationSeconds === null && !fileError && (
                <p className="mt-3 flex items-center gap-2 text-xs secondary-text-color">
                  <LoaderCircle size={13} className="animate-spin" />
                  Reading video information...
                </p>
              )}
            </section>

            {/* Prompt */}
            <section className="rounded-2xl border border-color surface-background p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff]">
                      <Sparkles size={18} />
                    </span>
                    <h2 className="text-lg font-semibold heading-color">
                      Clip instructions
                    </h2>
                  </div>

                  <p className="mt-2 text-sm secondary-text-color">
                    Tell AI what moments and conversations to look for.
                  </p>
                </div>

                <span className="rounded-full bg-[#6a4dff]/10 px-2.5 py-1 text-xs font-semibold text-[#6a4dff]">
                  Step 2
                </span>
              </div>

              <textarea
                {...register("prompt", {
                  required: "Please describe the clips you want to extract.",
                  validate: (value) =>
                    value.trim().length > 0 || "Instructions cannot be empty.",
                  maxLength: {
                    value: 5000,
                    message: "Instructions cannot exceed 5000 characters.",
                  },
                })}
                maxLength={5000}
                placeholder="For example:

Find interesting discussions about business lessons, surprising opinions, practical advice, and meaningful questions with their answers.

Keep related questions and follow-up answers together in the same clip. Include complete thoughts and avoid cutting off conversations."
                className="h-56 w-full resize-none overflow-y-auto rounded-xl border border-color surface-background p-4 text-sm leading-6 text-color outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-2 focus:ring-[#6a4dff]/10"
              />

              <div className="mt-2 flex items-center justify-between gap-3">
                {errors.prompt ? (
                  <p className="text-xs text-red-500">
                    {errors.prompt.message}
                  </p>
                ) : (
                  <p className="text-xs secondary-text-color">
                    Be specific about the moments you want to find.
                  </p>
                )}

                <span className="shrink-0 text-xs secondary-text-color">
                  {prompt.length.toLocaleString()}/5,000
                </span>
              </div>
            </section>
          </div>

          {/* Extract button */}
          <div className="mt-7 flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-color surface-background p-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <p className="text-sm font-semibold heading-color">
                Ready to find your best moments?
              </p>
              <p className="mt-1 text-xs secondary-text-color">
                Your video will be uploaded securely and processed by AI.
              </p>
            </div>

            <button
              type="submit"
              disabled={isBusy || !sourceKey || Boolean(fileError)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              {uploadMutation.isPending ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Uploading video...
                </>
              ) : extractionMutation.isPending ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Starting extraction...
                </>
              ) : isExtracting ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Extracting clips...
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  Extract clips
                </>
              )}
            </button>
          </div>
        </form>

        {/* Results */}
        <section className="mt-9 overflow-hidden rounded-2xl border border-color surface-background shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-color px-5 py-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff]">
                  <Film size={18} />
                </span>
                <h2 className="text-lg font-semibold heading-color">
                  Extracted clips
                </h2>

                {readyClips.length > 0 && (
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600">
                    {readyClips.length}{" "}
                    {readyClips.length === 1 ? "clip ready" : "clips ready"}
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm secondary-text-color">
                {isCompleted
                  ? "Your generated clips are ready."
                  : isExtracting
                    ? readyClips.length > 0
                      ? "Your clips are appearing as each one finishes uploading."
                      : "Your recording is being processed."
                    : isFailed
                      ? "We couldn't finish processing this recording."
                      : "Your generated clips will appear here."}
              </p>
            </div>

            {readyClips.length > 0 && (
              <button
                type="button"
                onClick={() => downloadAllClips(clips)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#6a4dff] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#5638e8]"
              >
                <Download size={15} />
                Download all clips
              </button>
            )}
          </div>

          <div className="h-[390px] overflow-y-auto p-5 sm:p-7">
            {/* Initial empty state */}
            {!activeVideoId &&
              !uploadMutation.isPending &&
              !extractionMutation.isPending && (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="flex size-16 items-center justify-center rounded-2xl bg-[#6a4dff]/[0.07] text-[#6a4dff]">
                    <Film size={29} strokeWidth={1.5} />
                  </span>

                  <h3 className="mt-5 text-base font-semibold heading-color">
                    Your clips will appear here
                  </h3>

                  <p className="mt-2 max-w-sm text-sm leading-6 secondary-text-color">
                    Upload a recording, describe what you want to find, and
                    extract your first set of clips.
                  </p>
                </div>
              )}

            {/* Uploading */}
            {uploadMutation.isPending && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <LoaderCircle
                  size={35}
                  className="animate-spin text-[#6a4dff]"
                />
                <h3 className="mt-5 text-base font-semibold heading-color">
                  Uploading your recording
                </h3>
                <p className="mt-2 text-sm secondary-text-color">
                  Please keep this page open while your video uploads.
                </p>
              </div>
            )}

            {/* Starting extraction */}
            {extractionMutation.isPending && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <LoaderCircle
                  size={35}
                  className="animate-spin text-[#6a4dff]"
                />
                <h3 className="mt-5 text-base font-semibold heading-color">
                  Starting clip extraction
                </h3>
                <p className="mt-2 text-sm secondary-text-color">
                  Preparing your recording for AI analysis.
                </p>
              </div>
            )}

            {/* Processing or retrying */}
            {!uploadMutation.isPending &&
              !extractionMutation.isPending &&
              isExtracting &&
              readyClips.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="flex size-16 items-center justify-center rounded-2xl bg-[#6a4dff]/10 text-[#6a4dff]">
                    {retryPending ? (
                      <RefreshCw size={29} className="animate-spin" />
                    ) : (
                      <LoaderCircle size={31} className="animate-spin" />
                    )}
                  </span>

                  <h3 className="mt-5 text-base font-semibold heading-color">
                    {retryPending
                      ? "Retrying clip extraction"
                      : "Finding your best moments"}
                  </h3>

                  <p className="mt-2 max-w-sm text-sm leading-6 secondary-text-color">
                    {retryPending
                      ? "A processing attempt encountered an issue. The system is automatically retrying your job."
                      : "AI is analyzing your recording and extracting relevant clips. This may take a few minutes."}
                  </p>

                  {video?.processing && (
                    <p className="mt-4 text-xs secondary-text-color">
                      Attempt{" "}
                      {Math.min(
                        video.processing.attemptsMade + 1,
                        video.processing.maxAttempts,
                      )}{" "}
                      of {video.processing.maxAttempts}
                    </p>
                  )}

                  <div className="mt-6 h-1.5 w-52 overflow-hidden rounded-full bg-[#6a4dff]/10">
                    <div className="h-full w-1/3 animate-pulse rounded-full bg-[#6a4dff]" />
                  </div>
                </div>
              )}

            {/* Progressive processing indicator */}
            {!uploadMutation.isPending &&
              !extractionMutation.isPending &&
              isExtracting &&
              readyClips.length === 0 && (
                <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#6a4dff]/20 bg-[#6a4dff]/[0.04] p-3">
                  {retryPending ? (
                    <RefreshCw
                      size={18}
                      className="shrink-0 animate-spin text-[#6a4dff]"
                    />
                  ) : (
                    <LoaderCircle
                      size={18}
                      className="shrink-0 animate-spin text-[#6a4dff]"
                    />
                  )}

                  <div className="min-w-0">
                    <p className="text-sm font-semibold heading-color">
                      {retryPending
                        ? "Retrying clip extraction"
                        : "Finding more clips"}
                    </p>
                    <p className="mt-1 text-xs secondary-text-color">
                      {readyClips.length} ready
                      {uploadingClips.length > 0 &&
                        ` · ${uploadingClips.length} uploading`}
                      {" · "}New clips will appear here automatically.
                    </p>
                  </div>
                </div>
              )}

            {/* Ready clips */}
            {readyClips.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {readyClips.map((clip) => (
                  <article
                    key={clip.id}
                    className="group relative aspect-[9/16] overflow-hidden rounded-xl bg-black"
                  >
                    <video
                      ref={(element) => {
                        if (element) {
                          videoRefs.current.set(clip.id, element);
                        } else {
                          videoRefs.current.delete(clip.id);
                        }
                      }}
                      src={clip.previewUrl!}
                      playsInline
                      preload="metadata"
                      controls={false}
                      onPlay={() => setPlayingClipId(clip.id)}
                      onPause={() => {
                        setPlayingClipId((current) =>
                          current === clip.id ? null : current,
                        );
                      }}
                      onEnded={() => {
                        setPlayingClipId((current) =>
                          current === clip.id ? null : current,
                        );
                      }}
                      className="h-full w-full object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        const video = videoRefs.current.get(clip.id);
                        if (!video) return;

                        if (video.paused) {
                          void handleClipPlay(clip.id, video);
                        } else {
                          video.pause();
                        }
                      }}
                      aria-label={
                        playingClipId === clip.id ? "Pause clip" : "Play clip"
                      }
                      className="absolute inset-0 flex items-center justify-center bg-black/10 text-white transition hover:bg-black/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6a4dff]"
                    >
                      <span className="flex size-12 items-center justify-center rounded-full bg-black/60 shadow-lg backdrop-blur-sm">
                        {playingClipId === clip.id ? (
                          <Pause size={22} fill="white" />
                        ) : (
                          <Play size={22} fill="white" className="ml-1" />
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadClip(clip)}
                      aria-label={`Download clip ${clip.clipIndex}`}
                      title="Download clip"
                      className="absolute right-2 top-2 z-10 flex size-8 items-center justify-center rounded-lg bg-black/60 text-white opacity-0 transition hover:bg-black/80 group-hover:opacity-100 focus:opacity-100"
                    >
                      <Download size={16} />
                    </button>
                  </article>
                ))}
              </div>
            )}

            {/* Completed without clips */}
            {isCompleted && readyClips.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <CheckCircle2 size={34} className="text-emerald-500" />
                <h3 className="mt-5 text-base font-semibold heading-color">
                  Processing completed
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 secondary-text-color">
                  No clips matched your instructions. Try adjusting your
                  instructions and submitting the recording again.
                </p>
              </div>
            )}

            {/* Final failure */}
            {isFailed && readyClips.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <AlertCircle size={35} className="text-red-500" />
                <h3 className="mt-5 text-base font-semibold heading-color">
                  Clip extraction failed
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 secondary-text-color">
                  We couldn&apos;t process this recording after the available
                  attempts. You can try again by submitting it again.
                </p>
              </div>
            )}

            {/* Polling error */}
            {videoQuery.isError && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <AlertCircle size={32} className="text-red-500" />
                <h3 className="mt-4 text-base font-semibold heading-color">
                  Unable to load processing status
                </h3>
                <p className="mt-2 text-sm secondary-text-color">
                  Check your connection and try refreshing the status.
                </p>
                <button
                  type="button"
                  onClick={() => videoQuery.refetch()}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#6a4dff] hover:underline"
                >
                  <RefreshCw size={14} />
                  Try again
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-color px-5 py-3 text-xs secondary-text-color sm:px-7">
            <Clock3 size={13} />
            <span>
              Uploaded videos are automatically deleted after 24 hours.
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
