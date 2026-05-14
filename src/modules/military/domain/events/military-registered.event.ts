import { IEvent } from '@nestjs/cqrs';

export class MilitaryRegisteredEvent implements IEvent {
  constructor(
    public readonly militaryId: string,
    public readonly name: string,
    public readonly specialty: string,
    public readonly currentUnitId: string,
    public readonly desiredUnitId: string,
    public readonly actor: string,
  ) {}
}
