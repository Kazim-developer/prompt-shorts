import { Module } from '@nestjs/common';
import { ClipSelectionService } from './clip-selection.service.js';

@Module({
  providers: [ClipSelectionService],
  exports: [ClipSelectionService],
})
export class ClipSelectionModule {}
