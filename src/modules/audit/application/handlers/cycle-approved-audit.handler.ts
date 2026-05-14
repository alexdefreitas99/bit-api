import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { CycleApprovedEvent } from '../../../approval/domain/events/cycle-approved.event';
import { AuditService } from '../services/audit.service';

@EventsHandler(CycleApprovedEvent)
export class CycleApprovedAuditHandler implements IEventHandler<CycleApprovedEvent> {
  private readonly logger = new Logger(CycleApprovedAuditHandler.name);

  constructor(private readonly auditService: AuditService) {}

  async handle(event: CycleApprovedEvent): Promise<void> {
    try {
      await this.auditService.record({
        eventType: 'CycleApproved',
        aggregateId: event.cycleId,
        aggregateType: 'ExchangeCycle',
        payload: {
          cycleId: event.cycleId,
          memberIds: event.memberIds,
          approvedBy: event.approvedBy,
          approvedAt: event.approvedAt.toISOString(),
        },
        actor: event.approvedBy,
      });
    } catch (error) {
      this.logger.error(`Falha ao auditar aprovação do ciclo ${event.cycleId}`, error);
    }
  }
}
