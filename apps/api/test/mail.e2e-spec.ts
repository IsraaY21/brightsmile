import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { envSchema } from './../src/config/env.js';
import { MailModule } from './../src/mail/mail.module.js';
import { Mailer } from './../src/mail/mailer.js';
import { SmtpMailer } from './../src/mail/smtp-mailer.js';

const MAILPIT_API = 'http://localhost:8025/api/v1';

interface MailpitMessage {
  From: { Name: string; Address: string };
  Subject: string;
  Text: string;
}

async function readMailsTo(address: string): Promise<MailpitMessage[]> {
  const query = encodeURIComponent(`to:"${address}"`);
  const search = await fetch(`${MAILPIT_API}/search?query=${query}`);
  const { messages } = (await search.json()) as { messages: { ID: string }[] };

  return Promise.all(
    messages.map(async ({ ID }) => {
      const message = await fetch(`${MAILPIT_API}/message/${ID}`);
      return (await message.json()) as MailpitMessage;
    }),
  );
}

describe('Mailer (e2e)', () => {
  let moduleRef: TestingModule;
  let mailer: Mailer;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          validationSchema: envSchema,
        }),
        MailModule,
      ],
    }).compile();

    mailer = moduleRef.get(Mailer);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('sends an email through SMTP, from the address in MAIL_FROM', async () => {
    // Mailpit keeps the emails of earlier runs, so every run has its own address.
    const to = `mailer-${randomUUID()}@example.com`;
    const link = `http://localhost:3000/a/long/link?token=${'x'.repeat(300)}`;

    await mailer.send({
      to,
      subject: 'A test email',
      text: `First line\n${link}\nLast line`,
    });

    const mails = await readMailsTo(to);
    expect(mails).toHaveLength(1);
    expect(mails[0]?.From).toEqual({
      Name: 'BrightSmile',
      Address: 'no-reply@brightsmile.example',
    });
    expect(mails[0]?.Subject).toBe('A test email');
    expect(mails[0]?.Text).toContain(link);
  });

  it('rejects when the server does not answer', async () => {
    const unreachable = new SmtpMailer('smtp://localhost:1', 'a@example.com');

    await expect(
      unreachable.send({ to: 'b@example.com', subject: 'x', text: 'x' }),
    ).rejects.toMatchObject({ code: 'ESOCKET' });
  });
});
