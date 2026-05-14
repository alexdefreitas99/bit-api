import { IEvent } from '@nestjs/cqrs';

export class TransferRequestedEvent implements IEvent {
  constructor(
    public readonly militaryId: string,
    public readonly previousDesiredUnitId: string,
    public readonly newDesiredUnitId: string,
    public readonly actor: string,
  ) {}
}
