import { BadRequestException } from '@nestjs/common';
import { CycleStatus, CycleStatusValue } from '../value-objects/cycle-status.vo';

export interface CycleProps {
  id: string;
  memberIds: string[];
  score: number;
  status: CycleStatusValue;
  isPartialReprocess: boolean;
  parentCycleIds: string[];
  detectedAt: Date;
  approvedAt: Date | null;
  rejectedAt: Date | null;
  approvedBy: string | null;
  rejectedBy: string | null;
  rejectionReason: string | null;
}

export type CreateCycleProps = Pick<
  CycleProps,
  'id' | 'memberIds' | 'score' | 'isPartialReprocess' | 'parentCycleIds'
>;

export class CycleEntity {
  private readonly _status: CycleStatus;

  private constructor(private props: CycleProps) {
    this._status = CycleStatus.from(props.status);
  }

  static create(props: CreateCycleProps): CycleEntity {
    if (props.memberIds.length < 2) {
      throw new BadRequestException('Ciclo deve ter pelo menos 2 integrantes');
    }
    return new CycleEntity({
      ...props,
      status: 'PENDING',
      detectedAt: new Date(),
      approvedAt: null,
      rejectedAt: null,
      approvedBy: null,
      rejectedBy: null,
      rejectionReason: null,
    });
  }

  static restore(props: CycleProps): CycleEntity {
    return new CycleEntity(props);
  }

  get id(): string { return this.props.id; }
  get memberIds(): string[] { return [...this.props.memberIds]; }
  get score(): number { return this.props.score; }
  get status(): CycleStatusValue { return this.props.status; }
  get isPartialReprocess(): boolean { return this.props.isPartialReprocess; }
  get parentCycleIds(): string[] { return [...this.props.parentCycleIds]; }
  get detectedAt(): Date { return this.props.detectedAt; }
  get approvedAt(): Date | null { return this.props.approvedAt; }
  get rejectedAt(): Date | null { return this.props.rejectedAt; }
  get approvedBy(): string | null { return this.props.approvedBy; }
  get rejectedBy(): string | null { return this.props.rejectedBy; }
  get rejectionReason(): string | null { return this.props.rejectionReason; }
  get size(): number { return this.props.memberIds.length; }

  approve(approvedBy: string): void {
    if (!this._status.canApprove()) {
      throw new BadRequestException(
        `Ciclo não pode ser aprovado no estado: ${this.props.status}`,
      );
    }
    this.props.status = 'APPROVED';
    this.props.approvedAt = new Date();
    this.props.approvedBy = approvedBy;
  }

  reject(rejectedBy: string, reason: string): void {
    if (!this._status.canReject()) {
      throw new BadRequestException(
        `Ciclo não pode ser rejeitado no estado: ${this.props.status}`,
      );
    }
    this.props.status = 'REJECTED';
    this.props.rejectedAt = new Date();
    this.props.rejectedBy = rejectedBy;
    this.props.rejectionReason = reason;
  }

  markReprocessing(): void {
    if (!this._status.canReprocess()) {
      throw new BadRequestException(
        `Ciclo não pode ser reprocessado no estado: ${this.props.status}`,
      );
    }
    this.props.status = 'REPROCESSING';
  }

  includesMember(militaryId: string): boolean {
    return this.props.memberIds.includes(militaryId);
  }

  toObject(): CycleProps {
    return { ...this.props };
  }
}
