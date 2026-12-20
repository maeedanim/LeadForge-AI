
import { resolve } from 'node:path';
import type { DataSourceOptions } from 'typeorm';

export function createDatabaseOptions(
  env: NodeJS.ProcessEnv,
): DataSourceOptions {
  return {
    type: 'postgres',
    host: env.DATABASE_HOST,
    port: Number(env.DATABASE_PORT),
    username: env.DATABASE_USER,
    password: env.DATABASE_PASSWORD,
    database: env.DATABASE_NAME,
    entities: [
      resolve(__dirname, '..', 'entities', '*{.entity.ts,.entity.js}'),
      resolve(
        __dirname,
        '..',
        'modules',
        '**',
        'entities',
        '*{.entity.ts,.entity.js}',
      ),
    ],
    migrations: [
      resolve(__dirname, '..', 'database', 'migrations', '*{.ts,.js}'),
    ],
    synchronize: false,
    migrationsRun: false,
    logging: false,
  };
}
