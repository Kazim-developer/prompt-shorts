import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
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
  ): Promise<void> {
    console.log(`Processing video: ${job.data.videoId}`);
    console.log(`Job ID: ${job.id}`);

    const workDir = await mkdtemp(join(tmpdir(), 'promptshorts-'));

    const inputPath = join(workDir, 'source-video.mp4');

    const audioPath = join(workDir, 'audio.mp3');

    console.log('Audio file being transcribed:', audioPath);

    try {
      await this.prisma.video.update({
        where: {
          id: job.data.videoId,
        },
        data: {
          status: 'PROCESSING',
        },
      });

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

      console.log(
        'Deepgram response structure:',
        JSON.stringify(deepgramTranscription, null, 2).slice(0, 10000),
      );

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

        await this.prisma.video.update({
          where: {
            id: job.data.videoId,
          },
          data: {
            status: 'COMPLETED',
          },
        });

        return;
      }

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
        );

        console.log(`Clip ${clipNumber} extracted successfully.`);

        // Inspect extracted clip
        const clipMetadata = await this.media.getVideoMetadata(clipOutputPath);

        console.log(`Clip ${clipNumber} metadata:`, clipMetadata);

        // Upload clip to R2
        const clipBuffer = await readFile(clipOutputPath);

        const clipKey = `videos/${job.data.videoId}/clips/clip-${String(clipNumber).padStart(3, '0')}.mp4`;

        await this.storage.uploadFile(clipKey, clipBuffer, 'video/mp4');

        console.log(`Clip ${clipNumber} uploaded to R2:`, clipKey);

        // Verify uploaded clip
        const uploaded = await this.storage.fileExists(clipKey);

        if (!uploaded) {
          throw new Error(`Clip ${clipNumber} upload verification failed.`);
        }

        console.log(`Clip ${clipNumber} upload verified successfully.`);

        await this.prisma.clip.create({
          data: {
            videoId: job.data.videoId,
            title: clip.title,
            reason: clip.reason,
            startTime: clip.start,
            endTime: clip.end,
            duration: clip.end - clip.start,
            storageKey: clipKey,
          },
        });

        console.log(`Clip ${clipNumber} metadata saved to database.`);
      }

      await this.prisma.video.update({
        where: {
          id: job.data.videoId,
        },
        data: {
          status: 'COMPLETED',
        },
      });

      console.log(`Finished processing video: ${job.data.videoId}`);
    } catch (error) {
      await this.prisma.video.update({
        where: {
          id: job.data.videoId,
        },
        data: {
          status: 'FAILED',
        },
      });

      throw error;
    } finally {
      // 5. Clean up temporary files
      await rm(workDir, {
        recursive: true,
        force: true,
      });

      console.log('Temporary files cleaned up.');
    }
  }
}
