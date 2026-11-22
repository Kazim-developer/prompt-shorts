import { DeepgramClient } from '@deepgram/sdk';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream } from 'node:fs';

type DeepgramTranscriptionResponse = Awaited<
  ReturnType<DeepgramClient['listen']['v1']['media']['transcribeFile']>
>;

@Injectable()
export class DeepgramService {
  private readonly client: DeepgramClient;

  constructor(private readonly configService: ConfigService) {
    this.client = new DeepgramClient({
      apiKey: this.configService.getOrThrow<string>('DEEPGRAM_API_KEY'),
    });
  }

  async transcribeAudio(
    audioPath: string,
  ): Promise<DeepgramTranscriptionResponse> {
    const response = await this.client.listen.v1.media.transcribeFile(
      createReadStream(audioPath),
      {
        model: 'nova-3',
        language: 'multi',
        diarize_model: 'latest',
        smart_format: true,
      },
    );

    return response;
  }
}
