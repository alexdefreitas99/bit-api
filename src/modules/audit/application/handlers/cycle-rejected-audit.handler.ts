import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { CycleRejectedEvent } from '../../../approval/domain/events/cycle-rejected.event';
import { AuditService } from '../services/audit.service';

@EventsHandler(CycleRejectedEvent)
export class CycleRejectedAuditHandler implements IEventHandler<CycleRejectedEvent> {
  private readonly logger = new Logger(CycleRejectedAuditHandler.name);

  constructor(private readonly auditService: AuditService) {}

  async handle(event: CycleRejectedEvent): Promise<void> {
    try {
      await this.auditService.record({
        eventType: 'CycleRejected',
        aggregateId: event.cycleId,
        aggregateType: 'ExchangeCycle',
        payload: {
          cycleId: event.cycleId,
          memberIds: event.memberIds,
          rejectedBy: event.rejectedBy,
          rejectionReason: event.rejectionReason,
          rejectedAt: event.rejectedAt.toISOString(),
        },
        actor: event.rejectedBy,
      });
    } catch (error) {
      this.logger.error(`Falha ao auditar rejeição do ciclo ${event.cycleId}`, error);
    }
  }
}
