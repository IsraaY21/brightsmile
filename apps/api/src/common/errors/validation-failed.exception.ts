import { BadRequestException } from '@nestjs/common';

export const VALIDATION_FAILED = 'VALIDATION_FAILED';

export interface ErrorDetail {
  path: string;
  message: string;
}

// The part of a Standard Schema issue that the answer uses.
interface SchemaIssue {
  message: string;
  path?: ReadonlyArray<PropertyKey | { key: PropertyKey }>;
}

export class ValidationFailedException extends BadRequestException {
  constructor(readonly details: ErrorDetail[]) {
    super('Request validation failed', { errorCode: VALIDATION_FAILED });
  }
}

export function validationFailed(
  issues: readonly SchemaIssue[],
): ValidationFailedException {
  return new ValidationFailedException(
    issues.map((issue) => ({
      path: (issue.path ?? [])
        .map((segment) =>
          String(typeof segment === 'object' ? segment.key : segment),
        )
        .join('.'),
      message: issue.message,
    })),
  );
}
