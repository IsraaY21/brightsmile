import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import type { Env } from './../src/config/env.js';
import { DATABASE, type Database } from './../src/db/database.module.js';
import { accounts, sessions, users } from './../src/db/schema/index.js';

const mona = {
  name: 'Mona Test',
  email: 'mona@example.com',
  password: 'tooth-fairy-42',
};

describe('Sign-up and sign-in (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  // Better Auth refuses a POST that has a cookie and no Origin header.
  let origin: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    db = app.get<Database>(DATABASE);
    origin = app
      .get<ConfigService<Env, true>>(ConfigService)
      .get('BETTER_AUTH_URL', { infer: true });

    await db.delete(users);
    await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send(mona)
      .expect(200);
  });

  afterAll(async () => {
    await db.delete(users);
    await app.close();
  });

  function signIn(agent: ReturnType<typeof request.agent>) {
    return agent
      .post('/api/auth/sign-in/email')
      .set('Origin', origin)
      .send({ email: mona.email, password: mona.password });
  }

  describe('POST /api/auth/sign-up/email', () => {
    const noor = {
      name: 'Noor Test',
      email: 'noor@example.com',
      password: 'tooth-fairy-42',
    };

    it('creates the user and answers without the password', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/sign-up/email')
        .send(noor);

      expect(response.status).toBe(200);
      expect(response.body.user).toEqual({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        name: 'Noor Test',
        email: 'noor@example.com',
        emailVerified: false,
        image: null,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('sets the session cookie, hidden from scripts', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/sign-up/email')
        .send({ ...noor, email: 'noor.cookie@example.com' });

      const [cookie] = response.get('Set-Cookie') ?? [];
      expect(cookie).toMatch(/^better-auth\.session_token=/);
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
    });

    it('stores a hash, never the password', async () => {
      const [row] = await db
        .select({
          providerId: accounts.providerId,
          password: accounts.password,
        })
        .from(accounts)
        .innerJoin(users, eq(accounts.userId, users.id))
        .where(eq(users.email, mona.email));

      expect(row?.providerId).toBe('credential');
      expect(row?.password).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
      expect(row?.password).not.toContain(mona.password);
    });

    it('answers 422 for an address that has an account', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/sign-up/email')
        .send(mona);

      expect(response.status).toBe(422);
      expect(response.body.code).toBe('USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL');
    });

    it('answers 400 for a password shorter than eight characters', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/sign-up/email')
        .send({ ...noor, email: 'noor.short@example.com', password: 'short' });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('PASSWORD_TOO_SHORT');
    });
  });

  describe('POST /api/auth/sign-in/email', () => {
    it('answers 200 with the user and sets the session cookie', async () => {
      const response = await signIn(request.agent(app.getHttpServer()));

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe(mona.email);
      expect(response.get('Set-Cookie')?.[0]).toMatch(
        /^better-auth\.session_token=/,
      );
    });

    it('answers a wrong password and an unknown address the same way', async () => {
      const wrongPassword = await request(app.getHttpServer())
        .post('/api/auth/sign-in/email')
        .send({ email: mona.email, password: 'tooth-fairy-43' });
      const unknownAddress = await request(app.getHttpServer())
        .post('/api/auth/sign-in/email')
        .send({ email: 'nobody@example.com', password: mona.password });

      expect(wrongPassword.status).toBe(401);
      expect(wrongPassword.body).toEqual({
        code: 'INVALID_EMAIL_OR_PASSWORD',
        message: 'Invalid email or password',
      });
      expect(unknownAddress.status).toBe(401);
      expect(unknownAddress.body).toEqual(wrongPassword.body);
    });
  });

  describe('GET /api/auth/get-session', () => {
    it('answers the session and the user for the cookie', async () => {
      const agent = request.agent(app.getHttpServer());
      await signIn(agent);

      const response = await agent.get('/api/auth/get-session');

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe(mona.email);
      expect(response.body.session.userId).toBe(response.body.user.id);
    });

    it('answers null without a cookie', async () => {
      const response = await request(app.getHttpServer()).get(
        '/api/auth/get-session',
      );

      expect(response.status).toBe(200);
      expect(response.body).toBeNull();
    });
  });

  describe('POST /api/auth/sign-out', () => {
    it('deletes the session, so the cookie opens nothing', async () => {
      const agent = request.agent(app.getHttpServer());
      const { body } = await signIn(agent);

      const response = await agent
        .post('/api/auth/sign-out')
        .set('Origin', origin);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ success: true });
      const rows = await db
        .select()
        .from(sessions)
        .where(eq(sessions.token, body.token));
      expect(rows).toEqual([]);
      const session = await agent.get('/api/auth/get-session');
      expect(session.body).toBeNull();
    });

    it('answers 403 when the request comes from another site', async () => {
      const agent = request.agent(app.getHttpServer());
      await signIn(agent);

      const response = await agent
        .post('/api/auth/sign-out')
        .set('Origin', 'https://evil.example');

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('INVALID_ORIGIN');
    });
  });
});
