export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://welltrack:welltrack@localhost:5432/welltrack_test';

// The tests delete data, so refuse to run against anything but a test database.
if (!new URL(TEST_DATABASE_URL).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL must point to a database whose name ends with _test');
}
