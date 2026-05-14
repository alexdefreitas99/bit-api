import { CycleRankingService } from '../application/services/cycle-ranking.service';
import { MilitaryEntity } from '../../military/domain/entities/military.entity';

const makeMilitary = (id: string, overrides: Partial<{
  seniority: number;
  priorityDeclared: number;
  operationalUrgency: number;
  waitingDays: number;
}> = {}): MilitaryEntity =>
  MilitaryEntity.restore({
    id,
    name: `Military ${id}`,
    cpf: '000.000.000-00',
    rank: 'Capitão',
    seniority: overrides.seniority ?? 10,
    specialty: 'Infantaria',
    currentUnitId: 'unit-a',
    desiredUnitId: 'unit-b',
    status: 'AVAILABLE',
    priorityDeclared: overrides.priorityDeclared ?? 3,
    operationalUrgency: overrides.operationalUrgency ?? 3,
    operationalRestrictions: [],
    location: 'Rio de Janeiro',
    waitingDays: overrides.waitingDays ?? 30,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

describe('CycleRankingService', () => {
  let service: CycleRankingService;

  beforeEach(() => {
    service = new CycleRankingService();
  });

  it('deve retornar ciclos ordenados por score decrescente', () => {
    const highPriority = makeMilitary('m1', { priorityDeclared: 5, operationalUrgency: 5 });
    const lowPriority = makeMilitary('m2', { priorityDeclared: 1, operationalUrgency: 1 });
    const highPriority2 = makeMilitary('m3', { priorityDeclared: 5, operationalUrgency: 5 });
    const lowPriority2 = makeMilitary('m4', { priorityDeclared: 1, operationalUrgency: 1 });

    const candidates = [
      { memberIds: ['m2', 'm4'] },
      { memberIds: ['m1', 'm3'] },
    ];
    const militaries = [highPriority, lowPriority, highPriority2, lowPriority2];

    const result = service.rank(candidates, militaries);

    expect(result[0].score).toBeGreaterThan(result[1].score);
    expect(result[0].memberIds).toContain('m1');
  });

  it('deve retornar array vazio quando não há candidatos', () => {
    const result = service.rank([], []);
    expect(result).toHaveLength(0);
  });

  it('score deve estar entre 0 e 1', () => {
    const m1 = makeMilitary('m1', { priorityDeclared: 5, operationalUrgency: 5, seniority: 30 });
    const m2 = makeMilitary('m2', { priorityDeclared: 1, operationalUrgency: 1, seniority: 1 });

    const result = service.rank(
      [{ memberIds: ['m1', 'm2'] }],
      [m1, m2],
    );

    expect(result[0].score).toBeGreaterThanOrEqual(0);
    expect(result[0].score).toBeLessThanOrEqual(1);
  });
});
