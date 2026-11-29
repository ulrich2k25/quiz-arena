import {
  Injectable,
  Logger,
} from '@nestjs/common';

import {
  setTimeout as delay,
} from 'node:timers/promises';

interface PersistenceJob {
  roomId: string;
  label: string;
  operation: () => Promise<unknown>;
}

@Injectable()
export class GamePersistenceQueueService {
  private readonly logger = new Logger(
    GamePersistenceQueueService.name,
  );

  private readonly queues = new Map<
    string,
    Promise<void>
  >();

  private readonly failedJobs = new Map<
    string,
    PersistenceJob[]
  >();

  private readonly maxAttempts = 3;

  enqueue(
    roomId: string,
    label: string,
    operation: () => Promise<unknown>,
  ): void {
    const job: PersistenceJob = {
      roomId,
      label,
      operation,
    };

    const previous =
      this.queues.get(roomId) ??
      Promise.resolve();

    const current = previous
      .then(async () => {
        const failed = this.failedJobs.get(roomId);

        if (failed && failed.length > 0) {
          failed.push(job);
          return;
        }

        await this.execute(job);
      })
      .catch((error: unknown) => {
        const failed =
          this.failedJobs.get(roomId) ?? [];

        failed.push(job);

        this.failedJobs.set(roomId, failed);

        this.logger.error(
          `Persistence failed: ${label}`,
          error,
        );
      });

    this.queues.set(roomId, current);

    void current.finally(() => {
      if (this.queues.get(roomId) === current) {
        this.queues.delete(roomId);
      }
    });
  }

  private async execute(
    job: PersistenceJob,
  ): Promise<void> {
    for (
      let attempt = 1;
      attempt <= this.maxAttempts;
      attempt++
    ) {
      try {
        await job.operation();

        return;

      } catch (error: unknown) {
        if (attempt === this.maxAttempts) {
          throw error;
        }

        const retryDelay = 1000 * 2 ** (attempt - 1);

        this.logger.warn(
          `Retry ${attempt}/${this.maxAttempts}: ${job.label}`,
        );

        await delay(retryDelay);
      }
    }
  }

  retryFailed(roomId: string): number {
    const jobs = this.failedJobs.get(roomId) ?? [];

    this.failedJobs.delete(roomId);

    for (const job of jobs) {
      this.enqueue(
        job.roomId,
        job.label,
        job.operation,
      );
    }

    return jobs.length;
  }

  getFailedJobCount(roomId: string): number {
    return this.failedJobs.get(roomId)?.length ?? 0;
  }

  getPendingRoomCount(): number {
    return this.queues.size;
  }

  async flush(roomId: string): Promise<void> {
    while (this.queues.has(roomId)) {
      await this.queues.get(roomId);
    }

    if (this.getFailedJobCount(roomId) > 0) {
      throw new Error('PERSISTENCE_JOBS_FAILED');
    }
  }
}
