import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, DelayedError } from 'bullmq';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { R2StorageService } from '../../storage/r2-storage.service.js';
import { MediaService } from '../../media/media.service.js';

import { OpenAIService } from '../../openai/openai.service.js';
import { ClipSelectionService } from '../../clip-selection/clip-selection.service.js';
import { PrismaService } from '../../database/prisma.service.js';
import { DeepgramService } from '../../deepgram/deepgram.service.js';

import type { TranscriptionWord } from 'openai/resources/audio/transcriptions.mjs';
import { writeFile } from 'node:fs/promises';

import { setInterval, clearInterval } from 'node:timers';

import { randomUUID } from 'node:crypto';
import { SubscriptionService } from '../../subscription/subscription.service.js';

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
  cropTimeline?: Awaited<ReturnType<MediaService['generateCropTimeline']>>;
};

@Processor('video-processing', {
  concurrency: 2,
})
export class VideoProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoProcessingProcessor.name);

  constructor(
    private readonly storage: R2StorageService,
    private readonly media: MediaService,
    private readonly openAI: OpenAIService,
    private readonly clipSelection: ClipSelectionService,
    private readonly prisma: PrismaService,
    private readonly deepgram: DeepgramService,
    private readonly subscriptionService: SubscriptionService,
  ) {
    super();
  }

  async process(
    job: Job<{
      videoId: string;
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

    const workDir = await mkdtemp(join(tmpdir(), 'promptshorts-'));

    const inputPath = join(workDir, 'source-video.mp4');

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

        const now = new Date();

        if (
          latestVideo.status === 'PROCESSING' &&
          latestVideo.processingLeaseExpiresAt &&
          latestVideo.processingLeaseExpiresAt > now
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
        if (heartbeatInProgress) {
          return;
        }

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
              clearInterval(heartbeat);
            }
          } catch (error) {
            this.logger.warn({
              message: 'Temporary heartbeat renewal failure.',
              videoId: job.data.videoId,
              jobId: job.id,
              error: error instanceof Error ? error.message : String(error),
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

        const video = await this.prisma.video.findFirst({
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

        if (!video) {
          leaseLost = true;
          throw new Error(
            `Processing lease no longer owned: ${job.data.videoId}`,
          );
        }
      };

      await assertLeaseOwnership();

      // 1. Download source video from R2
      await this.storage.downloadFile(job.data.sourceKey, inputPath);

      this.logger.log({
        message: 'Source video downloaded successfully.',
        videoId: job.data.videoId,
      });

      // 2. Inspect source video
      const sourceMetadata = await this.media.getVideoMetadata(inputPath);

      this.logger.log({
        message: 'Source video metadata inspected.',
        videoId: job.data.videoId,
        durationSeconds: sourceMetadata.durationSeconds,
      });

      let words: TranscriptionWord[];

      if (checkpoint.transcription) {
        this.logger.log({
          message: 'Restoring transcription from database checkpoint.',
          videoId: job.data.videoId,
          wordCount: checkpoint.transcription.words.length,
        });

        words = checkpoint.transcription.words;
      } else {
        this.logger.log({
          message: 'No transcription checkpoint found. Starting transcription.',
          videoId: job.data.videoId,
        });

        await this.media.extractAudio(inputPath, audioPath);
        this.logger.log({
          message: 'Audio extracted successfully.',
          videoId: job.data.videoId,
        });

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

          if ('punctuated_word' in word) {
            const punctuatedWord = word.punctuated_word;

            if (typeof punctuatedWord === 'string') {
              text = punctuatedWord;
            }
          }

          return {
            word: text,
            start: word.start,
            end: word.end,
            speaker: word.speaker,
            speakerConfidence: word.speaker_confidence,
          };
        });

        checkpoint.transcription = {
          words,
          sourceDuration: sourceMetadata.durationSeconds,
        };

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
            `Could not save transcription checkpoint because processing ownership was lost: ${job.data.videoId}`,
          );
        }

        this.logger.log({
          message: 'Transcription checkpoint saved successfully.',
          videoId: job.data.videoId,
          wordCount: words.length,
        });
      }

      await mkdir(join(process.cwd(), 'vision/output'), {
        recursive: true,
      });

      await writeFile(
        join(process.cwd(), 'vision/output/transcription.json'),
        JSON.stringify(words, null, 2),
      );

      let selection;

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
          checkpoint.transcription?.sourceDuration ??
            sourceMetadata.durationSeconds,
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

      // 3. Extract and upload AI-selected clips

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

      let cropTimeline: Awaited<
        ReturnType<MediaService['generateCropTimeline']>
      >;

      if (checkpoint.cropTimeline) {
        this.logger.log({
          message: 'Restoring crop timeline from database checkpoint.',
          videoId: job.data.videoId,
        });

        cropTimeline = checkpoint.cropTimeline;
      } else {
        this.logger.log({
          message:
            'No crop timeline checkpoint found. Generating crop timeline.',
          videoId: job.data.videoId,
        });

        cropTimeline = await this.media.generateCropTimeline(
          inputPath,
          workDir,
        );

        checkpoint.cropTimeline = cropTimeline;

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
            `Could not save crop timeline checkpoint because processing ownership was lost: ${job.data.videoId}`,
          );
        }

        this.logger.log({
          message: 'Crop timeline checkpoint saved successfully.',
          videoId: job.data.videoId,
        });
      }

      this.logger.log({
        message: 'Dynamic crop timeline ready.',
        videoId: job.data.videoId,
      });

      const existingClips = await this.prisma.clip.findMany({
        where: {
          videoId: job.data.videoId,
        },
        select: {
          clipIndex: true,
          title: true,
          reason: true,
          startTime: true,
          endTime: true,
          storageKey: true,
          status: true,
        },
      });

      for (const [index, clip] of selection.clips.entries()) {
        const clipNumber = index + 1;

        const clipKey = `videos/${job.data.videoId}/attempts/${processingToken}/clips/clip-${String(clipNumber).padStart(3, '0')}.mp4`;

        const existingClip = existingClips.find(
          (item) =>
            item.clipIndex === clipNumber &&
            item.title === clip.title &&
            item.reason === clip.reason &&
            item.startTime === clip.start &&
            item.endTime === clip.end,
        );

        if (existingClip) {
          const uploaded = await this.storage.fileExists(
            existingClip.storageKey,
          );

          if (uploaded && existingClip.status === 'READY') {
            this.logger.log({
              message: 'Existing clip verified in R2. Skipping extraction.',
              videoId: job.data.videoId,
              clipNumber,
            });

            continue;
          }
        }

        const clipOutputPath = join(
          workDir,
          `clip-${String(clipNumber).padStart(3, '0')}.mp4`,
        );

        this.logger.log({
          message: 'Clip extraction started.',
          videoId: job.data.videoId,
          clipNumber,
          startSeconds: clip.start,
          endSeconds: clip.end,
          durationSeconds: clip.end - clip.start,
        });

        const extractionStartedAt = Date.now();

        await this.media.extractClip(
          inputPath,
          clipOutputPath,
          clip.start,
          clip.end,
          cropTimeline,
        );

        this.logger.log({
          message: 'Clip extraction completed.',
          videoId: job.data.videoId,
          clipNumber,
          durationMs: Date.now() - extractionStartedAt,
        });

        const clipMetadata = await this.media.getVideoMetadata(clipOutputPath);

        this.logger.log({
          message: 'Clip metadata inspected.',
          videoId: job.data.videoId,
          clipNumber,
          durationSeconds: clipMetadata.durationSeconds,
        });

        await assertLeaseOwnership();

        // Create or update the clip record before uploading.
        await this.prisma.$transaction(async (tx) => {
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

          await tx.clip.upsert({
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
          });
        });

        const fileReadStartedAt = Date.now();

        const clipBuffer = await readFile(clipOutputPath);

        this.logger.log({
          message: 'Clip file read completed.',
          videoId: job.data.videoId,
          clipNumber,
          durationMs: Date.now() - fileReadStartedAt,
        });

        await assertLeaseOwnership();

        const uploadStartedAt = Date.now();

        await this.storage.uploadFile(clipKey, clipBuffer, 'video/mp4');

        this.logger.log({
          message: 'Clip R2 upload completed.',
          videoId: job.data.videoId,
          clipNumber,
          durationMs: Date.now() - uploadStartedAt,
        });

        this.logger.log({
          message: 'Clip uploaded to R2.',
          videoId: job.data.videoId,
          clipNumber,
        });

        const verificationStartedAt = Date.now();

        const uploaded = await this.storage.fileExists(clipKey);

        this.logger.log({
          message: 'Clip R2 verification completed.',
          videoId: job.data.videoId,
          clipNumber,
          durationMs: Date.now() - verificationStartedAt,
        });

        if (!uploaded) {
          throw new Error(`Clip ${clipNumber} upload verification failed.`);
        }

        this.logger.log({
          message: 'Clip upload verified successfully.',
          videoId: job.data.videoId,
          clipNumber,
        });

        // Mark the clip READY only after R2 verification.
        await this.prisma.$transaction(async (tx) => {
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
              `Processing ownership lost before marking clip ready: ${job.data.videoId}`,
            );
          }

          await tx.clip.update({
            where: {
              videoId_clipIndex: {
                videoId: job.data.videoId,
                clipIndex: clipNumber,
              },
            },
            data: {
              status: 'READY',
            },
          });
        });

        this.logger.log({
          message: 'Clip marked as READY.',
          videoId: job.data.videoId,
          clipNumber,
        });
      }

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

      this.logger.log({
        message: 'Video processing completed.',
        videoId: job.data.videoId,
        jobId: job.id,
        clipCount: selection.clips.length,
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
        error: error instanceof Error ? error.message : String(error),
      });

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

      // 5. Clean up temporary files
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
