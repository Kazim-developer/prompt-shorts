import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createPolar, type Polar } from '@polar-sh/sdk/2026-10';

@Injectable()
export class PolarService {
  readonly client: Polar;

  constructor(private readonly configService: ConfigService) {
    const accessToken =
      this.configService.getOrThrow<string>('POLAR_ACCESS_TOKEN');

    const environment = this.configService.get<'sandbox' | 'production'>(
      'POLAR_ENVIRONMENT',
    );

    this.client = createPolar({
      accessToken,
      environment,
    });
  }
}
