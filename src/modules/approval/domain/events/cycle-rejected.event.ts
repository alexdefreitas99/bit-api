import { IEvent } from '@nestjs/cqrs';

export class CycleRejectedEvent implements IEvent {
  constructor(
    public readonly cycleId: string,
    public readonly memberIds: string[],
    public readonly rejectedBy: string,
    public readonly rejectionReason: string,
    public readonly rejectedAt: Date,
  ) {}
}
