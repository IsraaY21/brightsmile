import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

interface Operation {
  summary?: string;
  parameters: { name: string; in: string }[];
  responses: Record<
    string,
    { content?: { 'application/json': { schema: { $ref?: string } } } }
  >;
}

interface Document {
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, { required?: string[] }> };
}

describe('API docs (e2e)', () => {
  let app: INestApplication<App>;
  let document: Document;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    const response = await request(app.getHttpServer()).get('/docs-json');
    document = response.body as Document;
  });

  afterAll(async () => {
    await app.close();
  });

  function operations(): [string, Operation][] {
    return Object.entries(document.paths).flatMap(([path, methods]) =>
      Object.entries(methods).map(
        ([method, operation]): [string, Operation] => [
          `${method.toUpperCase()} ${path}`,
          operation,
        ],
      ),
    );
  }

  it('serves the Swagger UI page at /docs', async () => {
    const response = await request(app.getHttpServer()).get('/docs');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('swagger-ui');
  });

  it('lists every route with its real path', () => {
    expect(Object.keys(document.paths).sort()).toEqual([
      '/api/v1/services',
      '/health',
    ]);
  });

  it('gives every operation a summary and a schema for its 200 answer', () => {
    for (const [name, operation] of operations()) {
      expect(operation.summary, name).toEqual(expect.any(String));
      expect(
        operation.responses['200']?.content?.['application/json'].schema.$ref,
        name,
      ).toEqual(expect.stringContaining('#/components/schemas/'));
    }
  });

  it('describes every 4xx answer as the error response', () => {
    for (const [name, operation] of operations()) {
      for (const [status, answer] of Object.entries(operation.responses)) {
        if (!status.startsWith('4')) continue;
        expect(
          answer.content?.['application/json'].schema.$ref,
          `${name} ${status}`,
        ).toBe('#/components/schemas/ErrorResponse');
      }
    }
    expect(document.components.schemas.ErrorResponse?.required).toEqual([
      'statusCode',
      'errorCode',
      'message',
      'requestId',
    ]);
  });

  it('lists page and pageSize as query parameters of the services', () => {
    const operation = document.paths['/api/v1/services']?.get;

    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'page', in: 'query' }),
      expect.objectContaining({ name: 'pageSize', in: 'query' }),
    ]);
    expect(operation?.responses['400']).toBeDefined();
  });
});

describe('API docs in production (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) =>
          key === 'NODE_ENV' ? 'production' : process.env[key],
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('does not serve the docs', async () => {
    const page = await request(app.getHttpServer()).get('/docs');
    const json = await request(app.getHttpServer()).get('/docs-json');

    expect(page.status).toBe(404);
    expect(json.status).toBe(404);
  });
});
