// The access token lives only in memory, so a script cannot find it in storage. After a page reload
// it is gone, and the first request gets a new one using the refresh cookie.
let accessToken: string | undefined;

export function setAccessToken(token: string | undefined) {
  accessToken = token;
}

export type FieldError = { field: string; message: string };

export class ApiError extends Error {
  status: number;
  details: FieldError[];

  constructor(status: number, message: string, details: FieldError[] = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown };

function send(path: string, { method = 'GET', body }: Options) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function read<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  // A proxy or a crashed server can answer with something that is not JSON.
  const data = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new ApiError(response.status, data?.error ?? 'Something went wrong', data?.details);
  }
  return data as T;
}

let refreshing: Promise<void> | undefined;

async function requestNewToken() {
  const data = await read<{ accessToken: string }>(await send('/auth/refresh', { method: 'POST' }));
  accessToken = data.accessToken;
}

/**
 * A refresh token works only once, and sending it twice ends the session. So all requests in this
 * tab share one refresh, and the lock makes other tabs wait until the new cookie is stored.
 */
function refresh() {
  refreshing ??= (
    navigator.locks
      ? navigator.locks.request('welltrack-refresh', requestNewToken)
      : requestNewToken()
  ).finally(() => {
    refreshing = undefined;
  });
  return refreshing;
}

/**
 * Calls the API. If the access token has expired, gets a new one and tries once more.
 * @param path - Path after `/api`, such as `/users/me`
 * @throws ApiError for an error response; status 401 means the user has to log in
 */
export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const usedToken = accessToken;
  const response = await send(path, options);
  // On the auth endpoints, 401 means wrong credentials, not an expired access token.
  if (response.status !== 401 || path.startsWith('/auth/')) return read<T>(response);

  // Another request may have renewed the token while this one was on its way.
  if (accessToken === usedToken) await refresh();
  return read<T>(await send(path, options));
}
