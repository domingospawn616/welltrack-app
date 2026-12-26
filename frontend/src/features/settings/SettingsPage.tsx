import { Button } from '../../components/ui/Button';
import { FormError } from '../auth/form';
import { useLogout, useSession } from '../auth/session';

export function SettingsPage() {
  const { data: user } = useSession();
  const logout = useLogout();

  return (
    <>
      <h1 className="text-2xl font-semibold">Settings</h1>
      <p className="mt-2 mb-6 break-words text-sage-700">Signed in as {user?.email}</p>
      <div className="max-w-sm space-y-4">
        <FormError error={logout.error} />
        <Button onClick={() => logout.mutate()} disabled={logout.isPending}>
          Log out
        </Button>
      </div>
    </>
  );
}
