import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client } from '@aws-sdk/client-s3';

import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { DeleteObjectCommand } from '@aws-sdk/client-s3';

import { GetObjectCommand } from '@aws-sdk/client-s3';

import {
  HeadObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
} from '@aws-sdk/client-s3';

import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import type { Readable } from 'node:stream';

@Injectable()
export class R2StorageService {
  private readonly s3Client: S3Client;
  private readonly bucketName: string;

  constructor(private readonly configService: ConfigService) {
    this.bucketName = this.configService.getOrThrow<string>('R2_BUCKET_NAME');

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: this.configService.getOrThrow<string>('R2_ENDPOINT'),
      credentials: {
        accessKeyId: this.configService.getOrThrow<string>('R2_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.getOrThrow<string>(
          'R2_SECRET_ACCESS_KEY',
        ),
      },
    });
  }

  async createPresignedUploadUrl(
    key: string,
    contentType: string,
  ): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      ContentType: contentType,
    });

    return getSignedUrl(this.s3Client, command, {
      expiresIn: 3600,
    });
  }

  async uploadFile(
    key: string,
    file: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: file,
        ContentType: contentType,
      }),
    );
  }

  async uploadFileFromPath(
    key: string,
    filePath: string,
    contentType: string,
    fileSize: number,
  ): Promise<void> {
    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: createReadStream(filePath),
        ContentType: contentType,
        ContentLength: fileSize,
      }),
    );
  }

  async deleteFile(key: string): Promise<void> {
    await this.s3Client.send(
      new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      }),
    );
  }

  async deleteFilesByPrefix(prefix: string): Promise<void> {
    let continuationToken: string | undefined;

    do {
      const response = await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.bucketName,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        }),
      );

      const objects = (response.Contents ?? [])
        .filter((object) => object.Key)
        .map((object) => ({ Key: object.Key! }));

      if (objects.length > 0) {
        const result = await this.s3Client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucketName,
            Delete: {
              Objects: objects,
              Quiet: false,
            },
          }),
        );

        if (result.Errors?.length) {
          throw new Error(
            `Failed to delete ${result.Errors.length} R2 objects`,
          );
        }
      }

      continuationToken = response.NextContinuationToken;
    } while (continuationToken);
  }

  async listFilesByPrefix(
    prefix: string,
  ): Promise<{ key: string; lastModified: Date | undefined }[]> {
    const files: { key: string; lastModified: Date | undefined }[] = [];
    let continuationToken: string | undefined;

    do {
      const response = await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.bucketName,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        }),
      );

      for (const object of response.Contents ?? []) {
        if (object.Key) {
          files.push({
            key: object.Key,
            lastModified: object.LastModified,
          });
        }
      }

      continuationToken = response.NextContinuationToken;
    } while (continuationToken);

    return files;
  }

  async createPresignedDownloadUrl(key: string): Promise<string> {
    const filename = key.split('/').pop()?.replace(/["\\]/g, '_') ?? 'clip.mp4';

    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${filename}"`,
    });

    return getSignedUrl(this.s3Client, command, {
      expiresIn: 3600,
    });
  }

  async createPresignedPreviewUrl(key: string): Promise<string> {
    const filename = key.split('/').pop()?.replace(/["\\]/g, '_') ?? 'clip.mp4';

    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      ResponseContentDisposition: `inline; filename="${filename}"`,
      ResponseContentType: 'video/mp4',
    });

    return getSignedUrl(this.s3Client, command, {
      expiresIn: 3600,
    });
  }

  async getFileSize(key: string): Promise<number> {
    const response = await this.s3Client.send(
      new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      }),
    );

    const fileSize = response.ContentLength;

    if (
      fileSize === undefined ||
      !Number.isSafeInteger(fileSize) ||
      fileSize <= 0
    ) {
      throw new Error(`Invalid file size returned by R2: ${key}`);
    }

    return fileSize;
  }

  async fileExists(key: string): Promise<boolean> {
    try {
      await this.s3Client.send(
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        }),
      );

      return true;
    } catch (error) {
      if (
        error instanceof Error &&
        '$metadata' in error &&
        (error as { $metadata?: { httpStatusCode?: number } }).$metadata
          ?.httpStatusCode === 404
      ) {
        return false;
      }

      throw error;
    }
  }

  async downloadFile(key: string, filePath: string): Promise<void> {
    const response = await this.s3Client.send(
      new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      }),
    );

    if (!response.Body) {
      throw new Error(`File not found in R2: ${key}`);
    }

    await pipeline(response.Body as Readable, createWriteStream(filePath));
  }
}

//? createPresignedUploadUrl()
//* it will upload video directly to R2 from frontend

//? uploadFile()
//* it will upload the clips the AI will generate to R2.
