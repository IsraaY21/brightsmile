import { AsyncResource } from 'node:async_hooks';
import { Inject, Logger, Module, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { Env } from '../config/env.js';

export const DATABASE = Symbol('DATABASE');

export type Database = NodePgDatabase & { $client: Pool };

const logger = new Logger('Database');

@Module({
  providers: [
    {
      provide: DATABASE,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): Database => {
        const pool = new Pool({
          connectionString: config.get('DATABASE_URL', { infer: true }),
        });
        // Without a listener, Node ends the process when an idle connection
        // breaks, for example when the database restarts. The listener is
        // bound to this moment, outside of any request: otherwise its log line
        // would carry the id of the request that opened the connection.
        pool.on(
          'error',
          AsyncResource.bind((error: Error) => {
            logger.warn(
              `An idle database connection was lost: ${error.message}`,
            );
          }),
        );
        return drizzle({ client: pool });
      },
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async onApplicationShutdown(): Promise<void> {
    await this.db.$client.end();
    logger.log('The database pool is closed');
  }
}
