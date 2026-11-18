import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

import { zodTextFormat } from 'openai/helpers/zod';
import {
  ClipSelectionSchema,
  type ClipSelection,
} from './clip-selection.schema.js';

import type { TranscriptionWord } from '../transcription/transcription.types.js';

@Injectable()
export class ClipSelectionService {
  private readonly client: OpenAI;

  constructor(private readonly configService: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.configService.getOrThrow<string>('OPENAI_API_KEY'),
    });
  }

  async selectClips(
    prompt: string,
    words: TranscriptionWord[],
    videoDuration: number,
  ): Promise<ClipSelection> {
    const response = await this.client.responses.parse({
      model: 'gpt-4.1',
      input: [
        {
          role: 'system',
          content: `
You are an expert video editor specializing in finding engaging
short-form video moments.

Your task is to identify the best moments in a video based on
the user's instructions and timestamped transcript.

Rules:
- Select only moments supported by the transcript.
- Choose meaningful and engaging moments.
- Each clip must be between 5 and 60 seconds.
- Return no more than 5 clips.
- Use timestamps in seconds.
- Start and end timestamps must be within the video duration.
- Use the supplied word timestamps to determine clip boundaries.
- Do not invent dialogue or events.
- If no suitable moments exist, return an empty clips array.
    `,
        },
        {
          role: 'user',
          content: `
User's request:
${prompt}

Video duration:
${videoDuration} seconds

Timestamped transcript:
${JSON.stringify(words)}
    `,
        },
      ],
      text: {
        format: zodTextFormat(ClipSelectionSchema, 'clip_selection'),
      },
    });

    if (!response.output_parsed) {
      throw new Error('AI failed to return a valid clip selection.');
    }

    const selection = response.output_parsed;

    for (const clip of selection.clips) {
      if (
        !Number.isFinite(clip.start) ||
        !Number.isFinite(clip.end) ||
        clip.start < 0 ||
        clip.end <= clip.start ||
        clip.end > videoDuration
      ) {
        throw new Error(
          `AI returned invalid clip timestamps: ${clip.start} - ${clip.end}`,
        );
      }

      const duration = clip.end - clip.start;

      if (duration < 5 || duration > Math.min(60, videoDuration)) {
        throw new Error(
          `AI returned an invalid clip duration: ${duration} seconds`,
        );
      }
    }

    return selection;
  }
}
