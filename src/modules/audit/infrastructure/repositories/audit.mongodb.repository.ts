import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  AuditEventDocument,
  AuditEventSchemaClass,
} from '../../../../infrastructure/mongodb/schemas/audit-event.schema';
import {
  AuditEventRecord,
  AuditQueryFilters,
  AuditRepository,
  CreateAuditEventInput,
  PaginatedAuditResult,
} from './audit.repository.interface';

@Injectable()
export class AuditMongodbRepository implements AuditRepository {
  constructor(
    @InjectModel(AuditEventSchemaClass.name)
    private readonly model: Model<AuditEventDocument>,
  ) {}

  async record(input: CreateAuditEventInput): Promise<void> {
    await this.model.create({
      ...input,
      timestamp: new Date(),
    });
  }

  async query(filters: AuditQueryFilters): Promise<PaginatedAuditResult> {
    const query: Record<string, unknown> = {};

    if (filters.aggregateId) query.aggregateId = filters.aggregateId;
    if (filters.eventType) query.eventType = filters.eventType;
    if (filters.startDate || filters.endDate) {
      query.timestamp = {
        ...(filters.startDate ? { $gte: filters.startDate } : {}),
        ...(filters.endDate ? { $lte: filters.endDate } : {}),
      };
    }

    const skip = (filters.page - 1) * filters.limit;
    const [items, total] = await Promise.all([
      this.model
        .find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(filters.limit)
        .lean(),
      this.model.countDocuments(query),
    ]);

    return {
      items: items.map(this.toRecord),
      total,
      page: filters.page,
      limit: filters.limit,
    };
  }

  async findByCycleId(cycleId: string): Promise<AuditEventRecord[]> {
    const items = await this.model
      .find({ aggregateId: cycleId, aggregateType: 'ExchangeCycle' })
      .sort({ timestamp: -1 })
      .lean();
    return items.map(this.toRecord);
  }

  async findByMilitaryId(militaryId: string): Promise<AuditEventRecord[]> {
    const items = await this.model
      .find({ aggregateId: militaryId, aggregateType: 'Military' })
      .sort({ timestamp: -1 })
      .lean();
    return items.map(this.toRecord);
  }

  private toRecord(doc: Record<string, unknown>): AuditEventRecord {
    return {
      id: String(doc._id),
      eventType: doc.eventType as AuditEventRecord['eventType'],
      aggregateId: doc.aggregateId as string,
      aggregateType: doc.aggregateType as AuditEventRecord['aggregateType'],
      payload: doc.payload as Record<string, unknown>,
      actor: doc.actor as string,
      timestamp: doc.timestamp as Date,
      metadata: doc.metadata as AuditEventRecord['metadata'],
    };
  }
}
