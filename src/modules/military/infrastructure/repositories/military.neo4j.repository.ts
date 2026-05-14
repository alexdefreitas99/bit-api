import { Injectable, NotFoundException } from '@nestjs/common';
import { Neo4jService } from '../../../../infrastructure/neo4j/neo4j.service';
import {
  MilitaryFilters,
  MilitaryRepository,
  PaginatedResult,
  PaginationOptions,
} from './military.repository.interface';
import { MilitaryEntity, MilitaryProps } from '../../domain/entities/military.entity';
import { MilitaryStatusValue } from '../../domain/value-objects/military-status.vo';
import { Integer } from 'neo4j-driver';

@Injectable()
export class MilitaryNeo4jRepository implements MilitaryRepository {
  constructor(private readonly neo4j: Neo4jService) {}

  async save(military: MilitaryEntity): Promise<void> {
    const props = military.toObject();
    await this.neo4j.run(
      `MERGE (m:Military {id: $id})
       SET m += $props, m.updatedAt = $updatedAt`,
      {
        id: props.id,
        props: {
          ...props,
          createdAt: props.createdAt.toISOString(),
          updatedAt: props.updatedAt.toISOString(),
          operationalRestrictions: props.operationalRestrictions,
        },
        updatedAt: new Date().toISOString(),
      },
    );

    await this.neo4j.run(
      `MATCH (m:Military {id: $militaryId})
       MERGE (u:Unit {id: $unitId})
       MERGE (m)-[:BELONGS_TO]->(u)`,
      { militaryId: props.id, unitId: props.currentUnitId },
    );

    await this.neo4j.run(
      `MATCH (m:Military {id: $militaryId})
       OPTIONAL MATCH (m)-[r:WANTS_TO_GO_TO]->()
       DELETE r
       WITH m
       MERGE (u:Unit {id: $unitId})
       MERGE (m)-[:WANTS_TO_GO_TO]->(u)`,
      { militaryId: props.id, unitId: props.desiredUnitId },
    );
  }

  async findById(id: string): Promise<MilitaryEntity | null> {
    const result = await this.neo4j.run(
      'MATCH (m:Military {id: $id}) RETURN m',
      { id },
    );
    if (result.records.length === 0) return null;
    return this.toEntity(result.records[0].get('m').properties);
  }

  async findByCpf(cpf: string): Promise<MilitaryEntity | null> {
    const result = await this.neo4j.run(
      'MATCH (m:Military {cpf: $cpf}) RETURN m',
      { cpf },
    );
    if (result.records.length === 0) return null;
    return this.toEntity(result.records[0].get('m').properties);
  }

  async findAll(
    filters: MilitaryFilters,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<MilitaryEntity>> {
    const conditions: string[] = [];
    const params: Record<string, unknown> = {
      skip: (pagination.page - 1) * pagination.limit,
      limit: pagination.limit,
    };

    if (filters.status) {
      conditions.push('m.status = $status');
      params.status = filters.status;
    }
    if (filters.specialty) {
      conditions.push('m.specialty = $specialty');
      params.specialty = filters.specialty;
    }
    if (filters.currentUnitId) {
      conditions.push('m.currentUnitId = $currentUnitId');
      params.currentUnitId = filters.currentUnitId;
    }
    if (filters.location) {
      conditions.push('m.location = $location');
      params.location = filters.location;
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.neo4j.run(
      `MATCH (m:Military) ${where} RETURN count(m) AS total`,
      params,
    );
    const total = (countResult.records[0].get('total') as Integer).toNumber();

    const result = await this.neo4j.run(
      `MATCH (m:Military) ${where}
       RETURN m ORDER BY m.seniority DESC
       SKIP $skip LIMIT $limit`,
      params,
    );

    return {
      items: result.records.map((r) => this.toEntity(r.get('m').properties)),
      total,
      page: pagination.page,
      limit: pagination.limit,
    };
  }

  async findByIds(ids: string[]): Promise<MilitaryEntity[]> {
    if (ids.length === 0) return [];
    const result = await this.neo4j.run(
      'MATCH (m:Military) WHERE m.id IN $ids RETURN m',
      { ids },
    );
    return result.records.map((r) => this.toEntity(r.get('m').properties));
  }

  async findAvailableForExchange(): Promise<MilitaryEntity[]> {
    const result = await this.neo4j.run(
      `MATCH (m:Military)
       WHERE m.status IN ['AVAILABLE', 'NEEDS_REPROCESS']
       RETURN m`,
    );
    return result.records.map((r) => this.toEntity(r.get('m').properties));
  }

  async findLockedIds(): Promise<string[]> {
    const result = await this.neo4j.run(
      `MATCH (m:Military) WHERE m.status = 'LOCKED' RETURN m.id AS id`,
    );
    return result.records.map((r) => r.get('id') as string);
  }

  async updateStatus(id: string, status: MilitaryStatusValue): Promise<void> {
    const result = await this.neo4j.run(
      `MATCH (m:Military {id: $id})
       SET m.status = $status, m.updatedAt = $updatedAt
       RETURN m`,
      { id, status, updatedAt: new Date().toISOString() },
    );
    if (result.records.length === 0) {
      throw new NotFoundException(`Militar ${id} não encontrado`);
    }
  }

  async buildExchangeEdges(militaryId: string): Promise<void> {
    await this.neo4j.run(
      `MATCH (m1:Military {id: $militaryId}), (m2:Military)
       WHERE m2.id <> $militaryId
         AND m1.desiredUnitId = m2.currentUnitId
         AND m1.specialty = m2.specialty
         AND m1.status IN ['AVAILABLE', 'NEEDS_REPROCESS']
         AND m2.status IN ['AVAILABLE', 'NEEDS_REPROCESS']
         AND NOT m2.currentUnitId IN m1.operationalRestrictions
         AND NOT m1.currentUnitId IN m2.operationalRestrictions
       MERGE (m1)-[:CAN_EXCHANGE_WITH]->(m2)`,
      { militaryId },
    );

    await this.neo4j.run(
      `MATCH (m2:Military), (m1:Military {id: $militaryId})
       WHERE m2.id <> $militaryId
         AND m2.desiredUnitId = m1.currentUnitId
         AND m2.specialty = m1.specialty
         AND m2.status IN ['AVAILABLE', 'NEEDS_REPROCESS']
         AND m1.status IN ['AVAILABLE', 'NEEDS_REPROCESS']
         AND NOT m1.currentUnitId IN m2.operationalRestrictions
         AND NOT m2.currentUnitId IN m1.operationalRestrictions
       MERGE (m2)-[:CAN_EXCHANGE_WITH]->(m1)`,
      { militaryId },
    );
  }

  async removeExchangeEdges(militaryId: string): Promise<void> {
    await this.neo4j.run(
      `MATCH (m:Military {id: $militaryId})-[r:CAN_EXCHANGE_WITH]-()
       DELETE r`,
      { militaryId },
    );
  }

  async getSubgraphNeighbors(
    militaryIds: string[],
    excludedIds: string[],
  ): Promise<string[]> {
    const result = await this.neo4j.run(
      `MATCH (seed:Military)-[:CAN_EXCHANGE_WITH]-(neighbor:Military)
       WHERE seed.id IN $militaryIds
         AND NOT neighbor.id IN $excludedIds
         AND neighbor.status IN ['AVAILABLE', 'NEEDS_REPROCESS']
       RETURN collect(DISTINCT neighbor.id) AS neighborIds`,
      { militaryIds, excludedIds },
    );
    return result.records[0]?.get('neighborIds') as string[] ?? [];
  }

  async delete(id: string): Promise<void> {
    await this.neo4j.run(
      'MATCH (m:Military {id: $id}) DETACH DELETE m',
      { id },
    );
  }

  private toEntity(props: Record<string, unknown>): MilitaryEntity {
    const p = props as unknown as MilitaryProps;
    return MilitaryEntity.restore({
      ...p,
      createdAt: new Date(props.createdAt as string),
      updatedAt: new Date(props.updatedAt as string),
      operationalRestrictions: (props.operationalRestrictions as string[]) ?? [],
    });
  }
}
