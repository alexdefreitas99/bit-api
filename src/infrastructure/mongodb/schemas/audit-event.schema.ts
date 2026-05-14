import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AuditEventDocument = AuditEventSchemaClass & Document;

export type AuditEventType =
  | 'MilitaryRegistered'
  | 'TransferRequested'
  | 'CycleDetected'
  | 'CycleApproved'
  | 'CycleRejected'
  | 'ReprocessingRequested';

export type AggregateType = 'Military' | 'ExchangeCycle';

@Schema({ collection: 'audit_events', timestamps: true })
export class AuditEventSchemaClass {
  @Prop({ required: true, index: true })
  eventType: AuditEventType;

  @Prop({ required: true, index: true })
  aggregateId: string;

  @Prop({ required: true })
  aggregateType: AggregateType;

  @Prop({ type: Object, required: true })
  payload: Record<string, unknown>;

  @Prop({ required: true })
  actor: string;

  @Prop({ required: true, index: true })
  timestamp: Date;

  @Prop({ type: Object, default: {} })
  metadata: {
    correlationId?: string;
    causationId?: string;
    ipAddress?: string;
  };
}

export const AuditEventSchema = SchemaFactory.createForClass(AuditEventSchemaClass);
AuditEventSchema.index({ aggregateId: 1, timestamp: -1 });
AuditEventSchema.index({ eventType: 1, timestamp: -1 });
