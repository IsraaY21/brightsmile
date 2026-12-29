import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import {
  DATABASE,
  type Database,
  DatabaseModule,
} from '../db/database.module.js';
import { MailModule } from '../mail/mail.module.js';
import { Mailer } from '../mail/mailer.js';
import { type Auth, createAuth } from './auth.js';

export const AUTH = Symbol('AUTH');

@Module({
  imports: [DatabaseModule, MailModule],
  providers: [
    {
      provide: AUTH,
      inject: [DATABASE, Mailer, ConfigService],
      useFactory: (
        db: Database,
        mailer: Mailer,
        config: ConfigService<Env, true>,
      ): Auth =>
        createAuth(db, mailer, {
          baseURL: config.get('BETTER_AUTH_URL', { infer: true }),
          secret: config.get('BETTER_AUTH_SECRET', { infer: true }),
        }),
    },
  ],
  exports: [AUTH],
})
export class AuthModule {}
