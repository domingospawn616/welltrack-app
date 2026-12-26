import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './src/test/test-env.js';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: 'test-only-secret-that-is-long-enough-123',
    },
    globalSetup: 'src/test/global-setup.ts',
    setupFiles: 'src/test/setup.ts',
    // The test files share one database, so they run one at a time.
    fileParallelism: false,
  },
});
