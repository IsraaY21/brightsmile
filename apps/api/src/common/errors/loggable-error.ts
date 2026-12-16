import { DrizzleQueryError } from 'drizzle-orm/errors';

export interface LoggableError {
  message: string;
  stack: string | undefined;
}

// A failed query carries its bound values: Drizzle puts them into the message,
// and Node prints the `params` property below the stack. They can be an email
// address or a password hash, so only the SQL text and the reason are kept.
// The driver's `detail` is left out for the same reason: it quotes values.
export function toLoggableError(exception: unknown): LoggableError {
  if (exception instanceof DrizzleQueryError) {
    const reason =
      exception.cause === undefined
        ? ''
        : ` (${describeCause(exception.cause)})`;
    const message = `Failed query: ${exception.query}${reason}`;
    return {
      message,
      stack: withHeader(exception.stack, `DrizzleQueryError: ${message}`),
    };
  }
  const error =
    exception instanceof Error ? exception : new Error(String(exception));
  return { message: error.message, stack: error.stack };
}

// A refused connection has a code and an empty message.
function describeCause(cause: Error): string {
  const { code } = cause as { code?: unknown };
  return [typeof code === 'string' ? code : '', cause.message]
    .filter((part) => part !== '')
    .join(' ');
}

// A stack starts with the message, so the frames are kept and the first lines
// are replaced.
function withHeader(
  stack: string | undefined,
  header: string,
): string | undefined {
  if (stack === undefined) {
    return undefined;
  }
  const frames = stack.split('\n').filter((line) => /^\s+at /.test(line));
  return [header, ...frames].join('\n');
}
