import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from './app.js';
import { errorHandler } from './middlewares/error-handler.js';

describe('app', () => {
  it('answers the health check', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns JSON 404 for an unknown API route', async () => {
    const res = await request(createApp()).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(createApp())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
  });
});

describe('error handler', () => {
  const appThatThrows = (run: () => void) => express().get('/', run).use(errorHandler);

  it('turns a validation error into 400 with the field name', async () => {
    const res = await request(
      appThatThrows(() => z.object({ severity: z.number() }).parse({})),
    ).get('/');
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('severity');
  });

  it('does not leak the message of an unexpected error', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(
      appThatThrows(() => {
        throw new Error('secret detail');
      }),
    ).get('/');
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secret detail');
    log.mockRestore();
  });
});
