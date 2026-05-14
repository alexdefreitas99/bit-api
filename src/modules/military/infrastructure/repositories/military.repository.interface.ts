import { MilitaryEntity } from '../../domain/entities/military.entity';
import { MilitaryStatusValue } from '../../domain/value-objects/military-status.vo';

export interface MilitaryFilters {
  status?: MilitaryStatusValue;
  specialty?: string;
  currentUnitId?: string;
  location?: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export const MILITARY_REPOSITORY = 'MILITARY_REPOSITORY';

export interface MilitaryRepository {
  save(military: MilitaryEntity): Promise<void>;
  findById(id: string): Promise<MilitaryEntity | null>;
  findByCpf(cpf: string): Promise<MilitaryEntity | null>;
  findAll(
    filters: MilitaryFilters,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<MilitaryEntity>>;
  findByIds(ids: string[]): Promise<MilitaryEntity[]>;
  findAvailableForExchange(): Promise<MilitaryEntity[]>;
  findLockedIds(): Promise<string[]>;
  updateStatus(id: string, status: MilitaryStatusValue): Promise<void>;
  buildExchangeEdges(militaryId: string): Promise<void>;
  removeExchangeEdges(militaryId: string): Promise<void>;
  getSubgraphNeighbors(militaryIds: string[], excludedIds: string[]): Promise<string[]>;
  delete(id: string): Promise<void>;
}
