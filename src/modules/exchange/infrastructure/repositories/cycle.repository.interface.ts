import { CycleEntity } from '../../domain/entities/cycle.entity';
import { CycleStatusValue } from '../../domain/value-objects/cycle-status.vo';

export interface CyclePaginationOptions {
  page: number;
  limit: number;
}

export interface CyclePaginatedResult {
  items: CycleEntity[];
  total: number;
  page: number;
  limit: number;
}

export interface DetectCyclesParams {
  excludedIds: string[];
  /** Quando preenchido, restringe a busca a esse subconjunto de militares. */
  subgraphIds?: string[];
  maxLength: number;
}

export interface CycleCandidate {
  memberIds: string[];
}

export const CYCLE_REPOSITORY = 'CYCLE_REPOSITORY';

export interface CycleRepository {
  detectCycles(params: DetectCyclesParams): Promise<CycleCandidate[]>;
  save(cycle: CycleEntity): Promise<void>;
  saveMany(cycles: CycleEntity[]): Promise<void>;
  findById(id: string): Promise<CycleEntity | null>;
  findByStatus(
    status: CycleStatusValue,
    pagination: CyclePaginationOptions,
  ): Promise<CyclePaginatedResult>;
  findByMilitaryId(militaryId: string): Promise<CycleEntity[]>;
  updateStatus(
    id: string,
    status: CycleStatusValue,
    extra?: Partial<{
      approvedAt: Date;
      rejectedAt: Date;
      approvedBy: string;
      rejectedBy: string;
      rejectionReason: string;
    }>,
  ): Promise<void>;
  existsActiveCycleWithMembers(memberIds: string[]): Promise<boolean>;
}
