import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import neo4j, { Driver, QueryResult, Session } from 'neo4j-driver';
import { Neo4jConfig } from '../../config/configuration';

export const NEO4J_CONFIG = 'NEO4J_CONFIG';

@Injectable()
export class Neo4jService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(Neo4jService.name);
  private driver: Driver;

  constructor(@Inject(NEO4J_CONFIG) private readonly config: Neo4jConfig) {}

  async onModuleInit(): Promise<void> {
    this.driver = neo4j.driver(
      this.config.uri,
      neo4j.auth.basic(this.config.username, this.config.password),
    );
    await this.driver.verifyConnectivity();
    this.logger.log('Neo4j connected');
    await this.initConstraints();
  }

  async onModuleDestroy(): Promise<void> {
    await this.driver.close();
  }

  getSession(database?: string): Session {
    return this.driver.session({ database: database ?? this.config.database });
  }

  async run(
    cypher: string,
    params: Record<string, unknown> = {},
  ): Promise<QueryResult> {
    const session = this.getSession();
    try {
      return await session.run(cypher, params);
    } finally {
      await session.close();
    }
  }

  async runInTransaction<T>(
    fn: (tx: Parameters<Parameters<Session['executeWrite']>[0]>[0]) => Promise<T>,
  ): Promise<T> {
    const session = this.getSession();
    try {
      return await session.executeWrite(fn);
    } finally {
      await session.close();
    }
  }

  private async initConstraints(): Promise<void> {
    const constraints = [
      'CREATE CONSTRAINT military_id IF NOT EXISTS FOR (m:Military) REQUIRE m.id IS UNIQUE',
      'CREATE CONSTRAINT unit_id IF NOT EXISTS FOR (u:Unit) REQUIRE u.id IS UNIQUE',
      'CREATE CONSTRAINT cycle_id IF NOT EXISTS FOR (c:ExchangeCycle) REQUIRE c.id IS UNIQUE',
      'CREATE INDEX military_status IF NOT EXISTS FOR (m:Military) ON (m.status)',
      'CREATE INDEX military_specialty IF NOT EXISTS FOR (m:Military) ON (m.specialty)',
      'CREATE INDEX cycle_status IF NOT EXISTS FOR (c:ExchangeCycle) ON (c.status)',
    ];

    for (const cypher of constraints) {
      try {
        await this.run(cypher);
      } catch {
        // constraint already exists — safe to ignore
      }
    }
    this.logger.log('Neo4j constraints initialized');
  }
}
