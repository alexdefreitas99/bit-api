export type CycleStatusValue =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'REPROCESSING';

export class CycleStatus {
  private constructor(private readonly value: CycleStatusValue) {}

  static pending(): CycleStatus { return new CycleStatus('PENDING'); }
  static approved(): CycleStatus { return new CycleStatus('APPROVED'); }
  static rejected(): CycleStatus { return new CycleStatus('REJECTED'); }
  static reprocessing(): CycleStatus { return new CycleStatus('REPROCESSING'); }
  static from(value: CycleStatusValue): CycleStatus { return new CycleStatus(value); }

  isPending(): boolean { return this.value === 'PENDING'; }
  isApproved(): boolean { return this.value === 'APPROVED'; }
  isRejected(): boolean { return this.value === 'REJECTED'; }

  canApprove(): boolean { return this.value === 'PENDING'; }
  canReject(): boolean { return this.value === 'PENDING'; }
  canReprocess(): boolean { return this.value === 'REJECTED'; }

  toString(): CycleStatusValue { return this.value; }
}
