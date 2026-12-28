import type { Express } from 'express';
import request from 'supertest';

export const password = 'correct horse';

/** Creates an account and returns its id and a request client that is signed in as it. */
export async function signUp(app: Express, email: string, timezone = 'UTC') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password, displayName: 'Test', timezone })
    .expect(201);
  const header = ['Authorization', `Bearer ${res.body.accessToken as string}`] as const;
  return {
    id: res.body.user.id as string,
    get: (url: string) =>
      request(app)
        .get(url)
        .set(...header),
    post: (url: string, body?: object) =>
      request(app)
        .post(url)
        .set(...header)
        .send(body),
    patch: (url: string, body?: object) =>
      request(app)
        .patch(url)
        .set(...header)
        .send(body),
    del: (url: string) =>
      request(app)
        .delete(url)
        .set(...header),
  };
}
