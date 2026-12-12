import { Logger } from '@nestjs/common';
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, DelayedError, Queue } from 'bullmq';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setInterval, clearInterval } from 'node:timers';
import { randomUUID } from 'node:crypto';

import { R2StorageService } from '../../storage/r2-storage.service.js';
import { MediaService } from '../../media/media.service.js';
import { ClipSelectionService } from '../../clip-selection/clip-selection.service.js';
import { PrismaService } from '../../database/prisma.service.js';
import { DeepgramService } from '../../deepgram/deepgram.service.js';
import { SubscriptionService } from '../../subscription/subscription.service.js';

import type { TranscriptionWord } from 'openai/resources/audio/transcriptions.mjs';
import { SourceCacheService } from '../../source-cache/source-cache.service.js';
import { createProcessingWorkDir } from '../utils/processing-temp.util.js';

type VideoProcessingCheckpoint = {
  transcription?: {
    words: TranscriptionWord[];
    sourceDuration: number;
  };
  clipSelection?: {
    clips: {
      start: number;
      end: number;
      title: string;
      reason: string;
    }[];
  };
};

@Processor('video-processing', {
  concurrency: 2,
})
export class VideoProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoProcessingProcessor.name);

  constructor(
    private readonly storage: R2StorageService,
    private readonly media: MediaService,
    private readonly clipSelection: ClipSelectionService,
    private readonly prisma: PrismaService,
    private readonly deepgram: DeepgramService,
    @InjectQueue('clip-uploads')
    private readonly clipUploadQueue: Queue,
    private readonly subscriptionService: SubscriptionService,
    private readonly sourceCache: SourceCacheService,
  ) {
    super();
  }

  private async getOrCreateTranscript(
    sourceHash: string,
    videoId: string,
    inputPath: string,
    audioPath: string,
    sourceDuration: number,
    assertVideoLease: () => Promise<void>,
    legacyTranscript?: {
      words: TranscriptionWord[];
      sourceDuration: number;
    },
  ): Promise<{
    words: TranscriptionWord[];
    sourceDuration: number;
  }> {
    const cacheToken = randomUUID();
    const leaseDurationMs = 2 * 60 * 1000;

    let ownsCacheLease = false;

    while (!ownsCacheLease) {
      await assertVideoLease();

      const existing = await this.prisma.sourceArtifactCache.findUnique({
        where: { sourceHash },
      });

      if (existing?.status === 'READY' && existing.words) {
        const words = existing.words as unknown as TranscriptionWord[];

        this.logger.log({
          message: 'Reusing shared transcript cache.',
          videoId,
          wordCount: words.length,
        });

        return {
          words,
          sourceDuration: existing.sourceDuration ?? sourceDuration,
        };
      }

      const now = new Date();
      const leaseExpiresAt = new Date(now.getTime() + leaseDurationMs);

      if (!existing) {
        try {
          await this.prisma.sourceArtifactCache.create({
            data: {
              sourceHash,
              status: 'PROCESSING',
              processingToken: cacheToken,
              leaseExpiresAt,
            },
          });

          ownsCacheLease = true;
        } catch (error) {
          if ((error as { code?: string }).code !== 'P2002') {
            throw error;
          }
        }

        continue;
      }

      if (
        existing.status === 'PROCESSING' &&
        (!existing.leaseExpiresAt || existing.leaseExpiresAt <= now)
      ) {
        const claimed = await this.prisma.sourceArtifactCache.updateMany({
          where: {
            sourceHash,
            status: 'PROCESSING',
            OR: [{ leaseExpiresAt: null }, { leaseExpiresAt: { lte: now } }],
          },
          data: {
            processingToken: cacheToken,
            leaseExpiresAt,
          },
        });

        ownsCacheLease = claimed.count === 1;
        continue;
      }

      await new Promise((resolve) => setTimeout(resolve, 3000));
    }

    this.logger.log({
      message: 'Acquired transcript cache lease.',
      videoId,
    });

    let heartbeatInProgress = false;

    const cacheHeartbeat = setInterval(() => {
      if (heartbeatInProgress) return;

      heartbeatInProgress = true;

      void this.prisma.sourceArtifactCache
        .updateMany({
          where: {
            sourceHash,
            status: 'PROCESSING',
            processingToken: cacheToken,
          },
          data: {
            leaseExpiresAt: new Date(Date.now() + leaseDurationMs),
          },
        })
        .catch((error: unknown) => {
          this.logger.warn({
            message: 'Transcript cache heartbeat renewal failed.',
            videoId,
            error:
              error instanceof Error
                ? {
                    name: error.name,
                    message: error.message,
                    stack: error.stack,
                  }
                : String(error),
          });
        })
        .finally(() => {
          heartbeatInProgress = false;
        });
    }, 30_000);

    try {
      let words: TranscriptionWord[];
      let transcriptDuration = sourceDuration;

      if (legacyTranscript) {
        words = legacyTranscript.words;
        transcriptDuration = legacyTranscript.sourceDuration;

        this.logger.log({
          message: 'Migrating existing video transcript into shared cache.',
          videoId,
          wordCount: words.length,
        });
      } else {
        this.logger.log({
          message:
            'No shared transcript found. Starting Deepgram transcription.',
          videoId,
        });

        await this.media.extractAudio(inputPath, audioPath);

        const deepgramTranscription =
          await this.deepgram.transcribeAudio(audioPath);

        if (!('results' in deepgramTranscription)) {
          throw new Error('Deepgram did not return transcription results.');
        }

        const channel = deepgramTranscription.results.channels?.[0];
        const alternative = channel?.alternatives?.[0];
        const deepgramWords = alternative?.words;

        if (!deepgramWords) {
          throw new Error(
            'Deepgram did not return any word-level transcription.',
          );
        }

        words = deepgramWords.map((word) => {
          if (word.start === undefined || word.end === undefined) {
            throw new Error('Deepgram returned a word without timestamps.');
          }

          if (word.word === undefined) {
            throw new Error('Deepgram returned a word without text.');
          }

          let text = word.word;

          if (
            'punctuated_word' in word &&
            typeof word.punctuated_word === 'string'
          ) {
            text = word.punctuated_word;
          }

          return {
            word: text,
            start: word.start,
            end: word.end,
            speaker: word.speaker,
            speakerConfidence: word.speaker_confidence,
          };
        });
      }

      const saved = await this.prisma.sourceArtifactCache.updateMany({
        where: {
          sourceHash,
          status: 'PROCESSING',
          processingToken: cacheToken,
          leaseExpiresAt: { gt: new Date() },
        },
        data: {
          status: 'READY',
          words: JSON.parse(JSON.stringify(words)),
          sourceDuration: transcriptDuration,
          processingToken: null,
          leaseExpiresAt: null,
        },
      });

      if (saved.count === 0) {
        throw new Error(
          `Transcript cache lease was lost before saving: ${sourceHash}`,
        );
      }

      this.logger.log({
        message: 'Shared transcript saved successfully.',
        videoId,
        wordCount: words.length,
      });

      return {
        words,
        sourceDuration: transcriptDuration,
      };
    } catch (error) {
      await this.prisma.sourceArtifactCache.updateMany({
        where: {
          sourceHash,
          status: 'PROCESSING',
          processingToken: cacheToken,
        },
        data: {
          processingToken: null,
          leaseExpiresAt: new Date(0),
        },
      });

      throw error;
    } finally {
      clearInterval(cacheHeartbeat);
    }
  }

  private async getOrCreateCropTimeline(
    sourceHash: string,
    videoId: string,
    inputPath: string,
    workDir: string,
    assertVideoLease: () => Promise<void>,
  ): Promise<Awaited<ReturnType<MediaService['generateCropTimeline']>>> {
    const cacheToken = randomUUID();
    const leaseDurationMs = 2 * 60 * 1000;
    let ownsCacheLease = false;

    while (!ownsCacheLease) {
      await assertVideoLease();

      const existing = await this.prisma.sourceArtifactCache.findUnique({
        where: { sourceHash },
      });

      if (existing?.status === 'READY' && existing.cropTimeline) {
        this.logger.log({
          message: 'Reusing shared crop timeline cache.',
          videoId,
        });

        return existing.cropTimeline as unknown as Awaited<
          ReturnType<MediaService['generateCropTimeline']>
        >;
      }

      const now = new Date();
      const leaseExpiresAt = new Date(now.getTime() + leaseDurationMs);

      if (!existing) {
        // Transcript cache creation normally creates this row first.
        // Retry if the row has not appeared yet.
        await new Promise((resolve) => setTimeout(resolve, 2000));
        continue;
      }

      if (
        !existing.cropProcessingToken ||
        !existing.cropLeaseExpiresAt ||
        existing.cropLeaseExpiresAt <= now
      ) {
        const claimed = await this.prisma.sourceArtifactCache.updateMany({
          where: {
            sourceHash,
            OR: [
              { cropProcessingToken: null },
              { cropLeaseExpiresAt: null },
              { cropLeaseExpiresAt: { lte: now } },
            ],
          },
          data: {
            cropProcessingToken: cacheToken,
            cropLeaseExpiresAt: leaseExpiresAt,
          },
        });

        ownsCacheLease = claimed.count === 1;
        continue;
      }

      await new Promise((resolve) => setTimeout(resolve, 2000));
    }

    let heartbeatInProgress = false;
    let leaseLost = false;

    const cacheHeartbeat = setInterval(() => {
      if (heartbeatInProgress || leaseLost) return;

      heartbeatInProgress = true;

      void this.prisma.sourceArtifactCache
        .updateMany({
          where: {
            sourceHash,
            cropProcessingToken: cacheToken,
            cropLeaseExpiresAt: { gt: new Date() },
          },
          data: {
            cropLeaseExpiresAt: new Date(Date.now() + leaseDurationMs),
          },
        })
        .then((result) => {
          if (result.count !== 1) leaseLost = true;
        })
        .catch((error: unknown) => {
          this.logger.warn({
            message: 'Crop timeline cache heartbeat failed.',
            videoId,
            error: error instanceof Error ? error.message : String(error),
          });
          leaseLost = true;
        })
        .finally(() => {
          heartbeatInProgress = false;
        });
    }, 30_000);

    try {
      await assertVideoLease();

      const cropTimeline = await this.media.generateCropTimeline(
        inputPath,
        workDir,
      );

      if (leaseLost) {
        throw new Error(`Crop timeline cache lease lost: ${sourceHash}`);
      }

      await assertVideoLease();

      const saved = await this.prisma.sourceArtifactCache.updateMany({
        where: {
          sourceHash,
          cropProcessingToken: cacheToken,
          cropLeaseExpiresAt: { gt: new Date() },
        },
        data: {
          cropTimeline: JSON.parse(JSON.stringify(cropTimeline)),
          cropProcessingToken: null,
          cropLeaseExpiresAt: null,
        },
      });

      if (saved.count !== 1) {
        throw new Error(
          `Could not save crop timeline cache because its lease was lost: ${sourceHash}`,
        );
      }

      this.logger.log({
        message: 'Shared crop timeline saved successfully.',
        videoId,
      });

      return cropTimeline;
    } catch (error) {
      await this.prisma.sourceArtifactCache.updateMany({
        where: {
          sourceHash,
          cropProcessingToken: cacheToken,
        },
        data: {
          cropProcessingToken: null,
          cropLeaseExpiresAt: new Date(0),
        },
      });

      throw error;
    } finally {
      clearInterval(cacheHeartbeat);
    }
  }

  async process(
    job: Job<{
      videoId: string;
      sourceFileId: string;
      sourceKey: string;
      prompt: string;
    }>,
    token?: string,
  ): Promise<void> {
    this.logger.log({
      message: 'Video processing started',
      videoId: job.data.videoId,
      jobId: job.id,
      attempt: job.attemptsMade + 1,
      maxAttempts: job.opts.attempts,
    });

    const processingToken = randomUUID();
    let checkpoint: VideoProcessingCheckpoint = {};
    let handedOffToClipUploads = false;

    const workDir = await createProcessingWorkDir('promptshorts-');
    let inputPath: string;
    const audioPath = join(workDir, 'audio.mp3');

    let leaseLost = false;
    let heartbeat: ReturnType<typeof setInterval> | undefined;

    let heartbeatInProgress = false;
    let heartbeatPromise: Promise<void> | null = null;

    try {
      const video = await this.prisma.video.findFirst({
        where: {
          id: job.data.videoId,
          sourceKey: job.data.sourceKey,
        },
      });

      if (!video) {
        this.logger.warn({
          message: 'Video no longer exists. Skipping processing.',
          videoId: job.data.videoId,
        });
        return;
      }

      if (video.deletedAt) {
        this.logger.warn({
          message: 'Video already deleted. Skipping processing.',
          videoId: video.id,
        });
        return;
      }

      if (video.status === 'COMPLETED') {
        this.logger.log({
          message: 'Video already completed. Skipping processing.',
          videoId: video.id,
        });
        return;
      }

      if (
        video.processingCheckpoint &&
        typeof video.processingCheckpoint === 'object' &&
        !Array.isArray(video.processingCheckpoint)
      ) {
        checkpoint =
          video.processingCheckpoint as unknown as VideoProcessingCheckpoint;
      }

      this.logger.log({
        message: 'Processing checkpoint loaded.',
        videoId: job.data.videoId,
        checkpointSections: Object.keys(checkpoint),
      });

      const now = new Date();

      const claim = await this.prisma.video.updateMany({
        where: {
          id: job.data.videoId,
          deletedAt: null,
          OR: [
            { status: 'PENDING' },
            { status: 'FAILED' },
            {
              status: 'PROCESSING',
              processingLeaseExpiresAt: {
                lte: now,
              },
            },
          ],
        },
        data: {
          status: 'PROCESSING',
          processingJobId: String(job.id),
          processingStartedAt: now,
          processingEndedAt: null,
          processingToken,
          processingLeaseExpiresAt: new Date(now.getTime() + 2 * 60 * 1000),
        },
      });

      if (claim.count === 0) {
        const latestVideo = await this.prisma.video.findUnique({
          where: {
            id: job.data.videoId,
          },
        });

        if (!latestVideo || latestVideo.deletedAt) {
          this.logger.warn({
            message:
              'Video no longer exists or was deleted. Skipping processing.',
            videoId: job.data.videoId,
          });
          return;
        }

        if (latestVideo.status === 'COMPLETED') {
          this.logger.log({
            message: 'Video already completed. Skipping processing.',
            videoId: job.data.videoId,
          });
          return;
        }

        // A previous attempt may have successfully handed the video to
        // clip uploads, then failed during its final completion check.
        // Reconcile that state without acquiring another main-worker lease.
        const alreadyHandedOff =
          latestVideo.status === 'PROCESSING' &&
          latestVideo.processingJobId === null &&
          latestVideo.processingToken === null &&
          latestVideo.processingLeaseExpiresAt === null;

        if (alreadyHandedOff) {
          const pendingClips = await this.prisma.clip.count({
            where: {
              videoId: job.data.videoId,
              status: 'UPLOADING',
            },
          });

          if (pendingClips === 0) {
            const completion = await this.prisma.video.updateMany({
              where: {
                id: job.data.videoId,
                status: 'PROCESSING',
                processingJobId: null,
                processingToken: null,
                processingLeaseExpiresAt: null,
                deletedAt: null,
              },
              data: {
                status: 'COMPLETED',
                processingEndedAt: new Date(),
              },
            });

            if (completion.count === 1) {
              this.logger.log({
                message: 'Completed video during post-handoff reconciliation.',
                videoId: job.data.videoId,
              });
            }
          } else {
            this.logger.log({
              message:
                'Video already handed off. Clip upload workers will finish processing.',
              videoId: job.data.videoId,
              pendingClips,
            });
          }

          return;
        }

        const currentTime = new Date();

        if (
          latestVideo.status === 'PROCESSING' &&
          latestVideo.processingLeaseExpiresAt &&
          latestVideo.processingLeaseExpiresAt > currentTime
        ) {
          if (!token) {
            throw new Error('BullMQ lock token is unavailable.');
          }

          this.logger.warn({
            message: 'Another worker owns this video. Delaying job.',
            videoId: job.data.videoId,
            jobId: job.id,
          });

          await job.moveToDelayed(Date.now() + 30_000, token);
          throw new DelayedError();
        }

        throw new Error(
          `Could not claim video for processing: ${job.data.videoId}`,
        );
      }

      heartbeat = setInterval(() => {
        if (heartbeatInProgress) return;

        heartbeatInProgress = true;

        heartbeatPromise = (async () => {
          try {
            const renewal = await this.prisma.video.updateMany({
              where: {
                id: job.data.videoId,
                status: 'PROCESSING',
                processingToken,
                processingJobId: String(job.id),
                processingLeaseExpiresAt: {
                  gt: new Date(),
                },
                deletedAt: null,
              },
              data: {
                processingLeaseExpiresAt: new Date(Date.now() + 2 * 60 * 1000),
              },
            });

            if (renewal.count === 0) {
              leaseLost = true;

              this.logger.error({
                message: 'Processing lease lost.',
                videoId: job.data.videoId,
                jobId: job.id,
              });

              if (heartbeat) clearInterval(heartbeat);
            }
          } catch (error) {
            this.logger.warn({
              message: 'Temporary heartbeat renewal failure.',
              videoId: job.data.videoId,
              jobId: job.id,
              error:
                error instanceof Error
                  ? {
                      name: error.name,
                      message: error.message,
                      stack: error.stack,
                    }
                  : String(error),
            });
          } finally {
            heartbeatInProgress = false;
          }
        })();
      }, 30_000);

      const assertLeaseOwnership = async () => {
        if (leaseLost) {
          throw new Error(`Processing lease lost: ${job.data.videoId}`);
        }

        const ownedVideo = await this.prisma.video.findFirst({
          where: {
            id: job.data.videoId,
            status: 'PROCESSING',
            processingJobId: String(job.id),
            processingToken,
            processingLeaseExpiresAt: {
              gt: new Date(),
            },
            deletedAt: null,
          },
          select: {
            id: true,
          },
        });

        if (!ownedVideo) {
          leaseLost = true;
          throw new Error(
            `Processing lease no longer owned: ${job.data.videoId}`,
          );
        }
      };

      await assertLeaseOwnership();

      // 1. Get the shared cached source file.
      if (!job.data.sourceFileId) {
        throw new Error(`Missing sourceFileId for video: ${job.data.videoId}`);
      }

      const cachedSource = await this.sourceCache.getOrCreate(
        job.data.sourceFileId,
        job.data.sourceKey,
        workDir,
      );

      inputPath = cachedSource.filePath;

      await assertLeaseOwnership();

      const sourceHash = cachedSource.sourceHash;
      const sourceMetadata = cachedSource.metadata;

      // Reconcile the provisional reservation against the actual source duration.
      // This must happen before transcription, crop generation, or AI processing.
      const durationAdjustment =
        await this.subscriptionService.reconcileProcessingDuration(
          job.data.videoId,
          sourceMetadata.durationSeconds,
        );

      if (durationAdjustment) {
        this.logger.log({
          message:
            'Processing allowance reconciled with actual source duration.',
          videoId: job.data.videoId,
          actualDurationSeconds: Math.ceil(sourceMetadata.durationSeconds),
          adjustmentSeconds: durationAdjustment.processingSeconds,
        });
      }

      // Persist the actual source hash on this video.
      const updatedVideo = await this.prisma.video.updateMany({
        where: {
          id: job.data.videoId,
          status: 'PROCESSING',
          processingToken,
          processingJobId: String(job.id),
          processingLeaseExpiresAt: {
            gt: new Date(),
          },
          deletedAt: null,
        },
        data: {
          sourceHash,
        },
      });

      if (updatedVideo.count !== 1) {
        throw new Error(
          `Could not save source hash because processing ownership was lost: ${job.data.videoId}`,
        );
      }

      this.logger.log({
        message: 'Shared source cache retrieved successfully.',
        videoId: job.data.videoId,
        sourceHash,
        durationSeconds: sourceMetadata.durationSeconds,
      });

      // 2. Get or generate the shared transcript.
      const transcript = await this.getOrCreateTranscript(
        sourceHash,
        job.data.videoId,
        inputPath,
        audioPath,
        sourceMetadata.durationSeconds,
        assertLeaseOwnership,
        checkpoint.transcription,
      );

      const words = transcript.words;

      let selection: NonNullable<VideoProcessingCheckpoint['clipSelection']>;

      if (checkpoint.clipSelection) {
        this.logger.log({
          message: 'Restoring clip selection from database checkpoint.',
          videoId: job.data.videoId,
          clipCount: checkpoint.clipSelection.clips.length,
        });

        selection = checkpoint.clipSelection;
      } else {
        this.logger.log({
          message: 'No clip selection checkpoint found. Starting AI selection.',
          videoId: job.data.videoId,
        });

        selection = await this.clipSelection.selectClips(
          job.data.prompt,
          words,
          transcript.sourceDuration,
        );

        checkpoint.clipSelection = selection;

        const savedCheckpoint = await this.prisma.video.updateMany({
          where: {
            id: job.data.videoId,
            status: 'PROCESSING',
            processingJobId: String(job.id),
            processingToken,
            processingLeaseExpiresAt: {
              gt: new Date(),
            },
            deletedAt: null,
          },
          data: {
            processingCheckpoint: JSON.parse(JSON.stringify(checkpoint)),
          },
        });

        if (savedCheckpoint.count === 0) {
          throw new Error(
            `Could not save clip selection checkpoint because processing ownership was lost: ${job.data.videoId}`,
          );
        }

        this.logger.log({
          message: 'Clip selection checkpoint saved successfully.',
          videoId: job.data.videoId,
          clipCount: selection.clips.length,
        });
      }

      this.logger.log({
        message: 'AI clip selection completed.',
        videoId: job.data.videoId,
        clipCount: selection.clips.length,
      });

      // 3. Complete immediately when AI finds no suitable clips.
      if (selection.clips.length === 0) {
        this.logger.warn({
          message: 'No suitable clips were found by AI.',
          videoId: job.data.videoId,
        });

        await assertLeaseOwnership();

        const completion = await this.prisma.video.updateMany({
          where: {
            id: job.data.videoId,
            status: 'PROCESSING',
            processingJobId: String(job.id),
            processingToken,
            processingLeaseExpiresAt: {
              gt: new Date(),
            },
            deletedAt: null,
          },
          data: {
            status: 'COMPLETED',
            processingEndedAt: new Date(),
            processingJobId: null,
            processingToken: null,
            processingLeaseExpiresAt: null,
          },
        });

        if (completion.count === 0) {
          throw new Error(
            `Could not complete video because processing ownership was lost: ${job.data.videoId}`,
          );
        }

        return;
      }

      const cropTimeline = await this.getOrCreateCropTimeline(
        sourceHash,
        job.data.videoId,
        inputPath,
        workDir,
        assertLeaseOwnership,
      );

      this.logger.log({
        message: 'Dynamic crop timeline ready.',
        videoId: job.data.videoId,
      });

      // 4. Create clip records and enqueue independent upload jobs.
      for (const [index, clip] of selection.clips.entries()) {
        const clipNumber = index + 1;

        const clipKey = `videos/${job.data.videoId}/attempts/${processingToken}/clips/clip-${String(clipNumber).padStart(3, '0')}.mp4`;

        await assertLeaseOwnership();

        const clipRecord = await this.prisma.$transaction(async (tx) => {
          const ownership = await tx.video.updateMany({
            where: {
              id: job.data.videoId,
              status: 'PROCESSING',
              processingJobId: String(job.id),
              processingToken,
              processingLeaseExpiresAt: {
                gt: new Date(),
              },
              deletedAt: null,
            },
            data: {
              processingLeaseExpiresAt: new Date(Date.now() + 2 * 60 * 1000),
            },
          });

          if (ownership.count === 0) {
            leaseLost = true;
            throw new Error(
              `Processing ownership lost before preparing clip: ${job.data.videoId}`,
            );
          }

          return tx.clip.upsert({
            where: {
              videoId_clipIndex: {
                videoId: job.data.videoId,
                clipIndex: clipNumber,
              },
            },
            create: {
              videoId: job.data.videoId,
              clipIndex: clipNumber,
              title: clip.title,
              reason: clip.reason,
              startTime: clip.start,
              endTime: clip.end,
              duration: clip.end - clip.start,
              storageKey: clipKey,
              status: 'UPLOADING',
            },
            update: {
              title: clip.title,
              reason: clip.reason,
              startTime: clip.start,
              endTime: clip.end,
              duration: clip.end - clip.start,
              storageKey: clipKey,
              status: 'UPLOADING',
            },
            select: {
              id: true,
            },
          });
        });

        await this.clipUploadQueue.add(
          'upload-clip',
          {
            clipId: clipRecord.id,
            expectedStorageKey: clipKey,
          },
          {
            jobId: `${clipRecord.id}-${processingToken}`,
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 5000,
            },
            removeOnComplete: 100,
            removeOnFail: 500,
          },
        );

        this.logger.log({
          message: 'Clip upload job queued.',
          videoId: job.data.videoId,
          clipId: clipRecord.id,
          clipNumber,
        });
      }

      // 5. Release the main processing lease only after every upload job
      // has been successfully enqueued.
      const released = await this.prisma.video.updateMany({
        where: {
          id: job.data.videoId,
          status: 'PROCESSING',
          processingJobId: String(job.id),
          processingToken,
          processingLeaseExpiresAt: {
            gt: new Date(),
          },
          deletedAt: null,
        },
        data: {
          processingJobId: null,
          processingToken: null,
          processingLeaseExpiresAt: null,
        },
      });

      if (released.count === 0) {
        throw new Error(
          `Could not release processing lease: ${job.data.videoId}`,
        );
      }

      // From this point onward, clip-upload workers own completion.
      // Never mark this video FAILED or refund its allowance if a later
      // reconciliation query fails.
      handedOffToClipUploads = true;

      // Upload jobs may already have completed during the handoff.
      // If this check fails, BullMQ retries the job. The retry detects
      // the released lease and reconciles without reclaiming it.
      const pendingClips = await this.prisma.clip.count({
        where: {
          videoId: job.data.videoId,
          status: 'UPLOADING',
        },
      });

      if (pendingClips === 0) {
        await this.prisma.video.updateMany({
          where: {
            id: job.data.videoId,
            status: 'PROCESSING',
            processingJobId: null,
            processingToken: null,
            processingLeaseExpiresAt: null,
            deletedAt: null,
          },
          data: {
            status: 'COMPLETED',
            processingEndedAt: new Date(),
          },
        });
      }

      this.logger.log({
        message: 'Clip upload jobs queued. Main processing lease released.',
        videoId: job.data.videoId,
        jobId: job.id,
        clipCount: selection.clips.length,
        pendingClips,
      });
    } catch (error) {
      if (error instanceof DelayedError) {
        throw error;
      }

      this.logger.error({
        message: 'Video processing failed.',
        videoId: job.data.videoId,
        jobId: job.id,
        attempt: job.attemptsMade + 1,
        handedOffToClipUploads,
        error:
          error instanceof Error
            ? {
                name: error.name,
                message: error.message,
                stack: error.stack,
              }
            : String(error),
      });

      // Once handed off, the clip-upload queue owns the remaining work.
      // Do not mark FAILED, clear another worker's state, or refund usage.
      // Throwing allows BullMQ to retry; the retry reconciles the handoff.
      if (handedOffToClipUploads) {
        throw error;
      }

      const isFinalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);

      const failureUpdate = await this.prisma.video.updateMany({
        where: {
          id: job.data.videoId,
          status: 'PROCESSING',
          processingJobId: String(job.id),
          processingToken,
          deletedAt: null,
        },
        data: {
          status: 'FAILED',
          processingEndedAt: new Date(),
          processingJobId: null,
          processingToken: null,
          processingLeaseExpiresAt: null,
        },
      });

      if (isFinalAttempt && failureUpdate.count === 1) {
        try {
          await this.subscriptionService.refundProcessingAllowance(
            job.data.videoId,
          );
        } catch (refundError) {
          this.logger.error({
            message: 'Failed to refund processing allowance.',
            videoId: job.data.videoId,
            error:
              refundError instanceof Error
                ? refundError.message
                : String(refundError),
          });
        }
      }

      throw error;
    } finally {
      if (heartbeat) {
        clearInterval(heartbeat);
      }

      if (heartbeatPromise) {
        await heartbeatPromise;
      }

      await rm(workDir, {
        recursive: true,
        force: true,
      });

      this.logger.log({
        message: 'Temporary files cleaned up.',
        videoId: job.data.videoId,
      });
    }
  }
}
