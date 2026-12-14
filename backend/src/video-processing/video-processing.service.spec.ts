import { describe, expect, it, vi } from 'vitest';
import { VideoProcessingService } from './video-processing.service.js';

const initialPeriodStart = new Date('2026-12-01T00:00:00.000Z');
const initialPeriodEnd = new Date('2027-01-01T00:00:00.000Z');

function createHarness(sourceExists: boolean) {
  const events: string[] = [];

  let periodStart = initialPeriodStart;
  let periodEnd = initialPeriodEnd;
  let videoCounter = 0;
  let sourceCounter = 0;

  const sourceFiles = new Map<string, { id: string; sourceKey: string }>();

  const usageRecords: Array<{
    accountId: string;
    videoId: string | null;
    sourceFileId: string | null;
    chargeAttemptId: string | null;
    monthlyLimitSeconds: number | null;
    type: string;
    processingSeconds: number;
    billingPeriodStart: Date;
    billingPeriodEnd: Date;
    idempotencyKey: string;
  }> = [];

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
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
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
      upsert: vi
        .fn()
        .mockImplementation(
          async ({ where }: { where: { sourceKey: string } }) => {
            let source = sourceFiles.get(where.sourceKey);

            if (!source) {
              sourceCounter += 1;
              source = {
                id: `source-file-${sourceCounter}`,
                sourceKey: where.sourceKey,
              };
              sourceFiles.set(where.sourceKey, source);
            }

            return source;
          },
        ),
    },

    usageRecord: {
      findMany: vi
        .fn()
        .mockImplementation(
          async ({ where }: { where?: Record<string, unknown> }) => {
            return usageRecords.filter((record) => {
              return Object.entries(where ?? {}).every(([field, condition]) => {
                const value = record[field as keyof typeof record];

                if (
                  field === 'billingPeriodStart' ||
                  field === 'billingPeriodEnd'
                ) {
                  const dateValue = value as Date;

                  if (condition instanceof Date) {
                    return dateValue.getTime() === condition.getTime();
                  }

                  if (typeof condition === 'object' && condition !== null) {
                    const filter = condition as {
                      gte?: Date;
                      gt?: Date;
                      lte?: Date;
                      lt?: Date;
                    };

                    if (
                      filter.gte &&
                      dateValue.getTime() < filter.gte.getTime()
                    )
                      return false;

                    if (filter.gt && dateValue.getTime() <= filter.gt.getTime())
                      return false;

                    if (
                      filter.lte &&
                      dateValue.getTime() > filter.lte.getTime()
                    )
                      return false;

                    if (filter.lt && dateValue.getTime() >= filter.lt.getTime())
                      return false;

                    return true;
                  }
                }

                return value === condition;
              });
            });
          },
        ),

      findFirst: vi.fn().mockImplementation(
        async ({
          where,
        }: {
          where: {
            accountId: string;
            sourceFileId: string;
            type: string;
            billingPeriodStart: Date;
            billingPeriodEnd: Date;
          };
        }) =>
          usageRecords.find(
            (record) =>
              record.accountId === where.accountId &&
              record.sourceFileId === where.sourceFileId &&
              record.type === where.type &&
              record.billingPeriodStart.getTime() ===
                where.billingPeriodStart.getTime() &&
              record.billingPeriodEnd.getTime() ===
                where.billingPeriodEnd.getTime(),
          ) ?? null,
      ),

      create: vi
        .fn()
        .mockImplementation(
          async ({ data }: { data: (typeof usageRecords)[number] }) => {
            usageRecords.push(data);
            return data;
          },
        ),
    },

    video: {
      create: vi.fn().mockImplementation(async () => {
        videoCounter += 1;
        events.push('video.create');

        return { id: `test-video-${videoCounter}` };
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

  return {
    reserve,
    tx,
    storage,
    events,
    usageRecords,
    setBillingPeriod(start: Date, end: Date) {
      periodStart = start;
      periodEnd = end;
    },
  };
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
    ).resolves.toEqual({ id: 'test-video-1' });

    expect(tx.$executeRaw).toHaveBeenCalledTimes(2);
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

describe('VideoProcessingService source-level billing', () => {
  const accountId = 'account-001';
  const sourceKey = 'uploads/account-001/source.mp4';

  it('charges only once when the same source and same prompt are extracted twice', async () => {
    const { reserve, usageRecords, tx } = createHarness(true);

    await reserve(
      accountId,
      sourceKey,
      'source.mp4',
      'Find interesting moments',
      720,
      1024,
    );

    await reserve(
      accountId,
      sourceKey,
      'source.mp4',
      'Find interesting moments',
      720,
      1024,
    );

    expect(tx.video.create).toHaveBeenCalledTimes(2);
    expect(tx.sourceFile.upsert).toHaveBeenCalledTimes(2);

    expect(
      usageRecords.filter((record) => record.type === 'CONSUMPTION'),
    ).toHaveLength(1);

    expect(usageRecords[0].processingSeconds).toBe(720);
  });

  it('charges only once when the same source is extracted with different prompts', async () => {
    const { reserve, usageRecords, tx } = createHarness(true);

    await reserve(
      accountId,
      sourceKey,
      'source.mp4',
      'Find interesting moments',
      720,
      1024,
    );

    await reserve(
      accountId,
      sourceKey,
      'source.mp4',
      'Find controversial moments',
      720,
      1024,
    );

    await reserve(
      accountId,
      sourceKey,
      'source.mp4',
      'Find emotional moments',
      720,
      1024,
    );

    expect(tx.video.create).toHaveBeenCalledTimes(3);

    expect(
      usageRecords.filter((record) => record.type === 'CONSUMPTION'),
    ).toHaveLength(1);

    expect(usageRecords[0].processingSeconds).toBe(720);
  });

  it('charges separately for different source videos', async () => {
    const { reserve, usageRecords } = createHarness(true);

    await reserve(
      accountId,
      sourceKey,
      'source.mp4',
      'Find interesting moments',
      720,
      1024,
    );

    await reserve(
      accountId,
      'uploads/account-001/another-source.mp4',
      'another-source.mp4',
      'Find interesting moments',
      1200,
      1024,
    );

    const consumptionRecords = usageRecords.filter(
      (record) => record.type === 'CONSUMPTION',
    );

    expect(consumptionRecords).toHaveLength(2);
    expect(
      consumptionRecords.map((record) => record.processingSeconds),
    ).toEqual([720, 1200]);

    expect(consumptionRecords[0].sourceFileId).not.toBe(
      consumptionRecords[1].sourceFileId,
    );
  });

  it('charges the same source again in a new billing period', async () => {
    const { reserve, usageRecords, setBillingPeriod } = createHarness(true);

    await reserve(
      accountId,
      sourceKey,
      'source.mp4',
      'Find interesting moments',
      720,
      1024,
    );

    setBillingPeriod(
      new Date('2027-01-01T00:00:00.000Z'),
      new Date('2027-02-01T00:00:00.000Z'),
    );

    await reserve(
      accountId,
      sourceKey,
      'source.mp4',
      'Find interesting moments',
      720,
      1024,
    );

    const consumptionRecords = usageRecords.filter(
      (record) => record.type === 'CONSUMPTION',
    );

    expect(consumptionRecords).toHaveLength(2);

    expect(consumptionRecords[0].sourceFileId).toBe(
      consumptionRecords[1].sourceFileId,
    );

    expect(consumptionRecords[0].billingPeriodStart).not.toEqual(
      consumptionRecords[1].billingPeriodStart,
    );

    expect(consumptionRecords[0].idempotencyKey).not.toBe(
      consumptionRecords[1].idempotencyKey,
    );
  });
});
