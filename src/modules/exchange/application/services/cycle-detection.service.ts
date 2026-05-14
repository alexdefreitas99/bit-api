/**
 * A detecção de ciclos foi migrada inteiramente para o Neo4j.
 * A lógica reside em CycleNeo4jRepository.detectCycles(), que executa
 * a query Cypher com variable-length path patterns diretamente no grafo.
 *
 * @see CycleNeo4jRepository.detectCycles
 * @see CycleRepository.detectCycles
 */
export {};
