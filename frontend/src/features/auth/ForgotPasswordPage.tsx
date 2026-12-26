import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { api } from '../../lib/api';
import { AuthPage, fieldError, FormError, formValues, linkClass } from './form';

export function ForgotPasswordPage() {
  const request = useMutation({
    mutationFn: (body: Record<string, string>) =>
      api<{ message: string }>('/auth/forgot-password', { method: 'POST', body }),
  });

  return (
    <AuthPage title="Reset your password">
      {request.data ? (
        <p role="status">{request.data.message} Check your email.</p>
      ) : (
        <form className="space-y-4" onSubmit={(event) => request.mutate(formValues(event))}>
          <FormError error={request.error} />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            error={fieldError(request.error, 'email')}
          />
          <Button type="submit" disabled={request.isPending}>
            {request.isPending ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
      <p className="mt-2">
        <Link to="/login" className={linkClass}>
          Back to log in
        </Link>
      </p>
    </AuthPage>
  );
}
