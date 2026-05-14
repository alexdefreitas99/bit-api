import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { Inject, Logger, NotFoundException } from '@nestjs/common';
import { ReprocessSubgraphCommand } from './reprocess-subgraph.command';
import { SubgraphService } from '../../services/subgraph.service';
import {
  MILITARY_REPOSITORY,
  MilitaryRepository,
} from '../../../../military/infrastructure/repositories/military.repository.interface';
import {
  CYCLE_REPOSITORY,
  CycleRepository,
} from '../../../infrastructure/repositories/cycle.repository.interface';
import { DetectCyclesCommand } from '../detect-cycles/detect-cycles.command';
import { ReprocessingRequestedEvent } from '../../../domain/events/reprocessing-requested.event';
import { CommandBus } from '@nestjs/cqrs';

@CommandHandler(ReprocessSubgraphCommand)
export class ReprocessSubgraphHandler
  implements ICommandHandler<ReprocessSubgraphCommand>
{
  private readonly logger = new Logger(ReprocessSubgraphHandler.name);

  constructor(
    private readonly subgraphService: SubgraphService,
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
    @Inject(CYCLE_REPOSITORY)
    private readonly cycleRepo: CycleRepository,
    private readonly commandBus: CommandBus,
    private readonly eventBus: EventBus,
  ) {}

  async execute(cmd: ReprocessSubgraphCommand): Promise<void> {
    const cycle = await this.cycleRepo.findById(cmd.rejectedCycleId);
    if (!cycle) {
      throw new NotFoundException(`Ciclo ${cmd.rejectedCycleId} não encontrado`);
    }

    cycle.markReprocessing();
    await this.cycleRepo.updateStatus(cycle.id, 'REPROCESSING');

    await Promise.all(
      cycle.memberIds.map((id) =>
        this.militaryRepo.updateStatus(id, 'NEEDS_REPROCESS'),
      ),
    );

    const { subgraphMilitaryIds } =
      await this.subgraphService.buildSubgraphForReprocessing(cycle.memberIds);

    this.logger.log(
      `Reprocessando subgrafo de ${subgraphMilitaryIds.length} militares ` +
      `a partir do ciclo rejeitado ${cycle.id}`,
    );

    this.eventBus.publish(
      new ReprocessingRequestedEvent(
        cycle.id,
        cycle.memberIds,
        subgraphMilitaryIds.length,
        cmd.requestedBy,
      ),
    );

    await this.commandBus.execute(
      new DetectCyclesCommand(
        cmd.requestedBy,
        subgraphMilitaryIds,
        [cmd.rejectedCycleId],
      ),
    );
  }
}
