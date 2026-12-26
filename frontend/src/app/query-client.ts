import { QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from '../lib/api';

export const createQueryClient = ({ onSessionExpired = () => {} } = {}) =>
  new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401) onSessionExpired();
      },
    }),
    defaultOptions: {
      queries: {
        // A 4xx answer will not change by asking again.
        retry: (failures, error) =>
          failures < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
