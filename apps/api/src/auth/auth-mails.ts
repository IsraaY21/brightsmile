import type { Mail } from '../mail/mailer.js';

export const VERIFICATION_LINK_MINUTES = 60;

export function verificationMail(to: string, link: string): Mail {
  return {
    to,
    subject: 'Confirm your email address',
    text: [
      'Welcome to BrightSmile.',
      '',
      'Open this link to confirm your email address:',
      link,
      '',
      `The link works for ${VERIFICATION_LINK_MINUTES} minutes.`,
      'If you did not sign up at BrightSmile, ignore this email.',
    ].join('\n'),
  };
}

export function existingAccountMail(to: string): Mail {
  return {
    to,
    subject: 'You already have a BrightSmile account',
    text: [
      'Someone tried to sign up at BrightSmile with this email address.',
      '',
      'You already have an account, and nothing was changed. If it was you,',
      'sign in. If you have not confirmed this address yet, signing in sends',
      'you a new link.',
      '',
      'If it was not you, ignore this email.',
    ].join('\n'),
  };
}
