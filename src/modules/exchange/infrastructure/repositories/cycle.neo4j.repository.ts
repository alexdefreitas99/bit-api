import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Neo4jService } from '../../../../infrastructure/neo4j/neo4j.service';
import {
  CycleCandidate,
  CyclePaginatedResult,
  CyclePaginationOptions,
  CycleRepository,
  DetectCyclesParams,
} from './cycle.repository.interface';
import { CycleEntity, CycleProps } from '../../domain/entities/cycle.entity';
import { CycleStatusValue } from '../../domain/value-objects/cycle-status.vo';
import { Integer } from 'neo4j-driver';

@Injectable()
export class CycleNeo4jRepository implements CycleRepository {
  private readonly logger = new Logger(CycleNeo4jRepository.name);

  constructor(private readonly neo4j: Neo4jService) {}

  /**
   * Delega inteiramente ao Neo4j a detecção de ciclos simples no grafo
   * CAN_EXCHANGE_WITH, usando variable-length path patterns do Cypher.
   *
   * Garantias embutidas na query:
   *  1. Apenas nós AVAILABLE ou NEEDS_REPROCESS participam
   *  2. Nenhum nó LOCKED (excludedIds) entra no caminho
   *  3. Deduplicação canônica: retorna apenas o ciclo cujo nó inicial
   *     tem o menor id() interno do Neo4j — evita A→B→C e B→C→A como duplicatas
   *  4. Unicidade de nós: rejeita caminhos onde um nó intermediário se repete
   *  5. Escopo opcional: quando subgraphIds for fornecido, restringe a busca
   *     exclusivamente àquele subconjunto (reprocessamento parcial)
   */
  async detectCycles(params: DetectCyclesParams): Promise<CycleCandidate[]> {
    const { excludedIds, subgraphIds, maxLength } = params;
    const scopedToSubgraph = subgraphIds && subgraphIds.length > 0;

    /*
     * A condição `size($subgraphIds) = 0 OR node.id IN $subgraphIds` permite
     * usar a mesma query para detecção completa (subgraphIds=[]) e parcial.
     * Neo4j avalia o predicado com short-circuit, então o índice de
     * `size([])=0` é trivial e não percorre o array.
     */
    const cypher = `
      MATCH path = (start:Military)-[:CAN_EXCHANGE_WITH*2..${maxLength}]->(start)
      WHERE start.status IN ['AVAILABLE', 'NEEDS_REPROCESS']
        AND NOT start.id IN $excludedIds
        AND ($scopedToSubgraph = false OR start.id IN $subgraphIds)
        AND ALL(n IN nodes(path)[1..-1]
                WHERE n.status IN ['AVAILABLE', 'NEEDS_REPROCESS']
                  AND NOT n.id IN $excludedIds
                  AND ($scopedToSubgraph = false OR n.id IN $subgraphIds))
        AND id(start) = min([n IN nodes(path)[0..-1] | id(n)])
        AND none(n IN nodes(path)[0..-1]
                 WHERE size([m IN nodes(path)[0..-1] WHERE id(m) = id(n)]) > 1)
      RETURN [n IN nodes(path)[0..-1] | n.id] AS memberIds
    `;

    const result = await this.neo4j.run(cypher, {
      excludedIds,
      subgraphIds: subgraphIds ?? [],
      scopedToSubgraph,
    });

    const candidates = result.records.map((r) => ({
      memberIds: r.get('memberIds') as string[],
    }));

    this.logger.log(
      `Neo4j detectou ${candidates.length} ciclos` +
      (scopedToSubgraph ? ` no subgrafo de ${subgraphIds!.length} militares` : ' (grafo completo)'),
    );

    return candidates;
  }

  async save(cycle: CycleEntity): Promise<void> {
    const props = cycle.toObject();
    await this.neo4j.run(
      `MERGE (c:ExchangeCycle {id: $id})
       SET c += $props`,
      { id: props.id, props: this.serialize(props) },
    );

    for (let i = 0; i < props.memberIds.length; i++) {
      await this.neo4j.run(
        `MATCH (m:Military {id: $militaryId}), (c:ExchangeCycle {id: $cycleId})
         MERGE (m)-[:PART_OF_CYCLE {order: $order}]->(c)`,
        { militaryId: props.memberIds[i], cycleId: props.id, order: i },
      );
    }
  }

  async saveMany(cycles: CycleEntity[]): Promise<void> {
    await Promise.all(cycles.map((c) => this.save(c)));
  }

  async findById(id: string): Promise<CycleEntity | null> {
    const result = await this.neo4j.run(
      'MATCH (c:ExchangeCycle {id: $id}) RETURN c',
      { id },
    );
    if (result.records.length === 0) return null;
    return this.toEntity(result.records[0].get('c').properties);
  }

  async findByStatus(
    status: CycleStatusValue,
    pagination: CyclePaginationOptions,
  ): Promise<CyclePaginatedResult> {
    const skip = (pagination.page - 1) * pagination.limit;

    const countResult = await this.neo4j.run(
      `MATCH (c:ExchangeCycle {status: $status}) RETURN count(c) AS total`,
      { status },
    );
    const total = (countResult.records[0].get('total') as Integer).toNumber();

    const result = await this.neo4j.run(
      `MATCH (c:ExchangeCycle {status: $status})
       RETURN c ORDER BY c.score DESC
       SKIP $skip LIMIT $limit`,
      { status, skip, limit: pagination.limit },
    );

    return {
      items: result.records.map((r) => this.toEntity(r.get('c').properties)),
      total,
      page: pagination.page,
      limit: pagination.limit,
    };
  }

  async findByMilitaryId(militaryId: string): Promise<CycleEntity[]> {
    const result = await this.neo4j.run(
      `MATCH (m:Military {id: $militaryId})-[:PART_OF_CYCLE]->(c:ExchangeCycle)
       RETURN c ORDER BY c.detectedAt DESC`,
      { militaryId },
    );
    return result.records.map((r) => this.toEntity(r.get('c').properties));
  }

  async updateStatus(
    id: string,
    status: CycleStatusValue,
    extra?: Partial<{
      approvedAt: Date;
      rejectedAt: Date;
      approvedBy: string;
      rejectedBy: string;
      rejectionReason: string;
    }>,
  ): Promise<void> {
    const updates: Record<string, unknown> = { status };
    if (extra?.approvedAt) updates.approvedAt = extra.approvedAt.toISOString();
    if (extra?.rejectedAt) updates.rejectedAt = extra.rejectedAt.toISOString();
    if (extra?.approvedBy) updates.approvedBy = extra.approvedBy;
    if (extra?.rejectedBy) updates.rejectedBy = extra.rejectedBy;
    if (extra?.rejectionReason) updates.rejectionReason = extra.rejectionReason;

    const result = await this.neo4j.run(
      `MATCH (c:ExchangeCycle {id: $id}) SET c += $updates RETURN c`,
      { id, updates },
    );
    if (result.records.length === 0) {
      throw new NotFoundException(`Ciclo ${id} não encontrado`);
    }
  }

  async existsActiveCycleWithMembers(memberIds: string[]): Promise<boolean> {
    const result = await this.neo4j.run(
      `MATCH (m:Military)-[:PART_OF_CYCLE]->(c:ExchangeCycle)
       WHERE m.id IN $memberIds AND c.status IN ['PENDING', 'APPROVED']
       RETURN count(c) AS total`,
      { memberIds },
    );
    const total = (result.records[0].get('total') as Integer).toNumber();
    return total > 0;
  }

  private serialize(props: CycleProps): Record<string, unknown> {
    return {
      id: props.id,
      memberIds: props.memberIds,
      score: props.score,
      status: props.status,
      isPartialReprocess: props.isPartialReprocess,
      parentCycleIds: props.parentCycleIds,
      detectedAt: props.detectedAt.toISOString(),
      approvedAt: props.approvedAt?.toISOString() ?? null,
      rejectedAt: props.rejectedAt?.toISOString() ?? null,
      approvedBy: props.approvedBy,
      rejectedBy: props.rejectedBy,
      rejectionReason: props.rejectionReason,
    };
  }

  private toEntity(props: Record<string, unknown>): CycleEntity {
    return CycleEntity.restore({
      id: props.id as string,
      memberIds: props.memberIds as string[],
      score: props.score as number,
      status: props.status as CycleStatusValue,
      isPartialReprocess: props.isPartialReprocess as boolean,
      parentCycleIds: (props.parentCycleIds as string[]) ?? [],
      detectedAt: new Date(props.detectedAt as string),
      approvedAt: props.approvedAt ? new Date(props.approvedAt as string) : null,
      rejectedAt: props.rejectedAt ? new Date(props.rejectedAt as string) : null,
      approvedBy: (props.approvedBy as string) ?? null,
      rejectedBy: (props.rejectedBy as string) ?? null,
      rejectionReason: (props.rejectionReason as string) ?? null,
    });
  }
}
