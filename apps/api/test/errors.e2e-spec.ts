import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('Error responses (e2e)', () => {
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

  it('answers 404 with an error code for an unknown route', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      statusCode: 404,
      errorCode: 'NOT_FOUND',
      message: 'Cannot GET /api/v1/nope',
      requestId: expect.any(String),
    });
  });

  it('answers 400 with an error code for a body that is not JSON', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/services')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      statusCode: 400,
      errorCode: 'BAD_REQUEST',
      message: expect.any(String),
      requestId: expect.any(String),
    });
  });
});
