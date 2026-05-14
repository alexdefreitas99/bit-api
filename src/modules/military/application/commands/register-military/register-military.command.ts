import { ICommand } from '@nestjs/cqrs';
import { RankName } from '../../../domain/value-objects/rank.vo';

export class RegisterMilitaryCommand implements ICommand {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly cpf: string,
    public readonly rank: RankName,
    public readonly seniority: number,
    public readonly specialty: string,
    public readonly currentUnitId: string,
    public readonly desiredUnitId: string,
    public readonly priorityDeclared: number,
    public readonly operationalUrgency: number,
    public readonly operationalRestrictions: string[],
    public readonly location: string,
    public readonly actor: string,
  ) {}
}
