import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { MilitaryRegisteredEvent } from '../../../military/domain/events/military-registered.event';
import { AuditService } from '../services/audit.service';

@EventsHandler(MilitaryRegisteredEvent)
export class MilitaryRegisteredAuditHandler
  implements IEventHandler<MilitaryRegisteredEvent>
{
  private readonly logger = new Logger(MilitaryRegisteredAuditHandler.name);

  constructor(private readonly auditService: AuditService) {}

  async handle(event: MilitaryRegisteredEvent): Promise<void> {
    try {
      await this.auditService.record({
        eventType: 'MilitaryRegistered',
        aggregateId: event.militaryId,
        aggregateType: 'Military',
        payload: {
          militaryId: event.militaryId,
          name: event.name,
          specialty: event.specialty,
          currentUnitId: event.currentUnitId,
          desiredUnitId: event.desiredUnitId,
        },
        actor: event.actor,
      });
    } catch (error) {
      this.logger.error(
        `Falha ao auditar registro do militar ${event.militaryId}`,
        error,
      );
    }
  }
}
