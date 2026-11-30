import { ConsoleLogger, Injectable, type LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import { currentRequestId } from '../request-context/request-context.js';

@Injectable()
export class AppLogger extends ConsoleLogger {
  constructor(config: ConfigService<Env, true>) {
    super({
      logLevels: [config.get('LOG_LEVEL', { infer: true })],
      json: config.get('NODE_ENV', { infer: true }) === 'production',
      flattenParams: true,
    });
  }

  protected override printMessages(
    messages: unknown[],
    context?: string,
    logLevel?: LogLevel,
    writeStreamType?: 'stdout' | 'stderr',
    errorStack?: unknown,
    params?: Record<string, unknown>,
  ): void {
    const requestId = currentRequestId();
    super.printMessages(
      messages,
      context,
      logLevel,
      writeStreamType,
      errorStack,
      requestId ? { requestId, ...params } : params,
    );
  }
}
