import { EventBus } from '@nestjs/cqrs';
import { ConfigService } from '@nestjs/config';
import { DetectCyclesHandler } from '../application/commands/detect-cycles/detect-cycles.handler';
import { DetectCyclesCommand } from '../application/commands/detect-cycles/detect-cycles.command';
import { CycleRankingService } from '../application/services/cycle-ranking.service';
import { MilitaryRepository } from '../../military/infrastructure/repositories/military.repository.interface';
import { CycleRepository, DetectCyclesParams } from '../infrastructure/repositories/cycle.repository.interface';
import { MilitaryEntity } from '../../military/domain/entities/military.entity';
import { CycleDetectedEvent } from '../domain/events/cycle-detected.event';

const makeMilitary = (id: string): MilitaryEntity =>
  MilitaryEntity.restore({
    id,
    name: `Military ${id}`,
    cpf: '000.000.000-00',
    rank: 'Capitão',
    seniority: 10,
    specialty: 'Infantaria',
    currentUnitId: `unit-${id}-current`,
    desiredUnitId: `unit-${id}-desired`,
    status: 'AVAILABLE',
    priorityDeclared: 3,
    operationalUrgency: 3,
    operationalRestrictions: [],
    location: 'Rio de Janeiro',
    waitingDays: 90,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

describe('DetectCyclesHandler', () => {
  let handler: DetectCyclesHandler;
  let cycleRepo: jest.Mocked<CycleRepository>;
  let militaryRepo: jest.Mocked<MilitaryRepository>;
  let eventBus: jest.Mocked<EventBus>;
  let config: jest.Mocked<ConfigService>;

  beforeEach(() => {
    cycleRepo = {
      detectCycles: jest.fn(),
      save: jest.fn(),
      saveMany: jest.fn(),
      findById: jest.fn(),
      findByStatus: jest.fn(),
      findByMilitaryId: jest.fn(),
      updateStatus: jest.fn(),
      existsActiveCycleWithMembers: jest.fn().mockResolvedValue(false),
    } as jest.Mocked<CycleRepository>;

    militaryRepo = {
      save: jest.fn(),
      findById: jest.fn(),
      findByCpf: jest.fn(),
      findAll: jest.fn(),
      findByIds: jest.fn(),
      findAvailableForExchange: jest.fn(),
      findLockedIds: jest.fn().mockResolvedValue([]),
      updateStatus: jest.fn(),
      buildExchangeEdges: jest.fn(),
      removeExchangeEdges: jest.fn(),
      getSubgraphNeighbors: jest.fn(),
      delete: jest.fn(),
    } as jest.Mocked<MilitaryRepository>;

    eventBus = { publish: jest.fn() } as unknown as jest.Mocked<EventBus>;
    config = { get: jest.fn().mockReturnValue(6) } as unknown as jest.Mocked<ConfigService>;

    handler = new DetectCyclesHandler(
      new CycleRankingService(),
      militaryRepo,
      cycleRepo,
      eventBus,
      config,
    );
  });

  it('deve delegar a detecção ao Neo4j com parâmetros corretos', async () => {
    cycleRepo.detectCycles.mockResolvedValue([]);

    await handler.execute(new DetectCyclesCommand('operator-1'));

    expect(cycleRepo.detectCycles).toHaveBeenCalledWith<[DetectCyclesParams]>({
      excludedIds: [],
      subgraphIds: undefined,
      maxLength: 6,
    });
  });

  it('deve passar subgraphIds ao Neo4j no reprocessamento parcial', async () => {
    cycleRepo.detectCycles.mockResolvedValue([]);
    const subgraphIds = ['m1', 'm2', 'm3'];

    await handler.execute(
      new DetectCyclesCommand('operator-1', subgraphIds, ['old-cycle-id']),
    );

    expect(cycleRepo.detectCycles).toHaveBeenCalledWith(
      expect.objectContaining({ subgraphIds }),
    );
  });

  it('deve excluir militares LOCKED da detecção', async () => {
    militaryRepo.findLockedIds.mockResolvedValue(['locked-1', 'locked-2']);
    cycleRepo.detectCycles.mockResolvedValue([]);

    await handler.execute(new DetectCyclesCommand('operator-1'));

    expect(cycleRepo.detectCycles).toHaveBeenCalledWith(
      expect.objectContaining({ excludedIds: ['locked-1', 'locked-2'] }),
    );
  });

  it('deve salvar ciclos e emitir eventos para cada ciclo detectado', async () => {
    const m1 = makeMilitary('m1');
    const m2 = makeMilitary('m2');
    militaryRepo.findByIds.mockResolvedValue([m1, m2]);
    cycleRepo.detectCycles.mockResolvedValue([{ memberIds: ['m1', 'm2'] }]);
    cycleRepo.saveMany.mockResolvedValue();

    const count = await handler.execute(new DetectCyclesCommand('operator-1'));

    expect(count).toBe(1);
    expect(cycleRepo.saveMany).toHaveBeenCalledTimes(1);
    expect(militaryRepo.updateStatus).toHaveBeenCalledWith('m1', 'IN_CYCLE');
    expect(militaryRepo.updateStatus).toHaveBeenCalledWith('m2', 'IN_CYCLE');
    expect(eventBus.publish).toHaveBeenCalledWith(
      expect.any(CycleDetectedEvent),
    );
  });

  it('deve ignorar ciclos cujos membros já estão em ciclo ativo', async () => {
    militaryRepo.findByIds.mockResolvedValue([makeMilitary('m1'), makeMilitary('m2')]);
    cycleRepo.detectCycles.mockResolvedValue([{ memberIds: ['m1', 'm2'] }]);
    cycleRepo.existsActiveCycleWithMembers.mockResolvedValue(true);

    const count = await handler.execute(new DetectCyclesCommand('operator-1'));

    expect(count).toBe(0);
    expect(cycleRepo.saveMany).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('deve retornar 0 sem salvar quando Neo4j não encontra ciclos', async () => {
    cycleRepo.detectCycles.mockResolvedValue([]);

    const count = await handler.execute(new DetectCyclesCommand('operator-1'));

    expect(count).toBe(0);
    expect(cycleRepo.saveMany).not.toHaveBeenCalled();
  });
});
