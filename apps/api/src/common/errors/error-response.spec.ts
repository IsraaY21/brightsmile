import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { toErrorBody } from './error-response.js';
import { validationFailed } from './validation-failed.exception.js';

describe('toErrorBody', () => {
  it('names the error code after the status', () => {
    expect(toErrorBody(new NotFoundException('Cannot GET /nope'))).toEqual({
      statusCode: 404,
      errorCode: 'NOT_FOUND',
      message: 'Cannot GET /nope',
    });
  });

  it('keeps the error code that an exception brings', () => {
    const exception = new ConflictException('This time is already booked', {
      errorCode: 'SLOT_TAKEN',
    });

    expect(toErrorBody(exception)).toEqual({
      statusCode: 409,
      errorCode: 'SLOT_TAKEN',
      message: 'This time is already booked',
    });
  });

  it('lists every field that failed validation', () => {
    const exception = validationFailed([
      { message: 'Too big', path: ['pageSize'] },
      { message: 'Invalid uuid', path: ['items', 0, { key: 'id' }] },
      { message: 'Unrecognized key: "pageSise"', path: [] },
    ]);

    expect(toErrorBody(exception)).toEqual({
      statusCode: 400,
      errorCode: 'VALIDATION_FAILED',
      message: 'Request validation failed',
      details: [
        { path: 'pageSize', message: 'Too big' },
        { path: 'items.0.id', message: 'Invalid uuid' },
        { path: '', message: 'Unrecognized key: "pageSise"' },
      ],
    });
  });

  it.each([
    ['an error', new Error('password authentication failed')],
    ['a 500 exception', new InternalServerErrorException('disk is full')],
    ['a value that is not an error', 'boom'],
  ])('hides the reason of %s', (_name, thrown) => {
    expect(toErrorBody(thrown)).toEqual({
      statusCode: 500,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    });
  });

  it('keeps the status of a client error from the body parser', () => {
    const thrown = Object.assign(new SyntaxError('Unexpected end of JSON'), {
      status: 400,
      expose: true,
    });

    expect(toErrorBody(thrown)).toEqual({
      statusCode: 400,
      errorCode: 'BAD_REQUEST',
      message: 'Unexpected end of JSON',
    });
  });
});
