import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import {
  GetCycleByIdQuery,
  GetCyclesByMilitaryQuery,
  GetCyclesByStatusQuery,
} from './get-cycles.query';
import {
  CYCLE_REPOSITORY,
  CyclePaginatedResult,
  CycleRepository,
} from '../../../infrastructure/repositories/cycle.repository.interface';
import { CycleEntity } from '../../../domain/entities/cycle.entity';

@QueryHandler(GetCyclesByStatusQuery)
export class GetCyclesByStatusHandler
  implements IQueryHandler<GetCyclesByStatusQuery>
{
  constructor(
    @Inject(CYCLE_REPOSITORY) private readonly cycleRepo: CycleRepository,
  ) {}

  execute(query: GetCyclesByStatusQuery): Promise<CyclePaginatedResult> {
    return this.cycleRepo.findByStatus(query.status, query.pagination);
  }
}

@QueryHandler(GetCycleByIdQuery)
export class GetCycleByIdHandler implements IQueryHandler<GetCycleByIdQuery> {
  constructor(
    @Inject(CYCLE_REPOSITORY) private readonly cycleRepo: CycleRepository,
  ) {}

  async execute(query: GetCycleByIdQuery): Promise<CycleEntity> {
    const cycle = await this.cycleRepo.findById(query.id);
    if (!cycle) throw new NotFoundException(`Ciclo ${query.id} não encontrado`);
    return cycle;
  }
}

@QueryHandler(GetCyclesByMilitaryQuery)
export class GetCyclesByMilitaryHandler
  implements IQueryHandler<GetCyclesByMilitaryQuery>
{
  constructor(
    @Inject(CYCLE_REPOSITORY) private readonly cycleRepo: CycleRepository,
  ) {}

  execute(query: GetCyclesByMilitaryQuery): Promise<CycleEntity[]> {
    return this.cycleRepo.findByMilitaryId(query.militaryId);
  }
}
