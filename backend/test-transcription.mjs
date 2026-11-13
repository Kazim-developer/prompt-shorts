import dotenv from 'dotenv';
import { OpenAIService } from './dist/openai/openai.service.js';

dotenv.config({ path: '../.env' });

const configService = {
  getOrThrow(key) {
    const value = process.env[key];

    if (!value) {
      throw new Error(`Missing environment variable: ${key}`);
    }

    return value;
  },
};

const openAI = new OpenAIService(configService);

const result = await openAI.transcribeAudio('./test-assets/speech.mp3');

console.log('1. Transcription successful.');
console.log('Detected language:', result.language);
console.log('Duration:', result.duration, 'seconds');

console.log('\nFull transcript:');
console.log(result.text);

console.log('\nTimestamped segments:');
console.log(result.segments);
