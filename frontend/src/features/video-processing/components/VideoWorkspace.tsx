"use client";

import { startTransition, useRef, useState, useEffect } from "react";
import {
  AlertCircle,
  Check,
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

async function downloadAllClips(clips: VideoClip[]) {
  const readyClips = clips
    .filter((clip) => clip.status === "READY" && clip.url)
    .sort((a, b) => a.clipIndex - b.clipIndex);

  for (const clip of readyClips) {
    downloadClip(clip);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
/* ---------- Presentational helpers (no logic) ---------- */

function StepMarker({
  index,
  done,
  active,
}: {
  index: number;
  done: boolean;
  active?: boolean;
}) {
  if (done) {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#6a4dff] text-white shadow-md shadow-[#6a4dff]/30">
        <Check size={14} strokeWidth={3} />
      </span>
    );
  }

  if (active) {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-[#6a4dff] bg-[#6a4dff]/10 text-[#6a4dff]">
        <LoaderCircle size={13} className="animate-spin" />
      </span>
    );
  }

  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[#6a4dff]/30 bg-[#6a4dff]/[0.06] text-xs font-semibold text-[#6a4dff]">
      {index}
    </span>
  );
}

export default function VideoWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const metadataRequestRef = useRef(0);
  const metadataUrlRef = useRef<string | null>(null);

  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  // Display-only: clip durations read from each video's metadata
  const [clipDurations, setClipDurations] = useState<Record<string, number>>(
    {},
  );
  // Display-only: playback position (whole seconds) for each clip
  const [clipCurrentTimes, setClipCurrentTimes] = useState<
    Record<string, number>
  >({});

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
      durationSeconds,
    }: {
      sourceKey: string;
      originalFileName: string;
      prompt: string;
      durationSeconds: number;
    }) =>
      createVideoJob({
        sourceKey,
        originalFileName,
        prompt,
        durationSeconds,
      }),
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

  // Display-only: clip generation progress
  const totalClips = clips.length;
  const finishedClipCount = clips.filter(
    (clip) => clip.status === "READY",
  ).length;
  const currentClipNumber = Math.min(finishedClipCount + 1, totalClips);
  const generationProgress =
    totalClips > 0 ? (finishedClipCount / totalClips) * 100 : 0;
  const generationLabel =
    totalClips > 0
      ? `Generating clip ${currentClipNumber} of ${totalClips}`
      : null;

  const retryPending = isRetryPending(video);

  const isExtracting =
    video?.status === "PENDING" ||
    video?.status === "PROCESSING" ||
    retryPending;

  const isCompleted = video?.status === "COMPLETED";
  const isFailed = video?.status === "FAILED" && !retryPending;

  const isBusy =
    uploadMutation.isPending || extractionMutation.isPending || isExtracting;

  // Display-only flags for the step tracker
  const hasRecording = Boolean(sourceKey);
  const hasPrompt = prompt.trim().length > 0;
  const extractionRunning = extractionMutation.isPending || isExtracting;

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

    if (
      durationSeconds === null ||
      !Number.isFinite(durationSeconds) ||
      durationSeconds <= 0
    ) {
      toast.error(
        "Unable to determine this video's duration. Please upload it again.",
      );
      return;
    }

    extractionMutation.mutate({
      sourceKey,
      originalFileName:
        file?.name ?? originalFileName ?? "Previously uploaded recording",
      prompt: prompt.trim(),
      durationSeconds: durationSeconds,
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
      setDurationSeconds(currentVideo.durationSeconds);
      setValue("prompt", currentVideo.prompt);
    });
  }, [currentVideoQuery.data, setValue]);

  const steps = [
    { label: "Upload", done: hasRecording, active: uploadMutation.isPending },
    { label: "Describe", done: hasPrompt, active: false },
    { label: "Extract", done: isCompleted, active: extractionRunning },
  ];

  return (
    <main className="app-background relative min-h-full overflow-hidden px-4 py-10 sm:px-6 lg:py-16">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[420px] w-[820px] max-w-full -translate-x-1/2 rounded-full bg-[#6a4dff]/[0.12] blur-[120px]"
      />

      <div className="center-section relative">
        {/* ================= Hero ================= */}
        <header className="mb-10 flex flex-col items-center text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#6a4dff]/20 bg-[#6a4dff]/[0.06] px-3.5 py-1.5 text-xs font-semibold text-[#6a4dff] backdrop-blur">
            <Sparkles size={14} />
            AI-powered podcast clipping
          </div>

          <h1 className="max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight heading-color sm:text-5xl">
            One recording.{" "}
            <span className="bg-gradient-to-r from-[#6a4dff] via-[#8b6dff] to-[#b49cff] bg-clip-text text-transparent">
              Multiple clips.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-6 secondary-text-color sm:text-base">
            Upload your podcast or conversation, tell AI which moments matter,
            and get short vertical clips ready to share.
          </p>

          {/* Step tracker */}
          <ol className="mt-8 flex items-center gap-2 sm:gap-3">
            {steps.map((step, index) => (
              <li key={step.label} className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2">
                  <StepMarker
                    index={index + 1}
                    done={step.done}
                    active={step.active}
                  />
                  <span
                    className={`text-xs font-semibold sm:text-sm ${
                      step.done || step.active
                        ? "heading-color"
                        : "secondary-text-color"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <span
                    className={`h-px w-6 sm:w-12 ${
                      step.done ? "bg-[#6a4dff]" : "bg-[#6a4dff]/20"
                    }`}
                  />
                )}
              </li>
            ))}
          </ol>
        </header>

        {/* ================= Composer ================= */}
        <form onSubmit={onSubmit} className="relative">
          <div className="overflow-hidden rounded-3xl border border-color surface-background shadow-2xl shadow-[#6a4dff]/[0.08]">
            {/* Accent line */}
            <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

            <div className="grid lg:grid-cols-2">
              {/* ---------- Upload ---------- */}
              <section className="p-6 sm:p-8">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <StepMarker
                      index={1}
                      done={hasRecording}
                      active={uploadMutation.isPending}
                    />
                    <div>
                      <h2 className="text-base font-semibold heading-color">
                        Your recording
                      </h2>
                      <p className="text-xs secondary-text-color">
                        The podcast or conversation to clip
                      </p>
                    </div>
                  </div>

                  {uploadMutation.isPending ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6a4dff]/10 px-2.5 py-1 text-xs font-semibold text-[#6a4dff]">
                      <LoaderCircle size={12} className="animate-spin" />
                      Uploading
                    </span>
                  ) : hasRecording ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600">
                      <CheckCircle2 size={12} />
                      Uploaded
                    </span>
                  ) : null}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mp4,.mov,.webm,.mkv,.m4v,.avi,video/mp4,video/quicktime,video/webm,video/x-matroska,video/x-m4v,video/x-msvideo"
                  className="hidden"
                  onChange={(event) =>
                    handleFileChange(event.target.files?.[0])
                  }
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`group relative flex h-56 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-5 text-center transition-all duration-300 ${
                    file || sourceKey
                      ? "border-[#6a4dff]/40 bg-[#6a4dff]/[0.04]"
                      : "border-color hover:border-[#6a4dff]/60 hover:bg-[#6a4dff]/[0.03]"
                  }`}
                >
                  {/* subtle dot texture */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(#6a4dff22_1px,transparent_1px)] [background-size:16px_16px]"
                  />

                  {file || sourceKey ? (
                    <span className="relative flex w-full max-w-sm items-center gap-4 rounded-xl border border-color surface-background p-4 text-left shadow-sm transition group-hover:shadow-md">
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#6a4dff] text-white shadow-md shadow-[#6a4dff]/30">
                        <FileVideo size={22} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold heading-color">
                          {file?.name ??
                            originalFileName ??
                            "Previously uploaded recording"}
                        </span>
                        <span className="mt-1 block text-xs secondary-text-color">
                          {file
                            ? `${formatFileSize(file.size)}${durationSeconds !== null ? ` · ${formatDuration(durationSeconds)}` : ""}`
                            : "Stored recording · available until expiry"}
                        </span>
                        <span className="mt-2 block text-xs font-semibold text-[#6a4dff]">
                          Click to replace
                        </span>
                      </span>
                    </span>
                  ) : (
                    <span className="relative flex flex-col items-center">
                      <span className="relative mb-4 flex size-16 items-center justify-center">
                        <span className="absolute inset-0 rounded-2xl bg-[#6a4dff]/20 opacity-0 blur-md transition group-hover:opacity-100" />
                        <span className="relative flex size-16 items-center justify-center rounded-2xl bg-[#6a4dff]/10 text-[#6a4dff] transition duration-300 group-hover:-translate-y-1 group-hover:scale-105">
                          <Upload size={26} />
                        </span>
                      </span>

                      <span className="text-sm font-semibold heading-color">
                        Drop in your recording
                      </span>
                      <span className="mt-1.5 text-xs secondary-text-color">
                        Select a video from your device
                      </span>

                      <span className="mt-5 rounded-lg bg-[#6a4dff] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#6a4dff]/25 transition group-hover:bg-[#5638e8]">
                        Browse videos
                      </span>
                    </span>
                  )}
                </button>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs secondary-text-color">
                  <span className="tracking-wide">
                    MP4 · MOV · WebM · MKV · M4V · AVI
                  </span>
                  {file && (
                    <button
                      type="button"
                      onClick={removeFile}
                      className="inline-flex items-center gap-1 font-medium text-red-500 transition hover:text-red-600"
                    >
                      <X size={13} />
                      Remove video
                    </button>
                  )}
                </div>

                {fileError && (
                  <p className="mt-3 flex items-center gap-2 rounded-lg bg-red-500/[0.06] px-3 py-2 text-xs text-red-500">
                    <AlertCircle size={14} className="shrink-0" />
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

              {/* ---------- Prompt ---------- */}
              <section className="border-t border-color p-6 sm:p-8 lg:border-l lg:border-t-0">
                <div className="mb-5 flex items-center gap-3">
                  <StepMarker index={2} done={hasPrompt} />
                  <div>
                    <h2 className="text-base font-semibold heading-color">
                      Clip instructions
                    </h2>
                    <p className="text-xs secondary-text-color">
                      Describe the moments AI should find
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <textarea
                    {...register("prompt", {
                      required:
                        "Please describe the clips you want to extract.",
                      validate: (value) =>
                        value.trim().length > 0 ||
                        "Instructions cannot be empty.",
                      maxLength: {
                        value: 5000,
                        message: "Instructions cannot exceed 5000 characters.",
                      },
                    })}
                    maxLength={5000}
                    placeholder="For example:

Find interesting discussions about business lessons, surprising opinions, practical advice, and meaningful questions with their answers.

Keep related questions and follow-up answers together in the same clip. Include complete thoughts and avoid cutting off conversations."
                    className="h-56 w-full resize-none overflow-y-auto rounded-2xl border border-color surface-background p-4 pb-10 text-sm leading-6 text-color outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-4 focus:ring-[#6a4dff]/10"
                  />

                  <span className="pointer-events-none absolute bottom-3 right-4 rounded-md surface-background px-1.5 text-[11px] font-medium tabular-nums secondary-text-color">
                    {prompt.length.toLocaleString()}/5,000
                  </span>
                </div>

                <div className="mt-3 min-h-[1rem]">
                  {errors.prompt ? (
                    <p className="flex items-center gap-1.5 text-xs text-red-500">
                      <AlertCircle size={13} />
                      {errors.prompt.message}
                    </p>
                  ) : (
                    <p className="text-xs secondary-text-color">
                      Tip: the more specific you are, the better the clips.
                    </p>
                  )}
                </div>
              </section>
            </div>

            {/* ---------- Action bar (inside the form card) ---------- */}
            <div className="flex flex-col items-stretch justify-between gap-4 border-t border-color bg-[#6a4dff]/[0.03] px-6 py-5 sm:flex-row sm:items-center sm:px-8">
              <div className="flex items-center gap-3">
                <StepMarker
                  index={3}
                  done={isCompleted}
                  active={extractionRunning}
                />
                <div>
                  <p className="text-sm font-semibold heading-color">
                    {uploadMutation.isPending
                      ? "Uploading your recording..."
                      : extractionRunning
                        ? (generationLabel ?? "Extraction in progress")
                        : !hasRecording
                          ? "Add a recording to begin"
                          : "Ready to find your best moments"}
                  </p>
                  <p className="mt-0.5 text-xs secondary-text-color">
                    Clips appear below as soon as each one is ready.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy || !sourceKey || Boolean(fileError)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none sm:min-w-48"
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
          </div>
        </form>

        {/* ================= Results ================= */}
        <section className="mt-10 overflow-hidden rounded-3xl border border-color surface-background shadow-xl shadow-[#6a4dff]/[0.05]">
          <div className="flex flex-col justify-between gap-4 border-b border-color px-6 py-5 sm:flex-row sm:items-center sm:px-8">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff]">
                <Film size={19} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold heading-color">
                    Your clips
                  </h2>

                  {readyClips.length > 0 && (
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600">
                      {readyClips.length}{" "}
                      {readyClips.length === 1 ? "clip ready" : "clips ready"}
                    </span>
                  )}
                </div>

                <p className="mt-0.5 text-xs secondary-text-color sm:text-sm">
                  {isCompleted
                    ? "Your generated clips are ready."
                    : isExtracting
                      ? readyClips.length > 0
                        ? "New clips appear as each one finishes."
                        : "Your recording is being processed."
                      : isFailed
                        ? "We couldn't finish processing this recording."
                        : "Generated clips will appear here."}
                </p>
              </div>
            </div>

            {isCompleted && readyClips.length > 0 && (
              <button
                type="button"
                onClick={() => downloadAllClips(clips)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#6a4dff] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#5638e8]"
              >
                <Download size={15} />
                Download all
              </button>
            )}
          </div>

          <div className="h-[390px] overflow-y-auto p-5 sm:p-7">
            {/* Initial empty state */}
            {!activeVideoId &&
              !uploadMutation.isPending &&
              !extractionMutation.isPending && (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  {/* Ghost clip cards */}
                  <div className="flex items-end gap-2.5">
                    <span className="h-20 w-12 -rotate-6 rounded-lg border border-[#6a4dff]/15 bg-gradient-to-b from-[#6a4dff]/[0.08] to-[#6a4dff]/[0.02]" />
                    <span className="flex h-24 w-14 items-center justify-center rounded-lg border border-[#6a4dff]/25 bg-gradient-to-b from-[#6a4dff]/15 to-[#6a4dff]/[0.04] text-[#6a4dff] shadow-lg shadow-[#6a4dff]/10">
                      <Play size={16} fill="currentColor" className="ml-0.5" />
                    </span>
                    <span className="h-20 w-12 rotate-6 rounded-lg border border-[#6a4dff]/15 bg-gradient-to-b from-[#6a4dff]/[0.08] to-[#6a4dff]/[0.02]" />
                  </div>

                  <h3 className="mt-6 text-base font-semibold heading-color">
                    Nothing here yet
                  </h3>

                  <p className="mt-2 max-w-sm text-sm leading-6 secondary-text-color">
                    Upload a recording, describe what you want, and your first
                    clips will land here.
                  </p>
                </div>
              )}

            {/* Uploading */}
            {uploadMutation.isPending && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="relative flex size-16 items-center justify-center">
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#6a4dff]/15" />
                  <span className="relative flex size-16 items-center justify-center rounded-full bg-[#6a4dff]/10 text-[#6a4dff]">
                    <Upload size={26} />
                  </span>
                </span>
                <h3 className="mt-6 text-base font-semibold heading-color">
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
                  <span className="relative flex size-20 items-center justify-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-[#6a4dff]/10 [animation-duration:2s]" />
                    <span className="absolute inset-2 rounded-full bg-[#6a4dff]/10" />
                    <span className="relative flex size-14 items-center justify-center rounded-full bg-[#6a4dff] text-white shadow-lg shadow-[#6a4dff]/30">
                      {retryPending ? (
                        <RefreshCw size={24} className="animate-spin" />
                      ) : (
                        <Sparkles size={24} className="animate-pulse" />
                      )}
                    </span>
                  </span>

                  <h3 className="mt-6 text-base font-semibold heading-color">
                    {retryPending
                      ? "Retrying clip extraction"
                      : (generationLabel ?? "Finding your best moments")}
                  </h3>

                  {!retryPending && totalClips > 0 && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#6a4dff]/[0.07] px-3 py-1 text-xs font-semibold text-[#6a4dff]">
                      <Sparkles size={12} />
                      AI found {totalClips}{" "}
                      {totalClips === 1 ? "moment" : "moments"} to clip
                    </p>
                  )}

                  <p className="mt-2 max-w-sm text-sm leading-6 secondary-text-color">
                    {retryPending
                      ? "A processing attempt hit an issue. We're retrying automatically."
                      : "AI is analyzing your recording. This may take a few minutes."}
                  </p>

                  {video?.processing && (
                    <p className="mt-4 rounded-full bg-[#6a4dff]/[0.07] px-3 py-1 text-xs font-medium text-[#6a4dff]">
                      Attempt{" "}
                      {Math.min(
                        video.processing.attemptsMade + 1,
                        video.processing.maxAttempts,
                      )}{" "}
                      of {video.processing.maxAttempts}
                    </p>
                  )}

                  <div className="mt-6 h-1.5 w-52 overflow-hidden rounded-full bg-[#6a4dff]/10">
                    {totalClips > 0 ? (
                      <div
                        className="h-full rounded-full bg-[#6a4dff] transition-all duration-500"
                        style={{ width: `${Math.max(generationProgress, 4)}%` }}
                      />
                    ) : (
                      <div className="h-full w-1/3 animate-pulse rounded-full bg-[#6a4dff]" />
                    )}
                  </div>
                </div>
              )}

            {/* Progressive processing indicator (shown while more clips are coming) */}
            {!uploadMutation.isPending &&
              !extractionMutation.isPending &&
              isExtracting &&
              readyClips.length > 0 && (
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

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold heading-color">
                      {retryPending
                        ? "Retrying clip extraction"
                        : (generationLabel ?? "Finding more clips")}
                    </p>
                    <p className="mt-1 text-xs secondary-text-color">
                      {readyClips.length} ready · Remaining clips are generating
                      below.
                    </p>

                    {totalClips > 0 && (
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#6a4dff]/10">
                        <div
                          className="h-full rounded-full bg-[#6a4dff] transition-all duration-500"
                          style={{ width: `${generationProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

            {/* Ready clips (grid layout unchanged) */}
            {readyClips.length > 0 && (
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
                {readyClips.map((clip) => (
                  <article
                    key={clip.id}
                    className="group relative aspect-[9/16] overflow-hidden rounded-xl bg-black w-full max-w-[320px] justify-self-center sm:max-w-[260px]"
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
                      onLoadedMetadata={(event) => {
                        const duration = event.currentTarget.duration;
                        if (Number.isFinite(duration) && duration > 0) {
                          setClipDurations((current) =>
                            current[clip.id] === duration
                              ? current
                              : { ...current, [clip.id]: duration },
                          );
                        }
                      }}
                      onTimeUpdate={(event) => {
                        // Only re-render when the visible second changes
                        const seconds = Math.floor(
                          event.currentTarget.currentTime,
                        );
                        setClipCurrentTimes((current) =>
                          current[clip.id] === seconds
                            ? current
                            : { ...current, [clip.id]: seconds },
                        );
                      }}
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
                        setClipCurrentTimes((current) => ({
                          ...current,
                          [clip.id]: 0,
                        }));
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
                      className="absolute right-2 top-2 z-10 flex size-8 items-center justify-center rounded-lg bg-black/75 text-white shadow-lg ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-black/90 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                    >
                      <Download size={16} />
                    </button>

                    {clipDurations[clip.id] !== undefined && (
                      <span className="pointer-events-none absolute bottom-2 right-2 z-10 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white shadow-lg ring-1 ring-white/25 backdrop-blur-sm">
                        {playingClipId === clip.id ||
                        (clipCurrentTimes[clip.id] ?? 0) > 0
                          ? `${formatDuration(clipCurrentTimes[clip.id] ?? 0)} / ${formatDuration(clipDurations[clip.id])}`
                          : formatDuration(clipDurations[clip.id])}
                      </span>
                    )}
                  </article>
                ))}
              </div>
            )}

            {/* Completed without clips */}
            {isCompleted && readyClips.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="flex size-16 items-center justify-center rounded-full bg-emerald-500/10">
                  <CheckCircle2 size={30} className="text-emerald-500" />
                </span>
                <h3 className="mt-5 text-base font-semibold heading-color">
                  No matching moments found
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 secondary-text-color">
                  Processing finished, but nothing matched your instructions.
                  Try rephrasing them and extract again.
                </p>
              </div>
            )}

            {/* Final failure */}
            {isFailed && readyClips.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="flex size-16 items-center justify-center rounded-full bg-red-500/10">
                  <AlertCircle size={30} className="text-red-500" />
                </span>
                <h3 className="mt-5 text-base font-semibold heading-color">
                  Clip extraction failed
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 secondary-text-color">
                  We couldn&apos;t process this recording after the available
                  attempts. Submit it again to retry.
                </p>
              </div>
            )}

            {/* Polling error */}
            {videoQuery.isError && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="flex size-16 items-center justify-center rounded-full bg-red-500/10">
                  <AlertCircle size={28} className="text-red-500" />
                </span>
                <h3 className="mt-5 text-base font-semibold heading-color">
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

          <div className="flex items-center justify-center gap-2 border-t border-color bg-[#6a4dff]/[0.02] px-6 py-3 text-xs secondary-text-color sm:px-8">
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
