import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { api } from '../../lib/api';
import { AuthPage, fieldError, FormError, formValues, linkClass } from './form';
import { clearSession } from './session';

export function ResetPasswordPage() {
  // The emailed link carries the token after "#", which is never sent to a web server.
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token');
  const queryClient = useQueryClient();
  const reset = useMutation({
    mutationFn: (body: Record<string, string>) =>
      api('/auth/reset-password', { method: 'POST', body }),
    // The server ends all sessions after a reset.
    onSuccess: () => clearSession(queryClient),
  });

  return (
    <AuthPage title="Choose a new password">
      {reset.isSuccess ? (
        <p role="status">Your password has been changed.</p>
      ) : !token ? (
        <p role="alert">This reset link is incomplete. Please ask for a new one.</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => reset.mutate({ ...formValues(event), token })}
        >
          <FormError error={reset.error} />
          <TextField
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            hint="At least 8 characters"
            error={fieldError(reset.error, 'password')}
          />
          <Button type="submit" disabled={reset.isPending}>
            {reset.isPending ? 'Saving…' : 'Save password'}
          </Button>
        </form>
      )}
      <p className="mt-2">
        {reset.isSuccess ? (
          <Link to="/login" className={linkClass}>
            Log in
          </Link>
        ) : (
          <Link to="/forgot-password" className={linkClass}>
            Ask for a new link
          </Link>
        )}
      </p>
    </AuthPage>
  );
}
