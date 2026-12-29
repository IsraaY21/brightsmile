import { INestApplication, Logger } from '@nestjs/common';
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
import { Mailer } from './../src/mail/mailer.js';
import { FakeMailer } from './fake-mailer.js';

const mona = {
  name: 'Mona Test',
  email: 'mona@example.com',
  password: 'tooth-fairy-42',
};
const noor = {
  name: 'Noor Test',
  email: 'noor@example.com',
  password: 'tooth-fairy-42',
};

describe('Sign-up, email verification and sign-in (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  const mailer = new FakeMailer();
  // The address of the API in a verification link, and the Origin header that
  // Better Auth asks for on a POST with a cookie.
  let origin: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Mailer)
      .useValue(mailer)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    db = app.get<Database>(DATABASE);
    origin = app
      .get<ConfigService<Env, true>>(ConfigService)
      .get('BETTER_AUTH_URL', { infer: true });

    await db.delete(users);
    await signUp(mona).expect(200);
  });

  afterAll(async () => {
    await db.delete(users);
    await app.close();
  });

  afterEach(() => {
    mailer.failure = undefined;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function signUp(person: typeof mona) {
    return request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .send(person);
  }

  function signIn(agent: ReturnType<typeof request.agent>) {
    return agent
      .post('/api/auth/sign-in/email')
      .set('Origin', origin)
      .send({ email: mona.email, password: mona.password });
  }

  // The path of the newest verification link that was sent to the address.
  function verificationPath(address: string): string {
    const text = mailer.sentTo(address).at(-1)?.text ?? '';
    const link = text.split('\n').find((line) => line.startsWith(origin));

    if (link === undefined) {
      throw new Error('The newest email to this address has no link.');
    }

    return link.slice(origin.length);
  }

  async function isVerified(address: string): Promise<boolean | undefined> {
    const [row] = await db
      .select({ emailVerified: users.emailVerified })
      .from(users)
      .where(eq(users.email, address));

    return row?.emailVerified;
  }

  describe('POST /api/auth/sign-up/email', () => {
    it('creates the user and opens no session', async () => {
      const response = await signUp(noor);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        token: null,
        user: {
          id: expect.stringMatching(/^[0-9a-f-]{36}$/),
          name: 'Noor Test',
          email: 'noor@example.com',
          emailVerified: false,
          image: null,
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        },
      });
      expect(response.get('Set-Cookie')).toBeUndefined();
    });

    it('sends one email with a verification link to the new address', () => {
      const mails = mailer.sentTo(noor.email);

      expect(mails).toHaveLength(1);
      expect(mails[0]?.subject).toBe('Confirm your email address');
      expect(verificationPath(noor.email)).toMatch(
        /^\/api\/auth\/verify-email\?token=[\w.-]+$/,
      );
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

    it('answers an address that has an account like a new one', async () => {
      const response = await signUp({ ...mona, name: 'Somebody Else' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        token: null,
        user: {
          id: expect.stringMatching(/^[0-9a-f-]{36}$/),
          name: 'Somebody Else',
          email: 'mona@example.com',
          emailVerified: false,
          image: null,
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        },
      });
      expect(response.get('Set-Cookie')).toBeUndefined();
      const rows = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.email, mona.email));
      expect(rows).toEqual([{ name: 'Mona Test' }]);
    });

    it('tells the owner of that address by email, without a link', () => {
      const mail = mailer.sentTo(mona.email).at(-1);

      expect(mail?.subject).toBe('You already have a BrightSmile account');
      expect(mail?.text).not.toContain('verify-email');
    });

    it('answers 200 and logs only the error code when the email cannot be sent', async () => {
      const error = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => undefined);
      const address = 'noor.unreachable@example.com';
      mailer.failure = Object.assign(new Error(`No route to <${address}>`), {
        code: 'ESOCKET',
      });

      const response = await signUp({ ...noor, email: address });

      expect(response.status).toBe(200);
      await vi.waitFor(() => {
        expect(error).toHaveBeenCalledWith('Could not send an email: ESOCKET');
      });
      expect(JSON.stringify(error.mock.calls)).not.toContain(address);
    });

    it('answers 400 for a password shorter than eight characters', async () => {
      const response = await signUp({
        ...noor,
        email: 'noor.short@example.com',
        password: 'short',
      });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('PASSWORD_TOO_SHORT');
    });
  });

  describe('POST /api/auth/sign-in/email, before the address is verified', () => {
    it('answers 403 and sends a new link', async () => {
      const before = mailer.sentTo(mona.email).length;

      const response = await signIn(request.agent(app.getHttpServer()));

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('EMAIL_NOT_VERIFIED');
      expect(response.get('Set-Cookie')).toBeUndefined();
      expect(mailer.sentTo(mona.email)).toHaveLength(before + 1);
      expect(verificationPath(mona.email)).toContain('/verify-email?token=');
    });

    it('answers a wrong password with 401 and sends nothing', async () => {
      const before = mailer.sent.length;

      const response = await request(app.getHttpServer())
        .post('/api/auth/sign-in/email')
        .send({ email: mona.email, password: 'tooth-fairy-43' });

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('INVALID_EMAIL_OR_PASSWORD');
      expect(mailer.sent).toHaveLength(before);
    });
  });

  describe('GET /api/auth/verify-email', () => {
    it('answers 401 for a token that was changed', async () => {
      const path = verificationPath(mona.email);

      const response = await request(app.getHttpServer()).get(`${path}x`);

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('INVALID_TOKEN');
      expect(await isVerified(mona.email)).toBe(false);
    });

    it('answers 401 for a link that is older than one hour', async () => {
      const path = verificationPath(mona.email);
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(Date.now() + 61 * 60 * 1000);

      const response = await request(app.getHttpServer()).get(path);

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('TOKEN_EXPIRED');
      expect(await isVerified(mona.email)).toBe(false);
    });

    it('marks the address as verified and opens no session', async () => {
      const response = await request(app.getHttpServer()).get(
        verificationPath(mona.email),
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: true, user: null });
      expect(response.get('Set-Cookie')).toBeUndefined();
      expect(await isVerified(mona.email)).toBe(true);
      expect(await isVerified(noor.email)).toBe(false);
    });
  });

  describe('POST /api/auth/send-verification-email', () => {
    it('sends a new link to an address that is not verified', async () => {
      const before = mailer.sentTo(noor.email).length;

      const response = await request(app.getHttpServer())
        .post('/api/auth/send-verification-email')
        .send({ email: noor.email });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: true });
      expect(mailer.sentTo(noor.email)).toHaveLength(before + 1);
    });

    it('answers an unknown and a verified address the same way and sends nothing', async () => {
      const before = mailer.sent.length;

      const unknown = await request(app.getHttpServer())
        .post('/api/auth/send-verification-email')
        .send({ email: 'nobody@example.com' });
      const verified = await request(app.getHttpServer())
        .post('/api/auth/send-verification-email')
        .send({ email: mona.email });

      expect(unknown.status).toBe(200);
      expect(unknown.body).toEqual({ status: true });
      expect(verified.status).toBe(200);
      expect(verified.body).toEqual({ status: true });
      expect(mailer.sent).toHaveLength(before);
    });
  });

  describe('POST /api/auth/sign-in/email', () => {
    it('answers 200 with the user and sets the session cookie', async () => {
      const response = await signIn(request.agent(app.getHttpServer()));

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe(mona.email);
      expect(response.body.user.emailVerified).toBe(true);
      const [cookie] = response.get('Set-Cookie') ?? [];
      expect(cookie).toMatch(/^better-auth\.session_token=/);
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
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
