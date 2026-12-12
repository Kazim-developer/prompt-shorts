import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { R2StorageService } from '../storage/r2-storage.service.js';
import { MediaService } from '../media/media.service.js';

import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { setInterval, clearInterval } from 'node:timers';

const LEASE_DURATION_MS = 120_000;
const HEARTBEAT_INTERVAL_MS = 30_000;
const WAIT_INTERVAL_MS = 2_000;

export interface CachedSource {
  filePath: string;
  sourceHash: string;
  fileSizeBytes: number;
  metadata: Awaited<ReturnType<MediaService['getVideoMetadata']>>;
}

@Injectable()
export class SourceCacheService {
  private readonly logger = new Logger(SourceCacheService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: R2StorageService,
    private readonly media: MediaService,
  ) {}

  private parseVideoMetadata(value: unknown): CachedSource['metadata'] {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Cached source metadata is invalid');
    }

    const metadata = value as Record<string, unknown>;

    const durationSeconds = metadata.durationSeconds;
    const width = metadata.width;
    const height = metadata.height;
    const codec = metadata.codec;
    const frameRate = metadata.frameRate;

    if (
      typeof durationSeconds !== 'number' ||
      !Number.isFinite(durationSeconds) ||
      durationSeconds <= 0 ||
      typeof width !== 'number' ||
      !Number.isFinite(width) ||
      width <= 0 ||
      typeof height !== 'number' ||
      !Number.isFinite(height) ||
      height <= 0 ||
      typeof codec !== 'string' ||
      (typeof frameRate !== 'number' && frameRate !== null) ||
      (typeof frameRate === 'number' &&
        (!Number.isFinite(frameRate) || frameRate <= 0))
    ) {
      throw new Error('Cached source metadata has an invalid structure');
    }

    return {
      durationSeconds,
      width,
      height,
      codec,
      frameRate,
    };
  }

  async getOrCreate(
    sourceFileId: string,
    sourceKey: string,
    workDir: string,
  ): Promise<CachedSource> {
    await mkdir(workDir, { recursive: true });

    const filePath = join(workDir, 'source-cache.source');

    while (true) {
      const sourceFile = await this.prisma.sourceFile.findUnique({
        where: { id: sourceFileId },
      });

      if (!sourceFile || sourceFile.sourceKey !== sourceKey) {
        throw new NotFoundException('Source file record not found');
      }

      if (
        sourceFile.cacheStatus === 'READY' &&
        sourceFile.cachedObjectKey &&
        sourceFile.sourceHash &&
        sourceFile.duration !== null &&
        Number.isFinite(sourceFile.duration) &&
        sourceFile.duration > 0 &&
        sourceFile.fileSizeBytes !== null &&
        sourceFile.videoMetadata
      ) {
        try {
          const expectedSize = Number(sourceFile.fileSizeBytes);

          if (!Number.isSafeInteger(expectedSize) || expectedSize <= 0) {
            throw new Error('Cached source size is invalid');
          }

          if (!(await this.storage.fileExists(sourceFile.cachedObjectKey))) {
            throw new Error('Cached source object is missing from R2');
          }

          const actualSize = await this.storage.getFileSize(
            sourceFile.cachedObjectKey,
          );

          if (actualSize !== expectedSize) {
            throw new Error('Cached source object size is invalid');
          }

          await this.storage.downloadFile(sourceFile.cachedObjectKey, filePath);

          const fileStats = await stat(filePath);

          if (!fileStats.isFile() || fileStats.size !== expectedSize) {
            throw new Error('Downloaded cached source is invalid');
          }

          const metadata = this.parseVideoMetadata(sourceFile.videoMetadata);

          this.logger.log(`Source cache reused from R2: ${sourceFileId}`);

          return {
            filePath,
            sourceHash: sourceFile.sourceHash,
            fileSizeBytes: expectedSize,
            metadata,
          };
        } catch (error) {
          await rm(filePath, { force: true }).catch(() => undefined);

          this.logger.warn(
            `R2 source cache unavailable; rebuilding ${sourceFileId}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }

      const token = randomUUID();
      const now = new Date();

      const claimed = await this.prisma.sourceFile.updateMany({
        where: {
          id: sourceFileId,
          OR: [
            {
              cacheStatus: 'PROCESSING',
              OR: [{ leaseExpiresAt: null }, { leaseExpiresAt: { lt: now } }],
            },
            { cacheStatus: 'READY' },
          ],
        },
        data: {
          cacheStatus: 'PROCESSING',
          processingToken: token,
          leaseExpiresAt: new Date(now.getTime() + LEASE_DURATION_MS),
        },
      });

      if (claimed.count === 0) {
        await new Promise((resolve) => setTimeout(resolve, WAIT_INTERVAL_MS));
        continue;
      }

      return this.downloadAndPublish(sourceFileId, sourceKey, token, filePath);
    }
  }

  private async downloadAndPublish(
    sourceFileId: string,
    sourceKey: string,
    token: string,
    filePath: string,
  ): Promise<CachedSource> {
    let leaseLost = false;
    let heartbeatPromise: Promise<void> = Promise.resolve();

    const heartbeat = setInterval(() => {
      heartbeatPromise = heartbeatPromise.then(async () => {
        if (leaseLost) return;

        try {
          const result = await this.prisma.sourceFile.updateMany({
            where: {
              id: sourceFileId,
              cacheStatus: 'PROCESSING',
              processingToken: token,
            },
            data: {
              leaseExpiresAt: new Date(Date.now() + LEASE_DURATION_MS),
            },
          });

          if (result.count !== 1) {
            leaseLost = true;
            this.logger.warn(`Source cache lease lost: ${sourceFileId}`);
          }
        } catch (error) {
          leaseLost = true;
          this.logger.error(
            `Source cache heartbeat failed: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      });
    }, HEARTBEAT_INTERVAL_MS);

    heartbeat.unref();

    try {
      const expectedSize = await this.storage.getFileSize(sourceKey);

      await this.storage.downloadFile(sourceKey, filePath);

      await this.media.validateVideoIntegrity(filePath);

      const metadata = await this.media.getVideoMetadata(filePath);

      if (
        !Number.isFinite(metadata.durationSeconds) ||
        metadata.durationSeconds <= 0
      ) {
        throw new Error('Downloaded source has an invalid duration');
      }

      const fileStats = await stat(filePath);

      if (
        !fileStats.isFile() ||
        !Number.isSafeInteger(fileStats.size) ||
        fileStats.size <= 0 ||
        fileStats.size !== expectedSize
      ) {
        throw new Error(
          'Downloaded source file size does not match R2 storage',
        );
      }

      const sourceHash = await this.calculateSourceHash(filePath);

      await heartbeatPromise;

      if (leaseLost) {
        throw new Error('Source cache lease was lost during download');
      }

      const stillOwner = await this.prisma.sourceFile.updateMany({
        where: {
          id: sourceFileId,
          cacheStatus: 'PROCESSING',
          processingToken: token,
        },
        data: {
          leaseExpiresAt: new Date(Date.now() + LEASE_DURATION_MS),
        },
      });

      if (stillOwner.count !== 1) {
        leaseLost = true;
        throw new Error('Source cache lease was lost during download');
      }

      // Each source record gets its own immutable cache object.
      const cachedObjectKey = `source-cache/${sourceFileId}/${sourceHash}.source`;

      // Stream the local disk file into R2. Do not load it into a Buffer.
      await this.storage.uploadFileFromPath(
        cachedObjectKey,
        filePath,
        'application/octet-stream',
        fileStats.size,
      );

      await heartbeatPromise;

      if (leaseLost) {
        throw new Error('Source cache lease was lost during upload');
      }

      const published = await this.prisma.sourceFile.updateMany({
        where: {
          id: sourceFileId,
          cacheStatus: 'PROCESSING',
          processingToken: token,
        },
        data: {
          sourceHash,
          duration: metadata.durationSeconds,
          fileSizeBytes: BigInt(fileStats.size),
          cachedObjectKey,
          videoMetadata: {
            durationSeconds: metadata.durationSeconds,
            width: metadata.width,
            height: metadata.height,
            codec: metadata.codec,
            frameRate: metadata.frameRate,
          },
          cacheStatus: 'READY',
          processingToken: null,
          leaseExpiresAt: null,
        },
      });

      if (published.count !== 1) {
        throw new Error('Source cache lease was lost during publication');
      }

      this.logger.log(`Source cached successfully in R2: ${sourceFileId}`);

      return {
        filePath,
        sourceHash,
        fileSizeBytes: fileStats.size,
        metadata,
      };
    } catch (error) {
      await rm(filePath, { force: true }).catch(() => undefined);

      await this.prisma.sourceFile
        .updateMany({
          where: {
            id: sourceFileId,
            cacheStatus: 'PROCESSING',
            processingToken: token,
          },
          data: {
            processingToken: null,
            leaseExpiresAt: null,
          },
        })
        .catch((releaseError: unknown) => {
          this.logger.error(
            `Could not release source cache lease: ${
              releaseError instanceof Error
                ? releaseError.message
                : String(releaseError)
            }`,
          );
        });

      throw error;
    } finally {
      clearInterval(heartbeat);
      await heartbeatPromise.catch(() => undefined);
    }
  }

  private async calculateSourceHash(filePath: string): Promise<string> {
    const hash = createHash('sha256');

    for await (const chunk of createReadStream(filePath)) {
      hash.update(chunk);
    }

    return hash.digest('hex');
  }
}
