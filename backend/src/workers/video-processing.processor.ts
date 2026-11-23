import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, DelayedError } from 'bullmq';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { R2StorageService } from '../storage/r2-storage.service.js';
import { MediaService } from '../media/media.service.js';

import { OpenAIService } from '../openai/openai.service.js';
import { ClipSelectionService } from '../clip-selection/clip-selection.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { DeepgramService } from '../deepgram/deepgram.service.js';

import type { TranscriptionWord } from '../transcription/transcription.types.js';
import { writeFile } from 'node:fs/promises';

import { setInterval, clearInterval } from 'node:timers';

import { randomUUID } from 'node:crypto';

@Processor('video-processing', {
  concurrency: 2,
})
export class VideoProcessingProcessor extends WorkerHost {
  constructor(
    private readonly storage: R2StorageService,
    private readonly media: MediaService,
    private readonly openAI: OpenAIService,
    private readonly clipSelection: ClipSelectionService,
    private readonly prisma: PrismaService,
    private readonly deepgram: DeepgramService,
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
    console.log(`Processing video: ${job.data.videoId}`);
    console.log(`Job ID: ${job.id}`);

    console.log('Attempt:', job.attemptsMade + 1);
    console.log('Maximum attempts:', job.opts.attempts);

    const processingToken = randomUUID();

    const workDir = await mkdtemp(join(tmpdir(), 'promptshorts-'));

    const inputPath = join(workDir, 'source-video.mp4');

    const audioPath = join(workDir, 'audio.mp3');

    console.log('Audio file being transcribed:', audioPath);

    let leaseLost = false;
    let heartbeat: ReturnType<typeof setInterval> | undefined;

    let heartbeatInProgress = false;
    let heartbeatPromise: Promise<void> | null = null;

    try {
      const video = await this.prisma.video.findUnique({
        where: {
          id: job.data.videoId,
        },
      });

      if (!video) {
        throw new Error(`Video not found: ${job.data.videoId}`);
      }

      if (video.deletedAt) {
        console.log(`Video already deleted. Skipping: ${video.id}`);
        return;
      }

      if (video.status === 'COMPLETED') {
        console.log(`Video already completed. Skipping: ${video.id}`);
        return;
      }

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
          console.log(
            `Video no longer exists or was deleted. Skipping: ${job.data.videoId}`,
          );
          return;
        }

        if (latestVideo.status === 'COMPLETED') {
          console.log(`Video already completed. Skipping: ${job.data.videoId}`);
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

          console.log(
            `Another worker owns this video. Delaying job: ${job.data.videoId}`,
          );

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
              console.error(`Processing lease lost: ${job.data.videoId}`);
              clearInterval(heartbeat);
            }
          } catch (error) {
            console.error(
              `Temporary heartbeat renewal failure for video ${job.data.videoId}:`,
              error,
            );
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

      console.log('Source video downloaded successfully.');

      // 2. Inspect source video
      const sourceMetadata = await this.media.getVideoMetadata(inputPath);

      console.log('Source video metadata:', sourceMetadata);

      await this.media.extractAudio(inputPath, audioPath);
      console.log('Audio extracted successfully.');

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

      const words: TranscriptionWord[] = deepgramWords.map((word) => {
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

      await writeFile(
        join(process.cwd(), 'vision/output/transcription.json'),
        JSON.stringify(words, null, 2),
      );

      const selection = await this.clipSelection.selectClips(
        job.data.prompt,
        words,
        sourceMetadata.durationSeconds,
      );

      console.log('AI clip selection completed.');
      console.log('Selected clips:', selection.clips);

      // 3. Extract and upload AI-selected clips

      if (selection.clips.length === 0) {
        console.log('No suitable clips were found by AI.');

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

      const cropTimeline = await this.media.generateCropTimeline(
        inputPath,
        workDir,
      );

      console.log('Dynamic crop timeline generated successfully.');

      await writeFile(
        join(process.cwd(), 'vision', 'debug', 'crop-timeline.json'),
        await readFile(join(workDir, 'crop-timeline.json')),
      );

      await writeFile(
        join(process.cwd(), 'vision', 'debug', 'mouth-timeline.json'),
        await readFile(join(workDir, 'mouth-timeline.json')),
      );

      for (const [index, clip] of selection.clips.entries()) {
        const clipNumber = index + 1;

        const clipOutputPath = join(
          workDir,
          `clip-${String(clipNumber).padStart(3, '0')}.mp4`,
        );

        console.log(`Extracting clip ${clipNumber}:`, {
          start: clip.start,
          end: clip.end,
          duration: clip.end - clip.start,
        });

        await this.media.extractClip(
          inputPath,
          clipOutputPath,
          clip.start,
          clip.end,
          cropTimeline,
        );

        console.log(`Clip ${clipNumber} extracted successfully.`);

        // Inspect extracted clip
        const clipMetadata = await this.media.getVideoMetadata(clipOutputPath);

        console.log(`Clip ${clipNumber} metadata:`, clipMetadata);

        // Upload clip to R2
        const clipBuffer = await readFile(clipOutputPath);

        const clipKey = `videos/${job.data.videoId}/attempts/${processingToken}/clips/clip-${String(clipNumber).padStart(3, '0')}.mp4`;

        await assertLeaseOwnership();

        await this.storage.uploadFile(clipKey, clipBuffer, 'video/mp4');

        console.log(`Clip ${clipNumber} uploaded to R2:`, clipKey);

        // Verify uploaded clip
        const uploaded = await this.storage.fileExists(clipKey);

        if (!uploaded) {
          throw new Error(`Clip ${clipNumber} upload verification failed.`);
        }

        console.log(`Clip ${clipNumber} upload verified successfully.`);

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
              `Processing ownership lost before saving clip metadata: ${job.data.videoId}`,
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
            },
            update: {
              title: clip.title,
              reason: clip.reason,
              startTime: clip.start,
              endTime: clip.end,
              duration: clip.end - clip.start,
              storageKey: clipKey,
            },
          });
        });

        console.log(`Clip ${clipNumber} metadata saved to database.`);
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

      console.log(`Finished processing video: ${job.data.videoId}`);
    } catch (error) {
      if (error instanceof DelayedError) {
        throw error;
      }

      console.error('Video processing failed:', {
        videoId: job.data.videoId,
        jobId: job.id,
        attempt: job.attemptsMade + 1,
        error,
      });

      const isFinalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);

      if (isFinalAttempt) {
        await this.prisma.video.updateMany({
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
      } else {
        await this.prisma.video.updateMany({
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

      console.log('Temporary files cleaned up.');
    }
  }
}
