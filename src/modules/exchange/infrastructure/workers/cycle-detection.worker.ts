import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Job } from 'bullmq';
import { QUEUE_CYCLE_DETECTION } from '../../../../infrastructure/redis/redis.module';
import { DetectCyclesCommand } from '../../application/commands/detect-cycles/detect-cycles.command';
import { ReprocessSubgraphCommand } from '../../application/commands/reprocess-subgraph/reprocess-subgraph.command';

export const JOB_DETECT_ALL = 'DETECT_ALL';
export const JOB_DETECT_SUBGRAPH = 'DETECT_SUBGRAPH';

interface DetectAllJobData {
  requestedBy: string;
}

interface DetectSubgraphJobData {
  rejectedCycleId: string;
  requestedBy: string;
}

@Processor(QUEUE_CYCLE_DETECTION)
export class CycleDetectionWorker extends WorkerHost {
  private readonly logger = new Logger(CycleDetectionWorker.name);

  constructor(private readonly commandBus: CommandBus) {
    super();
  }

  async process(
    job: Job<DetectAllJobData | DetectSubgraphJobData>,
  ): Promise<void> {
    this.logger.log(`Processando job ${job.name} [${job.id}]`);

    switch (job.name) {
      case JOB_DETECT_ALL: {
        const data = job.data as DetectAllJobData;
        const count = await this.commandBus.execute<DetectCyclesCommand, number>(
          new DetectCyclesCommand(data.requestedBy),
        );
        this.logger.log(`Detecção completa: ${count} ciclos encontrados`);
        break;
      }
      case JOB_DETECT_SUBGRAPH: {
        const data = job.data as DetectSubgraphJobData;
        await this.commandBus.execute(
          new ReprocessSubgraphCommand(data.rejectedCycleId, data.requestedBy),
        );
        this.logger.log(`Reprocessamento concluído para ciclo ${data.rejectedCycleId}`);
        break;
      }
      default:
        this.logger.warn(`Job desconhecido: ${job.name}`);
    }
  }
}
