import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { DetectCyclesCommand } from './detect-cycles.command';
import { CycleRankingService } from '../../services/cycle-ranking.service';
import {
  MILITARY_REPOSITORY,
  MilitaryRepository,
} from '../../../../military/infrastructure/repositories/military.repository.interface';
import {
  CYCLE_REPOSITORY,
  CycleRepository,
} from '../../../infrastructure/repositories/cycle.repository.interface';
import { CycleEntity } from '../../../domain/entities/cycle.entity';
import { CycleDetectedEvent } from '../../../domain/events/cycle-detected.event';

@CommandHandler(DetectCyclesCommand)
export class DetectCyclesHandler implements ICommandHandler<DetectCyclesCommand> {
  private readonly logger = new Logger(DetectCyclesHandler.name);

  constructor(
    private readonly cycleRanking: CycleRankingService,
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
    @Inject(CYCLE_REPOSITORY)
    private readonly cycleRepo: CycleRepository,
    private readonly eventBus: EventBus,
    private readonly config: ConfigService,
  ) {}

  async execute(cmd: DetectCyclesCommand): Promise<number> {
    const maxLength =
      this.config.get<number>('cycleDetection.maxCycleLength') ?? 6;
    const isPartialReprocess = !!cmd.subgraphMilitaryIds?.length;

    const lockedIds = await this.militaryRepo.findLockedIds();

    this.logger.log(
      `Iniciando detecção via Neo4j: ${lockedIds.length} militares bloqueados, ` +
      `maxLength=${maxLength}` +
      (isPartialReprocess
        ? `, subgrafo=${cmd.subgraphMilitaryIds!.length} militares`
        : ', grafo completo'),
    );

    const candidates = await this.cycleRepo.detectCycles({
      excludedIds: lockedIds,
      subgraphIds: cmd.subgraphMilitaryIds,
      maxLength,
    });

    if (candidates.length === 0) {
      this.logger.log('Nenhum ciclo encontrado');
      return 0;
    }

    const militaryIds = [...new Set(candidates.flatMap((c) => c.memberIds))];
    const militaries = await this.militaryRepo.findByIds(militaryIds);
    const ranked = this.cycleRanking.rank(candidates, militaries);

    const cycles: CycleEntity[] = [];

    for (const candidate of ranked) {
      const alreadyInCycle = await this.cycleRepo.existsActiveCycleWithMembers(
        candidate.memberIds,
      );
      if (alreadyInCycle) continue;

      cycles.push(
        CycleEntity.create({
          id: uuidv4(),
          memberIds: candidate.memberIds,
          score: candidate.score,
          isPartialReprocess,
          parentCycleIds: cmd.parentCycleIds ?? [],
        }),
      );
    }

    if (cycles.length === 0) {
      this.logger.log('Todos os ciclos detectados já estão ativos');
      return 0;
    }

    await this.cycleRepo.saveMany(cycles);

    await Promise.all(
      [...new Set(cycles.flatMap((c) => c.memberIds))].map((id) =>
        this.militaryRepo.updateStatus(id, 'IN_CYCLE'),
      ),
    );

    for (const cycle of cycles) {
      this.eventBus.publish(
        new CycleDetectedEvent(
          cycle.id,
          cycle.memberIds,
          cycle.score,
          cycle.isPartialReprocess,
        ),
      );
    }

    this.logger.log(`${cycles.length} ciclos salvos`);
    return cycles.length;
  }
}
