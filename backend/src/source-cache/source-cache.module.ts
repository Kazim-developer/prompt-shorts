import { Module } from '@nestjs/common';
import { SourceCacheService } from './source-cache.service.js';
import { StorageModule } from '../storage/storage.module.js';
import { MediaModule } from '../media/media.module.js';

@Module({
  imports: [StorageModule, MediaModule],
  providers: [SourceCacheService],
  exports: [SourceCacheService],
})
export class SourceCacheModule {}
