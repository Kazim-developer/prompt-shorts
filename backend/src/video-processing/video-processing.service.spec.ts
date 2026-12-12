import { describe, expect, it, vi } from 'vitest';
import { VideoProcessingService } from './video-processing.service.js';

function createHarness(sourceExists: boolean) {
  const events: string[] = [];

  const tx = {
    $executeRaw: vi.fn().mockImplementation(async () => {
      events.push('lock');
      return 1;
    }),
    subscription: {
      findUnique: vi.fn().mockImplementation(async () => {
        events.push('subscription');
        return {
          status: 'ACTIVE',
          currentPeriodStart: new Date('2026-12-01T00:00:00.000Z'),
          currentPeriodEnd: new Date('2027-01-01T00:00:00.000Z'),
          plan: {
            monthlyProcessingSeconds: 3600,
            maxUploadBytes: BigInt(1_000_000_000),
          },
        };
      }),
    },
    subscriptionPlan: {
      findUnique: vi.fn(),
    },
    sourceFile: {
      upsert: vi.fn().mockResolvedValue({
        id: 'source-file-001',
        sourceKey: 'uploads/account-001/source.mp4',
      }),
    },
    usageRecord: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({}),
    },
    video: {
      create: vi.fn().mockImplementation(async () => {
        events.push('video.create');
        return { id: 'test-video-001' };
      }),
    },
  };

  const prisma = {
    $transaction: vi.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) =>
        callback(tx),
    ),
  };

  const storage = {
    fileExists: vi.fn().mockImplementation(async () => {
      events.push('fileExists');
      return sourceExists;
    }),
  };

  const service = new VideoProcessingService(
    {} as never,
    prisma as never,
    storage as never,
    {} as never,
    {} as never,
  );

  const reserve = (
    service as unknown as {
      createVideoWithReservation: (
        accountId: string,
        sourceKey: string,
        originalFileName: string,
        prompt: string,
        durationSeconds: number,
        fileSizeBytes: number,
      ) => Promise<unknown>;
    }
  ).createVideoWithReservation.bind(service);

  return { reserve, tx, storage, events };
}

describe('VideoProcessingService source locking', () => {
  const sourceKey = 'uploads/account-001/source.mp4';

  it('rejects a missing source after acquiring the advisory lock', async () => {
    const { reserve, tx, storage, events } = createHarness(false);

    await expect(
      reserve(
        'account-001',
        sourceKey,
        'source.mp4',
        'Find interesting moments',
        60,
        1024,
      ),
    ).rejects.toThrow('Uploaded video not found in storage');

    expect(tx.$executeRaw).toHaveBeenCalledOnce();
    expect(storage.fileExists).toHaveBeenCalledWith(sourceKey);
    expect(events).toEqual(['lock', 'fileExists']);

    expect(tx.subscription.findUnique).not.toHaveBeenCalled();
    expect(tx.video.create).not.toHaveBeenCalled();
    expect(tx.usageRecord.create).not.toHaveBeenCalled();
  });

  it('acquires the lock and verifies the source before creating a video', async () => {
    const { reserve, tx, storage, events } = createHarness(true);

    await expect(
      reserve(
        'account-001',
        sourceKey,
        'source.mp4',
        'Find interesting moments',
        60,
        1024,
      ),
    ).resolves.toEqual({ id: 'test-video-001' });

    expect(tx.$executeRaw).toHaveBeenCalledOnce();
    expect(storage.fileExists).toHaveBeenCalledWith(sourceKey);

    expect(events.indexOf('lock')).toBeLessThan(events.indexOf('fileExists'));
    expect(events.indexOf('fileExists')).toBeLessThan(
      events.indexOf('video.create'),
    );

    expect(tx.sourceFile.upsert).toHaveBeenCalledOnce();
    expect(tx.video.create).toHaveBeenCalledOnce();
    expect(tx.usageRecord.create).toHaveBeenCalledOnce();
  });
});
