import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class VideoProcessingService {
  constructor(
    @InjectQueue('video-processing')
    private readonly videoQueue: Queue,
  ) {}

  async addJob(videoId: string, sourceKey: string, prompt: string) {
    return this.videoQueue.add(
      'process-video',
      { videoId, sourceKey, prompt },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    );
  }
}
