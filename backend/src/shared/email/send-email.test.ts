import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';
import { sendEmail } from './send-email.js';

const email = { to: 'ana@example.com', subject: 'Hello', text: 'secret link' };
const original = { ...env };

afterEach(() => {
  Object.assign(env, original);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('sendEmail', () => {
  it('prints the email in development when there is no API key', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    Object.assign(env, { NODE_ENV: 'development', RESEND_API_KEY: undefined });
    await sendEmail(email);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('secret link'));
  });

  it('prints nothing in production when there is no API key', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    Object.assign(env, { NODE_ENV: 'production', RESEND_API_KEY: undefined });
    await expect(sendEmail(email)).rejects.toThrow('Email is not configured');
    expect(log).not.toHaveBeenCalled();
  });

  it('sends through Resend and reports a rejected email', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    Object.assign(env, { RESEND_API_KEY: 'test-key', EMAIL_FROM: 'app@example.com' });
    await sendEmail(email);
    expect(JSON.parse(fetch.mock.calls[0]![1].body)).toEqual({ from: 'app@example.com', ...email });

    fetch.mockResolvedValue(new Response(null, { status: 422 }));
    await expect(sendEmail(email)).rejects.toThrow('422');
  });
});
