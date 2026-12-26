import type { FormEvent, ReactNode } from 'react';
import { ApiError } from '../../lib/api';

/** The values of a submitted form, by input name. */
export function formValues(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
}

export const fieldError = (error: unknown, field: string) =>
  error instanceof ApiError
    ? error.details.find((detail) => detail.field === field)?.message
    : undefined;

export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  let message = 'Cannot reach WellTrack. Check your connection and try again.';
  if (error instanceof ApiError) {
    message = error.details.length ? 'Please check the fields below.' : error.message;
  }
  return (
    <p role="alert" className="rounded-lg border border-red-700 bg-red-50 p-3 text-red-800">
      {message}
    </p>
  );
}

export function AuthPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-8">
      <p className="text-lg font-semibold text-teal-800">WellTrack</p>
      <h1 className="mt-4 mb-6 text-2xl font-semibold">{title}</h1>
      {children}
    </main>
  );
}

export const linkClass = 'inline-block py-3 text-teal-800 underline';
