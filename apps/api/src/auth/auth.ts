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
import type { Mail, Mailer } from '../mail/mailer.js';
import {
  existingAccountMail,
  VERIFICATION_LINK_MINUTES,
  verificationMail,
} from './auth-mails.js';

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

function errorCode(error: unknown): string {
  return error instanceof Error && 'code' in error
    ? String(error.code)
    : 'UNKNOWN';
}

export function createAuth(
  db: Database,
  mailer: Mailer,
  settings: AuthSettings,
) {
  // Not awaited: a request that sends an email must not take longer than one
  // that sends none, and a mail server that is down must not fail it.
  function sendInBackground(mail: Mail): void {
    mailer.send(mail).catch((error: unknown) => {
      // The message of an SMTP error can hold the address. The code cannot.
      logger.error(`Could not send an email: ${errorCode(error)}`);
    });
  }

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
    emailAndPassword: {
      enabled: true,
      // Sign-in answers 403 until the address is verified. Sign-up opens no
      // session and answers an address that has an account like a new one.
      requireEmailVerification: true,
      onExistingUserSignUp: ({ user }) => {
        sendInBackground(existingAccountMail(user.email));
        return Promise.resolve();
      },
    },
    emailVerification: {
      expiresIn: VERIFICATION_LINK_MINUTES * 60,
      sendOnSignIn: true,
      // The library's own link redirects to a callbackURL from the request
      // body. This one ends at the JSON answer of the API.
      sendVerificationEmail: ({ user, token }) => {
        const link = `${settings.baseURL}${AUTH_BASE_PATH}/verify-email?token=${token}`;
        sendInBackground(verificationMail(user.email, link));
        return Promise.resolve();
      },
    },
    logger: { log: writeLog },
    // By default Better Auth answers an unexpected error itself, with an empty
    // 500, and prints the error with the values of its query. Thrown, the
    // error reaches the exception filter like every other 500.
    onAPIError: { throw: true },
  });
}

export type Auth = ReturnType<typeof createAuth>;
