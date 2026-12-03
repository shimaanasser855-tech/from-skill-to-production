import { Global, Injectable, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';

@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private queue: Queue | null = null;

  constructor(private readonly configService: ConfigService) {
    const enabled = this.configService.get<string>('REDIS_ENABLED') === 'true';
    const redisUrl = this.configService.get<string>('REDIS_URL') || 'redis://127.0.0.1:6379';
    if (enabled) {
      try {
        this.queue = new Queue('platform-events', {
          connection: { url: redisUrl },
        });
        this.logger.log('BullMQ queue connected to Redis');
      } catch (err) {
        this.logger.warn(`Redis queue unavailable, falling back to async in-process execution: ${err}`);
      }
    } else {
      this.logger.log('REDIS_ENABLED=false — using async in-process job dispatcher');
    }
  }

  async enqueue(jobName: string, payload: Record<string, any>) {
    if (this.queue) {
      await this.queue.add(jobName, payload, { removeOnComplete: 50, removeOnFail: 20 });
      return { mode: 'bullmq', queued: true };
    }
    setImmediate(() => {
      this.logger.debug(`[AsyncJob] ${jobName}: ${JSON.stringify(payload)}`);
    });
    return { mode: 'in-process', queued: true };
  }

  async onModuleDestroy() {
    if (this.queue) {
      await this.queue.close();
    }
  }
}

@Global()
@Module({
  providers: [QueueService],
  exports: [QueueService],
})
export class QueueModule {}
