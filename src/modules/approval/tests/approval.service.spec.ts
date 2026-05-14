import { CycleEntity } from '../../exchange/domain/entities/cycle.entity';
import { BadRequestException } from '@nestjs/common';

describe('CycleEntity — Workflow de Aprovação', () => {
  const makeCycle = (status: 'PENDING' | 'APPROVED' | 'REJECTED' = 'PENDING') =>
    CycleEntity.restore({
      id: 'cycle-1',
      memberIds: ['m1', 'm2'],
      score: 0.75,
      status,
      isPartialReprocess: false,
      parentCycleIds: [],
      detectedAt: new Date(),
      approvedAt: null,
      rejectedAt: null,
      approvedBy: null,
      rejectedBy: null,
      rejectionReason: null,
    });

  describe('approve', () => {
    it('deve aprovar ciclo PENDING', () => {
      const cycle = makeCycle('PENDING');
      cycle.approve('commander-1');
      expect(cycle.status).toBe('APPROVED');
      expect(cycle.approvedBy).toBe('commander-1');
      expect(cycle.approvedAt).toBeInstanceOf(Date);
    });

    it('não deve aprovar ciclo já APPROVED', () => {
      const cycle = makeCycle('APPROVED');
      expect(() => cycle.approve('commander-1')).toThrow(BadRequestException);
    });

    it('não deve aprovar ciclo REJECTED', () => {
      const cycle = makeCycle('REJECTED');
      expect(() => cycle.approve('commander-1')).toThrow(BadRequestException);
    });
  });

  describe('reject', () => {
    it('deve rejeitar ciclo PENDING', () => {
      const cycle = makeCycle('PENDING');
      cycle.reject('commander-1', 'Restrição operacional');
      expect(cycle.status).toBe('REJECTED');
      expect(cycle.rejectedBy).toBe('commander-1');
      expect(cycle.rejectionReason).toBe('Restrição operacional');
    });

    it('não deve rejeitar ciclo já APPROVED', () => {
      const cycle = makeCycle('APPROVED');
      expect(() => cycle.reject('commander-1', 'motivo')).toThrow(BadRequestException);
    });
  });

  describe('markReprocessing', () => {
    it('deve marcar ciclo REJECTED para reprocessamento', () => {
      const cycle = makeCycle('REJECTED');
      cycle.markReprocessing();
      expect(cycle.status).toBe('REPROCESSING');
    });

    it('não deve marcar ciclo PENDING para reprocessamento', () => {
      const cycle = makeCycle('PENDING');
      expect(() => cycle.markReprocessing()).toThrow(BadRequestException);
    });
  });
});
