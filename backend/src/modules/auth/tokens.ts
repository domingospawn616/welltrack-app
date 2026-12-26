import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';

export const REFRESH_TOKEN_DAYS = 30;

export const signAccessToken = (userId: string) =>
  jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: '15m', algorithm: 'HS256' });

/** Returns the user id, or undefined if the token is invalid or expired. */
export function verifyAccessToken(token: string) {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    return typeof payload === 'string' ? undefined : payload.sub;
  } catch {
    return undefined;
  }
}

/** A long random value. Used for refresh and password reset tokens. */
export const randomToken = () => randomBytes(32).toString('base64url');

/** Only the hash is stored, so a leaked database does not contain usable tokens. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
