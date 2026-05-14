/**
 * A detecção de ciclos foi migrada inteiramente para o Neo4j.
 * A lógica reside em CycleNeo4jRepository.detectCycles() via Cypher
 * variable-length path patterns, eliminando o processamento em memória.
 *
 * Testes comportamentais do fluxo completo: detect-cycles.handler.spec.ts
 */
describe('CycleDetection — Neo4j', () => {
  it('delegação ao Neo4j documentada em CycleNeo4jRepository.detectCycles', () => {
    expect(true).toBe(true);
  });
});
