import { Injectable } from '@nestjs/common';
import { MilitaryEntity } from '../../../military/domain/entities/military.entity';
import { CycleCandidate } from '../../infrastructure/repositories/cycle.repository.interface';
import { PriorityScore } from '../../domain/value-objects/priority-score.vo';

export interface RankedCycle {
  memberIds: string[];
  score: number;
}

@Injectable()
export class CycleRankingService {
  rank(
    candidates: CycleCandidate[],
    militaries: MilitaryEntity[],
  ): RankedCycle[] {
    const militaryMap = new Map(militaries.map((m) => [m.id, m]));
    const maxSeniority = Math.max(...militaries.map((m) => m.seniority), 1);

    const ranked = candidates
      .map((candidate) => {
        const score = this.computeCycleScore(
          candidate.memberIds,
          militaryMap,
          maxSeniority,
        );
        return { memberIds: candidate.memberIds, score };
      })
      .filter((c) => c.score >= 0)
      .sort((a, b) => b.score - a.score);

    return ranked;
  }

  private computeCycleScore(
    memberIds: string[],
    militaryMap: Map<string, MilitaryEntity>,
    maxSeniority: number,
  ): number {
    const memberScores: PriorityScore[] = [];

    for (const id of memberIds) {
      const military = militaryMap.get(id);
      if (!military) continue;

      memberScores.push(
        PriorityScore.computeForMember({
          seniority: military.seniority,
          maxSeniority,
          priorityDeclared: military.priorityDeclared,
          operationalUrgency: military.operationalUrgency,
          waitingDays: military.waitingDays,
        }),
      );
    }

    return PriorityScore.averageOf(memberScores).toNumber();
  }
}
