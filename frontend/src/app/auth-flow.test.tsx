// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAccessToken } from '../lib/api';
import { createQueryClient } from './query-client';
import { routes } from './router';

const user = { id: '1', email: 'ana@example.com', displayName: 'Ana', timezone: 'UTC' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

let signedIn: boolean;
let sent: Record<string, unknown>;

/** A small fake of the backend endpoints these pages use. */
async function fakeFetch(url: string, init: RequestInit) {
  if (init.body) sent = JSON.parse(init.body as string);
  switch (url) {
    case '/api/users/me':
      return signedIn ? json(200, { user }) : json(401, { error: 'Authentication required' });
    case '/api/auth/refresh':
      return json(401, { error: 'Please log in again' });
    case '/api/auth/login':
    case '/api/auth/register':
      if (sent.password === 'wrong password') {
        return json(401, { error: 'Wrong email or password' });
      }
      signedIn = true;
      return json(200, { user, accessToken: 'token' });
    case '/api/auth/logout':
      signedIn = false;
      return new Response(null, { status: 204 });
    case '/api/auth/reset-password':
      return new Response(null, { status: 204 });
    default:
      return json(404, { error: 'Not found' });
  }
}

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

const heading = (name: string) => screen.findByRole('heading', { name });

async function logIn(password: string) {
  await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com');
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
}

beforeEach(() => {
  signedIn = false;
  sent = {};
  setAccessToken(undefined);
  vi.stubGlobal('fetch', fakeFetch);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('protected routes', () => {
  it('asks to log in, then shows the page that was requested', async () => {
    open('/history');
    await heading('Log in');
    await logIn('correct horse');
    await heading('History');
  });

  it('shows an error for a wrong password and stays on the page', async () => {
    open('/login');
    await heading('Log in');
    await logIn('wrong password');
    expect((await screen.findByRole('alert')).textContent).toBe('Wrong email or password');
  });

  it('does not show the login page to a signed-in user', async () => {
    signedIn = true;
    open('/login');
    await heading('Home');
  });

  it('returns to the login page after logout', async () => {
    signedIn = true;
    open('/settings');
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));
    await heading('Log in');
  });
});

describe('account pages', () => {
  it('registers with the timezone of the device', async () => {
    open('/register');
    await heading('Create an account');
    await userEvent.type(screen.getByLabelText('Your name'), 'Ana');
    await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await heading('Home');
    expect(sent.timezone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it('sends the token from the reset link with the new password', async () => {
    open('/reset-password#token=abc123');
    await userEvent.type(screen.getByLabelText('New password'), 'new password');
    await userEvent.click(screen.getByRole('button', { name: 'Save password' }));
    expect((await screen.findByRole('status')).textContent).toContain('has been changed');
    expect(sent).toEqual({ token: 'abc123', password: 'new password' });
  });

  it('explains a reset link without a token', async () => {
    open('/reset-password');
    expect((await screen.findByRole('alert')).textContent).toContain('incomplete');
  });
});
