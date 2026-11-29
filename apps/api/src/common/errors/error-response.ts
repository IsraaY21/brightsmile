import { HttpException, HttpStatus } from '@nestjs/common';
import {
  type ErrorDetail,
  ValidationFailedException,
} from './validation-failed.exception.js';

export interface ErrorBody {
  statusCode: number;
  errorCode: string;
  message: string;
  details?: ErrorDetail[];
}

export function toErrorBody(exception: unknown): ErrorBody {
  // A 500 means our own code failed. Its message may name tables or files,
  // so it goes to the log and never to the client.
  if (
    exception instanceof HttpException &&
    exception.getStatus() !== HttpStatus.INTERNAL_SERVER_ERROR
  ) {
    const statusCode = exception.getStatus();
    const body: ErrorBody = {
      statusCode,
      errorCode: exception.errorCode ?? defaultErrorCode(statusCode),
      message: exception.message,
    };
    if (exception instanceof ValidationFailedException) {
      body.details = exception.details;
    }
    return body;
  }

  if (isClientError(exception)) {
    return {
      statusCode: exception.status,
      errorCode: defaultErrorCode(exception.status),
      message: exception.message,
    };
  }

  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: defaultErrorCode(HttpStatus.INTERNAL_SERVER_ERROR),
    message: 'Internal server error',
  };
}

// The name of the status in the HttpStatus enum: 404 gives NOT_FOUND.
function defaultErrorCode(statusCode: number): string {
  return HttpStatus[statusCode] ?? `HTTP_${statusCode}`;
}

interface ClientError {
  status: number;
  message: string;
  expose: true;
}

// The body parser of Express throws errors that are not HttpExceptions, for
// example for broken JSON. It sets expose on those whose message is safe to
// show.
function isClientError(value: unknown): value is ClientError {
  if (typeof value !== 'object' || value === null) return false;
  const { status, message, expose } = value as Record<string, unknown>;
  return (
    expose === true &&
    typeof message === 'string' &&
    typeof status === 'number' &&
    status >= 400 &&
    status < 500
  );
}
