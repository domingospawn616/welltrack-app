import { env } from '../../config/env.js';

type Email = { to: string; subject: string; text: string };

/**
 * Sends a plain-text email through Resend. Without an API key nothing is sent: in development the
 * email is printed instead, so that links in it can be used.
 * @throws Error if the provider rejects the email or does not answer
 */
export async function sendEmail({ to, subject, text }: Email) {
  if (!env.RESEND_API_KEY) {
    // Never print an email in production: it can contain a working reset link.
    if (env.NODE_ENV === 'production') throw new Error('Email is not configured');
    console.log(`[email not sent] To: ${to}\nSubject: ${subject}\n\n${text}`);
    return;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}`);
}
