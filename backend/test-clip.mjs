import { MediaService } from './dist/media/media.service.js';

const mediaService = new MediaService();

const inputPath = './test-assets/sample.mp4';
const outputPath = './test-assets/clip-5-seconds.mp4';

try {
  await mediaService.extractClip(inputPath, outputPath, 2, 7);

  console.log('1. Clip extraction successful');

  const metadata = await mediaService.getVideoMetadata(outputPath);

  console.log('2. Extracted clip metadata:');
  console.log(metadata);
} catch (error) {
  console.error('Clip extraction failed:', error);
  process.exitCode = 1;
}
