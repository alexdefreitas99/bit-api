import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import { ApproveCycleCommand } from './approve-cycle.command';
import {
  CYCLE_REPOSITORY,
  CycleRepository,
} from '../../../../exchange/infrastructure/repositories/cycle.repository.interface';
import {
  MILITARY_REPOSITORY,
  MilitaryRepository,
} from '../../../../military/infrastructure/repositories/military.repository.interface';
import { CycleApprovedEvent } from '../../../domain/events/cycle-approved.event';

@CommandHandler(ApproveCycleCommand)
export class ApproveCycleHandler implements ICommandHandler<ApproveCycleCommand> {
  constructor(
    @Inject(CYCLE_REPOSITORY)
    private readonly cycleRepo: CycleRepository,
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(cmd: ApproveCycleCommand): Promise<void> {
    const cycle = await this.cycleRepo.findById(cmd.cycleId);
    if (!cycle) {
      throw new NotFoundException(`Ciclo ${cmd.cycleId} não encontrado`);
    }

    cycle.approve(cmd.approvedBy);

    await this.cycleRepo.updateStatus(cycle.id, 'APPROVED', {
      approvedAt: cycle.approvedAt!,
      approvedBy: cycle.approvedBy!,
    });

    await Promise.all(
      cycle.memberIds.map((id) => this.militaryRepo.updateStatus(id, 'LOCKED')),
    );

    this.eventBus.publish(
      new CycleApprovedEvent(
        cycle.id,
        cycle.memberIds,
        cycle.approvedBy!,
        cycle.approvedAt!,
      ),
    );
  }
}
