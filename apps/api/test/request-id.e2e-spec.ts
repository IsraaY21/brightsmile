import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

describe('Request id (e2e)', () => {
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

  it('gives every answer an id', async () => {
    const response = await request(app.getHttpServer()).get('/health');

    expect(response.headers['x-request-id']).toMatch(UUID);
  });

  it('keeps the id that the caller sent', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('X-Request-Id', 'checkout-42');

    expect(response.headers['x-request-id']).toBe('checkout-42');
  });

  it('replaces an id that is not safe to log', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('X-Request-Id', 'checkout 42');

    expect(response.headers['x-request-id']).toMatch(UUID);
  });

  it('repeats the id in the body of an error', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/nope')
      .set('X-Request-Id', 'checkout-42');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ requestId: 'checkout-42' });
  });
});
