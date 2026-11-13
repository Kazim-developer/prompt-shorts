import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { createReadStream } from 'node:fs';

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface TranscriptWord {
  word: string;
  start: number;
  end: number;
}

export interface TranscriptionResult {
  text: string;
  language: string;
  duration: number;
  segments: TranscriptSegment[];
  words: TranscriptWord[];
}

@Injectable()
export class OpenAIService {
  private readonly client: OpenAI;

  constructor(private readonly configService: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.configService.getOrThrow<string>('OPENAI_API_KEY'),
    });
  }

  async transcribeAudio(audioPath: string): Promise<TranscriptionResult> {
    const transcription = await this.client.audio.transcriptions.create({
      file: createReadStream(audioPath),
      model: 'whisper-1',
      response_format: 'verbose_json',
      timestamp_granularities: ['segment', 'word'],
    });

    return {
      text: transcription.text,
      language: transcription.language,
      duration: transcription.duration,
      segments: (transcription.segments ?? []).map((segment) => ({
        start: segment.start,
        end: segment.end,
        text: segment.text,
      })),
      words: (transcription.words ?? []).map((word) => ({
        word: word.word,
        start: word.start,
        end: word.end,
      })),
    };
  }
}
