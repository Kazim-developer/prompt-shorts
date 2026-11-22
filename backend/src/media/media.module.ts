import { Module } from '@nestjs/common';
import { MediaService } from './media.service.js';
import { ConfigService } from '@nestjs/config';

@Module({
  providers: [
    MediaService,
    {
      provide: ConfigService,
      useFactory: () => {
        return new ConfigService(process.env);
      },
    },
  ],
  exports: [MediaService],
})
export class MediaModule {}
