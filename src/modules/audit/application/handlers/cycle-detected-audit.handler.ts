import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { CycleDetectedEvent } from '../../../exchange/domain/events/cycle-detected.event';
import { AuditService } from '../services/audit.service';

@EventsHandler(CycleDetectedEvent)
export class CycleDetectedAuditHandler implements IEventHandler<CycleDetectedEvent> {
  private readonly logger = new Logger(CycleDetectedAuditHandler.name);

  constructor(private readonly auditService: AuditService) {}

  async handle(event: CycleDetectedEvent): Promise<void> {
    try {
      await this.auditService.record({
        eventType: 'CycleDetected',
        aggregateId: event.cycleId,
        aggregateType: 'ExchangeCycle',
        payload: {
          cycleId: event.cycleId,
          memberIds: event.memberIds,
          score: event.score,
          isPartialReprocess: event.isPartialReprocess,
        },
        actor: 'system',
      });
    } catch (error) {
      this.logger.error(`Falha ao auditar detecção do ciclo ${event.cycleId}`, error);
    }
  }
}
