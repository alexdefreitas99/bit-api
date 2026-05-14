import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  MILITARY_REPOSITORY,
  MilitaryRepository,
} from '../../../military/infrastructure/repositories/military.repository.interface';

export interface SubgraphResult {
  subgraphMilitaryIds: string[];
  lockedIds: string[];
}

/**
 * Extrai o subgrafo afetado por uma rejeição.
 *
 * Estratégia:
 *  1. Parte dos membros do ciclo rejeitado
 *  2. Busca vizinhos diretos (CAN_EXCHANGE_WITH) que ainda estão AVAILABLE/NEEDS_REPROCESS
 *  3. Exclui militares LOCKED (ciclos aprovados intocáveis)
 *  4. Retorna conjunto mínimo para reprocessar
 */
@Injectable()
export class SubgraphService {
  private readonly logger = new Logger(SubgraphService.name);

  constructor(
    @Inject(MILITARY_REPOSITORY)
    private readonly militaryRepo: MilitaryRepository,
  ) {}

  async buildSubgraphForReprocessing(
    rejectedMemberIds: string[],
  ): Promise<SubgraphResult> {
    const lockedIds = await this.militaryRepo.findLockedIds();
    const lockedSet = new Set(lockedIds);

    const rejectedAvailable = rejectedMemberIds.filter(
      (id) => !lockedSet.has(id),
    );

    const neighbors = await this.militaryRepo.getSubgraphNeighbors(
      rejectedAvailable,
      lockedIds,
    );

    const subgraphIds = [
      ...new Set([...rejectedAvailable, ...neighbors]),
    ].filter((id) => !lockedSet.has(id));

    this.logger.log(
      `Subgrafo de reprocessamento: ${subgraphIds.length} militares ` +
      `(${rejectedAvailable.length} rejeitados + ${neighbors.length} vizinhos)`,
    );

    return { subgraphMilitaryIds: subgraphIds, lockedIds };
  }
}
