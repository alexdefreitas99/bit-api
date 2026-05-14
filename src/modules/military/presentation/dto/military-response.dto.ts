import { ApiProperty } from '@nestjs/swagger';
import { MilitaryEntity } from '../../domain/entities/military.entity';
import { MilitaryStatusValue } from '../../domain/value-objects/military-status.vo';
import { RankName } from '../../domain/value-objects/rank.vo';

export class MilitaryResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() rank: RankName;
  @ApiProperty() rankOrder: number;
  @ApiProperty() seniority: number;
  @ApiProperty() specialty: string;
  @ApiProperty() currentUnitId: string;
  @ApiProperty() desiredUnitId: string;
  @ApiProperty() status: MilitaryStatusValue;
  @ApiProperty() priorityDeclared: number;
  @ApiProperty() operationalUrgency: number;
  @ApiProperty() operationalRestrictions: string[];
  @ApiProperty() location: string;
  @ApiProperty() waitingDays: number;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;

  static fromEntity(entity: MilitaryEntity): MilitaryResponseDto {
    const dto = new MilitaryResponseDto();
    dto.id = entity.id;
    dto.name = entity.name;
    dto.rank = entity.rank;
    dto.rankOrder = entity.rankOrder;
    dto.seniority = entity.seniority;
    dto.specialty = entity.specialty;
    dto.currentUnitId = entity.currentUnitId;
    dto.desiredUnitId = entity.desiredUnitId;
    dto.status = entity.status;
    dto.priorityDeclared = entity.priorityDeclared;
    dto.operationalUrgency = entity.operationalUrgency;
    dto.operationalRestrictions = entity.operationalRestrictions;
    dto.location = entity.location;
    dto.waitingDays = entity.waitingDays;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }
}
