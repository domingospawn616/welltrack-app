import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { AuthPage, fieldError, FormError, formValues, linkClass } from './form';
import { useSignIn } from './session';

export function LoginPage() {
  const signIn = useSignIn('/auth/login');

  return (
    <AuthPage title="Log in">
      <form className="space-y-4" onSubmit={(event) => signIn.mutate(formValues(event))}>
        <FormError error={signIn.error} />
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
          autoComplete="current-password"
          required
          error={fieldError(signIn.error, 'password')}
        />
        <Button type="submit" disabled={signIn.isPending}>
          {signIn.isPending ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
      <p className="mt-2">
        <Link to="/forgot-password" className={linkClass}>
          Forgot your password?
        </Link>
      </p>
      <p>
        <Link to="/register" className={linkClass}>
          Create an account
        </Link>
      </p>
    </AuthPage>
  );
}
