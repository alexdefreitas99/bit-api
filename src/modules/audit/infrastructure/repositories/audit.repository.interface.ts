import { AuditEventType } from '../../../../infrastructure/mongodb/schemas/audit-event.schema';

export interface CreateAuditEventInput {
  eventType: AuditEventType;
  aggregateId: string;
  aggregateType: 'Military' | 'ExchangeCycle';
  payload: Record<string, unknown>;
  actor: string;
  metadata?: {
    correlationId?: string;
    causationId?: string;
  };
}

export interface AuditQueryFilters {
  aggregateId?: string;
  eventType?: AuditEventType;
  startDate?: Date;
  endDate?: Date;
  page: number;
  limit: number;
}

export interface AuditEventRecord extends CreateAuditEventInput {
  id: string;
  timestamp: Date;
}

export interface PaginatedAuditResult {
  items: AuditEventRecord[];
  total: number;
  page: number;
  limit: number;
}

export const AUDIT_REPOSITORY = 'AUDIT_REPOSITORY';

export interface AuditRepository {
  record(input: CreateAuditEventInput): Promise<void>;
  query(filters: AuditQueryFilters): Promise<PaginatedAuditResult>;
  findByCycleId(cycleId: string): Promise<AuditEventRecord[]>;
  findByMilitaryId(militaryId: string): Promise<AuditEventRecord[]>;
}
