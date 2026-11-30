import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { buildOpenApiDocument } from './../src/openapi.js';

describe('openapi.json (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // If this fails, run: pnpm --filter api openapi:export
  it('is the description of the API as the code is now', () => {
    const file = readFileSync(
      join(import.meta.dirname, '..', 'openapi.json'),
      'utf8',
    );

    expect(JSON.parse(file)).toEqual(
      JSON.parse(JSON.stringify(buildOpenApiDocument(app))),
    );
  });
});
