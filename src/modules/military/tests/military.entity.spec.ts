import { MilitaryEntity } from '../domain/entities/military.entity';
import { BadRequestException } from '@nestjs/common';

const baseProps = {
  id: 'mil-1',
  name: 'João Silva',
  cpf: '123.456.789-00',
  rank: 'Capitão' as const,
  seniority: 10,
  specialty: 'Infantaria',
  currentUnitId: 'unit-a',
  desiredUnitId: 'unit-b',
  priorityDeclared: 3,
  operationalUrgency: 2,
  operationalRestrictions: [],
  location: 'Rio de Janeiro',
};

describe('MilitaryEntity', () => {
  describe('create', () => {
    it('deve criar militar com status AVAILABLE', () => {
      const military = MilitaryEntity.create(baseProps);
      expect(military.status).toBe('AVAILABLE');
      expect(military.waitingDays).toBe(0);
    });

    it('não deve criar com unidade atual igual à desejada', () => {
      expect(() =>
        MilitaryEntity.create({ ...baseProps, desiredUnitId: 'unit-a' }),
      ).toThrow(BadRequestException);
    });

    it('não deve criar com prioridade fora do intervalo', () => {
      expect(() =>
        MilitaryEntity.create({ ...baseProps, priorityDeclared: 6 }),
      ).toThrow(BadRequestException);
    });
  });

  describe('lock', () => {
    it('deve bloquear militar para novo ciclo', () => {
      const military = MilitaryEntity.create(baseProps);
      military.lock();
      expect(military.status).toBe('LOCKED');
      expect(military.isLocked()).toBe(true);
    });
  });

  describe('markNeedsReprocess', () => {
    it('deve marcar IN_CYCLE como NEEDS_REPROCESS', () => {
      const military = MilitaryEntity.create(baseProps);
      military.markInCycle();
      military.markNeedsReprocess();
      expect(military.status).toBe('NEEDS_REPROCESS');
    });

    it('não deve reprocessar militar AVAILABLE', () => {
      const military = MilitaryEntity.create(baseProps);
      expect(() => military.markNeedsReprocess()).toThrow(BadRequestException);
    });
  });

  describe('requestTransfer', () => {
    it('deve atualizar unidade desejada', () => {
      const military = MilitaryEntity.create(baseProps);
      military.requestTransfer('unit-c');
      expect(military.desiredUnitId).toBe('unit-c');
      expect(military.status).toBe('AVAILABLE');
    });

    it('não deve permitir transferência de militar LOCKED', () => {
      const military = MilitaryEntity.create(baseProps);
      military.lock();
      expect(() => military.requestTransfer('unit-c')).toThrow(BadRequestException);
    });
  });

  describe('hasRestrictionFor', () => {
    it('deve retornar true quando unidade está restrita', () => {
      const military = MilitaryEntity.create({
        ...baseProps,
        operationalRestrictions: ['unit-restricted'],
      });
      expect(military.hasRestrictionFor('unit-restricted')).toBe(true);
      expect(military.hasRestrictionFor('unit-ok')).toBe(false);
    });
  });
});
