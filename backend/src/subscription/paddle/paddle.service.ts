import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment, Paddle } from '@paddle/paddle-node-sdk';

@Injectable()
export class PaddleService {
  readonly client: Paddle;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.getOrThrow<string>('PADDLE_API_KEY');
    const environment = this.configService.get<string>('PADDLE_ENVIRONMENT');

    this.client = new Paddle(apiKey, {
      environment:
        environment === 'sandbox'
          ? Environment.sandbox
          : Environment.production,
    });
  }
}
