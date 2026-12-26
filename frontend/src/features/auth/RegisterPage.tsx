import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { AuthPage, fieldError, FormError, formValues, linkClass } from './form';
import { useSignIn } from './session';

export function RegisterPage() {
  const signIn = useSignIn('/auth/register');

  return (
    <AuthPage title="Create an account">
      <form
        className="space-y-4"
        onSubmit={(event) =>
          signIn.mutate({
            ...formValues(event),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          })
        }
      >
        <FormError error={signIn.error} />
        <TextField
          label="Your name"
          name="displayName"
          autoComplete="name"
          maxLength={80}
          required
          error={fieldError(signIn.error, 'displayName')}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={fieldError(signIn.error, 'email')}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          hint="At least 8 characters"
          error={fieldError(signIn.error, 'password')}
        />
        <Button type="submit" disabled={signIn.isPending}>
          {signIn.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-2">
        <Link to="/login" className={linkClass}>
          I already have an account
        </Link>
      </p>
    </AuthPage>
  );
}
