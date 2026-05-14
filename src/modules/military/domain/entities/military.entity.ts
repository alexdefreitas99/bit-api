import { BadRequestException } from '@nestjs/common';
import { MilitaryStatus, MilitaryStatusValue } from '../value-objects/military-status.vo';
import { Rank, RankName } from '../value-objects/rank.vo';

export interface MilitaryProps {
  id: string;
  name: string;
  cpf: string;
  rank: RankName;
  seniority: number;
  specialty: string;
  currentUnitId: string;
  desiredUnitId: string;
  status: MilitaryStatusValue;
  priorityDeclared: number;
  operationalUrgency: number;
  operationalRestrictions: string[];
  location: string;
  waitingDays: number;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateMilitaryProps = Omit<
  MilitaryProps,
  'status' | 'waitingDays' | 'createdAt' | 'updatedAt'
>;

export class MilitaryEntity {
  private readonly _rank: Rank;
  private readonly _status: MilitaryStatus;

  private constructor(private props: MilitaryProps) {
    this._rank = Rank.from(props.rank);
    this._status = MilitaryStatus.from(props.status);
  }

  static create(props: CreateMilitaryProps): MilitaryEntity {
    if (props.currentUnitId === props.desiredUnitId) {
      throw new BadRequestException(
        'Unidade desejada deve ser diferente da unidade atual',
      );
    }
    if (props.priorityDeclared < 1 || props.priorityDeclared > 5) {
      throw new BadRequestException('Prioridade declarada deve ser entre 1 e 5');
    }

    return new MilitaryEntity({
      ...props,
      status: 'AVAILABLE',
      waitingDays: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  static restore(props: MilitaryProps): MilitaryEntity {
    return new MilitaryEntity(props);
  }

  get id(): string { return this.props.id; }
  get name(): string { return this.props.name; }
  get cpf(): string { return this.props.cpf; }
  get rank(): RankName { return this.props.rank; }
  get rankOrder(): number { return this._rank.order; }
  get seniority(): number { return this.props.seniority; }
  get specialty(): string { return this.props.specialty; }
  get currentUnitId(): string { return this.props.currentUnitId; }
  get desiredUnitId(): string { return this.props.desiredUnitId; }
  get status(): MilitaryStatusValue { return this.props.status; }
  get priorityDeclared(): number { return this.props.priorityDeclared; }
  get operationalUrgency(): number { return this.props.operationalUrgency; }
  get operationalRestrictions(): string[] { return [...this.props.operationalRestrictions]; }
  get location(): string { return this.props.location; }
  get waitingDays(): number { return this.props.waitingDays; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }

  isAvailableForExchange(): boolean {
    return (
      this.props.status === 'AVAILABLE' || this.props.status === 'NEEDS_REPROCESS'
    );
  }

  isLocked(): boolean {
    return this.props.status === 'LOCKED';
  }

  hasRestrictionFor(unitId: string): boolean {
    return this.props.operationalRestrictions.includes(unitId);
  }

  requestTransfer(desiredUnitId: string): void {
    if (this.props.status === 'LOCKED') {
      throw new BadRequestException(
        'Militar em ciclo aprovado não pode alterar pedido de permuta',
      );
    }
    if (desiredUnitId === this.props.currentUnitId) {
      throw new BadRequestException(
        'Unidade desejada deve ser diferente da atual',
      );
    }
    this.props.desiredUnitId = desiredUnitId;
    this.props.status = 'AVAILABLE';
    this.props.updatedAt = new Date();
  }

  markInCycle(): void {
    if (this.props.status === 'LOCKED') {
      throw new BadRequestException('Militar já está em ciclo aprovado');
    }
    this.props.status = 'IN_CYCLE';
    this.props.updatedAt = new Date();
  }

  lock(): void {
    this.props.status = 'LOCKED';
    this.props.updatedAt = new Date();
  }

  markNeedsReprocess(): void {
    if (this.props.status !== 'IN_CYCLE') {
      throw new BadRequestException(
        'Apenas militares em ciclo podem ser marcados para reprocessamento',
      );
    }
    this.props.status = 'NEEDS_REPROCESS';
    this.props.updatedAt = new Date();
  }

  toObject(): MilitaryProps {
    return { ...this.props };
  }
}
