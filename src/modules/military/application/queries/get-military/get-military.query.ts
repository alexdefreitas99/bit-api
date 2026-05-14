import { IQuery } from '@nestjs/cqrs';
import { MilitaryFilters, PaginationOptions } from '../../../infrastructure/repositories/military.repository.interface';

export class GetMilitaryQuery implements IQuery {
  constructor(
    public readonly filters: MilitaryFilters,
    public readonly pagination: PaginationOptions,
  ) {}
}

export class GetMilitaryByIdQuery implements IQuery {
  constructor(public readonly id: string) {}
}
