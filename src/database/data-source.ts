import { config } from 'dotenv';
import { DataSource } from 'typeorm';

config({ quiet: true });

/**
 * Standalone DataSource used only by the TypeORM CLI to generate and run
 * migrations (`npm run migration:generate` / `migration:run`). The running
 * application connects to the database via AppModule's TypeOrmModule
 * instead of this file.
 */
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USER || 'issueflow',
  password: process.env.DB_PASSWORD || 'issueflow',
  database: process.env.DB_NAME || 'issueflow',
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
