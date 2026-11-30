import { envSchema } from './env.js';

describe('envSchema', () => {
  const valid = { DATABASE_URL: 'postgresql://localhost:5432/clinic' };

  it('fills in a default for every setting that has one', () => {
    expect(envSchema.parse(valid)).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL: 'postgresql://localhost:5432/clinic',
      LOG_LEVEL: 'log',
    });
  });

  it('turns the port into a number', () => {
    expect(envSchema.parse({ ...valid, PORT: '8080' }).PORT).toBe(8080);
  });

  it.each([
    ['a missing DATABASE_URL', {}, 'DATABASE_URL'],
    [
      'a DATABASE_URL for another kind of database',
      { DATABASE_URL: 'mysql://localhost:3306/clinic' },
      'DATABASE_URL',
    ],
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
