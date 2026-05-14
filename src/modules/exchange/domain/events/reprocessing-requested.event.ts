import { IEvent } from '@nestjs/cqrs';

export class ReprocessingRequestedEvent implements IEvent {
  constructor(
    public readonly rejectedCycleId: string,
    public readonly affectedMilitaryIds: string[],
    public readonly subgraphSize: number,
    public readonly requestedBy: string,
  ) {}
}
