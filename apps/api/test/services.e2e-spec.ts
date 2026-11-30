import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { DATABASE, type Database } from './../src/db/database.module.js';
import { services } from './../src/db/schema/index.js';

describe('GET /api/v1/services (e2e)', () => {
  let app: INestApplication<App>;

  const checkUp = {
    id: expect.any(String),
    name: 'Check-up and clean',
    description: 'A full check of teeth and gums.',
    durationMinutes: 45,
    priceCents: 6500,
  };
  const rootCanal = {
    id: expect.any(String),
    name: 'Root canal treatment',
    description: 'Treatment of an infected tooth nerve.',
    durationMinutes: 90,
    priceCents: 39000,
  };
  const whitening = {
    id: expect.any(String),
    name: 'Teeth whitening',
    description: 'Whitening in one visit.',
    durationMinutes: 60,
    priceCents: 28000,
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    const db = app.get<Database>(DATABASE);
    await db.delete(services);
    await db.insert(services).values([
      {
        name: 'Teeth whitening',
        description: 'Whitening in one visit.',
        durationMinutes: 60,
        priceCents: 28000,
      },
      {
        name: 'Check-up and clean',
        description: 'A full check of teeth and gums.',
        durationMinutes: 45,
        priceCents: 6500,
      },
      {
        name: 'Gold filling',
        description: 'No longer offered.',
        durationMinutes: 60,
        priceCents: 45000,
        isActive: false,
      },
      {
        name: 'Root canal treatment',
        description: 'Treatment of an infected tooth nerve.',
        durationMinutes: 90,
        priceCents: 39000,
      },
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns the first page of the active services, sorted by name', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/services');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [checkUp, rootCanal, whitening],
      meta: { page: 1, pageSize: 20, total: 3 },
    });
  });

  it('returns the page that the query asks for', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/services?page=2&pageSize=2',
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [whitening],
      meta: { page: 2, pageSize: 2, total: 3 },
    });
  });

  it('returns an empty page after the last one', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/services?page=5',
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [],
      meta: { page: 5, pageSize: 20, total: 3 },
    });
  });

  it.each([
    ['a page that is not a number', '?page=abc', 'page'],
    ['a page size above the maximum', '?pageSize=1000', 'pageSize'],
    ['a key that does not exist', '?pageSise=5', ''],
  ])('answers 400 for %s', async (_name, query, path) => {
    const response = await request(app.getHttpServer()).get(
      `/api/v1/services${query}`,
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      statusCode: 400,
      errorCode: 'VALIDATION_FAILED',
      message: 'Request validation failed',
      details: [{ path, message: expect.any(String) }],
      requestId: expect.any(String),
    });
  });
});
