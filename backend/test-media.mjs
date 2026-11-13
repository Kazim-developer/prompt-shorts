import dotenv from 'dotenv';
import { readFile } from 'node:fs/promises';
import { R2StorageService } from './dist/storage/r2-storage.service.js';

dotenv.config({ path: '../.env' });

// Create a mock ConfigService
const configService = {
  getOrThrow(key) {
    const value = process.env[key];

    if (!value) {
      throw new Error(`Missing environment variable: ${key}`);
    }

    return value;
  },
};

// Initialize R2 storage service
const storage = new R2StorageService(configService);

// Upload test video
const key = 'test/speech-video.mp4';
const video = await readFile('./test-assets/speech-video.mp4');

await storage.uploadFile(key, video, 'video/mp4');

console.log('1. Test video uploaded successfully.');

// Download test video
const outputPath = './test-assets/downloaded-sample.mp4';

await storage.downloadFile(key, outputPath);

console.log('2. Test video downloaded successfully:', outputPath);
