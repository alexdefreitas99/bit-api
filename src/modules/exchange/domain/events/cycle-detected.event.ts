import { IEvent } from '@nestjs/cqrs';

export class CycleDetectedEvent implements IEvent {
  constructor(
    public readonly cycleId: string,
    public readonly memberIds: string[],
    public readonly score: number,
    public readonly isPartialReprocess: boolean,
  ) {}
}
