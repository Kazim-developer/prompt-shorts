import { writeFile, mkdir } from 'node:fs/promises';

import { DeepgramService } from '../../src/deepgram/deepgram.service.js';
import { MediaService } from '../../src/media/media.service.js';

import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';

import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });

class TranscriptionModule {}

type DeepgramWord = {
  word: string;
  start: number;
  end: number;
  speaker?: number;
  confidence?: number;
};

type DeepgramResult = {
  results?: {
    channels?: Array<{
      alternatives?: Array<{
        words?: DeepgramWord[];
      }>;
    }>;
  };
};

async function main() {
  const config = new ConfigService(process.env);
  const deepgram = new DeepgramService(config);
  const media = new MediaService();

  const videoPath = 'test-assets/podcast.mp4';
  const audioPath = 'vision/output/podcast-audio.mp3';
  const outputPath = 'vision/output/transcription.json';

  await mkdir('vision/output', { recursive: true });

  console.log('Extracting audio...');
  await media.extractAudio(videoPath, audioPath);

  console.log('Transcribing with Deepgram...');
  const response = await deepgram.transcribeAudio(audioPath);

  const transcription = response as unknown as DeepgramResult;

  const words = transcription.results?.channels?.[0]?.alternatives?.[0]?.words;

  if (!words?.length) {
    throw new Error('Deepgram returned no word-level transcription.');
  }

  await writeFile(outputPath, JSON.stringify(words, null, 2));

  console.log(`Transcription saved: ${outputPath}`);
  console.log(`Total words: ${words.length}`);
  console.log('Speakers:', [...new Set(words.map((word) => word.speaker))]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
