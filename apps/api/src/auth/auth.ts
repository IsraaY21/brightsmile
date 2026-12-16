import { Logger } from '@nestjs/common';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { toLoggableError } from '../common/errors/loggable-error.js';
import type { Database } from '../db/database.module.js';
import {
  accounts,
  sessions,
  users,
  verifications,
} from '../db/schema/index.js';

export const AUTH_BASE_PATH = '/api/auth';

export interface AuthSettings {
  baseURL: string;
  secret: string;
}

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const logger = new Logger('Auth');

// Better Auth passes extra values after the message, such as the email address
// of a failed sign-in. Only an error is kept, without the values of its query.
function writeLog(level: LogLevel, message: string, ...args: unknown[]): void {
  const error = args.find((arg) => arg instanceof Error);
  const line =
    error === undefined
      ? message
      : `${message}: ${toLoggableError(error).message}`;
  logger[level === 'info' ? 'log' : level](line);
}

export function createAuth(db: Database, settings: AuthSettings) {
  return betterAuth({
    baseURL: settings.baseURL,
    basePath: AUTH_BASE_PATH,
    secret: settings.secret,
    database: drizzleAdapter(db, {
      provider: 'pg',
      usePlural: true,
      schema: { users, sessions, accounts, verifications },
    }),
    advanced: {
      database: { generateId: 'uuid' },
      // Better Auth skips its origin check when NODE_ENV is "test". Set here,
      // the check also runs in the e2e tests.
      disableOriginCheck: false,
    },
    emailAndPassword: { enabled: true },
    logger: { log: writeLog },
    // By default Better Auth answers an unexpected error itself, with an empty
    // 500, and prints the error with the values of its query. Thrown, the
    // error reaches the exception filter like every other 500.
    onAPIError: { throw: true },
  });
}

export type Auth = ReturnType<typeof createAuth>;
