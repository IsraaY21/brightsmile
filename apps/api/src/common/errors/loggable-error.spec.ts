import { DrizzleQueryError } from 'drizzle-orm/errors';
import { toLoggableError } from './loggable-error.js';

describe('toLoggableError', () => {
  const query = 'select "id" from "users" where "users"."email" = $1';

  function failedQuery(cause?: Error): DrizzleQueryError {
    return new DrizzleQueryError(query, ['mona@example.com'], cause);
  }

  it('keeps the SQL text of a failed query and drops its values', () => {
    const { message, stack } = toLoggableError(failedQuery());

    expect(message).toBe(`Failed query: ${query}`);
    expect(stack).toContain(`DrizzleQueryError: Failed query: ${query}`);
    expect(stack).toMatch(/\n\s+at /);
    expect(`${message}\n${stack}`).not.toContain('mona@example.com');
  });

  it('adds the code and the message of the driver, without its detail', () => {
    const cause = Object.assign(
      new Error('duplicate key value violates unique constraint'),
      { code: '23505', detail: 'Key (email)=(mona@example.com) exists.' },
    );

    const { message, stack } = toLoggableError(failedQuery(cause));

    expect(message).toBe(
      `Failed query: ${query} (23505 duplicate key value violates unique constraint)`,
    );
    expect(`${message}\n${stack}`).not.toContain('mona@example.com');
  });

  it('adds the code alone when the driver gives no message', () => {
    const cause = Object.assign(new Error(''), { code: 'ECONNREFUSED' });

    expect(toLoggableError(failedQuery(cause)).message).toBe(
      `Failed query: ${query} (ECONNREFUSED)`,
    );
  });

  it('leaves another error as it is', () => {
    const error = new Error('boom');

    expect(toLoggableError(error)).toEqual({
      message: 'boom',
      stack: error.stack,
    });
  });

  it('turns a thrown value that is no error into one', () => {
    const { message, stack } = toLoggableError('boom');

    expect(message).toBe('boom');
    expect(stack).toContain('Error: boom');
  });
});
