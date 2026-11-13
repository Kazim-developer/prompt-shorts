import { MediaService } from './dist/media/media.service.js';

const media = new MediaService();

const inputPath = './test-assets/sample.mp4';
const outputPath = './test-assets/sample-audio.mp3';

await media.extractAudio(inputPath, outputPath);

console.log('1. Audio extraction successful.');
console.log('Output:', outputPath);
