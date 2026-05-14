import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { Inject, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { RejectCycleCommand } from './reject-cycle.command';
import {
  CYCLE_REPOSITORY,
  CycleRepository,
} from '../../../../exchange/infrastructure/repositories/cycle.repository.interface';
import {
  MILITARY_REPOSITORY,
  MilitaryRepository,
} from '../../../../military/infrastructure/repositories/military.repository.interface';
import { CycleRejectedEvent } from '../../../domain/events/cycle-rejected.event';
import { QUEUE_CYCLE_DETECTION } from '../../../../../infrastructure/redis/redis.module';
import { JOB_DETECT_SUBGRAPH } from '../../../../exchange/infrastructure/workers/cycle-detection.worker';

@CommandHandler(RejectCycleCommand)
export class RejectCycleHandler implements ICommandHandler<RejectCycleCommand> {
  private readonly logger = new Logger(RejectCycleHandler.name);

  constructor(
    @Inject(CYCLE_REPOSITORY)
    private readonly cycleRepo: CycleRepository,
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
    private readonly eventBus: EventBus,
    @InjectQueue(QUEUE_CYCLE_DETECTION) private readonly detectionQueue: Queue,
  ) {}

  async execute(cmd: RejectCycleCommand): Promise<void> {
    const cycle = await this.cycleRepo.findById(cmd.cycleId);
    if (!cycle) {
      throw new NotFoundException(`Ciclo ${cmd.cycleId} não encontrado`);
    }

    cycle.reject(cmd.rejectedBy, cmd.reason);

    await this.cycleRepo.updateStatus(cycle.id, 'REJECTED', {
      rejectedAt: cycle.rejectedAt!,
      rejectedBy: cycle.rejectedBy!,
      rejectionReason: cycle.rejectionReason!,
    });

    await Promise.all(
      cycle.memberIds.map((id) =>
        this.militaryRepo.updateStatus(id, 'NEEDS_REPROCESS'),
      ),
    );

    this.eventBus.publish(
      new CycleRejectedEvent(
        cycle.id,
        cycle.memberIds,
        cycle.rejectedBy!,
        cycle.rejectionReason!,
        cycle.rejectedAt!,
      ),
    );

    if (cmd.triggerReprocess) {
      await this.detectionQueue.add(
        JOB_DETECT_SUBGRAPH,
        { rejectedCycleId: cycle.id, requestedBy: cmd.rejectedBy },
        { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
      );
      this.logger.log(
        `Reprocessamento enfileirado para ciclo rejeitado ${cycle.id}`,
      );
    }
  }
}
