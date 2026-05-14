import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import { RequestTransferCommand } from './request-transfer.command';
import {
  MILITARY_REPOSITORY,
  MilitaryRepository,
} from '../../../infrastructure/repositories/military.repository.interface';
import { TransferRequestedEvent } from '../../../domain/events/transfer-requested.event';

@CommandHandler(RequestTransferCommand)
export class RequestTransferHandler
  implements ICommandHandler<RequestTransferCommand>
{
  constructor(
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(cmd: RequestTransferCommand): Promise<void> {
    const military = await this.militaryRepo.findById(cmd.militaryId);
    if (!military) {
      throw new NotFoundException(`Militar ${cmd.militaryId} não encontrado`);
    }

    const previousDesiredUnitId = military.desiredUnitId;
    military.requestTransfer(cmd.desiredUnitId);

    await this.militaryRepo.removeExchangeEdges(military.id);
    await this.militaryRepo.save(military);
    await this.militaryRepo.buildExchangeEdges(military.id);

    this.eventBus.publish(
      new TransferRequestedEvent(
        military.id,
        previousDesiredUnitId,
        cmd.desiredUnitId,
        cmd.actor,
      ),
    );
  }
}
