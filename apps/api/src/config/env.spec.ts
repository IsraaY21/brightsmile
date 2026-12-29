import { envSchema } from './env.js';

describe('envSchema', () => {
  const valid = {
    DATABASE_URL: 'postgresql://localhost:5432/clinic',
    BETTER_AUTH_SECRET: 'test-secret-of-32-characters-or-more',
    SMTP_URL: 'smtp://localhost:1025',
  };

  it('fills in a default for every setting that has one', () => {
    expect(envSchema.parse(valid)).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL: 'postgresql://localhost:5432/clinic',
      BETTER_AUTH_SECRET: 'test-secret-of-32-characters-or-more',
      BETTER_AUTH_URL: 'http://localhost:3000',
      SMTP_URL: 'smtp://localhost:1025',
      MAIL_FROM: 'BrightSmile <no-reply@brightsmile.example>',
      LOG_LEVEL: 'log',
    });
  });

  it('turns the port into a number', () => {
    expect(envSchema.parse({ ...valid, PORT: '8080' }).PORT).toBe(8080);
  });

  it.each([
    [
      'a missing DATABASE_URL',
      { ...valid, DATABASE_URL: undefined },
      'DATABASE_URL',
    ],
    [
      'a DATABASE_URL for another kind of database',
      { ...valid, DATABASE_URL: 'mysql://localhost:3306/clinic' },
      'DATABASE_URL',
    ],
    [
      'a missing BETTER_AUTH_SECRET',
      { ...valid, BETTER_AUTH_SECRET: undefined },
      'BETTER_AUTH_SECRET',
    ],
    [
      'a BETTER_AUTH_SECRET shorter than 32 characters',
      { ...valid, BETTER_AUTH_SECRET: 'too-short' },
      'BETTER_AUTH_SECRET',
    ],
    [
      'a BETTER_AUTH_URL that is no web address',
      { ...valid, BETTER_AUTH_URL: 'localhost:3000' },
      'BETTER_AUTH_URL',
    ],
    ['a missing SMTP_URL', { ...valid, SMTP_URL: undefined }, 'SMTP_URL'],
    [
      'an SMTP_URL that is no SMTP address',
      { ...valid, SMTP_URL: 'http://localhost:8025' },
      'SMTP_URL',
    ],
    ['an empty MAIL_FROM', { ...valid, MAIL_FROM: '' }, 'MAIL_FROM'],
    ['a port that is not a number', { ...valid, PORT: 'abc' }, 'PORT'],
    ['a port that is empty', { ...valid, PORT: '' }, 'PORT'],
    ['a port above 65535', { ...valid, PORT: '70000' }, 'PORT'],
    ['an unknown log level', { ...valid, LOG_LEVEL: 'loud' }, 'LOG_LEVEL'],
    ['an unknown NODE_ENV', { ...valid, NODE_ENV: 'staging' }, 'NODE_ENV'],
  ])('rejects %s', (_name, input, setting) => {
    const result = envSchema.safeParse(input);

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      setting,
    ]);
  });
});
