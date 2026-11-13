import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { R2StorageService } from '../storage/r2-storage.service.js';
import { MediaService } from '../media/media.service.js';

import { OpenAIService } from '../openai/openai.service.js';

@Processor('video-processing', {
  concurrency: 2,
})
export class VideoProcessingProcessor extends WorkerHost {
  constructor(
    private readonly storage: R2StorageService,
    private readonly media: MediaService,
    private readonly openAI: OpenAIService,
  ) {
    super();
  }

  async process(
    job: Job<{ videoId: string; sourceKey: string }>,
  ): Promise<void> {
    console.log(`Processing video: ${job.data.videoId}`);
    console.log(`Job ID: ${job.id}`);

    const workDir = await mkdtemp(join(tmpdir(), 'promptshorts-'));

    const inputPath = join(workDir, 'source-video.mp4');
    const outputPath = join(workDir, 'clip-001.mp4');

    const audioPath = join(workDir, 'audio.mp3');

    try {
      // 1. Download source video from R2
      await this.storage.downloadFile(job.data.sourceKey, inputPath);

      console.log('Source video downloaded successfully.');

      // 2. Inspect source video
      const sourceMetadata = await this.media.getVideoMetadata(inputPath);

      console.log('Source video metadata:', sourceMetadata);

      await this.media.extractAudio(inputPath, audioPath);
      console.log('Audio extracted successfully.');

      const transcription = await this.openAI.transcribeAudio(audioPath);

      console.log('Transcription completed successfully.');
      console.log('Detected language:', transcription.language);
      console.log('Transcript:', transcription.text);
      console.log('Timestamped segments:', transcription.segments);
      console.log('Word timestamps:', transcription.words);

      // 3. Extract a 5-second clip (2s to 7s)
      await this.media.extractClip(inputPath, outputPath, 2, 7);

      console.log('Clip extracted successfully.');

      // 4. Inspect extracted clip
      const clipMetadata = await this.media.getVideoMetadata(outputPath);

      console.log('Extracted clip metadata:', clipMetadata);

      // Upload extracted clip to R2
      const clipBuffer = await readFile(outputPath);

      const clipKey = `videos/${job.data.videoId}/clips/clip-001.mp4`;

      await this.storage.uploadFile(clipKey, clipBuffer, 'video/mp4');

      console.log('Extracted clip uploaded to R2:', clipKey);

      // Verify uploaded clip
      const uploaded = await this.storage.fileExists(clipKey);

      if (!uploaded) {
        throw new Error('Extracted clip upload verification failed.');
      }

      console.log('R2 clip upload verified successfully.');

      console.log(`Finished processing video: ${job.data.videoId}`);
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
