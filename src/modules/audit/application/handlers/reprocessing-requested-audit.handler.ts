import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { ReprocessingRequestedEvent } from '../../../exchange/domain/events/reprocessing-requested.event';
import { AuditService } from '../services/audit.service';

@EventsHandler(ReprocessingRequestedEvent)
export class ReprocessingRequestedAuditHandler
  implements IEventHandler<ReprocessingRequestedEvent>
{
  private readonly logger = new Logger(ReprocessingRequestedAuditHandler.name);

  constructor(private readonly auditService: AuditService) {}

  async handle(event: ReprocessingRequestedEvent): Promise<void> {
    try {
      await this.auditService.record({
        eventType: 'ReprocessingRequested',
        aggregateId: event.rejectedCycleId,
        aggregateType: 'ExchangeCycle',
        payload: {
          rejectedCycleId: event.rejectedCycleId,
          affectedMilitaryIds: event.affectedMilitaryIds,
          subgraphSize: event.subgraphSize,
          requestedBy: event.requestedBy,
        },
        actor: event.requestedBy,
      });
    } catch (error) {
      this.logger.error(
        `Falha ao auditar reprocessamento do ciclo ${event.rejectedCycleId}`,
        error,
      );
    }
  }
}
