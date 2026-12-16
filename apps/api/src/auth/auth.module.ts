import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import {
  DATABASE,
  type Database,
  DatabaseModule,
} from '../db/database.module.js';
import { type Auth, createAuth } from './auth.js';

export const AUTH = Symbol('AUTH');

@Module({
  imports: [DatabaseModule],
  providers: [
    {
      provide: AUTH,
      inject: [DATABASE, ConfigService],
      useFactory: (db: Database, config: ConfigService<Env, true>): Auth =>
        createAuth(db, {
          baseURL: config.get('BETTER_AUTH_URL', { infer: true }),
          secret: config.get('BETTER_AUTH_SECRET', { infer: true }),
        }),
    },
  ],
  exports: [AUTH],
})
export class AuthModule {}
