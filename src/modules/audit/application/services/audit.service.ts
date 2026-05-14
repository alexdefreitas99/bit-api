import { Inject, Injectable } from '@nestjs/common';
import {
  AUDIT_REPOSITORY,
  AuditQueryFilters,
  AuditRepository,
  CreateAuditEventInput,
  PaginatedAuditResult,
  AuditEventRecord,
} from '../../infrastructure/repositories/audit.repository.interface';

@Injectable()
export class AuditService {
  constructor(
    @Inject(AUDIT_REPOSITORY)
    private readonly auditRepo: AuditRepository,
  ) {}

  async record(input: CreateAuditEventInput): Promise<void> {
    await this.auditRepo.record(input);
  }

  async query(filters: AuditQueryFilters): Promise<PaginatedAuditResult> {
    return this.auditRepo.query(filters);
  }

  async getCycleHistory(cycleId: string): Promise<AuditEventRecord[]> {
    return this.auditRepo.findByCycleId(cycleId);
  }

  async getMilitaryHistory(militaryId: string): Promise<AuditEventRecord[]> {
    return this.auditRepo.findByMilitaryId(militaryId);
  }
}
