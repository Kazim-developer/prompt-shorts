import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('video-processing', {
  concurrency: 2,
})
export class VideoProcessingProcessor extends WorkerHost {
  async process(job: Job<{ videoId: string }>): Promise<void> {
    console.log(`Processing video: ${job.data.videoId}`);
    console.log(`Job ID: ${job.id}`);

    // Actual video-processing pipeline will be implemented later.
    await new Promise((resolve) => setTimeout(resolve, 3000));

    console.log(`Finished processing video: ${job.data.videoId}`);
  }
}
