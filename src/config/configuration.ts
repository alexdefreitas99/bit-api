export interface Neo4jConfig {
  uri: string;
  username: string;
  password: string;
  database: string;
}

export interface RedisConfig {
  host: string;
  port: number;
  password: string | undefined;
}

export interface AppConfig {
  port: number;
  jwt: {
    secret: string;
    expiresIn: string;
    refreshSecret: string;
    refreshExpiresIn: string;
  };
  neo4j: Neo4jConfig;
  mongodb: { uri: string };
  redis: RedisConfig;
  cycleDetection: {
    maxCycleLength: number;
    detectionIntervalMs: number;
  };
}

export default (): AppConfig => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  jwt: {
    secret: process.env.JWT_SECRET ?? 'changeme',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'changeme-refresh',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },
  neo4j: {
    uri: process.env.NEO4J_URI ?? 'bolt://localhost:7687',
    username: process.env.NEO4J_USERNAME ?? 'neo4j',
    password: process.env.NEO4J_PASSWORD ?? 'permuta@2024',
    database: process.env.NEO4J_DATABASE ?? 'neo4j',
  },
  mongodb: {
    uri: process.env.MONGODB_URI ?? 'mongodb://localhost:27017/permuta-audit',
  },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  cycleDetection: {
    maxCycleLength: parseInt(process.env.MAX_CYCLE_LENGTH ?? '6', 10),
    detectionIntervalMs: parseInt(
      process.env.DETECTION_INTERVAL_MS ?? '300000',
      10,
    ),
  },
});
