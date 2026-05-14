import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { MongooseModule } from '@nestjs/mongoose';
import {
  AuditEventSchemaClass,
  AuditEventSchema,
} from '../../infrastructure/mongodb/schemas/audit-event.schema';
import { AUDIT_REPOSITORY } from './infrastructure/repositories/audit.repository.interface';
import { AuditMongodbRepository } from './infrastructure/repositories/audit.mongodb.repository';
import { AuditService } from './application/services/audit.service';
import { CycleApprovedAuditHandler } from './application/handlers/cycle-approved-audit.handler';
import { CycleRejectedAuditHandler } from './application/handlers/cycle-rejected-audit.handler';
import { CycleDetectedAuditHandler } from './application/handlers/cycle-detected-audit.handler';
import { ReprocessingRequestedAuditHandler } from './application/handlers/reprocessing-requested-audit.handler';
import { MilitaryRegisteredAuditHandler } from './application/handlers/military-registered-audit.handler';
import { AuditController } from './presentation/controllers/audit.controller';

const EventHandlers = [
  CycleApprovedAuditHandler,
  CycleRejectedAuditHandler,
  CycleDetectedAuditHandler,
  ReprocessingRequestedAuditHandler,
  MilitaryRegisteredAuditHandler,
];

@Module({
  imports: [
    CqrsModule,
    MongooseModule.forFeature([
      { name: AuditEventSchemaClass.name, schema: AuditEventSchema },
    ]),
  ],
  controllers: [AuditController],
  providers: [
    ...EventHandlers,
    AuditService,
    {
      provide: AUDIT_REPOSITORY,
      useClass: AuditMongodbRepository,
    },
  ],
})
export class AuditModule {}
