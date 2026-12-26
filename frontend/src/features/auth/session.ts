import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, setAccessToken } from '../../lib/api';

export type User = { id: string; email: string; displayName: string; timezone: string };

const sessionKey = ['session'];

/** The signed-in user, or `null` when nobody is signed in. */
export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: async () => {
      try {
        return (await api<{ user: User }>('/users/me')).user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 5 * 60_000,
  });
}

/** Forgets the token and all loaded data, so health data does not stay after signing out. */
export function clearSession(queryClient: QueryClient) {
  setAccessToken(undefined);
  queryClient.setQueryData(sessionKey, null);
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] });
}

/** Logs in or registers. Both return the user and an access token. */
export function useSignIn(path: '/auth/login' | '/auth/register') {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, string>) =>
      api<{ user: User; accessToken: string }>(path, { method: 'POST', body }),
    onSuccess: ({ user, accessToken }) => {
      setAccessToken(accessToken);
      queryClient.setQueryData(sessionKey, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    onSuccess: () => clearSession(queryClient),
  });
}
