import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { Mailer } from './mailer.js';
import { SmtpMailer } from './smtp-mailer.js';

@Module({
  providers: [
    {
      provide: Mailer,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): Mailer =>
        new SmtpMailer(
          config.get('SMTP_URL', { infer: true }),
          config.get('MAIL_FROM', { infer: true }),
        ),
    },
  ],
  exports: [Mailer],
})
export class MailModule {}
