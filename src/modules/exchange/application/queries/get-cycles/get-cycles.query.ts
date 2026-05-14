import { IQuery } from '@nestjs/cqrs';
import { CycleStatusValue } from '../../../domain/value-objects/cycle-status.vo';
import { CyclePaginationOptions } from '../../../infrastructure/repositories/cycle.repository.interface';

export class GetCyclesByStatusQuery implements IQuery {
  constructor(
    public readonly status: CycleStatusValue,
    public readonly pagination: CyclePaginationOptions,
  ) {}
}

export class GetCycleByIdQuery implements IQuery {
  constructor(public readonly id: string) {}
}

export class GetCyclesByMilitaryQuery implements IQuery {
  constructor(public readonly militaryId: string) {}
}
