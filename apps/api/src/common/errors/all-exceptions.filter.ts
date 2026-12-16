import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { currentRequestId } from '../request-context/request-context.js';
import { toErrorBody } from './error-response.js';
import { toLoggableError } from './loggable-error.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = toErrorBody(exception);
    if (body.statusCode >= 500) {
      const { message, stack } = toLoggableError(exception);
      this.logger.error(message, stack);
    }
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(body.statusCode)
      .json({ ...body, requestId: currentRequestId() });
  }
}
