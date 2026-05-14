import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { RankName } from '../../domain/value-objects/rank.vo';

export class CreateMilitaryDto {
  @ApiProperty({ example: 'João da Silva' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '123.456.789-00' })
  @IsString()
  @Matches(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/, { message: 'CPF inválido' })
  cpf: string;

  @ApiProperty({ enum: ['Coronel', 'Tenente-Coronel', 'Major', 'Capitão', 'Primeiro-Tenente', 'Segundo-Tenente', 'Aspirante', 'Sub-Tenente', 'Primeiro-Sargento', 'Segundo-Sargento', 'Terceiro-Sargento', 'Cabo', 'Soldado'] })
  @IsString()
  @IsNotEmpty()
  rank: RankName;

  @ApiProperty({ example: 15, description: 'Anos de serviço' })
  @IsInt()
  @Min(0)
  seniority: number;

  @ApiProperty({ example: 'Infantaria' })
  @IsString()
  @IsNotEmpty()
  specialty: string;

  @ApiProperty({ example: 'unit-uuid-123' })
  @IsString()
  @IsNotEmpty()
  currentUnitId: string;

  @ApiProperty({ example: 'unit-uuid-456' })
  @IsString()
  @IsNotEmpty()
  desiredUnitId: string;

  @ApiProperty({ example: 3, minimum: 1, maximum: 5, description: 'Prioridade declarada (1=baixa, 5=máxima)' })
  @IsInt()
  @Min(1)
  @Max(5)
  priorityDeclared: number;

  @ApiProperty({ example: 2, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  operationalUrgency: number;

  @ApiPropertyOptional({ example: ['unit-uuid-789'], description: 'Unidades com restrição operacional' })
  @IsArray()
  @IsString({ each: true })
  operationalRestrictions: string[] = [];

  @ApiProperty({ example: 'Rio de Janeiro' })
  @IsString()
  @IsNotEmpty()
  location: string;
}
