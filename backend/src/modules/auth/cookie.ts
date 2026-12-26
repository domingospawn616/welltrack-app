import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env.js';
import { REFRESH_TOKEN_DAYS } from './tokens.js';

const NAME = 'refresh_token';

const options: CookieOptions = {
  httpOnly: true, // not readable by JavaScript, so an XSS bug cannot steal it
  sameSite: 'strict', // not sent by other websites, which blocks CSRF
  secure: env.NODE_ENV === 'production',
  path: '/api/auth', // only sent to the auth endpoints
};

export const setRefreshCookie = (res: Response, token: string) =>
  res.cookie(NAME, token, { ...options, maxAge: REFRESH_TOKEN_DAYS * 86_400_000 });

export const clearRefreshCookie = (res: Response) => res.clearCookie(NAME, options);

export const readRefreshCookie = (req: Request): string | undefined => req.cookies?.[NAME];
