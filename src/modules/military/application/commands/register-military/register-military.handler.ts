import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ConflictException, Inject } from '@nestjs/common';
import { RegisterMilitaryCommand } from './register-military.command';
import {
  MILITARY_REPOSITORY,
  MilitaryRepository,
} from '../../../infrastructure/repositories/military.repository.interface';
import { MilitaryEntity } from '../../../domain/entities/military.entity';
import { MilitaryRegisteredEvent } from '../../../domain/events/military-registered.event';

@CommandHandler(RegisterMilitaryCommand)
export class RegisterMilitaryHandler
  implements ICommandHandler<RegisterMilitaryCommand>
{
  constructor(
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(cmd: RegisterMilitaryCommand): Promise<void> {
    const existing = await this.militaryRepo.findByCpf(cmd.cpf);
    if (existing) {
      throw new ConflictException(`CPF ${cmd.cpf} já cadastrado`);
    }

    const military = MilitaryEntity.create({
      id: cmd.id,
      name: cmd.name,
      cpf: cmd.cpf,
      rank: cmd.rank,
      seniority: cmd.seniority,
      specialty: cmd.specialty,
      currentUnitId: cmd.currentUnitId,
      desiredUnitId: cmd.desiredUnitId,
      priorityDeclared: cmd.priorityDeclared,
      operationalUrgency: cmd.operationalUrgency,
      operationalRestrictions: cmd.operationalRestrictions,
      location: cmd.location,
    });

    await this.militaryRepo.save(military);
    await this.militaryRepo.buildExchangeEdges(military.id);

    this.eventBus.publish(
      new MilitaryRegisteredEvent(
        military.id,
        military.name,
        military.specialty,
        military.currentUnitId,
        military.desiredUnitId,
        cmd.actor,
      ),
    );
  }
}
