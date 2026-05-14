import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import { GetMilitaryByIdQuery, GetMilitaryQuery } from './get-military.query';
import {
  MILITARY_REPOSITORY,
  MilitaryRepository,
  PaginatedResult,
} from '../../../infrastructure/repositories/military.repository.interface';
import { MilitaryEntity } from '../../../domain/entities/military.entity';

@QueryHandler(GetMilitaryQuery)
export class GetMilitaryHandler implements IQueryHandler<GetMilitaryQuery> {
  constructor(
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
  ) {}

  execute(
    query: GetMilitaryQuery,
  ): Promise<PaginatedResult<MilitaryEntity>> {
    return this.militaryRepo.findAll(query.filters, query.pagination);
  }
}

@QueryHandler(GetMilitaryByIdQuery)
export class GetMilitaryByIdHandler
  implements IQueryHandler<GetMilitaryByIdQuery>
{
  constructor(
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
  ) {}

  async execute(query: GetMilitaryByIdQuery): Promise<MilitaryEntity> {
    const military = await this.militaryRepo.findById(query.id);
    if (!military) {
      throw new NotFoundException(`Militar ${query.id} não encontrado`);
    }
    return military;
  }
}
