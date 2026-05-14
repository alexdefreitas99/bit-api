import { IEvent } from '@nestjs/cqrs';

export class CycleApprovedEvent implements IEvent {
  constructor(
    public readonly cycleId: string,
    public readonly memberIds: string[],
    public readonly approvedBy: string,
    public readonly approvedAt: Date,
  ) {}
}
