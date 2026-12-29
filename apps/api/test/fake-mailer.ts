import { type Mail, Mailer } from './../src/mail/mailer.js';

// Stands in for the SMTP mailer in an e2e test: it keeps every email in
// memory, or rejects with `failure` while that is set.
export class FakeMailer extends Mailer {
  readonly sent: Mail[] = [];
  failure: Error | undefined;

  send(mail: Mail): Promise<void> {
    if (this.failure !== undefined) {
      return Promise.reject(this.failure);
    }

    this.sent.push(mail);
    return Promise.resolve();
  }

  sentTo(address: string): Mail[] {
    return this.sent.filter((mail) => mail.to === address);
  }
}
